#!/bin/sh
# Fills a store on the running server with invented products and prints the address of a demo
# page showing them.
#   deploy/demo.sh [store handle]
# The store is meant to be empty: products with the same handles are overwritten.
set -eu
cd "$(dirname "$0")"
STORE="${1:-demo}"
. ./mail.sh

cli() { docker compose run --rm --no-deps -T app "$@"; }
secret=$(cli keys create "$STORE" --kind secret --scopes read,write,manage | grep -o 'sk_[0-9a-f]*')
# The key is only for this import, so it is revoked however the script ends.
revoke() {
    id=$(cli keys list "$STORE" | grep -F "${secret#"${secret%????}"}" | grep -o 'key_[0-9a-z]*' | head -1)
    cli keys revoke "$STORE" "$id" >/dev/null
}
trap revoke EXIT

# The page is served only once it is here.
docker compose cp ../examples/demo/site/. caddy:/data/demo >/dev/null 2>&1
docker compose cp ../examples/demo/shop.jsonl caddy:/tmp/shop.jsonl >/dev/null 2>&1
reply=$(docker compose exec -T caddy wget -qO- --header "Authorization: Bearer $secret" \
    --header 'Content-Type: application/x-ndjson' --post-file /tmp/shop.jsonl \
    'http://app:8080/v1/admin/imports?wait=20')
echo "$reply"
site=$(docker compose config --environment | sed -n 's/^SITE_ADDRESS=//p')
port=$(docker compose config --environment | sed -n 's/^HTTPS_PORT=//p')
# The demo's look on the server's own pages, and the React checkout as its hosted one: the basket's
# checkout link opens that too. An older demo gets both by running this again. Needs curl here;
# `-k` for the local certificate.
CURL_OPTS=-k ../examples/demo/brand.sh "https://${site:-localhost}:${port:-8443}" "$secret" '"checkout_ui":"react"'
public=$(cli keys create "$STORE" --kind publishable)
# Before the address is printed: each of these starts a container, and a browser on this machine
# drops whatever it is loading when one starts or stops.
revoke
trap - EXIT
echo "Demo shop (a browser warns once about the local certificate):"
echo "https://${site:-localhost}:${port:-8443}/demo/?key=$public"
