#!/bin/sh
# Builds the server, asks it for its OpenAPI document and writes the SDK from it, then type-checks
# the SDK: installing it runs `tsc`, so a type error breaks the install.
# `--check` changes nothing and fails when a generated file is out of date (the push hook).
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
blood build shop.main -o "$out/bloodshop" >"$out/build.log" 2>&1 || { cat "$out/build.log" >&2; exit 1; }
"$out/bloodshop" openapi >"$out/openapi.json"
blood run tools.sdk.main -- "$out/openapi.json" "$@"
[ -x sdk/node_modules/.bin/tsc ] || npm ci --prefix sdk --ignore-scripts --no-audit --no-fund >&2
sdk/node_modules/.bin/tsc -p sdk/tsconfig.json --noEmit
