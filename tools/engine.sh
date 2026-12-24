#!/bin/sh
# Builds the browser's two wasm files, `cart.js` and `configure.js` and writes them into
# src/built/engine_file.blood.
#   BLOOD=blood BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine.sh [keep-dir]
# Needs what tools/engine-build.sh and tools/cart-js.sh need, and base64.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out=${1:-$work}
tools/engine-build.sh "$out"
tools/cart-js.sh "$out"
# The React checkout's two files need Node; an image build hands them in already built.
if [ -n "${CHECKOUT_UI_DIR:-}" ]; then cp "$CHECKOUT_UI_DIR"/checkout-* "$out/"; else tools/checkout-element.sh "$out"; fi
hash_of() { sha256sum "$1" | cut -d' ' -f1; }
{
    sed -n '1,/^namespace built$/p' src/built/engine_file.blood
    for file in drawer.wasm form.wasm cart.js configure.js pay.js pay-test.js pay-revolut.js pay-stripe.js checkout-ui.js checkout-app.js; do
        name=${file%.wasm}
        upper=$(echo "$name" | tr a-z.- A-Z__)
        printf '\npub const %s_HASH: str = "%s"\n' "$upper" "$(hash_of "$out/$file")"
        printf 'pub const %s_BR: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.br")"
        printf 'pub const %s_GZ: str = "%s"\n' "$upper" "$(base64 -w0 "$out/$file.gz")"
        printf 'pub const %s_BR_HASH: str = "%s"\n' "$upper" "$(hash_of "$out/$file.br")"
    done
} >"$work/file"
cp "$work/file" src/built/engine_file.blood
tools/admin.sh
