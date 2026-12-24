/**
 * Client of a Blood Shop server.
 *
 * ```ts
 * const shop = createShop({ url: "https://shop.example.com", key: "pk_…" });
 * const store = await shop.store.get();
 * ```
 *
 * - Money is `{ amount, currency, display }`: `amount` in minor units, `display` ready to show.
 * - A field that may be empty is `null`, never missing. Times are RFC 3339 UTC strings.
 * - A refusal throws `ShopProblem`: switch on its `code`.
 */
import { operations, type Shop } from "./generated/operations.ts";
import type { Problem, ProblemCode, ProblemField } from "./generated/types.ts";

export type { Shop } from "./generated/operations.ts";
export type * from "./generated/types.ts";

export interface ShopOptions {
  /** Where the server is, for example `https://shop.example.com`. */
  url: string;
  /** `pk_…` in a browser; `sk_…` only on a server. */
  key: string;
  /**
   * Where cart, order, quote and customer tokens are kept. Default: in memory in a browser, and
   * nowhere elsewhere: on a server pass `cookieStorage(request)` to a client made per request.
   */
  storage?: TokenStorage;
  /** A replacement for the global `fetch`. */
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
  /** How often to try again after a network error or a 503. Default 2. */
  retries?: number;
}

export interface CallOptions {
  signal?: AbortSignal;
  /** Repeat an earlier write without doing it twice: pass its `ShopProblem.idempotencyKey`. */
  idempotencyKey?: string;
  /** The media type of a raw upload. Default: the `Blob`'s own, else `application/octet-stream`. */
  contentType?: string;
  /** Tokens to send instead of the stored ones. */
  tokens?: Partial<Record<TokenKind, string>>;
  /** More query parameters, for example `{ "filter[colour]": "red,blue" }`. */
  query?: Record<string, string>;
}

/**
 * A refusal. Switch on `code`; `fix` says what to do about it.
 * `network_error` (status 0) means no answer arrived at all.
 */
export class ShopProblem extends Error {
  override readonly name = "ShopProblem";
  readonly status: number;
  readonly code: ProblemCode | "network_error" | (string & {});
  readonly title: string;
  readonly detail: string;
  readonly fix: string;
  /** The refused fields, each with its path, for example `lines[0].answers.sphere`. */
  readonly fields: ProblemField[];
  readonly requestId: string;
  /** The key this write was sent with: repeat the call with it, not to do the work twice. */
  readonly idempotencyKey: string | undefined;

  constructor(problem: Omit<Problem, "code"> & { code: string }, idempotencyKey?: string, cause?: unknown) {
    super(`${problem.code}: ${problem.detail || problem.title}`, { cause });
    this.status = problem.status;
    this.code = problem.code;
    this.title = problem.title;
    this.detail = problem.detail;
    this.fix = problem.fix;
    this.fields = problem.fields;
    this.requestId = problem.request_id;
    this.idempotencyKey = idempotencyKey;
  }
}

/** A problem the server did not write. */
function ownProblem(status: number, code: string, title: string, detail: string, fix: string, id = "") {
  return { status, code, title, detail, fix, fields: [], price: null, request_id: id };
}

/** The problem of an error reply, also when something between us and the server wrote it. */
function problemOf(reply: Response, text: string, key?: string): ShopProblem {
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Not from the server: described by its status below.
  }
  if (typeof body === "object" && body !== null && "code" in body) return new ShopProblem(body as Problem, key);
  const code = reply.status === 503 ? "unavailable" : "internal";
  const id = reply.headers.get("X-Request-Id") ?? "";
  return new ShopProblem(
    ownProblem(reply.status, code, reply.statusText, `HTTP ${reply.status} without a problem body`, "Check the URL, and retry shortly.", id),
    key,
  );
}

const noAnswer = (detail: string, key: string | undefined, cause: unknown) =>
  new ShopProblem(
    ownProblem(0, "network_error", "No answer", detail, "Check the connection, then repeat the call with the same idempotencyKey."),
    key,
    cause,
  );

/** The holder tokens, one header each. */
export type TokenKind = "cart" | "order" | "quote" | "customer";

const tokenHeaders: Record<TokenKind, string> = {
  cart: "Cart-Token",
  order: "Order-Token",
  quote: "Quote-Token",
  customer: "Customer-Token",
};

export interface TokenStorage {
  get(kind: TokenKind): string | null | undefined | Promise<string | null | undefined>;
  /** `null` forgets the token. */
  set(kind: TokenKind, token: string | null): void | Promise<void>;
}

/** Keeps tokens for as long as the object lives. */
export function memoryStorage(): TokenStorage {
  const held = new Map<TokenKind, string>();
  return {
    get: (kind) => held.get(kind),
    set: (kind, token) => void (token === null ? held.delete(kind) : held.set(kind, token)),
  };
}

