#!/bin/sh
# First start: makes each secret that does not exist yet. Never replaces one.
set -eu
umask 022

for name in db_password token_secret; do
    if [ ! -s "/run/shop/$name" ]; then
        head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "/run/shop/$name.new"
        mv "/run/shop/$name.new" "/run/shop/$name"
        echo "made $name"
    fi
done
