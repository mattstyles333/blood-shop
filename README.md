# Blood Shop

**Live demo:** <https://blood-shop.s4l.link> (invented products, test payments, emptied every night).

A headless ecommerce server: you, or your coding agent, build the shop front, and it keeps the
catalogue, prices, baskets and orders. It is one binary and one Postgres 17 database, written in
[Blood](https://github.com/anomalyco/blood) (a pre-alpha language; this project is not affiliated
with or endorsed by it).

**Beta.** Payments are test payments only. Do not take real orders with it.

**Languages:** the server, the basket engine and the configurator engine are Blood, which GitHub
does not know and so leaves out of its language bar. The browser code is moving from TypeScript to
Blood.

## What it does today

The API is described in [sdk/openapi.json](sdk/openapi.json), and every running server serves it at
`/openapi.json`.

- **Catalogue:** products with variants, collections, attributes, search and filters, price lists,
  markets with their own currency, tax and countries, translations (en, fr, de texts built in).
- **Configurable products:** a document of steps, conditions, options and prices, checked and
  priced by the server ([docs/configurator.md](docs/configurator.md)); file uploads.
- **Baskets and checkout:** discounts, delivery zones and rates, tax rates, stock, a test payment.
- **Orders:** questions still to answer, items the shopper posts in, shipments, returns, refunds,
  store credit, reorder.
- **Customers and companies:** sign-in by emailed code, addresses, data export and erasure,
  business accounts with terms, quotes.
- **Content:** pages, menus, redirects, reviews.
- **For the people who run it:** an admin API and console, imports, events, webhooks and mail.
- **For agents:** `/llms.txt`, `/v1/guide`, `/v1/blueprint`, a checkup, and MCP at `POST /mcp`.
- **For pages:** a hosted checkout, a one-tag cart (`/cart.js`) and a [TypeScript client](sdk/README.md).

## Not there yet

- Real payment providers: they are being built and are off.
- A published npm package or container image: you build it yourself.

## Start

On x86-64 Linux with Docker (Engine 25 or newer) and Compose 2.27.2 or newer:

```sh
git clone https://github.com/mattstyles333/blood-shop.git
cd blood-shop && deploy/start.sh --demo
```

This builds the image, starts the server, Postgres, TLS and backups on `https://localhost:8443`,
and on the first start prints a publishable key for a store, `demo`. `--demo` fills it with twelve
invented products and prints the address of a page that shows them; leave it out for an empty store. On `localhost` the
certificate is self-signed; fetch its root to call the server:

```sh
docker compose -f deploy/compose.yaml cp caddy:/data/caddy/pki/authorities/local/root.crt .
curl --cacert root.crt -H "Authorization: Bearer pk_..." https://localhost:8443/v1/store
```

Secret keys, a real domain, mail, backups, upgrades and every setting:
[docs/operate.md](docs/operate.md).

## Point an agent at it

Paste this to your coding agent, with your server's address and publishable key:

```text
Build a shop front for the store at https://localhost:8443.
Its publishable key is pk_...
Read https://localhost:8443/llms.txt first, sending the header "Authorization: Bearer pk_...",
and follow it. The certificate is self-signed: trust the file root.crt in this folder.
```

A publishable key is safe in a browser and reaches the storefront routes only. A secret key
(`sk_`) reaches everything its scopes allow; keep it out of pages.

## The one-tag cart

```html
<a href="/basket" data-shop-add="SKU" data-shop-title="Name">Add to basket</a>
<script type="module" src="https://shop.example.com/cart.js" data-key="pk_..."></script>
```

A basket button, a drawer and live totals. Options: [sdk/README.md](sdk/README.md#the-drop-in-cart).

## Build from source

Install Blood 0.0.22 as in [docs/setup.md](docs/setup.md), then:

```sh
blood pkg fetch    # download the pinned packages
blood check .      # types and ownership
blood test
blood build shop.main -o bloodshop
```

```sh
export DATABASE_URL=postgres://user:password@127.0.0.1:5432/bloodshop
export TOKEN_SECRET=$(openssl rand -hex 32)   # keep it: it signs cart and order tokens
./bloodshop migrate                                # reads ./migrations (or MIGRATIONS_DIR)
./bloodshop store create demo                      # --timezone Europe/London --locale en-GB
./bloodshop keys create demo --kind publishable    # printed once; only its hash is kept
PORT=8080 ./bloodshop serve
```

The server does not start without a `TOKEN_SECRET` of at least 32 characters. It serves plain
HTTP: put TLS in front of it. A build made this way has no `/cart.js` or browser engine; to include
them, run `tools/engine.sh` before `blood build` ([docs/setup.md](docs/setup.md)).

## How it is built

`src/` is the server, one folder per domain; `packages/engine` (configurator and money) and
`packages/cart` (what a cart and checkout show) are pure and also build for the browser; `sdk/` is
the generated TypeScript client; `migrations/` is the SQL. Start with [AGENTS.md](AGENTS.md) and
[docs/kit.md](docs/kit.md).

## Contributing

Issues and pull requests are welcome. Read [AGENTS.md](AGENTS.md), keep changes small, and say how
you checked them; `prek install -t pre-push` runs the checks on each push.

## Licence

MIT: [LICENSE](LICENSE). Work of others that is included is credited in [NOTICE](NOTICE).
