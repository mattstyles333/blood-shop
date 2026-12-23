#!/bin/sh
# Builds `cart.js`, the drop-in cart's script, into a folder with a brotli and a gzip copy, and
# fails when the brotli copy is over 14 KB (contract section 17).  tools/cart-js.sh DIR
# `ESBUILD` names another esbuild than the SDK's own; the image uses Debian's.
set -eu
cd "$(dirname "$0")/.."
out=$1
if [ -z "${ESBUILD:-}" ]; then
    ESBUILD=sdk/node_modules/.bin/esbuild
    [ -x "$ESBUILD" ] || npm ci --prefix sdk --ignore-scripts --no-audit --no-fund >&2
fi
mkdir -p "$out"
"$ESBUILD" sdk/src/cart/script.ts --bundle --format=esm --minify --target=es2020 --log-level=warning --outfile="$out/cart.js"
if command -v brotli >/dev/null 2>&1; then
    brotli -q 11 -c "$out/cart.js" >"$out/cart.js.br"
else
    node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$out/cart.js" >"$out/cart.js.br"
fi
gzip -9 -n -c "$out/cart.js" >"$out/cart.js.gz"
br=$(wc -c <"$out/cart.js.br")
echo "cart.js: $(wc -c <"$out/cart.js") bytes, $br brotli of 14336"
[ "$br" -le 14336 ]
