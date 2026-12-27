/**
 * Where the shopper came from: the `discount` link and the `utm_` tags of the page's address, sent
 * with a new cart. The code is kept 30 days; the tags only once the page says the visitor agreed, and
 * no longer once it says they took that back. On a site that asks for consent they are not sent
 * before that either. The rules and the kept text are `cart.js`'s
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
  /** The visitor agreed: the `utm_` tags of this address are kept too. */
  keep(): void;
  /**
   * The visitor took consent back: the kept `utm_` tags and those of this address are deleted and
   * go with no new cart. The discount code and its date stay. A later `keep` keeps the tags of
   * this address again.
   */
  forget(): void;
}

export function arrived(url: string, kept: Saved, asks = false, now = Date.now()): Campaign {
  let agreed = false;
  let code: string | null = null;
  let tags = new Map<string, string>();
  let at = 0;
  let before_tags: [string, string][] = [];
  try {
    const before = JSON.parse(kept.get("campaign") ?? "null");
    if (before && now - (before.at ?? 0) <= LIFE) {
      code = before.link_code ?? null;
      tags = new Map(before.tags ?? []);
      before_tags = [...tags];
      at = before.at ?? 0;
    }
  } catch {
    // Not ours to read.
  }
  let said: string | null = null;
  let heard = false;
  const here = new Map<string, string>();
  let forgotten = false;
  for (const [name, value] of new URL(url).searchParams) {
    if (name === "discount" && value) {
      code = said = value.slice(0, 200);
      heard = true;
    } else if (name.startsWith("utm_")) {
      tags.set(name.slice(0, 40), value.slice(0, 200));
      here.set(name.slice(0, 40), value.slice(0, 200));
      heard = true;
    }
  }
  const fit = (which: Map<string, string>) => {
    if (JSON.stringify(Object.fromEntries(which)).length > MOST) which.clear();
  };
  fit(tags);
  fit(here);
  const write = (which: [string, string][]) => kept.set("campaign", JSON.stringify({ link_code: code, tags: which, at: (at = now) }));
  // Until the visitor agrees only a discount code is kept, beside what was agreed to before.
  if (said) write(before_tags);
  return {
    said,
    keep() {
      agreed = true;
      if (forgotten) {
        tags = new Map(here);
        forgotten = false;
      }
      if (heard) write([...tags]);
    },
    forget() {
      forgotten = true;
      tags.clear();
      before_tags = [];
      try {
        const before = JSON.parse(kept.get("campaign") ?? "null");
        // Written whole, so the `attribution` an older `cart.js` kept goes too.
        if (before) kept.set("campaign", JSON.stringify({ link_code: before.link_code ?? null, tags: [], at: before.at ?? 0 }));
      } catch {
        // Not ours to read.
      }
    },
    create: () => {
      // Without the visitor's yes on this page, only what an earlier yes left kept.
      const sent = asks && !agreed ? new Map(before_tags) : tags;
      return { ...(code && { link_code: code }), ...(sent.size && { attribution: Object.fromEntries(sent) }) };
    },
  };
}
