#!/bin/sh
# `engine` and `cart` take no service: no clock, file, socket or anything else from their caller.
# `caps: []` already refuses them one wired inside; this refuses `needs` outside tests.
set -e
cd "$(dirname "$0")/.."
# grep: 0 found, 1 none, 2 it failed.
status=0
found=$(grep -rnE '^[^/]*\bneeds[[:space:]]*\{' packages --include='*.blood' --exclude='*_tests.blood') || status=$?
[ "$status" -eq 1 ] && exit 0
[ "$status" -eq 0 ] && printf 'No `needs` in packages/:\n%s\n' "$found" >&2
exit 1
