#!/bin/sh
# Writes the React checkout as four files for a site that keeps it in its own repository:
# `index.js` (the package and its client in one ES module, React left out), `checkout.css`,
# `index.d.ts` (the public types in one file) and `VERSION` (commit, its date, sizes). The same
# commit gives the same bytes.  tools/site-package.sh TARGET
set -eu
[ $# -eq 1 ] || { echo "usage: tools/site-package.sh TARGET" >&2; exit 2; }
mkdir -p "$1"
out=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."
pkg=packages/checkout
types=$pkg/dist-tools
[ -x "$pkg/node_modules/.bin/esbuild" ] || npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund >&2
[ -x "$types/node_modules/.bin/dts-bundle-generator" ] || npm ci --prefix "$types" --ignore-scripts --no-audit --no-fund >&2
"$pkg/node_modules/.bin/tsc" -p "$types"

# Made here first, where React's types are found: a build that fails leaves the site's copy as it was.
mkdir -p "$pkg/dist"
new=$(mktemp -d "$pkg/dist/site.XXXXXX")
trap 'rm -rf "$new"' EXIT
"$pkg/node_modules/.bin/esbuild" "$types/site.ts" --bundle --format=esm --minify --target=es2022 --jsx=automatic \
    --external:react --external:react/jsx-runtime --external:react-dom --legal-comments=none \
    --log-level=warning --outfile="$new/index.js"
# Minifying drops the remark that keeps the site's own bundler quiet about the server's payment files.
sed 's|import(`|import(/* @vite-ignore *//* webpackIgnore: true */`|' "$new/index.js" >"$new/said.js"
mv "$new/said.js" "$new/index.js"
grep -q '@vite-ignore' "$new/index.js" || { echo "site-package: the import of the payment files was not found" >&2; exit 1; }
"$pkg/node_modules/.bin/esbuild" "$pkg/src/ui/ui.css" --bundle --minify --log-level=warning --outfile="$new/checkout.css"
"$types/node_modules/.bin/dts-bundle-generator" --project "$types/tsconfig.json" --silent --no-banner \
    -o "$new/index.d.ts" "$types/site.ts"

commit=$(git rev-parse HEAD)
[ -z "$(git status --porcelain -- "$pkg" sdk tools/site-package.sh)" ] || commit="$commit with changes not committed"
brotli() { node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(String(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}).length))' "$1"; }
{
    echo "commit $commit"
    echo "date $(TZ=UTC git show -s --format=%cd --date=format-local:%Y-%m-%d HEAD)"
    for file in index.js checkout.css; do
        echo "$file $(wc -c <"$new/$file") bytes, $(brotli "$new/$file") brotli"
    done
    echo "index.d.ts $(wc -c <"$new/index.d.ts") bytes"
} >"$new/VERSION"
for file in index.js checkout.css index.d.ts VERSION; do cat "$new/$file" >"$out/$file"; done
cat "$out/VERSION"
