#!/bin/sh
# Builds the server, asks it for its OpenAPI document and writes the SDK from it.
# `--check` changes nothing and fails when a generated file is out of date (the push hook).
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
blood build shop.main -o "$out/bloodshop" >"$out/build.log" 2>&1 || { cat "$out/build.log" >&2; exit 1; }
"$out/bloodshop" openapi >"$out/openapi.json"
node tools/sdk.mjs "$out/openapi.json" "$@"
