// sdk/src/generated/types.ts: one type per component, and the refusal codes.
import { comment, objectType, typeOf } from "./ts.mjs";

export const HEADER = "// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.\n";

// Names the generated files or the runtime already use.
const TAKEN = ["JsonValue", "DateTime", "IsoDate", "ProblemCode", "Shop", "ShopOptions", "ShopProblem", "Operation", "CallOptions", "TokenKind", "TokenStorage", "Response", "Blob", "Uint8Array", "ArrayBuffer", "Promise", "Record"];

export function typesFile(doc) {
  const out = [
    HEADER,
    "/** Any JSON value: a free-form field. */",
    "export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };",
    "/** A moment in RFC 3339, UTC, for example `2026-01-31T12:00:00Z`. */",
    "export type DateTime = string;",
    "/** A calendar day, `2026-01-31`. */",
    "export type IsoDate = string;",
    "",
  ];
  for (const [name, schema] of Object.entries(doc.components.schemas)) {
    if (TAKEN.includes(name)) throw new Error(`the type name ${name} is taken`);
    const about = schema.description ? schema.description.split("\n") : [];
    if (schema.type === "object" && schema.properties) {
      out.push(`${comment(about, "")}export interface ${name} ${objectType(schema, new Set(), "  ")}\n`);
    } else {
      out.push(`${comment(about, "")}export type ${name} = ${typeOf(schema)};\n`);
    }
  }
  const codes = Object.entries(doc["x-problem-codes"]);
  out.push("/** Every `code` a refusal of this server can carry. */");
  out.push("export type ProblemCode =");
  out.push(codes.map(([code, row]) => `  /** ${row.status} ${row.title}. ${row.fix} */\n  | ${JSON.stringify(code)}`).join("\n") + ";");
  return `${out.join("\n")}\n`;
}
