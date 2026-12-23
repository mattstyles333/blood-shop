# bloodshop

A headless ecommerce server written in [Blood](https://github.com/anomalyco/blood):
one binary and one Postgres 17 database.

So far it has the kit every domain is written on, API keys and callers, and the store domain
(store, markets, settings), and idempotency keys ([docs/kit.md](docs/kit.md)). Prescription forms: [docs/configurator.md](docs/configurator.md).
The shared types of the pricing engines are in `packages/engine/src/types.blood`.

No licence has been chosen, so the repository is private.

## Run it with Docker

On an x86-64 Linux machine with Docker and Compose 2.24 or newer:

```sh
deploy/start.sh
```

This builds the image, starts the server, Postgres, TLS and backups on
`https://localhost:8443`, and on the first start prints a publishable key for the store `demo`.
Running it, upgrading, backups and every setting: [docs/operate.md](docs/operate.md).

## Build

Install Blood 0.0.19 as described in [docs/setup.md](docs/setup.md), then:

```sh
blood pkg fetch    # download the pinned packages
blood check .      # types and ownership
blood build        # writes ./shop
```

## Run

```sh
export DATABASE_URL=postgres://user:password@127.0.0.1:5432/bloodshop
export TOKEN_SECRET=$(openssl rand -hex 32)   # keep it: it signs cart and order tokens
./shop migrate                                # reads ./migrations (or MIGRATIONS_DIR)
./shop store create demo                        # --timezone Europe/London --locale en-GB
./shop keys create demo --kind secret         # printed once; only its hash is kept
./shop keys create demo --kind publishable      # --storefront <code>, default main
./shop keys create demo --kind secret --scopes read   # default: read,write,private
PORT=8080 ./shop serve
curl -H "Authorization: Bearer pk_..." http://127.0.0.1:8080/v1/store
```

A publishable key is safe in a browser and reaches the storefront routes only; a secret key
reaches everything. The server does not start without `TOKEN_SECRET` of at least 32 characters.
It serves plain HTTP: put TLS in front of it. `TOKEN_SECRET` reaches Postgres as a query
parameter, so do not log statement parameters there. `./shop openapi` prints the API description. Other
settings: `WORKERS` (request threads, each with up to 2 database connections, 8),
`STATEMENT_TIMEOUT_MS` (10000), `LOCK_TIMEOUT_MS` (3000) and `IDLE_TX_TIMEOUT_MS` (30000). A bad
setting exits with status 2.

Contributors: read [AGENTS.md](AGENTS.md).
