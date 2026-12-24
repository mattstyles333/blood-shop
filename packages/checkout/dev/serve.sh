#!/bin/sh
# Builds the plain page and serves it: http://localhost:8261/?url=<shop server>&key=<pk_…>
set -eu
cd "$(dirname "$0")/.."
out=${1:-dist/dev}
mkdir -p "$out"
cp dev/index.html dev/ui.html "$out/"
cp dev/ui.html "$out/drawer.html"
sed -i 's/ui\.js/drawer.js/' "$out/drawer.html"
node_modules/.bin/esbuild src/ui/ui.css --bundle --outfile="$out/checkout.css" --log-level=warning
node_modules/.bin/esbuild dev/app.tsx --bundle --format=esm --jsx=automatic --target=es2022 \
    --define:process.env.NODE_ENV='"development"' --outfile="$out/app.js" --log-level=warning
node_modules/.bin/esbuild dev/ui.tsx --bundle --format=esm --jsx=automatic --target=es2022 --minify \
    --define:process.env.NODE_ENV='"production"' --outfile="$out/ui.js" --log-level=warning
node_modules/.bin/esbuild dev/drawer.tsx --bundle --format=esm --jsx=automatic --target=es2022 --minify \
    --define:process.env.NODE_ENV='"production"' --outfile="$out/drawer.js" --log-level=warning
exec python3 -I -m http.server "${PORT:-8261}" --bind 127.0.0.1 --directory "$out"
