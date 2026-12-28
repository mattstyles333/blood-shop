// The part of `tools/packages.sh` that edits what the compiler wrote: the checkout's imports of
// `sdk/` become imports of `@bloodshop/sdk`, and both `package.json` files point at built files.
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const stage = process.argv[2];
const repo = resolve(import.meta.dirname, "..");
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const write = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

/** What the checkout takes from the SDK, by the file it names in this repository. */
const sdkNames = { index: "@bloodshop/sdk", "generated/types": "@bloodshop/sdk", "cart/net": "@bloodshop/sdk/cart/net" };

const dist = join(stage, "checkout/dist");
const built = join(stage, "built/packages/checkout/src");
for (const layer of ["core", "react", "ui"]) cpSync(join(built, layer), join(dist, layer), { recursive: true });

for (const entry of readdirSync(dist, { recursive: true })) {
  if (!/\.(js|d\.ts)$/.test(entry)) continue;
  const file = join(dist, entry);
  const text = readFileSync(file, "utf8").replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])(\.\.?\/[^"']*)\2/g, (_, lead, quote, path) => {
    const sdk = /^(?:\.\.\/)+sdk\/src\/(.+?)(?:\.[jt]s)?$/.exec(path);
    if (sdk && !sdkNames[sdk[1]]) throw new Error(`${relative(stage, file)}: the SDK does not export ${path}`);
    return `${lead}${quote}${sdk ? sdkNames[sdk[1]] : path.replace(/\.tsx?$/, ".js")}${quote}`;
  });
  // The compiler wraps an `import()` of a worked-out address in a helper, which parts the two
  // remarks from it that keep a site's bundler from trying to resolve the payment files.
  writeFileSync(file, text.replace(/import\(__rewriteRelativeImportExtension\(((?:\/\*[^*]*\*\/\s*)+)/g, "import($1__rewriteRelativeImportExtension("));
}
// Next's app router: these two entries are where the client's part begins. `core` has no React.
for (const entry of ["react/index.js", "ui/index.js"]) {
  const file = join(dist, entry);
  writeFileSync(file, `"use client";\n${readFileSync(file, "utf8")}`);
}

const sdk = read(join(repo, "sdk/package.json"));
const { scripts: _scripts, devDependencies: _dev, ...sdkPacked } = sdk;
write(join(stage, "sdk/package.json"), { ...sdkPacked, private: true, files: ["dist"] });

const checkout = read(join(repo, "packages/checkout/package.json"));
const entry = (name) => ({ types: `./dist/${name}/index.d.ts`, default: `./dist/${name}/index.js` });
write(join(stage, "checkout/package.json"), {
  name: checkout.name,
  version: checkout.version,
  private: true,
  description: checkout.description,
  license: checkout.license,
  type: checkout.type,
  sideEffects: checkout.sideEffects,
  exports: { "./core": entry("core"), "./react": entry("react"), "./ui": entry("ui"), "./ui.css": "./dist/ui.css" },
  files: ["dist"],
  dependencies: { [sdk.name]: sdk.version },
  peerDependencies: { ...checkout.peerDependencies, "@types/react": "^19.0.0" },
  peerDependenciesMeta: { "@types/react": { optional: true } },
});
