// The promises of a refusal, checked for every operation from the spec itself, so that a new
// operation cannot fall behind: each required field left out, one letter wrong in each field name,
// a wrong word for each enum, an unknown query parameter and a method the path does not take.

// A value that must never come back.
const SENT = "zz-never-repeat-me";

export async function teaches(base, spec, { PK, SK }) {
  const failures = [];
  let asked = 0;
  const resolve = (s) => {
    if (s?.$ref) return resolve(spec.components.schemas[s.$ref.split("/").pop()]);
    if (s?.allOf?.length === 1) return resolve(s.allOf[0]);
    if (s?.anyOf) return resolve(s.anyOf.find((x) => x.type !== "null"));
    return s ?? {};
  };
  /** A body that holds `inner` at the place `at`: names and, for a list, 0. */
  const nest = (at, inner) => at.reduceRight((value, step) => (step === 0 ? [value] : { [step]: value }), inner);
  const pathOf = (at, name) => [...at, name].reduce((out, step) => (step === 0 ? `${out}[0]` : out ? `${out}.${step}` : step), "");
  /** Every object a body can hold, with where it is. */
  function* objects(schema, at = [], seen = new Set()) {
    const s = resolve(schema);
    if (s.type === "array") return yield* objects(s.items, [...at, 0], seen);
    if (!s.properties || seen.has(s)) return;
    yield [at, s];
    const below = new Set(seen).add(s);
    for (const [name, prop] of Object.entries(s.properties)) yield* objects(prop, [...at, name], below);
  }

  for (const [path, item] of Object.entries(spec.paths)) {
    for (const [verb, op] of Object.entries(item)) {
      const method = verb.toUpperCase();
      const key = path.startsWith("/v1/admin") ? SK : PK;
      const plain = path.replace(/\{[^}]+\}/g, "a");
      const ask = async (what, target, body, check) => {
        asked++;
        const res = await fetch(new URL(target, base), {
          method, body: body === undefined ? undefined : JSON.stringify(body),
          headers: { Authorization: `Bearer ${key}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        });
        const text = await res.text();
        const fail = (why) => failures.push(`${op.operationId} ${what}: ${why}: ${res.status} ${text.slice(0, 300)}`);
        // Refused before the request is looked at: nothing to teach.
        if (res.status === 401 || res.status === 403) return;
        if (res.status !== 422 || method === "HEAD") return fail("not 422");
        if (text.includes(SENT)) return fail("repeats a value");
        const problem = JSON.parse(text);
        if (!problem.fields.length) return fail("no fields");
        if (problem.fields.length > 20) return fail("over 20 fields");
        if (problem.fields.some((f) => f.message.length > 750)) return fail("a long message");
        check(problem, fail);
      };
      const field = (problem, at) => problem.fields.find((f) => f.path === at);

      await ask("query name", `${plain}?zzunknown=${SENT}`, verb === "get" || verb === "delete" ? undefined : {}, (p, fail) => {
        if (!field(p, "zzunknown")) fail("the parameter is not named");
      });

      const json = op.requestBody?.content?.["application/json"];
      if (!json) continue;
      for (const [at, object] of objects(json.schema)) {
        const names = Object.keys(object.properties);
        const where = pathOf(at.slice(0, -1), at.at(-1) ?? "") || "body";
        if (object.additionalProperties === false) {
          for (const name of names) {
            // One letter wrong: the second one dropped, or one added to a short name.
            const typo = name.length > 4 ? name[0] + name.slice(2) : `${name}q`;
            if (names.includes(typo)) continue;
            await ask(`${where}: ${typo}`, plain, nest(at, { [typo]: SENT }), (p, fail) => {
              const found = field(p, pathOf(at, typo));
              if (!found) return fail("the name's path is missing");
              if (!found.message.includes(name) && !/ more, see /.test(found.message)) return fail("the taken names lack it");
              if (name.length > 4 && !found.message.includes("Did you mean")) fail("no close name");
            });
          }
        }
        for (const name of object.required ?? []) {
          await ask(`${where} without ${name}`, plain, nest(at, {}), (p, fail) => {
            const found = field(p, pathOf(at, name));
            // Past 20 faults the rest wait for the next round.
            if (!found && p.fields.length < 20) return fail(`${name} is not asked for`);
            if (found && !found.message.startsWith("Required: ")) fail("does not say what is required");
          });
        }
        for (const name of names) {
          const words = resolve(object.properties[name]).enum;
          if (!words) continue;
          await ask(`${where}: a wrong ${name}`, plain, nest(at, { [name]: SENT }), (p, fail) => {
            const found = field(p, pathOf(at, name));
            if (!found && p.fields.length < 20) return fail("the word's path is missing");
            if (found && !words.every((w) => found.message.includes(w))) fail("the words are not listed");
          });
        }
      }
    }
    // A method no operation of this path has.
    const taken = Object.keys(item).map((v) => v.toUpperCase());
    const other = ["POST", "PUT", "DELETE", "PATCH"].find((m) => !taken.includes(m));
    asked++;
    const res = await fetch(new URL(path.replace(/\{[^}]+\}/g, "a"), base), { method: other });
    const text = await res.text();
    // Another path may take it: `/x/{id}` beside `/x/word`.
    if (res.status === 405 && !taken.some((m) => text.includes(`\`${m} /v1/`))) {
      failures.push(`${other} ${path}: does not name what is there: ${text.slice(0, 250)}`);
    }
  }
  console.log(`refusals: ${asked} requests, ${failures.length} broken promises`);
  for (const failure of failures.slice(0, 60)) console.log(failure);
  return failures.length;
}
