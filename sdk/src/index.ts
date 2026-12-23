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
import type { ShopOptions } from "./options.ts";
import { call } from "./request.ts";
import { defaultStorage } from "./tokens.ts";

export function createShop(options: ShopOptions): Shop {
  const storage = options.storage ?? defaultStorage();
  const shop: Record<string, Record<string, (...args: unknown[]) => Promise<unknown>>> = {};
  for (const [group, members] of Object.entries(operations)) {
    const made: Record<string, (...args: unknown[]) => Promise<unknown>> = {};
    for (const [name, operation] of Object.entries(members)) {
      made[name] = (...args) => call(options, storage, group, operation, args);
    }
    shop[group] = made;
  }
  // The table and the interface are written from the same document.
  return shop as unknown as Shop;
}

export type { Shop } from "./generated/operations.ts";
export type * from "./generated/types.ts";
export type { CallOptions, ShopOptions } from "./options.ts";
export { ShopProblem } from "./problem.ts";
export { type CookieOptions, type CookieStorage, cookieStorage } from "./cookies.ts";
export { memoryStorage, type TokenKind, type TokenStorage, webStorage } from "./tokens.ts";
