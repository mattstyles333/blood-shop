#!/bin/sh
# First start: makes each secret that does not exist yet. Never replaces one.
set -eu
umask 077

for name in db_password token_secret; do
    if [ ! -s "/run/shop/$name" ]; then
        head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "/run/shop/$name.new"
        mv "/run/shop/$name.new" "/run/shop/$name"
        echo "made $name"
    fi
done

# Readable by those who need each and nobody else: the server (group 10001) both, Postgres
# (uid 70) its password. `backup` runs as root.
chown 70:10001 /run/shop/db_password
chown 0:10001 /run/shop/token_secret
chmod 0440 /run/shop/db_password /run/shop/token_secret
