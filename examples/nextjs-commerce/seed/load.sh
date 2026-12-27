#!/bin/sh
# Loads the demo shop: uploads pictures/*.jpg, then imports shop.jsonl with each `{{name}}` there
# replaced by the address of that picture. A second run changes nothing: the same file is the same
# picture, and a line the store already holds is left alone.
#
#   examples/nextjs-commerce/seed/load.sh <server address> <secret key>
#
# STOREFRONT_URL, when set, becomes the storefront's address (without it, the one it has stays).
#
# The pictures are uploaded, not served by the storefront, so that the file holds no storefront
# address and the server knows their sizes and makes the smaller widths itself. Needs sh, curl and
# sed, and no internet. CURL_OPTS=-k for a local certificate.
set -eu
[ $# -eq 2 ] || { echo "usage: $0 <server address> <secret key>" >&2; exit 2; }
api=${1%/}
key=$2
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# --retry also covers the 503 of a server that is reading another picture.
call() {
    # shellcheck disable=SC2086
    curl -sS --fail-with-body --retry 5 ${CURL_OPTS:-} -H "Authorization: Bearer $key" "$@"
}
member() {
    sed -n "s/.*\"$1\":\"\{0,1\}\([^\",}]*\).*/\1/p"
}

for file in pictures/*.jpg; do
    name=${file#pictures/}
    name=${name%.jpg}
    reply=$(call -H 'Content-Type: image/jpeg' --data-binary "@$file" \
        "$api/v1/admin/assets?name=$name.jpg") || { echo "$file: $reply" >&2; exit 1; }
    # `url` stands before the sizes' own urls: take the first.
    url=${reply#*\"url\":\"}
    url=${url%%\"*}
    case $url in
        http*) ;;
        *) echo "$file: no address in the reply" >&2; exit 1 ;;
    esac
    echo "s|{{$name}}|$url|g" >>"$work/urls.sed"
done
# Where the storefront is served, for links in mails and after payment.
# A line without `urls` would clear them: without STOREFRONT_URL, send back the ones it has
# (none before the first run, when this asks for a storefront that is not there yet).
if [ -n "${STOREFRONT_URL:-}" ]; then
    urls="\"${STOREFRONT_URL%/}\""
else
    urls=$(call "$api/v1/admin/storefronts/main" 2>/dev/null | sed -n 's/.*"urls":\[\([^]]*\)\].*/\1/p') || urls=
fi
[ -z "$urls" ] || echo "s|\"kind\":\"both\",|&\"urls\":[$urls],|" >>"$work/urls.sed"
sed -f "$work/urls.sed" shop.jsonl >"$work/shop.jsonl"

reply=$(call -H 'Content-Type: application/x-ndjson' --data-binary "@$work/shop.jsonl" \
    "$api/v1/admin/imports?wait=20") || { echo "$reply" >&2; exit 1; }
id=$(echo "$reply" | member id)
tries=0
until [ "$(echo "$reply" | member status)" = done ]; do
    tries=$((tries + 1))
    if [ "$(echo "$reply" | member status)" = cancelled ] || [ "$tries" -gt 300 ]; then
        echo "import $id did not finish: $reply" >&2
        exit 1
    fi
    sleep 1
    reply=$(call "$api/v1/admin/imports/$id")
done
echo "import $id: $(echo "$reply" | member written) written, $(echo "$reply" | member unchanged) unchanged, $(echo "$reply" | member failed) failed, $(echo "$reply" | member warned) warned"
if [ "$(echo "$reply" | member failed)" != 0 ]; then
    call "$api/v1/admin/imports/$id/results?status=failed&limit=20" >&2
    echo >&2
    exit 1
fi
