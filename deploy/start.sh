#!/bin/sh
# Builds what is missing, starts everything and waits until it is healthy. Refuses to
# run while the server is up: that is upgrade.sh.
# On the first start it also makes the store and prints one publishable key.
set -eu
cd "$(dirname "$0")"
demo=
if [ "${1:-}" = --demo ]; then demo=yes; shift; fi
STORE="${1:-demo}"
. ./mail.sh

# `up --build` stops the running server before it migrates, so an update goes through upgrade.sh.
if [ -n "$(docker compose ps -q --status running app)" ]; then
    echo "already running; to update it use deploy/upgrade.sh" >&2
    exit 1
fi
# A demo may move its test shop's time on; kept in .env, so that upgrade.sh keeps it.
if [ -n "$demo" ] && ! docker compose config --environment | grep -q '^TEST_CLOCK_ENABLED='; then
    (umask 077; printf '\nTEST_CLOCK_ENABLED=true\n' >>.env)
fi
stack=ok
docker compose up -d --build --wait || stack=failed
app=$(docker compose ps -aq app)
# `up --wait` gives up at the first service that fails, maybe before the server has had its time.
if [ -z "$app" ] || [ "$(settled "$app")" != healthy ]; then
    echo "not started: the server is not healthy; see: docker compose ps and docker compose logs app" >&2
    report_unhealthy
    exit 1
fi

created=
if made=$(docker compose run --rm --no-deps -T app store create "$STORE" 2>&1); then
    created=yes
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
# The demo overwrites what has its names, so it goes only into a store made just now.
if [ -n "$demo" ]; then
    if [ -n "$created" ]; then
        ./demo.sh "$STORE"
    else
        echo "the store $STORE already exists: no demo was loaded"
    fi
fi
if [ "$stack" = failed ]; then
    echo "started: the server is serving, but another service is not healthy (docker compose ps)" >&2
    report_unhealthy
    exit 3
fi
