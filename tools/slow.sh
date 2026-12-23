#!/bin/sh
# A slow push hook: tools/slow.sh --at-merge COMMAND [ARGS...]. Where `hook-run` is installed it
# decides: a branch push skips the command, which then runs before the merge. Without it the
# command runs here.
export BLOOD_TEST_TIMEOUT_MS="${BLOOD_TEST_TIMEOUT_MS:-120000}"
# A cold server build peaks just over 3 GB, too close to hook-run's own 4 GB cap.
export HOOK_MEMORY_MAX="${HOOK_MEMORY_MAX:-8G}"
if command -v hook-run >/dev/null 2>&1; then exec hook-run "$@"; fi
if [ "${1:-}" = --at-merge ]; then shift; fi
exec "$@"
