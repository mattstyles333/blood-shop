#!/bin/sh
# Builds `cart.wasm`, `configure.wasm`, `drawer.wasm` (the drop-in cart) and `form.wasm`
# (`<shop-configurator>`) into a folder, with a brotli and a gzip copy of each,
# and fails when a brotli copy is over its budget.
#   BLOOD=blood BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine-build.sh DIR
# Needs Clang and LLD 23 for wasm32, brotli (or node) and gzip. Without the two variables it takes
# ~/.local/opt/llvm-23, then clang-23 and wasm-ld-23.
set -eu
cd "$(dirname "$0")/.."
out=$1
llvm="$HOME/.local/opt/llvm-23/bin"
if [ -z "${BLOOD_CC:-}" ]; then
    if [ -x "$llvm/clang" ]; then BLOOD_CC="$llvm/clang" BLOOD_WASM_LD="$llvm/wasm-ld"; else BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23; fi
    export BLOOD_CC BLOOD_WASM_LD
fi
# Compressed bytes each file may take (contract section 17).
over=0
for entry in cart:browser.cart_file.bs_totals:70000 configure:browser.configure_file.bs_configure:132000 \
    drawer:browser.app_file.bk_app:224000 form:lens.bk_app:130000; do
    name=${entry%%:*}
    budget=${entry##*:}
    entry=${entry#*:}
    wasm="$out/$name.wasm"
    "${BLOOD:-blood}" build "${entry%:*}" --emit cdylib --target wasm32-unknown-unknown --opt z -o "$wasm"
    if command -v brotli >/dev/null 2>&1; then
        brotli -q 11 -c "$wasm" >"$wasm.br"
    else
        node -e 'const z=require("zlib"),f=require("fs");process.stdout.write(z.brotliCompressSync(f.readFileSync(process.argv[1]),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}))' "$wasm" >"$wasm.br"
    fi
    gzip -9 -n -c "$wasm" >"$wasm.gz"
    br=$(wc -c <"$wasm.br")
    echo "engine $name: $(wc -c <"$wasm") bytes, $br brotli of $budget, $(wc -c <"$wasm.gz") gzip"
    if [ "$br" -gt "$budget" ]; then
        echo "engine $name is over its budget by $((br - budget)) bytes" >&2
        over=1
    fi
done
exit "$over"
