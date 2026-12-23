#!/bin/sh
# Builds the checked-out code, migrates while the running server keeps serving, then swaps the
# server. When the build or a migration fails, nothing that runs is touched. When the new server
# does not become healthy, the image it replaced is put back. Only the server's own health decides.
set -eu
cd "$(dirname "$0")"
. ./mail.sh
running=$(docker compose ps -q app)
[ -n "$running" ] || { echo "nothing is running; use start.sh" >&2; exit 1; }
image=$(docker inspect -f '{{.Config.Image}}' "$running")
previous="${image%:*}:previous"

# A container that was made but never started has no health yet.
health_of() { docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$1"; }

# A server's health once it is decided. A crash loop stays `starting`, so 3 restarts end the wait.
settled() {
    n=0
    while [ "$(health_of "$1")" = starting ] && [ "$n" -lt 120 ] &&
        [ "$(docker inspect -f '{{.RestartCount}}' "$1")" -lt 3 ]; do
        sleep 1
        n=$((n + 1))
    done
    health_of "$1"
}

# Starts everything, then says what the server runs (`app_image`), how it is (`state`), and
# whether Compose was content with the whole stack (`stack`).
start_all() {
    stack=ok
    docker compose up -d --wait --wait-timeout 120 || stack=failed
    app=$(docker compose ps -aq app)
    app_image=
    state=missing
    if [ -n "$app" ]; then
        app_image=$(docker inspect -f '{{.Image}}' "$app")
        state=$(settled "$app")
    fi
}

running_id=$(docker inspect -f '{{.Image}}' "$running")
health=$(settled "$running")

docker compose exec -T backup sh /backup.sh now
docker compose build migrate
relay=
if docker compose config --services | grep -qx relay; then
    relay=relay
    docker compose build relay
fi
# Without the switch a plain `up` would leave an earlier relay running.
[ -n "$relay" ] || docker compose --profile mail rm -sf relay >/dev/null 2>&1 || true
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
start_all
if [ -n "$app_image" ] && [ "$app_image" != "$new_id" ]; then
    docker tag "$running_id" "$image"
    echo "upgrade stopped: Compose failed before it replaced the server; the old one is still there ($state)." >&2
    echo "Fix the error above and run this again." >&2
    exit 1
fi
if [ "$state" != healthy ]; then
    echo "upgrade failed: the new server did not become healthy. Its last lines:" >&2
    docker compose logs --no-log-prefix --tail 10 app >&2 || true
    if [ "$new_id" = "$running_id" ]; then
        echo "not rolled back: the code did not change. Check deploy/.env and the lines above." >&2
        exit 1
    fi
    if ! previous_id=$(docker image inspect -f '{{.Id}}' "$previous" 2>/dev/null); then
        echo "not rolled back: there is no earlier image." >&2
        exit 1
    fi
    back="cd $(pwd) && docker tag $previous $image && docker compose up -d --wait"
    if [ "$previous_id" != "$running_id" ]; then
        built=$(docker image inspect -f '{{.Created}}' "$previous")
        echo "not rolled back: the version that was running ($running_id) was not healthy, and $previous" >&2
        echo "is an older one ($previous_id, built $built). Going back to it skips a version, and it may" >&2
        echo "not fit the database any more. If it does, run: $back" >&2
        exit 1
    fi
    echo "rolling back: $back" >&2
    docker tag "$previous" "$image"
    start_all
    if [ "$app_image" = "$previous_id" ] && [ "$state" = healthy ]; then
        echo "rolled back: the version that was running is serving again. Migrations of the new one stay applied." >&2
    else
        echo "the rollback failed too. After fixing the cause, run: $back" >&2
    fi
    exit 1
fi
# Compose does not notice that a mounted file changed; these read theirs when they start.
docker compose up -d --wait --wait-timeout 120 --no-deps --force-recreate caddy egress backup $relay || stack=failed
if [ "$stack" = failed ]; then
    echo "upgraded: the new server is serving, but another service is not healthy (docker compose ps)" >&2
    for id in $(docker compose ps -aq); do
        [ "$(health_of "$id")" = unhealthy ] || continue
        why=$(docker inspect -f '{{range .State.Health.Log}}{{println .Output}}{{end}}' "$id" | grep . | tail -n 1)
        echo "  $(docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$id"): $why" >&2
    done
    exit 1
fi
