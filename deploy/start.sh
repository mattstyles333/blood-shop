#!/bin/sh
# Builds what is missing, starts everything and waits until it is healthy. Refuses to
# run while the server is up: that is upgrade.sh.
# On the first start it also makes the store and prints one publishable key.
set -eu
cd "$(dirname "$0")"
STORE="${1:-demo}"
. ./mail.sh

# `up --build` stops the running server before it migrates, so an update goes through upgrade.sh.
if [ -n "$(docker compose ps -q --status running app)" ]; then
    echo "already running; to update it use deploy/upgrade.sh" >&2
    exit 1
fi
stack=ok
docker compose up -d --build --wait || stack=failed
app=$(docker compose ps -aq app)
if [ -z "$app" ] || [ "$(docker inspect -f '{{.State.Health.Status}}' "$app")" != healthy ]; then
    echo "not started: the server is not healthy; see: docker compose ps and docker compose logs app" >&2
    report_unhealthy
    exit 1
fi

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
if [ "$stack" = failed ]; then
    echo "started: the server is serving, but another service is not healthy (docker compose ps)" >&2
    report_unhealthy
    exit 3
fi
