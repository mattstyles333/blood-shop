/** The holder tokens, one header each. */
export type TokenKind = "cart" | "order" | "quote" | "customer";

export const tokenHeaders: Record<TokenKind, string> = {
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

/** Keeps nothing: the default outside a browser, where one client may serve many visitors. */
export const noStorage: TokenStorage = { get: () => undefined, set: () => {} };

/** Memory in a browser, which has one visitor; elsewhere nothing. */
export function defaultStorage(): TokenStorage {
  const page = globalThis as { window?: unknown; document?: unknown };
  return page.window !== undefined && page.document !== undefined ? memoryStorage() : noStorage;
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

const prefixes: Record<string, TokenKind> = { ct_: "cart", ot_: "order", qt_: "quote" };
const kinds = Object.keys(tokenHeaders) as TokenKind[];

/** Stores the tokens a reply handed out: `<kind>_token`, or `token` told apart by its prefix. */
export async function keepTokens(storage: TokenStorage, group: string, reply: unknown): Promise<void> {
  if (typeof reply !== "object" || reply === null) return;
  const fields = reply as Record<string, unknown>;
  for (const kind of kinds) {
    const token = fields[`${kind}_token`];
    if (typeof token === "string") await storage.set(kind, token);
  }
  const token = fields.token;
  if (typeof token !== "string") return;
  // A sign-in token has no fixed prefix; the others do.
  const kind = prefixes[token.slice(0, 3)] ?? (group === "auth" ? "customer" : undefined);
  if (kind) await storage.set(kind, token);
}
