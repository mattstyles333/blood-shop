#!/bin/sh
# Builds what is missing, starts everything and waits until it is healthy. Safe to run again.
# On the first start it also makes the store and prints one publishable key.
set -eu
cd "$(dirname "$0")"
STORE="${1:-demo}"

docker compose up -d --build --wait

if docker compose run --rm --no-deps -T app store create "$STORE"; then
    echo "Publishable key for $STORE (shown once):"
    docker compose run --rm --no-deps -T app keys create "$STORE" --kind publishable
fi
docker compose ps
