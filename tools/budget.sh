#!/bin/sh
# Fails a push that makes either engine file larger than its budget.
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tools/engine-build.sh "$work" >"$work/log" 2>&1 || { cat "$work/log" >&2; exit 1; }
grep '^engine ' "$work/log"
