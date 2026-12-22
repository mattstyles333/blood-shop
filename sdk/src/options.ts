import type { TokenKind, TokenStorage } from "./tokens.ts";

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
