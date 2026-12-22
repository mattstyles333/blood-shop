#!/bin/sh
# Builds the checked-out code, migrates while the running server keeps serving, then swaps the
# server. When the build or a migration fails, nothing that runs is touched.
set -eu
cd "$(dirname "$0")"
running=$(docker compose ps -q app)
[ -n "$running" ] || { echo "nothing is running; use start.sh" >&2; exit 1; }
image=$(docker inspect -f '{{.Config.Image}}' "$running")
previous="${image%:*}:previous"

docker compose exec -T backup sh /backup.sh now
docker tag "$(docker inspect -f '{{.Image}}' "$running")" "$previous"
docker compose build migrate
if ! docker compose run --rm --no-deps -T migrate; then
    # Put the name back, so that a later `up` starts the version that is running.
    docker tag "$previous" "$image"
    echo "upgrade stopped: the migration failed; the old server is still running" >&2
    exit 1
fi
docker compose up -d --wait
