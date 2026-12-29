# The React checkout

Layers without a look: `core` (the store: basket, details, paying, the order; no framework) and
`react` (`<CheckoutProvider>` and the hooks `useCart`, `useCheckout`, `usePayment`, `useExpress`,
`useOrder`). The public types are `src/react/types.ts` and `src/core/types.ts`. React 19 and
`react-dom` 19 are peer dependencies, and the packed checkout depends on `@bloodshop/sdk`.

## Install

The packages are not published yet. In a clone of Blood Shop, `tools/packages.sh` writes
`bloodshop-sdk-<version>.tgz` and `bloodshop-checkout-<version>.tgz` into `target/packages/`
(or a folder you name). In your app, install both at once, as the checkout depends on the SDK:

```sh
npm install ./bloodshop-sdk-0.1.0.tgz ./bloodshop-checkout-0.1.0.tgz
```

```tsx
import { BloodShop, CheckoutPage } from "@bloodshop/checkout/ui";
import "@bloodshop/checkout/ui.css";
```

The packages hold compiled ES modules and their types; `core`, `react` and `ui` are the entries.
`react` and `ui` begin with `"use client"`. TypeScript needs React's types (`@types/react`). The
payment providers' files (`pay-<provider>.js`, and for `@bloodshop/sdk/cart` the basket's engine)
are not in the packages: the browser fetches them from your shop's server.

## Your own words on a line

`components.LineExtra` is drawn under a line's chosen values in the drawer, the checkout's summary
and the order page. It is given `line` (`sku`, `product.handle`, `answers` by step without the
private ones, `quantity` and the rest of the server's line). Nothing is drawn by default, and
nothing where yours returns `null`.

```tsx
import { BloodShop, CheckoutPage, type LineExtraProps } from "@bloodshop/checkout/ui";

function Note({ line }: LineExtraProps) {
  const answers = (line.answers ?? {}) as Record<string, unknown>;
  return answers.use === "sv-distance-freeform" ? <p>We replace the lenses in the picture.</p> : null;
}

<BloodShop url={url} publishableKey={key} components={{ LineExtra: Note }}>
  <CheckoutPage />
</BloodShop>;
```

## Styles and your own CSS

The styles are in the cascade layer `bsc`, and a rule outside any layer wins over every layered
one. A reset such as `* { margin: 0; padding: 0 }` (`create-next-app` writes one) therefore takes
the spacing away: put it in a layer named before `bsc`, in the stylesheet read first:

```css
@layer reset, bsc;
@layer reset { * { margin: 0; padding: 0; } }
```

Tailwind 4's reset is its layer `base`, which must come before `bsc`, and its utilities after it:

```css
@layer theme, base, bsc, components, utilities;
```

Put that line first, before `tailwindcss` is imported
(`examples/nextjs-commerce/app/layers.css`).

The large pictures in the drawer, the checkout and the order page are wide boxes that show the whole
photograph. `--bsc-picture-shape` gives them a shape instead, width divided by height:
`.bsc { --bsc-picture-shape: 1; }` for squares. With `--bsc-picture-fit: cover` the photograph
fills the box.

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
- `<BloodShop shopUrl="https://your.shop/">` adds "Back to the shop" to the thank-you page and the
  order page, starts the policy links with its path (`/uk`), and uses it in place of "Continue shopping" where a payment ends without an order.
  Empty leads nowhere; left out, nothing is added. The elements take it as `shop-url`; the server's
  own checkout page sets it from the `return_url` it accepted, else the storefront's address.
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
where each goes (`examples/checkout-html`):

| Element | Shows | Attributes |
| --- | --- | --- |
| `<bloodshop-basket>` | A button with the count; it opens the drawer. So does an add by `cart.js` or the lens form on the same page, or `shop.cart.open()`. It stands in for `<shop-cart>`, which is hidden beside it. It has no way to add goods of its own. An add by `cart.js` that the shop has not answered (offline, or no reply for 5 seconds) is said beside it until it arrives or the next press. | `checkout-url` (`/checkout`), `drawer-wallets` (`always`, `after_consent` with `keep-tags` as the yes, `never`; the first basket element's holds) |
| `<bloodshop-checkout>` | The checkout, then the thank you. | `continue-url` (`/`), `shop-url` |
| `<bloodshop-order>` | The order named by the page's address: `/orders/<id>#token=…` as the shop's mails link it, or `?order=<id>`. Without a token, a signed-in customer's own order opens by their session. Without an id, the order this browser placed last. | `continue-url`, `shop-url`, `order`, `order-token` |

`locale` goes on any of them; the first element's holds for the page. All elements of a page share
one basket. They are drawn in the page's own DOM, inside `.bsc`, and the styles are in the cascade
layer `bsc`. A site's rules for plain tags (`input{…}`, `button`, `a`, `ul li`) do not reach the
elements these parts draw. Rules with a class, attribute, state or pseudo-element (`.bsc .bsc-button{…}`,
`a:hover`, `::placeholder`), rules for `span`, `div` or `svg`, and `!important` still do. `head="false"` leaves out our logo row. `checkout-ui.js` keeps its name and may be kept 5 minutes; it loads
`/checkout-ui/<hash>.js`, and a hash from before a deploy answers with the current file.

The store setting `checkout_ui: "react"` makes the server's own checkout address serve the same page.

Inside this repository the package's source imports `sdk/` by a relative path, which is how
`examples/checkout-astro` takes it; a site elsewhere installs the packages (above).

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

## For maintainers: publishing

Publishing is the owner's step; until then both packed manifests say `private`.

1. Make sure the `@bloodshop` scope on npm is yours and `npm whoami` names a member of it.
2. Set the new version in `sdk/package.json` and `packages/checkout/package.json` (the same in both:
   the checkout depends on exactly the SDK's version), and update both lock files with
   `npm install --package-lock-only`.
3. In `tools/packages.mjs` take out the two `private: true`.
4. `tools/packages.sh`, then install the two tarballs in an empty project and try them.
5. `npm publish target/packages/bloodshop-sdk-<version>.tgz --access public`, then
   `npm publish target/packages/bloodshop-checkout-<version>.tgz --access public`.
