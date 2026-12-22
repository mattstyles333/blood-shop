#!/bin/sh
# Builds the checked-out code, migrates while the running server keeps serving, then swaps the
# server. When the build or a migration fails, nothing that runs is touched.
set -eu
cd "$(dirname "$0")"
running=$(docker compose ps -q app)
[ -n "$running" ] || { echo "nothing is running; use start.sh" >&2; exit 1; }
image=$(docker inspect -f '{{.Config.Image}}' "$running")
previous="${image%:*}:previous"

running_id=$(docker inspect -f '{{.Image}}' "$running")
health=$(docker inspect -f '{{.State.Health.Status}}' "$running")

docker compose exec -T backup sh /backup.sh now
docker compose build migrate
# `previous` is the last healthy version that differs from the one just built, so running this
# again, or after a version that came up broken, keeps the way back.
if [ "$health" = healthy ] && [ "$(docker image inspect -f '{{.Id}}' "$image")" != "$running_id" ]; then
    docker tag "$running_id" "$previous"
fi
if ! docker compose run --rm --no-deps -T migrate; then
    # Put the name back, so that a later `up` starts the version that is running.
    docker tag "$running_id" "$image"
    echo "upgrade stopped: the migration failed; the old server is still running" >&2
    exit 1
fi
docker compose up -d --wait
# Compose does not notice that a mounted file changed; these read theirs when they start.
docker compose up -d --wait --no-deps --force-recreate caddy egress backup
