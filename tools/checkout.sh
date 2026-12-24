#!/bin/sh
# Builds `packages/checkout` (core, react and ui, React left out) into a folder and says the
# compressed sizes; fails over 60 KB of brotli, the limit for the checkout's own code (contract
# section 33).  tools/checkout.sh [DIR]
set -eu
cd "$(dirname "$0")/.."
out=${1:-packages/checkout/dist}
pkg=packages/checkout
[ -x "$pkg/node_modules/.bin/esbuild" ] || npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund >&2
"$pkg/node_modules/.bin/tsc" -p "$pkg"
mkdir -p "$out"
for name in core react ui; do
    "$pkg/node_modules/.bin/esbuild" "$pkg/src/$name/index.ts" --bundle --format=esm --minify --target=es2022 \
        --external:react --external:react/jsx-runtime --jsx=automatic --log-level=warning --outfile="$out/$name.js"
    br=$(node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(String(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}).length))' "$out/$name.js")
    echo "checkout $name.js: $(wc -c <"$out/$name.js") bytes, $br brotli, $(gzip -9 -n -c "$out/$name.js" | wc -c) gzip"
done
# The page as a site gets it: ui with core and react inside, and the stylesheet.
"$pkg/node_modules/.bin/esbuild" "$pkg/src/ui/index.ts" --bundle --format=esm --minify --target=es2022 --jsx=automatic \
    --external:react --external:react/jsx-runtime --log-level=warning --outfile="$out/all.js"
cat "$pkg/src/ui/checkout.css" "$pkg/src/ui/drawer/drawer.css" |
    "$pkg/node_modules/.bin/esbuild" --loader=css --minify --log-level=warning >"$out/checkout.css"
size() { node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(String(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}).length))' "$1"; }
for file in "all.js 61440" "checkout.css 10240"; do
    set -- $file
    br=$(size "$out/$1")
    echo "checkout page $1: $(wc -c <"$out/$1") bytes, $br brotli (limit $2)"
    [ "$br" -le "$2" ]
done
