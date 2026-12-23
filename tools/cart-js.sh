#!/bin/sh
# Builds `cart.js` and `configure.js`, the drop-in scripts, into a folder with a brotli and a
# gzip copy each, and fails when a brotli copy is too big: 14 KB for the cart (contract section
# 17), 20 KB for the configurator.  tools/cart-js.sh DIR
# `ESBUILD` names another esbuild than the SDK's own; the image uses Debian's.
set -eu
cd "$(dirname "$0")/.."
out=$1
if [ -z "${ESBUILD:-}" ]; then
    ESBUILD=sdk/node_modules/.bin/esbuild
    [ -x "$ESBUILD" ] || npm ci --prefix sdk --ignore-scripts --no-audit --no-fund >&2
fi
mkdir -p "$out"
build() { # name, entry, limit in bytes
    "$ESBUILD" "$2" --bundle --format=esm --minify --target=es2020 --log-level=warning --outfile="$out/$1"
    if command -v brotli >/dev/null 2>&1; then
        brotli -q 11 -f -c "$out/$1" >"$out/$1.br"
    else
        node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$out/$1" >"$out/$1.br"
    fi
    gzip -9 -n -c "$out/$1" >"$out/$1.gz"
    br=$(wc -c <"$out/$1.br")
    echo "$1: $(wc -c <"$out/$1") bytes, $br brotli of $3"
    [ "$br" -le "$3" ]
}
build cart.js sdk/src/cart/script.ts 14336
build configure.js sdk/src/configure/script.ts 20480
# Wallets: `pay.js` and one file per provider, each loaded on its own and no part of `cart.js`.
# Only Stripe's has a limit of its own.
for entry in mount:pay test:pay-test revolut:pay-revolut stripe:pay-stripe; do
    source=sdk/src/pay/${entry%:*}.ts
    name=${entry#*:}.js
    case $name in pay-stripe.js) limit=3000 ;; *) limit=1000000 ;; esac
    [ -f "$source" ] || { : >"$out/$name"; : >"$out/$name.br"; : >"$out/$name.gz"; continue; }
    build "$name" "$source" "$limit"
done
