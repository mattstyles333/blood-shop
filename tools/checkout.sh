#!/bin/sh
# Builds `packages/checkout` (core and react, React left out) into a folder and says the
# compressed sizes; fails over 60 KB of brotli, the limit for the checkout's own code (contract
# section 33).  tools/checkout.sh [DIR]
set -eu
cd "$(dirname "$0")/.."
out=${1:-packages/checkout/dist}
pkg=packages/checkout
[ -x "$pkg/node_modules/.bin/esbuild" ] || npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund >&2
"$pkg/node_modules/.bin/tsc" -p "$pkg"
mkdir -p "$out"
for name in core react; do
    "$pkg/node_modules/.bin/esbuild" "$pkg/src/$name/index.ts" --bundle --format=esm --minify --target=es2022 \
        --external:react --log-level=warning --outfile="$out/$name.js"
    br=$(node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(String(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}).length))' "$out/$name.js")
    echo "checkout $name.js: $(wc -c <"$out/$name.js") bytes, $br brotli, $(gzip -9 -n -c "$out/$name.js" | wc -c) gzip"
    [ "$br" -le 61440 ]
done
