#!/bin/sh
# `kit.Ctx.token_secret()` hands out TOKEN_SECRET: a domain asks `kit.holder_token` or `kit.holds`.
set -e
cd "$(dirname "$0")/.."
# grep: 0 found, 1 none, 2 it failed.
status=0
all=$(grep -rnE 'token_secret[[:space:]]*\(' src --include='*.blood') || status=$?
[ "$status" -le 1 ] || exit "$status"
found=$(printf '%s\n' "$all" | grep -v '^src/kit/') || status=$?
[ -z "$found" ] && exit 0
printf 'Only src/kit may call kit.Ctx.token_secret():\n%s\n' "$found" >&2
exit 1
