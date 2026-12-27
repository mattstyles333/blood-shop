# The React checkout

Layers without a look: `core` (the store: basket, details, paying, the order; no framework) and
`react` (`<CheckoutProvider>` and the hooks `useCart`, `useCheckout`, `usePayment`, `useExpress`,
`useOrder`). The public types are `src/react/types.ts` and `src/core/types.ts`. React 19 is a peer
dependency; there is nothing else.

- The server says what is missing (`checkout.status`) and formats money (`display`). Nothing is
  worked out in the browser.
- Card fields and wallet buttons go into elements of the page's own tree (`fieldsRef`, `ref`).
  Providers are reached through the messages in `docs/payment-adapters.md`.
- The basket is kept under the same storage keys as `cart.js`, so both see one basket.
  So is a `?discount=` link, kept 30 days.
- The `utm_` tags of the page's address are sent with a cart made on that page view, and kept 30
  days from that visit (a later discount link does not renew them; new tags replace the set), only
  once the site says the visitor agreed. A site that asks for consent gives
  `<CheckoutProvider keepTags={(keep, forget) => …}>` and calls `keep()` on the yes (at once if it
  was given before): until then a new cart takes no tags of the address, only those an earlier yes
  kept. `forget()` is for a visitor who declines or takes consent back: it deletes the kept tags and
  those of the page, leaves a discount code, and a later `keep()` keeps the page's tags again. With
  `checkout-ui.js`, a site that asks puts the attribute `ask-tags` on an element in the page's HTML,
  adds `keep-tags` on the yes and sets `keep-tags="no"` for no. Tags go only with a new cart: a yes
  given after the cart was made does not add them to it or its order; they are kept for the next
  cart. A `?discount=` code is sent either way.
- `<BloodShop drawerWallets="after_consent">` keeps the payment provider out of the basket drawer
  until the site calls `keepTags`' `keep()`: a yes while the drawer is open brings the wallet buttons,
  and after `forget()` they are gone at its next opening. Without `keepTags` they never come.
  `"never"` leaves them out, `"always"` (default) draws them. The checkout page has them in all three.
- `<BloodShop head={false}>` leaves out our logo row on the checkout, the order page and the drawer,
  for a site that draws its own header around them.
- A cancelled order says its number and, from `order.refunds`, how much goes back and where.
  `cancel()` that is refused, or whose answer is lost, reads the order and answers `ok: true` when it
  is cancelled, also when that was done elsewhere.
- A line removed before its `add` was answered settles that `add` with `{ ok: false, code: "removed" }`.
- A new basket is kept under the two names `cart.js` reads, the old id removed first: a tab that dies
  half way leaves no basket, never an old id beside a new token.
- One `name` field is enough: `core` splits it into the server's first and last name.
- `searchAddress` and `pickAddress` ask the shop's own address search. A site with a lookup of its
  own hands `searchAddress` to the provider; null turns the search off.
- `useCart().add({ sku: "MUG-STONE", title: "Stoneware mug", image: "/mug.jpg", price: "£12.00" })`:
  `title`, `image` and `price` are what your page already shows. The drawer shows them until the
  server answers, the price greyed and in no total; they are never sent. Without an `image` the row keeps the photo's room, so nothing moves when it comes.
- `add` is the one way to put goods into the basket. It makes the basket where there is none, and its
  promise settles once the shop has saved or refused the line: `{ ok: true, lineId, count }` or
  `{ ok: false, code, message, file? }`. It never rejects. While an answer is lost it stays open and
  `offline` is true: the line is sent again by itself, so do not call `add` again for it.
- `add({ sku, configuration, files: { rx_photo: { file, purpose: "prescription" } } })` sends each file
  first and puts its id into the answer it is named by. A refused file is named in `file` and no line is added. Files are kept in the page's memory only. The shop sees the name `upload` unless you give a `filename`.
- A sign-in that ran out leaves the basket: the shopper goes on as a guest and the notice
  `session_ended` says so once. `signOut()` forgets everything.
- `onEvent` tells the site what happened, for its own measuring behind its own consent. It carries
  no name, address, email, reference or prescription.
- With one delivery option the server's choice stands and `delivery` is never a step.
- Step `quote`: a price is on request and the shop takes quotes (`requestQuote`).

The `test` provider is the only one tried in a browser. Stripe and Revolut need an account and are
untried.

## Without React

One tag: `<script type="module" src="https://<shop server>/checkout-ui.js" data-key="pk_…">`, then
where each goes (`examples/checkout-html`; a whole shop: `examples/demo/site`):

| Element | Shows | Attributes |
| --- | --- | --- |
| `<bloodshop-basket>` | A button with the count; it opens the drawer. So does an add by `cart.js` or the lens form on the same page, or `shop.cart.open()`. It stands in for `<shop-cart>`, which is hidden beside it. It has no way to add goods of its own. An add by `cart.js` that the shop has not answered (offline, or no reply for 5 seconds) is said beside it until it arrives or the next press. | `checkout-url` (`/checkout`), `drawer-wallets` (`always`, `after_consent` with `keep-tags` as the yes, `never`; the first basket element's holds) |
| `<bloodshop-checkout>` | The checkout, then the thank you. | `continue-url` (`/`) |
| `<bloodshop-order>` | The order named by the page's address: `/orders/<id>#token=…` as the shop's mails link it, or `?order=<id>`. Without one, the order this browser placed last. | `continue-url`, `order`, `order-token` |

`locale` goes on any of them; the first element's holds for the page. All elements of a page share
one basket. They are drawn in the page's own DOM, inside `.bsc`, and the styles are in the cascade
layer `bsc`: a rule of the site's for a plain tag (`button{…}`) wins over them, so stop such rules
there (`:where(button:not(.bsc *))`) or put them in a layer of their own that comes first. `checkout-ui.js` keeps its name and may be kept 5 minutes; it loads
`/checkout-ui/<hash>.js`, and a hash from before a deploy answers with the current file.

The store setting `checkout_ui: "react"` makes the server's own checkout address serve the same page.

Inside this repository the package imports `sdk/` by a relative path, so the npm way
(`examples/checkout-astro`) works from a checkout of the repository, not yet from a published package.

## In a site's own repository

`sh tools/site-package.sh <site>/vendor/bloodshop-checkout` writes four files to commit there:
`index.js` (the pages, the provider with its hooks, the bare store and the client of the server;
React and react-dom stay the site's own), `checkout.css`, `index.d.ts` (the public types in one
file) and `VERSION` (commit, its date, sizes). The same commit gives the same bytes, so taking a
newer checkout is that one command and a commit. `dist-tools/site.ts` says what is exported.

```tsx
import { BloodShop, CheckoutPage } from "../vendor/bloodshop-checkout/index.js";
import "../vendor/bloodshop-checkout/checkout.css";
```

It draws in the browser (`client:only="react"` in Astro). A part of a page without React puts goods
into the same basket with `createStore({ url, publishableKey })`, then `start()` and `add(…)`.

`tools/checkout.sh` type-checks, builds and says the compressed sizes. `dev/serve.sh` serves a page
without styles that goes the whole way against a shop.
