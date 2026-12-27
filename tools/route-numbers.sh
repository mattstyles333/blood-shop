#!/bin/sh
# The routes outside the API are numbered by hand in src/app/server.blood, counted from the last
# operation. Two merges can take the same number without a conflict, and then the server does not start.
cd "$(dirname "$0")/.."
file=src/app/server.blood
start() { sed -n "s/^priv const $1: u64 = \([0-9]*\)u64.*/\1/p" $file; }
# A block of routes that begins at a constant, and how many it has.
block() { at=$(start "$1"); [ -n "$at" ] || { echo "no $1 in $file" >&2; exit 1; }; n=0; while [ $n -lt "$2" ]; do echo $((at + n)); n=$((n + 1)); done; }
known=$(grep -cE '^priv const [A-Z_]*ROUTE: u64' $file)
[ "$known" = 6 ] || { echo "$file has $known constants named …_ROUTE: teach them to tools/route-numbers.sh" >&2; exit 1; }
twice=$({ echo 0; block MCP_ROUTE 1; block CHECKOUT_ROUTE 9; block MAIL_ROUTE 2; block BUY_ROUTE 2; block FEED_ROUTE 1; block WORK_ROUTE 1; grep -oE ', i \+ [0-9]+u32' $file | sed 's/, i + //; s/u32//'; } | sort -n | uniq -d | tr '\n' ' ')
[ -z "$twice" ] || { echo "$file: two routes have number $twice" >&2; exit 1; }
twice=$(grep -oE 'else if meta\.route_id == health \+ [0-9]+u32' $file | sort | uniq -d)
[ -z "$twice" ] || { echo "$file asks twice: $twice" >&2; exit 1; }
