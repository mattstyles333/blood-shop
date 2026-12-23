// Sends hostile input to every operation of sdk/openapi.json on a running server: a NUL in each
// path, query, header and body field. Nothing may answer 500 or cut the connection.
//
//   PK=pk_… SK=sk_… node tools/hostile.mjs http://127.0.0.1:8080
//
//   PK=pk_… SK=sk_… node tools/hostile.mjs http://127.0.0.1:8080 --deep [path part]
//
// The first round also checks what a refusal says (hostile_teach.mjs).
//
// Use a throwaway database: the header cases and the second round send real writes.
import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { deep } from "./hostile_deep.mjs";
import { teaches } from "./hostile_teach.mjs";

const args = process.argv.slice(2).filter((a) => a !== "--deep");
const base = new URL(args[0] ?? "http://127.0.0.1:8080");
const { PK, SK } = process.env;
if (!PK || !SK) throw new Error("set PK and SK");
if (process.argv.includes("--deep")) process.exit((await deep(base, { PK, SK }, args[1])) ? 1 : 0);
const spec = JSON.parse(readFileSync(new URL("../sdk/openapi.json", import.meta.url)));
const HEADERS = ["Cart-Token", "Order-Token", "Quote-Token", "Customer-Token", "Idempotency-Key", "Shopper-Address",
  "X-Forwarded-For", "Accept-Language", "Accept-Encoding", "Origin", "Content-Type", "Authorization"];

// A raw socket: `fetch` refuses to send most of this.
function send(method, target, headers, body = "") {
  const lines = [`${method} ${target} HTTP/1.1`, "Host: x", "Connection: close", `Content-Length: ${Buffer.byteLength(body)}`];
  for (const [name, value] of Object.entries(headers)) lines.push(`${name}: ${value}`);
  return new Promise((done) => {
    const got = [];
    const socket = connect(Number(base.port), base.hostname);
    const end = () => {
      const text = Buffer.concat(got).toString();
      done({ status: Number(text.split(" ")[1] ?? 0), text: text.slice(text.indexOf("\r\n\r\n") + 4) });
      socket.destroy();
    };
    socket.setTimeout(20000, end);
    socket.on("data", (part) => got.push(part));
    socket.on("end", end);
    socket.on("error", end);
    // Header bytes go out one per character, so "\xff" stays a single bad byte.
    socket.write(Buffer.from(lines.join("\r\n") + "\r\n\r\n", "latin1"));
    socket.write(body);
  });
}

const resolve = (s) => (s?.$ref ? resolve(spec.components.schemas[s.$ref.split("/").pop()]) : s);
const failures = [];
const seen = {};
let operations = 0;

for (const [path, item] of Object.entries(spec.paths)) {
  for (const [verb, op] of Object.entries(item)) {
    operations++;
    const method = verb.toUpperCase();
    const key = path.startsWith("/v1/admin") ? SK : PK;
    const params = (op.parameters ?? []).map((p) => (p.$ref ? spec.components.parameters[p.$ref.split("/").pop()] : p));
    const plain = path.replace(/\{[^}]+\}/g, "a");
    const json = op.requestBody?.content?.["application/json"];
    const headers = { Authorization: `Bearer ${key}`, ...(json ? { "Content-Type": "application/json" } : {}) };

    // `expect` is what a request that gets as far as the guard answers; a refused key comes first.
    const probe = async (what, target, sent, body, expect) => {
      const res = await send(method, target, sent, body);
      seen[res.status] = (seen[res.status] ?? 0) + 1;
      const wrong = res.status === 0 || res.status >= 500 || (expect && ![expect, 401, 403].includes(res.status));
      if (wrong) failures.push(`${op.operationId} ${what}: ${res.status} ${res.text.slice(0, 160)}`);
    };

    for (const [, name] of path.matchAll(/\{([^}]+)\}/g)) {
      const target = path.replace(`{${name}}`, "a%00").replace(/\{[^}]+\}/g, "a");
      await probe(`path ${name}`, target, headers, json ? "{}" : "", 404);
    }
    const queries = params.filter((p) => p.in === "query").map((p) => p.name);
    for (const name of [...queries, "unknown"]) {
      await probe(`query ${name}`, `${plain}?${name}=a%00`, headers, json ? "{}" : "", 422);
    }
    await probe("query name", `${plain}?a%00=1`, headers, json ? "{}" : "", 422);
    if (json) {
      const fields = Object.keys(resolve(json.schema)?.properties ?? {});
      for (const name of [...fields, "unknown"]) {
        await probe(`body ${name}`, plain, headers, JSON.stringify({ [name]: "a\0" }), 422);
        await probe(`body ${name} nested`, plain, headers, JSON.stringify({ [name]: [{ b: "\0" }] }), 422);
      }
      await probe("body name", plain, headers, JSON.stringify({ "a\0": 1 }), 422);
      await probe("body lone surrogate", plain, headers, '{"a":"\\ud800"}');
      await probe("body bad UTF-8", plain, headers, Buffer.from('{"a":"\xff"}', "latin1"));
    }
    for (const name of HEADERS) {
      for (const [what, value] of [["NUL", "a\0b"], ["bad bytes", "a\xff\xfeb-0123456789012345"]]) {
        await probe(`header ${name} ${what}`, plain, { ...headers, [name]: value }, json ? "{}" : "");
      }
    }
    const after = await send("GET", "/v1/store", { Authorization: `Bearer ${PK}` });
    if (after.status !== 200) failures.push(`${op.operationId}: the server answers ${after.status} afterwards`);
  }
}

const broken = await teaches(base, spec, { PK, SK });
console.log(`${operations} operations, statuses ${JSON.stringify(seen)}, ${failures.length} failures`);
for (const failure of failures.slice(0, 60)) console.log(failure);
process.exit(failures.length || broken ? 1 : 0);
