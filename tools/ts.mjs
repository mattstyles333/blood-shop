// From a JSON Schema of the document to TypeScript text.

export const refName = (ref) => ref.slice(ref.lastIndexOf("/") + 1);

/** The type of a schema; `used` collects the component names it mentions. */
export function typeOf(schema, used = new Set()) {
  if (schema.$ref) {
    used.add(refName(schema.$ref));
    return refName(schema.$ref);
  }
  if (schema.allOf) return schema.allOf.map((part) => typeOf(part, used)).join(" & ");
  if (schema.anyOf || schema.oneOf) return [...new Set((schema.anyOf ?? schema.oneOf).map((part) => typeOf(part, used)))].join(" | ");
  if (schema.const !== undefined) return JSON.stringify(schema.const);
  if (schema.prefixItems) return `[${schema.prefixItems.map((part) => typeOf(part, used)).join(", ")}]`;
  if (schema.enum) return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  switch (schema.type) {
    case "null":
      return "null";
    case "string":
      if (schema.format === "date-time") return used.add("DateTime"), "DateTime";
      if (schema.format === "date") return used.add("IsoDate"), "IsoDate";
      return "string";
    case "integer":
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "array": {
      const item = typeOf(schema.items, used);
      return /[|&]/.test(item) ? `(${item})[]` : `${item}[]`;
    }
    case "object":
      if (schema.properties) return objectType(schema, used, "  ");
      // `true` or nothing: any JSON value.
      return `Record<string, ${typeOf(typeof schema.additionalProperties === "object" ? schema.additionalProperties : {}, used)}>`;
    default:
      // A free-form field: any JSON value.
      used.add("JsonValue");
      return "JsonValue";
  }
}

export const key = (name) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name));

export function objectType(schema, used, indent) {
  const required = new Set(schema.required ?? []);
  const lines = Object.entries(schema.properties).map(([name, prop]) => {
    return `${comment(fieldDoc(prop), indent)}${indent}${key(name)}${required.has(name) ? "" : "?"}: ${typeOf(prop, used)};`;
  });
  return `{\n${lines.join("\n")}\n${indent.slice(2)}}`;
}

function fieldDoc(prop) {
  const lines = [];
  if (prop.description) lines.push(...prop.description.split("\n"));
  const format = prop.format ?? prop.anyOf?.[0]?.format;
  if (format && !["int32", "int64"].includes(format)) lines.push(`Format: ${format}.`);
  if (prop.example !== undefined) lines.push(`@example ${JSON.stringify(prop.example)}`);
  return lines;
}

export function comment(lines, indent) {
  if (lines.length === 0) return "";
  const safe = lines.map((line) => line.replaceAll("*/", "*\\/"));
  if (safe.length === 1) return `${indent}/** ${safe[0]} */\n`;
  return `${indent}/**\n${safe.map((line) => `${indent} * ${line}`.trimEnd()).join("\n")}\n${indent} */\n`;
}
