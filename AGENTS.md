# bloodshop

Headless ecommerce server in Blood 0.0.19. One binary, one Postgres 17. Setup: `docs/setup.md`.

## Map

`src/main.blood` is the entry (`shop.main`). One folder per domain under `src/`. `kit/`, `app/`,
`store/` and `engine/` exist; the others are the planned places. Read `docs/kit.md` before writing
or changing a domain; `store/` is the example to copy.

| Folder | Holds |
|---|---|
| `kit` | what every domain uses: request context, errors, money, lists, tokens, events |
| `app` | HTTP server, routing, wiring of domain layers, command line |
| `store` | stores, markets, settings, API keys |
| `engine` | pure configurator and money engines; shared types in `engine/types.blood` |
| `catalog` | products, variants, collections, attributes, price lists |
| `configurator` | configurator documents and their versions |
| `people` | customers, sign-in, companies, addresses |
| `content` | pages, menus, redirects, reviews |
| `files` | uploads and private files |
| `stock` | locations, stock levels and movements |
| `rules` | tax rates, discounts, delivery zones and rates |
| `cart` | carts, lines, checkout |
| `order` | orders, needs, intake, shipments, returns |
| `payment` | payments, providers, refunds, money ledger |
| `quote` | quotes |
| `events` | event log and webhooks |
| `agent` | guide, blueprint, OpenAPI and MCP for agents |

## Code

- A domain folder has `api` (service and DTOs), `sql`, `logic` (pure) and `layer`. SQL and I/O
  stay at the edges. Keep files under about 500 lines.
- Money is `i64` minor units with a currency, never a float.
- Every query filters by `store_id`.
- Doc comment on every public item; say what the value means and give its unit.
- Never log or return secrets, tokens, request bodies or personal data.
- Pure code (`engine`, `logic`, `kit`) has tests in `*_tests.blood`; work expected values by hand,
  never copy them from output. Prove database and HTTP behaviour on a running server.

## Checks

The push hook runs `blood check .` and `blood test`; install it with `prek install -t pre-push` and never skip
it. Blood 0.0.19 has no formatter.
