#!/bin/sh
# Builds what the server serves of `packages/checkout`: `checkout-ui.js` (the script tag, which
# only names the elements) and `checkout-app.js` (React, the pages and their styles; served as
# `/checkout-ui/<hash>.js`), each with a brotli and a gzip copy.  tools/checkout-element.sh DIR
set -eu
cd "$(dirname "$0")/.."
out=$1
pkg=packages/checkout
[ -x "$pkg/node_modules/.bin/esbuild" ] || npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund >&2
mkdir -p "$out"
esbuild=$pkg/node_modules/.bin/esbuild
pack() {
    node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$out/$1" >"$out/$1.br"
    gzip -9 -n -c "$out/$1" >"$out/$1.gz"
    echo "$1: $(wc -c <"$out/$1") bytes, $(wc -c <"$out/$1.br") brotli, $(wc -c <"$out/$1.gz") gzip"
}
build() { # name, entry, further arguments
    name=$1
    entry=$2
    shift 2
    "$esbuild" "$pkg/src/element/$entry" --bundle --format=esm --minify --target=es2022 --jsx=automatic \
        --define:process.env.NODE_ENV='"production"' --legal-comments=none --log-level=warning --outfile="$out/$name" "$@"
    pack "$name"
}
# One stylesheet out of the imports of `ui.css`; as text, esbuild would take that file as it stands.
styles=$(mktemp -d)
trap 'rm -rf "$styles"' EXIT
"$esbuild" "$pkg/src/ui/ui.css" --bundle --minify --log-level=warning --outfile="$styles/bundled.css"
build checkout-app.js app.tsx --loader:.css=text "--alias:checkout-styles=$styles/bundled.css"
hash=$(sha256sum "$out/checkout-app.js" | cut -d' ' -f1)
build checkout-ui.js loader.ts --external:./app.tsx --define:CHUNK="\"/checkout-ui/$hash.js\""
