// Writes the TypeScript SDK from the OpenAPI document of the server:
//   node tools/sdk.mjs <openapi.json> [--check]
// Nothing here knows any domain: everything comes from the document.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkDocument } from "./checks.mjs";
import { operationsFile } from "./operations.mjs";
import { typesFile } from "./types.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const [input, flag] = process.argv.slice(2);
if (!input) throw new Error("usage: node tools/sdk.mjs <openapi.json> [--check]");
const doc = JSON.parse(readFileSync(input, "utf8"));

const problems = checkDocument(doc, readFileSync(`${root}src/kit/problem.blood`, "utf8"));
const files = {
  "sdk/openapi.json": `${JSON.stringify(doc, null, 1)}\n`,
  "sdk/src/generated/types.ts": typesFile(doc),
  "sdk/src/generated/operations.ts": operationsFile(doc),
};
for (const [name, text] of Object.entries(files)) {
  const path = root + name;
  if (flag !== "--check") {
    mkdirSync(new URL(".", `file://${path}`), { recursive: true });
    writeFileSync(path, text);
  } else if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
    problems.push(`${name} does not match the code: run tools/generate.sh and commit it`);
  }
}
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