/** Keeps tokens in `localStorage` or anything shaped like it. */
export function webStorage(
  store: { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void },
  prefix = "shop.",
): TokenStorage {
  return {
    get: (kind) => store.getItem(prefix + kind),
    set: (kind, token) => (token === null ? store.removeItem(prefix + kind) : store.setItem(prefix + kind, token)),
  };
}

/** Keeps nothing: the default outside a browser, where one client may serve many visitors. */
const noStorage: TokenStorage = { get: () => undefined, set: () => {} };

export interface CookieStorage extends TokenStorage {
  /** Add each of these to the response as its own `Set-Cookie` header. */
  setCookies(): string[];
}

export interface CookieOptions {
  /** Cookie names are the prefix and the kind, for example `shop_cart`. */
  prefix?: string;
  /** `false` only for development over plain HTTP. Default `true`. */
  secure?: boolean;
}

/** How long each token's cookie lives, in days. */
const days: Record<TokenKind, number> = { cart: 30, order: 90, quote: 90, customer: 30 };

/**
 * The tokens of one visitor, for one request on a server: read from its cookies, and what the
 * server hands out is collected for the response. Make a new one for every request.
 *
 * @param request the incoming request, or its `Cookie` header.
 */
export function cookieStorage(
  request: { headers: { get(name: string): string | null } } | string | null | undefined,
  options: CookieOptions = {},
): CookieStorage {
  const header = typeof request === "string" ? request : (request?.headers.get("cookie") ?? "");
  const prefix = options.prefix ?? "shop_";
  const secure = options.secure === false ? "" : "; Secure";
  const sent = new Map<string, string>();
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    // The first of a repeated name is the one with the closest path.
    const name = part.slice(0, at).trim();
    if (at > 0 && !sent.has(name)) sent.set(name, part.slice(at + 1).trim());
  }
  const changed = new Map<TokenKind, string | null>();
  return {
    get(kind) {
      const fresh = changed.get(kind);
      if (fresh !== undefined) return fresh;
      const value = sent.get(prefix + kind);
      // A value a header cannot carry was not written by us.
      return value && /^[\w.~+/=-]+$/.test(value) ? value : undefined;
    },
    set: (kind, token) => void changed.set(kind, token),
    setCookies: () =>
      Array.from(changed, ([kind, token]) => {
        const age = token === null ? 0 : days[kind] * 86400;
        return `${prefix}${kind}=${token ?? ""}; Path=/; Max-Age=${age}; HttpOnly${secure}; SameSite=Lax`;
      }),
  };
}

/** Every token is the person's: none outlives their session. */
async function forgetPerson(storage: TokenStorage) {
  for (const kind of Object.keys(tokenHeaders) as TokenKind[]) await storage.set(kind, null);
}

/** Stores the tokens a reply handed out: `<kind>_token`, or `token` told apart by its prefix. */
async function keepTokens(storage: TokenStorage, group: string, reply: unknown): Promise<void> {
  if (typeof reply !== "object" || reply === null) return;
  const fields = reply as Record<string, unknown>;
  for (const kind of Object.keys(tokenHeaders) as TokenKind[]) {
    const token = fields[`${kind}_token`];
    if (typeof token === "string") await storage.set(kind, token);
  }
  const token = fields["token"];
  if (typeof token !== "string") return;
  // A sign-in token has no fixed prefix; the others do.
  const prefixes: Record<string, TokenKind> = { ct_: "cart", ot_: "order", qt_: "quote" };
  const kind = prefixes[token.slice(0, 3)] ?? (group === "auth" ? "customer" : undefined);
  if (kind) await storage.set(kind, token);
}

/** One row of the generated table. */
export interface Operation {
  method: string;
  path: string;
  body?: "json" | "form" | "raw";
  query?: boolean;
  tokens?: TokenKind[];
  /** The call must carry every token of one of these sets. */
  needs?: TokenKind[][];
  idempotent?: boolean;
  /** Absent: JSON. */
  response?: "none" | "raw";
}

