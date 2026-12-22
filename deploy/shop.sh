#!/bin/sh
# Entry point of the image: reads the secrets `init` made, then runs bloodshop.
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
    password=$(cat /run/shop/db_password)
    export DATABASE_URL="postgres://shop:$password@db:5432/shop"
fi
if [ -z "${TOKEN_SECRET:-}" ]; then
    TOKEN_SECRET=$(cat /run/shop/token_secret)
    export TOKEN_SECRET
fi
exec /app/bloodshop "$@"
