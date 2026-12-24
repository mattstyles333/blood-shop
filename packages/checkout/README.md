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

`tools/checkout.sh` type-checks, builds and says the compressed sizes. `dev/serve.sh` serves a page
without styles that goes the whole way against a shop.
