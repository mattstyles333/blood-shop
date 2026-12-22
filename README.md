# bloodshop

A headless ecommerce server written in [Blood](https://github.com/anomalyco/blood):
one binary and one Postgres 17 database.

This is the skeleton. The program builds and prints one line; it has no server, commands or
database tables yet. The shared types of the pricing engines are in `src/engine/types.blood`.

No licence has been chosen, so the repository is private.

## Build

Install Blood 0.0.19 as described in [docs/setup.md](docs/setup.md), then:

```sh
blood pkg fetch    # download the pinned packages
blood check .      # types and ownership
blood build        # writes ./shop
./shop
```

Contributors: read [AGENTS.md](AGENTS.md).
