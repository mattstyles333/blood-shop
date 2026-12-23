#!/bin/sh
# Builds what is missing, starts everything and waits until it is healthy. Refuses to
# run while the server is up: that is upgrade.sh.
# On the first start it also makes the store and prints one publishable key.
set -eu
cd "$(dirname "$0")"
STORE="${1:-demo}"
# The mail relay runs when a provider is named (see "Mail" in docs/operate.md).
if [ -n "${RELAY_HOST:-}" ] || grep -qs '^[[:space:]]*RELAY_HOST=[^[:space:]#]' .env; then
    export COMPOSE_PROFILES=mail
fi

# `up --build` stops the running server before it migrates, so an update goes through upgrade.sh.
if [ -n "$(docker compose ps -q --status running app)" ]; then
    echo "already running; to update it use deploy/upgrade.sh" >&2
    exit 1
fi
docker compose up -d --build --wait

if made=$(docker compose run --rm --no-deps -T app store create "$STORE" 2>&1); then
    echo "$made"
    echo "Publishable key for $STORE (shown once):"
    docker compose run --rm --no-deps -T app keys create "$STORE" --kind publishable
else
    case "$made" in
        *"a store with the handle $STORE exists"*) ;;
        *) echo "$made" >&2; exit 1 ;;
    esac
fi
docker compose ps
