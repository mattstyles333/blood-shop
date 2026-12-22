#!/bin/sh
# `kit.Ctx.token_secret()` hands out TOKEN_SECRET: a domain asks `kit.holder_token` or `kit.holds`.
cd "$(dirname "$0")/.."
found=$(grep -rnE 'token_secret[[:space:]]*\(' src --include='*.blood' | grep -v '^src/kit/')
[ -z "$found" ] && exit 0
printf 'Only src/kit may call kit.Ctx.token_secret():\n%s\n' "$found" >&2
exit 1