/** Runs one operation. `args` are the path values, the body, the query and the call options. */
async function call(shop: ShopOptions, storage: TokenStorage, group: string, operation: Operation, args: unknown[]): Promise<unknown> {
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
  const query = operation.query ? (rest.shift() as Record<string, unknown> | undefined) : undefined;
  const options = (rest.shift() ?? {}) as CallOptions;

  const headers: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${shop.key}` };
  for (const kind of operation.tokens ?? []) {
    const token = options.tokens?.[kind] ?? (await storage.get(kind));
    if (token) headers[tokenHeaders[kind]] = token;
  }
  if (storage === noStorage && operation.needs && !operation.needs.some((set) => set.every((kind) => headers[tokenHeaders[kind]]))) {
    const wanted = operation.needs.map((set) => set.join(" and ")).join(" or the ");
    throw new Error(
      `${operation.method} ${operation.path} needs the ${wanted} token, and this client keeps none: outside a browser ` +
        `pass \`storage\` to a client made for each request, createShop({ url, key, storage: cookieStorage(request) }), ` +
        `or pass the token to this call: { tokens: { ${operation.needs[0]?.[0]}: "…" } }`,
    );
  }
  // `randomUUID` is missing on pages served over plain HTTP.
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const key = operation.idempotent ? (options.idempotencyKey ?? random()) : undefined;
  if (key) headers["Idempotency-Key"] = key;
  const init: RequestInit = { method: operation.method, headers, signal: options.signal ?? null };
  if (operation.body === "json") {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  } else if (operation.body === "form") {
    init.body = new URLSearchParams(body as Record<string, string>);
  } else if (operation.body === "raw") {
    headers["Content-Type"] = options.contentType ?? ((body instanceof Blob && body.type) || "application/octet-stream");
    init.body = body as BodyInit;
  }

  const url = shop.url.replace(/\/+$/, "") + path + queryString({ ...query, ...options.query });
  // A write that nothing can recognise as a repeat is not sent again when its fate is unknown.
  const repeatable = operation.method !== "POST" || key !== undefined;
  const { reply, text } = await send(shop, url, init, operation.response === "raw", repeatable, key);
  if (!reply.ok) {
    const problem = problemOf(reply, text, key);
    // The stored session has ended: forget it. The call is not repeated as a guest.
    // A sign-in made while this call was out has stored a newer token: that one stays.
    const sent = headers[tokenHeaders.customer];
    if (problem.code === "session_ended" && sent && sent === (await storage.get("customer"))) await forgetPerson(storage);
    throw problem;
  }
  if (operation.method === "DELETE" && (operation.path === "/v1/auth/sessions" || operation.path === "/v1/me")) await forgetPerson(storage);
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
 * did nothing; after `idempotency_in_flight`, when the first try is still running; and after a lost
 * connection when a repeat is safe. `Retry-After` is honoured.
 */
async function send(shop: ShopOptions, url: string, init: RequestInit, raw: boolean, repeatable: boolean, key?: string) {
  const fetcher = shop.fetch ?? ((input: string, request: RequestInit) => fetch(input, request));
  const retries = shop.retries ?? 2;
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= retries;
    let pause = 200 * 2 ** attempt;
    try {
      const reply = await fetcher(url, init);
      const text = raw && reply.ok ? "" : await reply.text();
      const busy = reply.status === 503 || (reply.status === 409 && problemOf(reply, text).code === "idempotency_in_flight");
      if (!busy || last) return { reply, text };
      // Seconds, as the server sends it; never more than half a minute.
      const asked = Number(reply.headers.get("Retry-After"));
      if (asked > 0) pause = Math.min(asked, 30) * 1000;
    } catch (cause) {
      if (init.signal?.aborted) throw cause;
      if (last || !repeatable) throw noAnswer(cause instanceof Error ? cause.message : String(cause), key, cause);
    }
    await sleep(pause, init.signal);
  }
}

/** Waits, and stops waiting as soon as the call is aborted. */
function sleep(ms: number, signal: AbortSignal | null | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function queryString(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  const add = (name: string, value: unknown) => {
    const text = Array.isArray(value) ? value.join(",") : String(value ?? "");
    if (text !== "") params.set(name, text);
  };
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "object" && !Array.isArray(value)) {
      // A `deepObject` parameter: `filter[colour]=red,blue`.
      for (const [inner, values] of Object.entries(value)) add(`${name}[${inner}]`, values);
    } else add(name, value);
  }
  const text = params.toString();
  return text && `?${text}`;
}

export function createShop(options: ShopOptions): Shop {
  // Memory in a browser, which has one visitor; elsewhere nothing.
  const page = globalThis as { window?: unknown; document?: unknown };
  const storage = options.storage ?? (page.window !== undefined && page.document !== undefined ? memoryStorage() : noStorage);
  const shop: Record<string, Record<string, (...args: unknown[]) => Promise<unknown>>> = {};
  for (const [group, members] of Object.entries(operations)) {
    const made: Record<string, (...args: unknown[]) => Promise<unknown>> = {};
    for (const [name, operation] of Object.entries(members)) made[name] = (...args) => call(options, storage, group, operation, args);
    shop[group] = made;
  }
  // The table and the interface are written from the same document.
  return shop as unknown as Shop;
}
