# bloodshop

A headless ecommerce server written in [Blood](https://github.com/anomalyco/blood):
one binary and one Postgres 17 database.

So far it has the kit every domain is written on and the store domain (store, markets,
settings). Callers, keys and idempotency are not built yet: a development setting stands in.
The shared types of the pricing engines are in `src/engine/types.blood`.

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
./shop migrate               # reads ./migrations (or MIGRATIONS_DIR)
./shop store create demo
PORT=8080 DEV_STORE=demo ./shop serve
```

`DEV_STORE` gives every request full access to that store without a key, so the server then
listens on loopback only. Without it the server listens on all addresses and every store
operation answers 401. `./shop openapi` prints the API description. Other settings: `WORKERS`
(request threads, each with up to 2 database connections, 8), `STATEMENT_TIMEOUT_MS` (10000),
`LOCK_TIMEOUT_MS` (3000) and `IDLE_TX_TIMEOUT_MS` (30000). A bad setting exits with status 2.

Contributors: read [AGENTS.md](AGENTS.md).
