#!/bin/sh
# Replaces the database with a dump. Takes a dump in the backup volume (`restore.sh shop-….dump`)
# or a file on this machine. The server is stopped while it runs, and
# stays stopped with the old database untouched when the dump cannot be read.
set -eu
[ $# -eq 1 ] || { echo "usage: restore.sh <dump>" >&2; exit 2; }
if [ -f "$1" ]; then
    file=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
fi
cd "$(dirname "$0")"

docker compose up -d --wait db
if [ -n "${file:-}" ]; then
    # `cp` needs the container to exist; on a new machine it does not yet.
    docker compose up --no-start --no-deps backup
    docker compose cp "$file" backup:/backups/restore.tmp
    name=restore.tmp
else
    name=$1
fi
docker compose stop app
# Into a new, empty database, which takes the old one's place only when the whole dump is in it.
docker compose run --rm --no-deps -T --entrypoint sh backup -c '
    set -e
    export PGPASSWORD=$(cat /run/shop/db_password)
    dropdb -h db -U shop --if-exists --force shop_restore
    createdb -h db -U shop shop_restore
    pg_restore -h db -U shop -d shop_restore --single-transaction --exit-on-error "/backups/$1"
    dropdb -h db -U shop --if-exists --force shop
    psql -h db -U shop -d postgres -qc "alter database shop_restore rename to shop"
    rm -f /backups/restore.tmp
' sh "$name"
docker compose up -d --wait
