#!/bin/sh
# Writes `@bloodshop/sdk` and `@bloodshop/checkout` as two tarballs a site outside this repository
# installs: compiled ES modules, type declarations, the stylesheet, licence and README.
# Nothing is published.  tools/packages.sh [DIR]   (default target/packages)
set -eu
case ${1:-} in -*) echo "usage: tools/packages.sh [DIR]" >&2; exit 2 ;; esac
start=$PWD
cd "$(dirname "$0")/.."
repo=$PWD
out=${1:-$repo/target/packages}
case $out in /*) ;; *) out=$start/$out ;; esac
pkg=packages/checkout
[ -x "$pkg/node_modules/.bin/esbuild" ] || npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund >&2
tsc=$repo/$pkg/node_modules/.bin/tsc
mkdir -p "$out" "$pkg/dist"
# Inside the checkout package, where the compiler finds React's types.
stage=$(mktemp -d "$repo/$pkg/dist/pack.XXXXXX")
trap 'rm -rf "$stage"' EXIT

"$tsc" -p sdk/tsconfig.json --outDir "$stage/sdk/dist"
cp sdk/src/cart/host.js "$stage/sdk/dist/cart/"
cp sdk/README.md LICENSE "$stage/sdk/"

"$tsc" -p "$pkg/tsconfig.package.json" --outDir "$stage/built"
"$pkg/node_modules/.bin/esbuild" "$pkg/src/ui/ui.css" --bundle --minify --log-level=warning --outfile="$stage/checkout/dist/ui.css"
cp "$pkg/README.md" LICENSE "$stage/checkout/"
node tools/packages.mjs "$stage"

for name in sdk checkout; do
    (cd "$stage/$name" && npm pack --ignore-scripts --silent --pack-destination "$out" >/dev/null)
    file=$out/bloodshop-$name-$(node -p 'require(process.argv[1]).version' "$stage/$name/package.json").tgz
    echo "$file: $(wc -c <"$file") bytes"
done
