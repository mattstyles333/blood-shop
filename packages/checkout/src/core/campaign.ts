/**
 * Where the shopper came from: the `discount` link and the `utm_` tags of the page's address, kept
 * 30 days and sent with a new cart. The rules and the kept text are `cart.js`'s
 * (`packages/cart/app/campaign.blood`), so both read what either kept.
 */
import type { Saved } from "../../../../sdk/src/cart/net.ts";

const LIFE = 30 * 24 * 3600 * 1000;
/** The server refuses a longer `attribution`. */
const MOST = 3500;

export interface Campaign {
  /** The code this address itself named: a cart already there is told it. */
  said: string | null;
  /** What `carts.create` is sent beside its lines. */
  create(): { link_code?: string; attribution?: Record<string, string> };
}

export function arrived(url: string, kept: Saved, now = Date.now()): Campaign {
  let code: string | null = null;
  let tags = new Map<string, string>();
  let at = 0;
  try {
    const before = JSON.parse(kept.get("campaign") ?? "null");
    if (before && now - (before.at ?? 0) <= LIFE) {
      code = before.link_code ?? null;
      tags = new Map(before.tags ?? []);
      at = before.at ?? 0;
    }
  } catch {
    // Not ours to read.
  }
  let said: string | null = null;
  let heard = false;
  for (const [name, value] of new URL(url).searchParams) {
    if (name === "discount" && value) {
      code = said = value.slice(0, 200);
      heard = true;
    } else if (name.startsWith("utm_")) {
      tags.set(name.slice(0, 40), value.slice(0, 200));
      heard = true;
    }
  }
  if (JSON.stringify(Object.fromEntries(tags)).length > MOST) tags.clear();
  if (heard) kept.set("campaign", JSON.stringify({ link_code: code, tags: [...tags], at: (at = now) }));
  return {
    said,
    create: () => ({ ...(code && { link_code: code }), ...(tags.size && { attribution: Object.fromEntries(tags) }) }),
  };
}
