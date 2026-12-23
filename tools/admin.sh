#!/bin/sh
# Builds the admin console (packages/admin/, started by packages/web/host.js) and writes it into
# src/built/admin_file.blood, so the server carries it and serves it at /admin. Do not commit what
# it writes. Fails when the whole first load is over 450000 bytes compressed, so that it
# does not grow unseen; the aim is 256000.
#   BLOOD=blood BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/admin.sh [keep-dir]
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
llvm="$HOME/.local/opt/llvm-23/bin"
if [ -z "${BLOOD_CC:-}" ]; then
    if [ -x "$llvm/clang" ]; then BLOOD_CC="$llvm/clang" BLOOD_WASM_LD="$llvm/wasm-ld"; else BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23; fi
    export BLOOD_CC BLOOD_WASM_LD
fi
"${BLOOD:-blood}" build admin.bk_app --emit cdylib --target wasm32-unknown-unknown --opt z -o "$out/app.wasm"
# The script is the host and a few lines that start the app and do what it cannot: rewrite the
# address and reach the clipboard.
cp packages/web/host.js "$work/host.js"
hash=$(sha256sum "$out/app.wasm" | cut -d' ' -f1)
cat >"$work/main.js" <<EOF
import { start } from "./host.js";
const css = await (await fetch("/admin/app.css")).text();
const app = start({ tag: "shop-admin", prefix: "bs.admin.", wasm: "/admin/app.wasm", hash: "$hash", css });
app.on("scrub", () => history.replaceState(null, "", location.pathname + location.hash));
app.on("copy", () => navigator.clipboard.writeText(document.querySelector("shop-admin").shadowRoot.querySelector("[data-secret]").textContent));
EOF
"$ESBUILD" "$work/main.js" --bundle --format=esm --minify --target=es2022 --log-level=warning --outfile="$out/app.js"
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
    for file in index.html app.js app.css app.wasm; do
        pack "$out/$file"
        upper=$(echo "$file" | tr a-z. A-Z_)
        printf '\npub const %s_BR: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.br")"
        printf 'pub const %s_GZ: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.gz")"
    done
} >"$work/file"
cp "$work/file" src/built/admin_file.blood
load=$(cat "$out/index.html.br" "$out/app.js.br" "$out/app.css.br" "$out/app.wasm.br" | wc -c)
echo "admin: app.wasm $(wc -c <"$out/app.wasm") bytes, $(wc -c <"$out/app.wasm.br") brotli; first load $load of 450000 ($(wc -c <"$out/app.js.br") js)"
[ "$load" -le 450000 ]
