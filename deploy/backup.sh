#!/bin/sh
# One dump a day into /backups (shop-*.dump). `backup.sh now` makes a manual-*.dump and exits.
# The newest 14 of each kind are kept, so manual ones never push daily ones out.
set -eu
# A dump holds customer data.
umask 077
PGPASSWORD=$(cat /run/shop/db_password)
export PGPASSWORD

dump() {
    name="$1-$(date -u +%Y%m%dT%H%M%SZ).dump"
    # A dump gets its final name only when it is whole.
    pg_dump -h db -U shop -d shop -Fc -f "/backups/$name.part" || { rm -f "/backups/$name.part"; return 1; }
    mv "/backups/$name.part" "/backups/$name"
    echo "wrote $name"
    ls -1 /backups/"$1"-*.dump | sort -r | tail -n +15 | xargs -r rm -f
}

if [ "${1:-}" = now ]; then
    dump manual
    exit
fi

trap 'exit 0' TERM INT
while true; do
    if [ -z "$(find /backups -name 'shop-*.dump' -mmin -1440)" ]; then
        dump shop || echo "backup failed; trying again in 10 minutes" >&2
    fi
    sleep 600 &
    wait $!
done
