#!/bin/sh
# Builds the checked-out code, migrates while the running server keeps serving, then swaps the
# server. When the build or a migration fails, nothing that runs is touched. When the new server
# does not become healthy, the previous image is put back.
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
new_id=$(docker image inspect -f '{{.Id}}' "$image")
# `previous` is the last healthy version that differs from the one just built, so running this
# again, or after a version that came up broken, keeps the way back.
if [ "$health" = healthy ] && [ "$new_id" != "$running_id" ]; then
    docker tag "$running_id" "$previous"
fi
if ! docker compose run --rm --no-deps -T migrate; then
    # Put the name back, so that a later `up` starts the version that is running.
    docker tag "$running_id" "$image"
    echo "upgrade stopped: the migration failed; the old server is still running" >&2
    exit 1
fi
if ! docker compose up -d --wait --wait-timeout 120; then
    app=$(docker compose ps -aq app)
    state=$([ -z "$app" ] || docker inspect -f '{{.State.Health.Status}}' "$app")
    if [ "$state" = healthy ]; then
        echo "upgrade: the new server is healthy, but another service is not; see: docker compose ps" >&2
        exit 1
    fi
    echo "upgrade failed: the new server did not become healthy. Its last lines:" >&2
    docker compose logs --no-log-prefix --tail 10 app >&2 || true
    back="cd $(pwd) && docker tag $previous $image && docker compose up -d --wait"
    if [ "$new_id" = "$running_id" ] || ! docker image inspect "$previous" >/dev/null 2>&1; then
        echo "not rolled back: there is no other version to go back to. Check deploy/.env and the lines above." >&2
        exit 1
    fi
    echo "rolling back: $back" >&2
    docker tag "$previous" "$image"
    if docker compose up -d --wait --wait-timeout 120; then
        echo "rolled back: the previous version is serving again. Migrations of the new one stay applied." >&2
    else
        echo "the rollback failed too. After fixing the cause, run: $back" >&2
    fi
    exit 1
fi
# Compose does not notice that a mounted file changed; these read theirs when they start.
docker compose up -d --wait --no-deps --force-recreate caddy egress backup
