#!/bin/sh
# Builds the admin console (admin/) and writes it into src/built/admin_file.blood, so the server
# carries it and serves it at /admin. Do not commit what it writes.
#   tools/admin.sh [keep-dir]
# `ESBUILD` names another esbuild than the SDK's own; the image uses Debian's.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out=${1:-$work}
mkdir -p "$out"
if [ -z "${ESBUILD:-}" ]; then
    ESBUILD=sdk/node_modules/.bin/esbuild
    [ -x "$ESBUILD" ] || npm ci --prefix sdk --ignore-scripts --no-audit --no-fund >&2
fi
"$ESBUILD" admin/src/main.ts --bundle --format=esm --minify --target=es2022 --log-level=warning --outfile="$out/app.js"
cp admin/index.html admin/app.css "$out/"
pack() {
    if command -v brotli >/dev/null 2>&1; then
        brotli -q 11 -c "$1" >"$1.br"
    else
        node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$1" >"$1.br"
    fi
    gzip -9 -n -c "$1" >"$1.gz"
}
{
    sed -n '1,/^namespace built$/p' src/built/admin_file.blood
    for file in index.html app.js app.css; do
        pack "$out/$file"
        upper=$(echo "$file" | tr a-z. A-Z_)
        printf '\npub const %s_BR: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.br")"
        printf 'pub const %s_GZ: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.gz")"
    done
} >"$work/file"
cp "$work/file" src/built/admin_file.blood
echo "admin: app.js $(wc -c <"$out/app.js") bytes, $(wc -c <"$out/app.js.br") brotli"
