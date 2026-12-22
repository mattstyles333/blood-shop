#!/bin/sh
# Builds the browser's engine and writes it into src/app/engine_file.blood.
#   BLOOD=blood BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine.sh [out.wasm]
# Needs Clang and LLD 23 for wasm32, brotli (or node), gzip and base64.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
wasm=${1:-$work/engine.wasm}
"${BLOOD:-blood}" build browser.bs_totals --emit cdylib --target wasm32-unknown-unknown --opt z -o "$wasm"
if command -v brotli >/dev/null 2>&1; then
    brotli -q 11 -c "$wasm" >"$work/br"
else
    node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$wasm" >"$work/br"
fi
gzip -9 -n -c "$wasm" >"$work/gz"
hash=$(sha256sum "$wasm" | cut -d' ' -f1)
{
    sed -n '1,/^namespace app$/p' src/app/engine_file.blood
    printf '\n/// SHA-256 of the `.wasm` file, hex.\npub const ENGINE_HASH: str = "%s"\n' "$hash"
    printf '/// The file compressed with brotli, then gzip, in base64.\n'
    printf 'pub const ENGINE_BR: str = "%s"\n' "$(base64 -w0 "$work/br")"
    printf 'pub const ENGINE_GZ: str = "%s"\n' "$(base64 -w0 "$work/gz")"
} >"$work/file"
cp "$work/file" src/app/engine_file.blood
echo "engine $hash: $(wc -c <"$wasm") bytes, $(wc -c <"$work/br") brotli, $(wc -c <"$work/gz") gzip"
