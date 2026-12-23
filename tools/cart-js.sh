#!/bin/sh
# Builds `cart.js`, the drop-in cart's script, into a folder and fails when its brotli copy is over
# 14 KB (contract section 17).  tools/cart-js.sh DIR
set -eu
cd "$(dirname "$0")/.."
out=$1
[ -x sdk/node_modules/.bin/esbuild ] || npm ci --prefix sdk --ignore-scripts --no-audit --no-fund >&2
sdk/node_modules/.bin/esbuild sdk/src/cart/script.ts --bundle --format=esm --minify --target=es2020 --log-level=warning --outfile="$out/cart.js"
br=$(node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(String(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}).length))' "$out/cart.js")
echo "cart.js: $(wc -c <"$out/cart.js") bytes, $br brotli of 14336"
[ "$br" -le 14336 ]
