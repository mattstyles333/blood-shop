#!/bin/sh
# Makes a store with one product on a running, migrated server, and prints `index.html` with that
# server's address and the store's publishable key in it.
#   DATABASE_URL=… examples/other-shop/seed.sh ./bloodshop SERVER_URL PAGE_URL [handle]
# For example: … seed.sh ./bloodshop http://127.0.0.1:8080 http://127.0.0.1:8000 mugs > /tmp/shop/index.html
# The server needs the same DATABASE_URL, its TOKEN_SECRET and PUBLIC_URL=SERVER_URL.
set -eu
bin=$1
shop=$2
page=$3
store=${4:-mugs}
"$bin" store create "$store" >&2
key_of() { grep -o "$1_[A-Za-z0-9_-]*" | head -1; }
secret=$("$bin" keys create "$store" --kind secret --scopes read,write,manage | key_of sk)
public=$("$bin" keys create "$store" --kind publishable | key_of pk)
put() {
    answer=$(curl -sS --fail-with-body -X "$1" "$shop/v1/admin/$2" -H "Authorization: Bearer $secret" \
        -H 'Content-Type: application/json' -d "$3") || { echo "refused: $1 $2 $answer" >&2; exit 1; }
}
put PUT markets/uk '{"name":"United Kingdom","currency":"GBP","locale":"en-GB","countries":["GB"],"tax_inclusive":true,"is_default":true}'
# Where the shop's own pages are: "Back to the shop" and the mails lead there.
put PUT storefronts/main "{\"name\":\"Another shop\",\"kind\":\"retail\",\"status\":\"active\",\"markets\":[\"uk\"],\"default_market\":\"uk\",\"sign_up\":\"open\",\"urls\":[\"$page\"]}"
put PUT products/mug '{"title":"Enamel mug","status":"active","variants":[{"sku":"MUG-1","title":"One size","options":{},"status":"active"}]}'
put PUT price_lists/retail '{"name":"Retail","market":"uk","status":"active","prices":[{"sku":"MUG-1","amount":1200}]}'
put PUT locations/main '{"name":"Main"}'
put POST stock '{"sku":"MUG-1","location":"main","on_hand":50,"reason":"demo"}'
put PUT shipping_zones/uk '{"countries":["GB"],"position":0,"rates":[{"code":"post","name":"Post","currency":"GBP","amount":395,"min_days":2,"max_days":3,"position":0}]}'
sed "s#http://127.0.0.1:8080#$shop#; s#pk_REPLACE#$public#" "$(dirname "$0")/index.html"
