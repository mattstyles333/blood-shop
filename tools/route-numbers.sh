#!/bin/sh
# The routes outside the API are numbered by hand in src/app/server.blood. Two merges can take the
# same number without a conflict, and then the server does not start.
cd "$(dirname "$0")/.."
twice=$(grep -oE '(, i|== health) \+ [0-9]+u32' src/app/server.blood | grep '^, i' | sort | uniq -d)
twice="$twice$(grep -oE 'else if meta\.route_id == health \+ [0-9]+u32' src/app/server.blood | sort | uniq -d)"
[ -z "$twice" ] || { echo "used twice in src/app/server.blood: $twice" >&2; exit 1; }
