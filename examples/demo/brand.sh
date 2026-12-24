#!/bin/sh
# Gives a store the demo's look on the pages the server draws (basket, lens form, checkout, order):
# uploads the two fonts in site/fonts and puts brand.json into the store's settings.
#   examples/demo/brand.sh <server address> <secret key> ['"more":"settings members"']
# Settings are replaced whole, so whatever else the store needs goes in the third argument.
# CURL_OPTS=-k for a local certificate.
set -eu
cd "$(dirname "$0")"
api=$1
upload() {
    # shellcheck disable=SC2086
    curl -fsS ${CURL_OPTS:-} -H "Authorization: Bearer $key" -H 'Content-Type: font/woff2' \
        --data-binary "@site/fonts/$1" "$api/v1/admin/assets" | grep -o '"url":"[^"]*"' | cut -d'"' -f4
}
key=$2
body=$(upload instrument-sans.woff2)
head=$(upload fraunces.woff2)
[ -n "$body" ] && [ -n "$head" ]
settings=$(sed "s|@BODY@|$body|; s|@HEAD@|$head|" brand.json)
[ -z "${3:-}" ] || settings="${settings%\}},$3}"
# shellcheck disable=SC2086
curl -fsS ${CURL_OPTS:-} -o /dev/null -X PUT -H "Authorization: Bearer $key" \
    -H 'Content-Type: application/json' -d "$settings" "$api/v1/admin/settings"
