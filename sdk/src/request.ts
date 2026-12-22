import type { CallOptions, ShopOptions } from "./options.ts";
import { problemOf, ShopProblem } from "./problem.ts";
import { keepTokens, type TokenKind, tokenHeaders, type TokenStorage } from "./tokens.ts";

/** One row of the generated table. */
export interface Operation {
  method: string;
  path: string;
  body?: "json" | "form" | "raw";
  query?: boolean;
  tokens?: TokenKind[];
  idempotent?: boolean;
  /** Absent: JSON. */
  response?: "none" | "raw";
}

type Query = Record<string, unknown>;

/** Runs one operation. `args` are the path values, the body, the query and the call options. */
export async function call(
  shop: ShopOptions,
  storage: TokenStorage,
  group: string,
  operation: Operation,
  args: unknown[],
): Promise<unknown> {
  const rest = [...args];
  const path = operation.path.replace(/\{[^}]+\}/g, () => {
    const value = rest.shift();
    // An empty segment or a dot would silently reach another operation.
    if (value === undefined || value === "" || value === "." || value === "..") {
      throw new TypeError(`${operation.method} ${operation.path}: missing or unusable path value`);
    }
    return encodeURIComponent(String(value));
  });
  const body = operation.body ? rest.shift() : undefined;
  const query = operation.query ? (rest.shift() as Query | undefined) : undefined;
  const options = (rest.shift() ?? {}) as CallOptions;

  const headers: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${shop.key}` };
  for (const kind of operation.tokens ?? []) {
    const token = options.tokens?.[kind] ?? (await storage.get(kind));
    if (token) headers[tokenHeaders[kind]] = token;
  }
  const key = operation.idempotent ? (options.idempotencyKey ?? randomKey()) : undefined;
  if (key) headers["Idempotency-Key"] = key;
  const init: RequestInit = { method: operation.method, headers, signal: options.signal ?? null };
  if (operation.body === "json") {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  } else if (operation.body === "form") {
    init.body = new URLSearchParams(body as Record<string, string>);
  } else if (operation.body === "raw") {
    const own = body instanceof Blob ? body.type : "";
    headers["Content-Type"] = options.contentType ?? (own || "application/octet-stream");
    init.body = body as BodyInit;
  }

  const url = shop.url.replace(/\/+$/, "") + path + queryString({ ...query, ...options.query });
  // A write that nothing can recognise as a repeat is not sent again when its fate is unknown.
  const repeatable = operation.method !== "POST" || key !== undefined;
  const { reply, text } = await send(shop, url, init, operation.response === "raw", repeatable, key);
  if (!reply.ok) {
    const problem = problemOf(reply, text, key);
    // The session we sent has ended: stop sending it.
    if (problem.code === "sign_in_required" && headers[tokenHeaders.customer] && !options.tokens?.customer) await storage.set("customer", null);
    throw problem;
  }
  if (operation.method === "DELETE" && operation.path === "/v1/auth/sessions") await storage.set("customer", null);
  if (operation.response === "raw") return reply;
  if (operation.response === "none") return undefined;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (cause) {
    throw noAnswer("The reply was not JSON.", key, cause);
  }
  await keepTokens(storage, group, data);
  return data;
}

/**
 * Sends and reads the whole reply, unless the caller wants it raw. Tries again after a 503, which
 * did nothing, and after a lost connection when a repeat is safe.
 */
async function send(
  shop: ShopOptions,
  url: string,
  init: RequestInit,
  raw: boolean,
  repeatable: boolean,
  key?: string,
): Promise<{ reply: Response; text: string }> {
  const fetcher = shop.fetch ?? ((input: string, request: RequestInit) => fetch(input, request));
  const retries = shop.retries ?? 2;
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= retries;
    try {
      const reply = await fetcher(url, init);
      if (reply.status !== 503 || last) return { reply, text: raw && reply.ok ? "" : await reply.text() };
    } catch (cause) {
      if (init.signal?.aborted) throw cause;
      if (last || !repeatable) throw noAnswer(cause instanceof Error ? cause.message : String(cause), key, cause);
    }
    await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
    init.signal?.throwIfAborted();
  }
}

function noAnswer(detail: string, key: string | undefined, cause: unknown): ShopProblem {
  const problem = {
    status: 0,
    code: "network_error",
    title: "No answer",
    detail,
    fix: "Check the connection, then repeat the call with the same idempotencyKey.",
    fields: [],
    request_id: "",
  };
  return new ShopProblem(problem, key, cause);
}

function queryString(query: Query): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.set(name, Array.isArray(value) ? value.join(",") : String(value));
  }
  const text = params.toString();
  return text && `?${text}`;
}

/** 32 random hex digits; `randomUUID` is missing on pages served over plain HTTP. */
function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
