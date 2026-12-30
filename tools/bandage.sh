#!/bin/sh
# Fast structural checks with Bandage: dead code, bugs, architecture and lint.
# Blood's own `blood check` and `blood lint` stay the authority on types and effects.
set -eu
cd "$(dirname "$0")/.."
if ! command -v bandage >/dev/null 2>&1; then
    echo "bandage v0.3.0 is needed: https://github.com/anveld-dev/bandage/releases/tag/v0.3.0" >&2
    exit 1
fi
bandage .
bandage lint .
