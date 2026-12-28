# Next.js Commerce on Blood Shop

Vercel's [Next.js Commerce](https://github.com/vercel/commerce) storefront with its Shopify layer
swapped for Blood Shop. Vercel has archived that template and moved on to
[vercel/shop](https://github.com/vercel/shop). It is MIT licensed; see [license.md](license.md).

## Run it against your own shop

With a Blood Shop server on port 8080 (see the repository's README) and Node 22, from this folder:

```sh
npm install
seed/load.sh http://127.0.0.1:8080 "$SECRET_KEY"   # the demo catalogue
SHOP_URL=http://127.0.0.1:8080 SHOP_PUBLISHABLE_KEY=pk_… npm run dev
```

Then open <http://localhost:3000>. `seed/` is the demo catalogue; with your own, leave the second
command out. The home page shows the collections `homepage-featured` (three products) and
`homepage-carousel`, so give your shop those two.

| Variable | |
| --- | --- |
| `SHOP_URL` | The shop server, as this storefront's server reaches it. |
| `SHOP_PUBLISHABLE_KEY` | The shop's publishable key. |
| `SHOP_PUBLISHABLE_KEY_FILE` | A file holding the key, read on each request, for a key that changes. Wins over the variable. |
| `SHOP_PUBLIC_URL` | The shop as a browser reaches it. Default: `SHOP_URL`. |
| `SITE_URL` | Where this storefront is served, for the sitemap and link previews. |
| `SITE_NAME` | Default: `Blood Shop`. A shop's page title ending in `\| SITE_NAME` is not given it twice. |
| `REVALIDATION_SECRET` | Point the shop's webhooks at `/api/revalidate?secret=…` to show a change at once, not after a minute. |

`STOREFRONT_URL` is read by `seed/load.sh`, not by the storefront: where this storefront is
served, which the shop keeps for the links in its mails and the way back from a payment
(`STOREFRONT_URL=http://localhost:3000 seed/load.sh …`).

All are read when a page is asked for, so `npm run build` needs no running shop and one build
serves any shop.

With Docker, from the repository root:
`docker build -f examples/nextjs-commerce/Dockerfile -t nextjs-commerce .`

On one host with the shop, send `/v1/`, `/media/`, `/pay-test.js`, `/llms.txt` and `/openapi.json`
to the shop server and everything else here, and set `SHOP_PUBLIC_URL` to that host.

## What differs from the original

- `lib/bloodshop` (477 lines, in place of `lib/shopify`) reads the Store API with the publishable
  key. Its function names and the shapes it returns are the template's.
- The basket drawer, checkout and order page are [`packages/checkout`](../../packages/checkout),
  themed with the template's colours, in place of `components/cart`. "Add To Cart", the count badge
  and the variant picker are the template's.
- Pictures come from the shop server in the sizes it makes (`lib/image-loader.ts`).
- Compare-at prices are shown struck through.
- The demo's pictures are square photographs, not cut-outs, so they fill their frames, and the
  home page tiles and slides are square.
- A drop stands where the template's triangle logo was.
- Next.js 16 and React 19.3. The canary-only flags are gone and pages render on request.
- The checkout package is fetched when a basket is wanted (a pointer, finger or focus on a basket
  button, a basket kept in the browser, a `?discount=` or `utm_` address, the checkout and order
  pages), not on every page.
- `/agents`, also low on the home page, holds a prompt that gives a coding agent this shop's
  address and publishable key.
- A line at the top says it is a demo, and the footer links the API.
- "Trending" sorts by the shop's ranking; `BEST_SELLING` in `lib/constants.ts` asks for
  `sort=best_selling` instead, where the server has it.
- A product that needs choices first (a configurator) cannot be added here.
