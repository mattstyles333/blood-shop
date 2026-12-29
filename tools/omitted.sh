#!/bin/sh
# A field left out when empty needs `omit_empty: true` in both `@std.Json` and `@engine.ShapeAttr`, or the
# API document says a response always has it: the schema deriver cannot see `@std.Json`.
set -e
cd "$(dirname "$0")/.."
find src packages -name '*.blood' -exec awk '
    /^[[:space:]]*\/\// { next }
    /@std\.Json\(.*omit_empty *([,)]|: *true)/ { json = 1 }
    /@engine\.ShapeAttr\(.*omit_empty *([,)]|: *true)/ { shape = 1 }
    /^[[:space:]]*@.*\)[[:space:]]*$/ { next }
    { if (json != shape) { printf "%s:%d: omit_empty is in only one of @std.Json and @engine.ShapeAttr\n", FILENAME, FNR; bad = 1 }
      json = 0; shape = 0 }
    END { exit bad }
' {} +
