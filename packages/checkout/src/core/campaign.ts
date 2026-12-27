/**
 * Where the shopper came from: the `discount` link and the `utm_` tags of the page's address, sent
 * with a new cart. The code is kept 30 days from the visit that named it (`at`), the tags 30 days
 * from the visit that named them (`tags_at`; a record without it has `at` for both), and only once the page says the visitor agreed, and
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
  // A date ahead of the clock does not count: it would be kept for longer than 30 days.
  const live = (date: number) => date <= now && now - date <= LIFE;
  let agreed = false;
  let code: string | null = null;
  let at = 0;
  let before_tags: [string, string][] = [];
  let before_at = 0;
  try {
    const before = JSON.parse(kept.get("campaign") ?? "null");
    if (before) {
      if (live(before.at ?? 0)) {
        code = before.link_code ?? null;
        at = before.at ?? 0;
      }
      const date = before.tags_at ?? before.at ?? 0;
      if (live(date)) {
        before_tags = [...new Map<string, string>(before.tags ?? [])];
        before_at = date;
      }
    }
  } catch {
    // Not ours to read.
  }
  let said: string | null = null;
  const here = new Map<string, string>();
  for (const [name, value] of new URL(url).searchParams) {
    if (name === "discount" && value) {
      code = said = value.slice(0, 200);
      at = now;
    } else if (name.startsWith("utm_")) {
      here.set(name.slice(0, 40), value.slice(0, 200));
    }
  }
  // Tags in the address replace the kept ones as a whole.
  const named = here.size > 0;
  if (JSON.stringify(Object.fromEntries(here)).length > MOST) here.clear();
  let tags = named ? new Map(here) : new Map(before_tags);
  let tags_at = named ? now : before_at;
  let forgotten = false;
  const write = (which: [string, string][], date: number) =>
    // The release before reads `at` alone: without a code it is the tags' date.
    kept.set("campaign", JSON.stringify({ link_code: code, tags: which, at: code ? at : which.length ? date : 0, ...(which.length && { tags_at: date }) }));
  // Until the visitor agrees only a discount code is kept, beside what was agreed to before.
  if (said) write(before_tags, before_at);
  return {
    said,
    keep() {
      agreed = true;
      if (forgotten) {
        tags = new Map(here);
        tags_at = now;
        forgotten = false;
      }
      if (said || named) write([...tags], tags_at);
    },
    forget() {
      forgotten = true;
      tags.clear();
      before_tags = [];
      try {
        const before = JSON.parse(kept.get("campaign") ?? "null");
        // Written whole, so the `attribution` an older `cart.js` kept goes too.
        if (before) kept.set("campaign", JSON.stringify({ link_code: before.link_code ?? null, tags: [], at: before.link_code ? (before.at ?? 0) : 0 }));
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
