// What the document must hold besides matching the code.

/** Every operation has examples without placeholders, and every refusal code is listed. */
export function checkDocument(doc, problemSource) {
  const problems = [];
  for (const [path, item] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(item)) {
      for (const code of op["x-problem-codes"] ?? []) {
        if (!doc["x-problem-codes"][code]) {
          problems.push(`${method.toUpperCase()} ${path}: \`Refuses: ${code}\` is not a code of src/kit/problem.blood`);
        }
      }
      const bodies = [op.requestBody, ...Object.values(op.responses)];
      for (const body of bodies) {
        const json = body?.content?.["application/json"];
        if (!json) continue;
        for (const at of placeholders(json.example, "")) {
          problems.push(
            `${method.toUpperCase()} ${path}: the example has no value at \`${at}\`: add @kit.Shape(example: "…") on that field`,
          );
        }
      }
    }
  }
  for (const [, code] of problemSource.matchAll(/^\s+"([a-z_]+)"(?: \| _)? => row\(/gm)) {
    if (!doc["x-problem-codes"][code]) problems.push(`add "${code}" to kit.code_names() in src/kit/problem.blood`);
  }
  return [...new Set(problems)];
}

function placeholders(value, at) {
  if (value === "string") return [at || "the body"];
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) => placeholders(child, at ? `${at}.${key}` : key));
}
