# @bloodshop/sdk

Typed client of a Blood Shop server. No runtime dependencies; browsers, Workers and Node 20+.
`npm install` in this folder builds `dist/`; a bundler can also take `src/` as it is.

## From a key to a price

On the server's side, once: make the tables, a store and a publishable key (`bloodshop migrate`,
`bloodshop store create demo`, then `bloodshop keys create demo --kind publishable`).

The package is not published. Pack it in this folder and install the archive in your app:

```sh
npm install && npm pack
cd ../my-app && npm install ../bloodshop/sdk/bloodshop-sdk-0.1.0.tgz
```

<!-- quickstart -->
```ts
import { createShop, webStorage } from "@bloodshop/sdk";
import { createEngine } from "@bloodshop/sdk/engine";

const url = "https://shop.example.com";
const key = "pk_…";
const storage = webStorage(localStorage);
const shop = createShop({ url, key, storage });
const store = await shop.store.get();

// The server's own pricing, run in the page. `store.engine` is null on a server without it.
const engine = createEngine({ url, key, storage, engine: store.engine });

// A product's configurator: one choice, the gold one costing 15.00 more than the base 49.00.
const configured = (await engine.configure({
  handle: "ring",
  market: "gb",
  quantity: 1,
  currency: "GBP",
  locale: "en-GB",
  base: 4900,
  answers: { colour: "gold" },
  attributes: {},
  files: {},
  prices: {},
  doc: JSON.stringify({
    steps: [
      {
        id: "colour",
        label: "Colour",
        kind: "choice",
        required: true,
        options: [
          { id: "black", label: "Black" },
          { id: "gold", label: "Gold", price: { GBP: 1500 } },
        ],
      },
    ],
  }),
})) as { line_total: { amount: number; currency: string } };

const { amount, currency } = configured.line_total;
document.body.textContent = `${store.name}: ${await engine.money(amount, currency, "en-GB")}`;
```

The document is written by hand here to keep the example short; the server serves a product's own at
`GET /v1/products/{handle}/configurator`, and prices it at `POST /v1/products/{handle}/configure`.
`engine.totals(cart)` previews a cart the same way, and
`engine.ready("cart")` loads that file while the page is idle.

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
- `session_ended` forgets the stored customer token and throws; the call is not repeated.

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
- `window.shop.express.buy(…)` buys one product from a wallet sheet. Call `shop.express.done()` once
  its payment is confirmed; a payment refused needs nothing, the next press ends the old order.
- `window.shop.cart`: `add`, `open`, `close`, `state`, `token()`, `use({id, token}, {replace})`, `on("change"|"added"|"refused"|"checkout"|"paid", fn)`,
  which returns a function that stops listening. From npm: `createCart` of `@bloodshop/sdk/cart`.
- Colours and type are CSS variables on `shop-cart`; parts: `button`, `drawer`, `head`, `body`,
  `foot`, `checkout`.
- Content Security Policy: `script-src` needs `'wasm-unsafe-eval'`; with Trusted Types allow the
  policy `bloodshop`. No inline style is needed. Where the engine cannot run, the server draws every
  change: slower, the same result.

## `<shop-configurator>`

The server serves a second script. One tag draws every step of a product with choices:

```html
<shop-configurator product="handle" variant="SKU"></shop-configurator>
<script type="module" src="https://shop.example.com/configure.js" data-key="pk_…"></script>
```

`data-api`, `data-market` and `data-locale` work as they do for `cart.js`, and so do the style
variables, set on `shop-configurator`. The server decides what applies and what it costs: the
page evaluates nothing. An option marked `default` is chosen and the others fold away. The button adds to the basket; `cart.js`, when on the page, shows it.

| Attribute | Effect |
| --- | --- |
| `line="line_…"` | changes that basket line |
| `order="ord_…" need="<step>"` | answers what an order still waits for; `token` is the order's token, `line` picks the line when two ask for the same step |
| `layout="form"` | compact, with job reference and quantity, cleared after each add |

Events: `shop:change` (answers without private ones, total), `shop:added`, `shop:refused`.
