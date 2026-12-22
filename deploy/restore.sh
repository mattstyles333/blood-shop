#!/bin/sh
# Replaces the database with a dump. Takes a dump in the backup volume (`restore.sh shop-….dump`)
# or a file on this machine. The server is stopped while it runs.
set -eu
[ $# -eq 1 ] || { echo "usage: restore.sh <dump>" >&2; exit 2; }
if [ -f "$1" ]; then
    file=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
fi
cd "$(dirname "$0")"

docker compose stop app
docker compose up -d --wait db
if [ -n "${file:-}" ]; then
    docker compose cp "$file" backup:/backups/restore.tmp
    name=restore.tmp
else
    name=$1
fi
# Into an empty database, in one transaction: a bad dump leaves it empty and says why.
docker compose run --rm --no-deps -T --entrypoint sh backup -c '
    set -e
    export PGPASSWORD=$(cat /run/shop/db_password)
    pg_restore --list "/backups/$1" >/dev/null
    dropdb -h db -U shop --force shop
    createdb -h db -U shop shop
    pg_restore -h db -U shop -d shop --single-transaction --exit-on-error "/backups/$1"
    rm -f /backups/restore.tmp
' sh "$name"
docker compose up -d --wait
