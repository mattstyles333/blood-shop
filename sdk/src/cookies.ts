import type { TokenKind, TokenStorage } from "./tokens.ts";

/** How long each token's cookie lives, in seconds. */
const lifetimes: Record<TokenKind, number> = {
  cart: 30 * 86400,
  order: 90 * 86400,
  quote: 90 * 86400,
  customer: 30 * 86400,
};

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
    set(kind, token) {
      changed.set(kind, token);
    },
    setCookies: () =>
      Array.from(changed, ([kind, token]) => {
        const age = token === null ? 0 : lifetimes[kind];
        return `${prefix}${kind}=${token ?? ""}; Path=/; Max-Age=${age}; HttpOnly${secure}; SameSite=Lax`;
      }),
  };
}
