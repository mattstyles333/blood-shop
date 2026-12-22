// sdk/src/generated/operations.ts: the `Shop` interface and the table the runtime reads.
import { comment, key, objectType, typeOf } from "./ts.mjs";
import { HEADER } from "./types.mjs";

const RESERVED = new Set(["body", "query", "options", "default", "delete", "new", "in", "for", "function", "class", "with"]);
const argName = (name) => {
  const safe = name.replace(/\W/g, "_");
  return RESERVED.has(safe) ? `${safe}_` : safe;
};

export function operationsFile(doc) {
  const used = new Set();
  const groups = new Map();
  for (const [path, item] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(item)) {
      const dot = op.operationId.indexOf(".");
      if (dot < 0) throw new Error(`operation ${op.operationId} has no group`);
      const group = op.operationId.slice(0, dot);
      const name = op.operationId.slice(dot + 1);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push({ name, ...operation(doc, method, path, op, used) });
    }
  }
  const members = [...groups].map(
    ([group, ops]) => `  ${key(group)}: {\n${ops.map((op) => `${op.doc}    ${key(op.name)}(${op.args}): Promise<${op.result}>;`).join("\n")}\n  };`,
  );
  const table = [...groups].map(
    ([group, ops]) => `  ${key(group)}: {\n${ops.map((op) => `    ${key(op.name)}: ${JSON.stringify(op.entry)},`).join("\n")}\n  },`,
  );
  const imports = [...used].sort();
  return [
    HEADER,
    `import type { CallOptions } from "../options.ts";`,
    `import type { Operation } from "../request.ts";`,
    imports.length ? `import type { ${imports.join(", ")} } from "./types.ts";\n` : "",
    comment(
      [
        "Every operation of the server, grouped as its operation ID: `shop.store.get()`.",
        "",
        "Any operation can also be refused with:",
        ...doc["x-common-problem-codes"].map((code) => refusal(doc, code)),
      ],
      "",
    ).trimEnd(),
    `export interface Shop {\n${members.join("\n")}\n}\n`,
    `export const operations: Record<string, Record<string, Operation>> = {\n${table.join("\n")}\n};`,
    "",
  ].join("\n");
}

const refusal = (doc, code) => {
  const row = doc["x-problem-codes"][code];
  return `Refuses: \`${code}\` (${row?.status} ${row?.title}). ${row?.fix}`;
};

const TOKENS = { cartToken: "cart", orderToken: "order", quoteToken: "quote", customerToken: "customer" };

function operation(doc, method, path, op, used) {
  const params = op.parameters ?? [];
  const inPath = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  const args = [];
  const paramDocs = [];
  for (const name of inPath) {
    const param = params.find((p) => p.in === "path" && p.name === name);
    args.push(`${argName(name)}: ${param ? typeOf(param.schema, used) : "string"}`);
    if (param?.description) paramDocs.push(`@param ${argName(name)} ${param.description}`);
  }
  const entry = { method: method.toUpperCase(), path };

  const content = op.requestBody?.content;
  if (content) {
    const [media, { schema }] = Object.entries(content)[0];
    entry.body = media === "application/json" ? "json" : media === "application/x-www-form-urlencoded" ? "form" : "raw";
    args.push(`body: ${entry.body === "raw" ? "Blob | ArrayBuffer | Uint8Array<ArrayBuffer>" : typeOf(schema, used)}`);
  }

  const query = params.filter((p) => p.in === "query");
  if (query.length > 0) {
    entry.query = true;
    const schema = {
      properties: Object.fromEntries(query.map((p) => [p.name, { ...p.schema, description: p.description }])),
      required: query.filter((p) => p.required).map((p) => p.name),
    };
    args.push(`query${schema.required.length ? "" : "?"}: ${objectType(schema, used, "      ")}`);
  }
  args.push("options?: CallOptions");

  const security = op.security ?? [];
  const schemes = new Set(security.flatMap((alternative) => Object.keys(alternative)));
  const tokens = Object.keys(TOKENS).filter((scheme) => schemes.has(scheme));
  if (tokens.length) entry.tokens = tokens.map((scheme) => TOKENS[scheme]);
  const needs = needed(security);
  if (needs) entry.needs = needs;
  if (params.some((p) => p.in === "header" && p.name === "Idempotency-Key")) entry.idempotent = true;

  // An operation that only redirects has no 2xx: the caller gets what `fetch` ends up with.
  const ok = Object.entries(op.responses).find(([status]) => status.startsWith("2"))?.[1] ?? { content: { "*/*": {} } };
  let result = "void";
  if (ok.content?.["application/json"]) result = typeOf(ok.content["application/json"].schema, used);
  else if (ok.content) {
    result = "Response";
    entry.response = "raw";
  } else entry.response = "none";

  const lines = [...op.description.split("\n"), "", `\`${entry.method} ${path}\`. ${whoMay(security, schemes)}`, ...paramDocs];
  lines.push(...(op["x-problem-codes"] ?? []).map((code) => refusal(doc, code)));
  return { args: args.join(", "), result, entry, doc: comment(lines, "    ") };
}

/** The token sets of which a call must hold one, or nothing when a key alone may do. */
function needed(security) {
  const sets = security.map((alternative) => Object.keys(TOKENS).filter((scheme) => scheme in alternative));
  if (sets.length === 0 || sets.some((set) => set.length === 0)) return undefined;
  // A set that holds another one adds nothing: holding the smaller is enough.
  const least = sets.filter((set) => !sets.some((other) => other.length < set.length && other.every((scheme) => set.includes(scheme))));
  return [...new Set(least.map((set) => set.map((scheme) => TOKENS[scheme]).join(" ")))].map((set) => set.split(" "));
}

function whoMay(security, schemes) {
  if (security.length === 0) return "No key needed.";
  if (!schemes.has("publishableKey")) return "Needs the secret key.";
  const needed = Object.keys(TOKENS).filter((scheme) => security.every((alternative) => !("publishableKey" in alternative) || scheme in alternative));
  const either = Object.keys(TOKENS).filter((scheme) => schemes.has(scheme) && !needed.includes(scheme));
  const parts = ["Any key of the store."];
  if (needed.length) parts.push(`Needs the ${needed.map((s) => TOKENS[s]).join(" and ")} token.`);
  if (either.length) parts.push(`Also reads the ${either.map((s) => TOKENS[s]).join(" or ")} token.`);
  return parts.join(" ");
}
