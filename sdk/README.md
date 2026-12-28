# @bloodshop/sdk

Typed client of a Blood Shop server. No runtime dependencies; browsers, Workers and Node 20+.
`npm install` in this folder builds `dist/`; a bundler can also take `src/` as it is.

## From a key to a price

On the server's side, once: make the tables, a store and a publishable key (`bloodshop migrate`,
`bloodshop store create demo`, then `bloodshop keys create demo --kind publishable`).

The package is not published. `tools/packages.sh`, in a clone of Blood Shop, writes the archive
(and the React checkout's) into `target/packages/`; install it in your app:

```sh
tools/packages.sh
cd ../my-app && npm install ../bloodshop/target/packages/bloodshop-sdk-0.1.0.tgz
```

<!-- quickstart -->
```ts
import { createShop, webStorage } from "@bloodshop/sdk";

const shop = createShop({ url: "https://shop.example.com", key: "pk_…", storage: webStorage(localStorage) });
const { data } = await shop.products.list();
document.body.textContent = data.map((p) => `${p.title}: ${p.price.unit?.display ?? ""}`).join(", ");
```

Every amount comes from the server, with the text to show in `display`.

## The client

```ts
import { createShop, ShopProblem, webStorage } from "@bloodshop/sdk";

const shop = createShop({ url: "https://shop.example.com", key: "pk_…", storage: webStorage(localStorage) });
const store = await shop.store.get();

try {
  await shop.settings.put({ name: "" });
} catch (error) {
  if (error instanceof ShopProblem && error.code === "invalid_input") console.log(error.fields, error.fix);
  else throw error;
}
```

- Methods are the operation IDs: `shop.<group>.<name>(...path, body?, query?, options?)`.
- `money` is `{ amount, currency, display }`: minor units, and the text to show.
- A field that may be empty is `null`, never missing. Times are RFC 3339 UTC.
- Writes by POST carry an `Idempotency-Key`, kept across the SDK's retries. To repeat a failed
  call yourself, pass `{ idempotencyKey: problem.idempotencyKey }`.
- Retried: a 503, and a lost connection where a repeat is safe. Nothing else.
- A list's filters: `{ filter: { colour: ["red", "blue"] } }`.
- Retried too: `idempotency_in_flight`, with the same key and after `Retry-After`.
- `session_ended` forgets every stored token and throws; the call is not repeated.

## Tokens

Cart, order, quote and customer tokens are kept in `storage` and sent where an operation takes
them; `options.tokens` overrides one call. A browser has one visitor, so memory is the default
there (use `webStorage(localStorage)` to survive a reload).

A server or Worker serves many visitors, so there nothing is kept by default, and a call that needs
a token it does not have throws. Make one client per request, never one per module:

```ts
import { cookieStorage, createShop, ShopProblem } from "@bloodshop/sdk";

export default {
  async fetch(request: Request, env: { SHOP_URL: string; SHOP_KEY: string }) {
    const storage = cookieStorage(request); // HttpOnly, Secure, SameSite=Lax
    const shop = createShop({ url: env.SHOP_URL, key: env.SHOP_KEY, storage });
    let response: Response;
    try {
      response = Response.json(await shop.store.get());
    } catch (error) {
      if (!(error instanceof ShopProblem)) throw error;
      response = Response.json({ code: error.code }, { status: error.status || 502 });
    }
    // Also after an error: `session_ended` has to clear the visitor's cookie.
    for (const cookie of storage.setCookies()) response.headers.append("Set-Cookie", cookie);
    return response;
  },
};
```

One token of each kind is kept, the latest. A signed-in customer can open any of their orders
whatever is stored; to open an older guest order, pass the token from its email:
`shop.orders.get(id, { tokens: { order } })`.

`src/generated/` and `openapi.json` are written by `tools/generate.sh`; do not edit them.

## The drop-in cart

One tag gives a shop a basket button, a drawer and live totals. Serve the built file (`tools/cart-js.sh
DIR` writes `cart.js`) from your own origin or the shop's:

```html
<style>shop-cart{display:inline-block;min-width:10em;min-height:48px}</style>
<shop-cart></shop-cart>
<a href="BUY_LINK" data-shop-add="SKU" data-shop-title="Name" data-shop-image="/frame.jpg">Add to basket</a>
<script type="module" src="/cart.js" data-key="pk_…" data-api="https://shop.example"></script>
```

- **Give `data-shop-title` and `data-shop-image`** (`title`, `image` in `shop.cart.add`). They are
  shown while the server answers and are never sent.
- **Keep the `<style>` line** (or the same rule in your stylesheet): it holds the button's place, so
  nothing moves when the script runs.
- The `href` is what a shopper without JavaScript follows.
- Other data attributes: `data-shop-quantity`, `data-shop-configuration` (JSON). On the script tag:
  `data-api` (else the script's origin), `data-market`, `data-locale`.
- Express wallets: `<shop-express sku="…">` on a product page (`variant`, `quantity`, `country`
  optional) and the basket's own buttons in the drawer. Where no wallet can be drawn, the place
  closes.
- `window.shop.express.buy(…)` buys one product from a wallet sheet. Call `shop.express.done()` once
  its payment is confirmed; a payment refused needs nothing, the next press ends the old order.
- `window.shop.cart`: `add`, `open`, `close`, `state`, `token()`, `use({id, token}, {replace})`, `on("change"|"added"|"refused"|"checkout"|"paid"|"signin", fn)`,
  which returns a function that stops listening. From npm: `createCart` of `@bloodshop/sdk/cart`.
- **Where prices need a sign-in**, the drawer's "Sign in" fires `shop:signin` and leads to the tag's
  `signin` (`<shop-cart signin="/login">`), else to `/account?return_url=<this page>`.
- **Your own sign-in tells the shop's parts who it is:** `shop.cart.signed_in(reply)` with the reply of
  `POST /v1/auth/sessions` (or the token), `signed_out()`, `customer()` for your own calls, and
  `refresh()` after `POST /v1/me/company/select` or an approval.
- **A link to a basket** (`?cart=<id>`, as approval mails send): `<shop-cart>` shows that basket
  for this visit to a signed-in member who may open it, and keeps their own; signed out, it asks
  them to sign in first. `shop.cart.use(reply)` also takes the reply of `carts.create` and
  `orders.reorder`.
- **"Goes well with"** shows under the lines when products are linked to what is in the basket;
  `<shop-cart goes-with="off">` hides it.
- The brand's own font files are loaded by the drawer; a family the page already declares is left alone.
- Colours and type are CSS variables on `shop-cart`; parts: `button`, `drawer`, `head`, `body`,
  `foot`, `checkout`.
- Content Security Policy: `script-src` needs `'wasm-unsafe-eval'`; with Trusted Types allow the
  policy `bloodshop`. No inline style is needed. Where the engine cannot run, the server draws every
  change: slower, the same result.

## `<shop-configurator>`

The server serves a second script. One tag draws every step of a product with choices, or, for a
gift card (`kind: gift_card`), its amount, who gets it, a message and the day it is sent:

```html
<shop-configurator product="handle" variant="SKU"></shop-configurator>
<script type="module" src="https://shop.example.com/configure.js" data-key="pk_…"></script>
```

`data-api`, `data-market` and `data-locale` work as they do for `cart.js`, and so do the style
variables, set on `shop-configurator`. The server decides what applies and what it costs: the
page evaluates nothing. An option marked `default` is chosen and the others fold away. The button adds to the basket; `cart.js`, when on the page, opens its drawer by itself. A
discount link (`?discount=CODE`) counts with `configure.js` alone too.

A choice step that only leads to a form (`when` it is one option) and to the file that form
reads (`read_from`, `when` it is the other) is drawn as one question, with "Send it after
ordering" as a third way where the form has `may_defer`.

| Attribute | Effect |
| --- | --- |
| `line="line_…"` | changes that basket line |
| `order="ord_…" need="<step>"` | answers what an order still waits for; `token` is the order's token, `line` picks the line when two ask for the same step |
| `layout="form"` | compact, with job reference and quantity, cleared after each add |

"Sign in" leads to the page `signin` names with `return_url` (this page and its query). What was
entered is kept in this tab only until the form has read it back; it is never put back after 30 minutes.

Once the choices are complete the form says the reply's `delivery_estimate.text`. A prescription
the product's limits refuse shows up to three products that take it (`products.alternatives`), at
the same address with their handle in place of this one's (`/products/{handle}` where the address
does not end in a handle); the entries go along in this tab.

Events: `shop:change` (answers without private ones, total), `shop:added`, `shop:refused`, and
`shop:answered` (`{order_id, need}`) once an order's question is answered.
