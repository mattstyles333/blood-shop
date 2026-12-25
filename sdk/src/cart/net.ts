/** Requests of the wallet buttons: headers, kept tokens and what a reply was. */

export interface Saved {
  get(name: string): string | null;
  /** False when the browser would not keep it: it is in memory only, and a reload loses it. */
  set(name: string, value: string | null): boolean;
  /** The names that start with `start`. */
  names(start: string): string[];
}

/** `localStorage` under the key's own prefix; memory for what the browser refuses to keep. */
export function saved(key: string, box: () => Storage = () => localStorage): Saved {
  const prefix = `bs.${key.slice(-12)}.`;
  /** What could not be written, null for what could not be removed: it is newer than the box. */
  const held = new Map<string, string | null>();
  return {
    names(start) {
      const found = new Set([...held.keys()].filter((name) => name.startsWith(start)));
      try {
        const all = box();
        for (let i = 0; i < all.length; i++) {
          const name = all.key(i)!;
          if (name.startsWith(prefix + start)) found.add(name.slice(prefix.length));
        }
      } catch {
        // Only what is in memory.
      }
      return [...found].filter((name) => held.get(name) !== null);
    },
    get(name) {
      if (held.has(name)) return held.get(name)!;
      try {
        return box().getItem(prefix + name);
      } catch {
        return null;
      }
    },
    set(name, value) {
      try {
        if (value === null) box().removeItem(prefix + name);
        else box().setItem(prefix + name, value);
        held.delete(name);
        return true;
      } catch {
        held.set(name, value);
        return false;
      }
    },
  };
}

/** What belongs to the browser, not the person: where it came from, and `out`. Every other kept name is theirs. */
const DEVICE = ["campaign", "landed", "out"];

/** Removes what is kept of a person from both storages, before it returns. */
export function forget(key: string, kept: Saved = saved(key)) {
  for (const box of [kept, saved(key, () => sessionStorage)]) for (const name of box.names("")) if (!DEVICE.includes(name)) box.set(name, null);
}

/**
 * After a sign-out somebody pressed, not a session that ran out: a page that was asleep or in the
 * browser's page cache sees by the new mark that its person has left, also one it knew as a guest.
 */
export function markOut(kept: Saved): string {
  const mark = random();
  kept.set("out", mark);
  return mark;
}

export function random(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Answer {
  /** 0 when nothing came back. */
  status: number;
  /** The reply's JSON; undefined when it cannot be read. */
  body?: any;
}

/** `token`: another cart's than the basket's; null for none. `order`: an order's `Order-Token`. */
export type Ask = (method: string, path: string, body?: string, key?: string | null, token?: string | null, order?: string) => Promise<Answer>;

export function asker(api: string, publishable: string, kept: Saved, locale: string): Ask {
  return async (method, path, body, key, token, order) => {
    const headers: Record<string, string> = { Authorization: `Bearer ${publishable}` };
    const cart = token === undefined ? kept.get("token") : token;
    if (cart) headers["Cart-Token"] = cart;
    if (order) headers["Order-Token"] = order;
    const customer = kept.get("customer");
    if (customer) headers["Customer-Token"] = customer;
    if (locale) headers["Accept-Language"] = locale;
    if (key) headers["Idempotency-Key"] = key;
    const init: RequestInit = { method, headers };
    if (body) {
      headers["Content-Type"] = "application/json";
      init.body = body;
    }
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 20000);
    init.signal = stop.signal;
    try {
      const reply = await fetch(api + path, init);
      if (reply.status >= 500) return { status: reply.status };
      const text = await reply.text();
      try {
        return { status: reply.status, body: text ? JSON.parse(text) : null };
      } catch {
        return { status: reply.status };
      }
    } catch {
      return { status: 0 };
    } finally {
      clearTimeout(timer);
    }
  };
}
