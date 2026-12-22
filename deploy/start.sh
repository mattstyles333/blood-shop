#!/bin/sh
# Builds what is missing, starts everything and waits until it is healthy. Safe to run again.
# On the first start it also makes the store and prints one publishable key.
set -eu
cd "$(dirname "$0")"
STORE="${1:-demo}"

# `up --build` stops the running server before it migrates, so an update goes through upgrade.sh.
if [ -n "$(docker compose ps -q --status running app)" ]; then
    echo "already running; to update it use deploy/upgrade.sh" >&2
    exit 1
fi
docker compose up -d --build --wait

if docker compose run --rm --no-deps -T app store create "$STORE"; then
    echo "Publishable key for $STORE (shown once):"
    docker compose run --rm --no-deps -T app keys create "$STORE" --kind publishable
fi
docker compose ps
