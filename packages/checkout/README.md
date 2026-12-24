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
  So are a `?discount=` link and the `utm_` tags of the page's address, kept 30 days.
- One `name` field is enough: `core` splits it into the server's first and last name.
- `searchAddress` and `pickAddress` ask the shop's own address search. A site with a lookup of its
  own hands `searchAddress` to the provider; null turns the search off.
- `onEvent` tells the site what happened, for its own measuring behind its own consent. It carries
  no name, address, email, reference or prescription.
- With one delivery option the server's choice stands and `delivery` is never a step.
- Step `quote`: a price is on request and the shop takes quotes (`requestQuote`).

The `test` provider is the only one tried in a browser. Stripe and Revolut need an account and are
untried.

## Without React

One tag: `<script type="module" src="https://<shop server>/checkout-ui.js" data-key="pk_…">`, then
`<bloodshop-checkout>` where the page goes (`continue-url`, `locale`). The elements are drawn in the
page's own DOM, so its fonts apply; the styles are in the cascade layer `bsc`. All elements of a page
share one basket. `checkout-ui.js` keeps its name and may be kept 5 minutes; it loads
`/checkout-ui/<hash>.js`, and a hash from before a deploy answers with the current file.
`<bloodshop-order>` and `<bloodshop-basket>` are not there yet.

The store setting `checkout_ui: "react"` makes the server's own checkout address serve the same page.

Inside this repository the package imports `sdk/` by a relative path, so the npm way
(`examples/checkout-astro`) works from a checkout of the repository, not yet from a published package.

`tools/checkout.sh` type-checks, builds and says the compressed sizes. `dev/serve.sh` serves a page
without styles that goes the whole way against a shop.
