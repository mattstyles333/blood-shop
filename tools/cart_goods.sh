#!/bin/sh
# `src/cart/goods.blood` is the only way from the cart to the catalogue, configurators, prices and
# stock (contract section 17).
set -e
cd "$(dirname "$0")/.."
# grep: 0 found, 1 none, 2 it failed.
status=0
found=$(grep -rnE '^[^/]*(^|[^A-Za-z0-9_."])(catalog|configurator|price|stock)\.[A-Za-z_]' src/cart --include='*.blood' --exclude=goods.blood) || status=$?
[ "$status" -eq 1 ] && exit 0
[ "$status" -eq 0 ] && printf 'Only src/cart/goods.blood may use catalog, configurator, price or stock:\n%s\n' "$found" >&2
exit 1
