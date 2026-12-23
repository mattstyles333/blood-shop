#!/bin/sh
# Makes a demo store on a running, migrated shop: a market, one product in two sizes with prices
# and stock, and the code SPRING10. Prints the publishable key for `index.html`.
#   DATABASE_URL=… examples/cart/seed.sh ./bloodshop http://127.0.0.1:8080 [handle]
# The server needs the same DATABASE_URL, and its TOKEN_SECRET.
set -eu
bin=$1
shop=$2
store=${3:-demo}
"$bin" store create "$store" >&2
key_of() { grep -o "$1_[A-Za-z0-9_-]*" | head -1; }
secret=$("$bin" keys create "$store" --kind secret --scopes read,write,manage | key_of sk)
public=$("$bin" keys create "$store" --kind publishable | key_of pk)
put() {
    curl -sS --fail-with-body -X "$1" "$shop/v1/admin/$2" -H "Authorization: Bearer $secret" \
        -H 'Content-Type: application/json' -d "$3" >/dev/null || { echo "refused: $1 $2" >&2; exit 1; }
}
put PUT markets/uk '{"name":"United Kingdom","currency":"GBP","locale":"en-GB","countries":["GB"],"tax_inclusive":true,"is_default":true}'
put PUT products/tee '{"title":"Plain tee","status":"active","options":[{"code":"size","label":"Size","values":[{"code":"m","label":"M"},{"code":"l","label":"L"}]}],"variants":[{"sku":"TEE-M","title":"M","options":{"size":"m"},"status":"active"},{"sku":"TEE-L","title":"L","options":{"size":"l"},"status":"active"}]}'
put PUT price_lists/retail '{"name":"Retail","market":"uk","status":"active","prices":[{"sku":"TEE-M","amount":1800},{"sku":"TEE-L","amount":1800}]}'
put PUT locations/main '{"name":"Main"}'
put POST stock '{"sku":"TEE-M","location":"main","on_hand":50,"reason":"demo"}'
put POST stock '{"sku":"TEE-L","location":"main","on_hand":50,"reason":"demo"}'
put PUT discounts/spring '{"title":"10% off","kind":"percent","value":1000,"status":"active","codes":["SPRING10"]}'
echo "$public"
