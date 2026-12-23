/** Requests of the drop-in cart: headers, kept tokens and what a reply was. */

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
    // What every shopper is answered alike goes without their tokens, so that it can be cached.
    const anyone = path.startsWith("/v1/cart_drawer") || path.startsWith("/v1/store");
    const cart = anyone ? null : token === undefined ? kept.get("token") : token;
    if (cart) headers["Cart-Token"] = cart;
    if (order) headers["Order-Token"] = order;
    const customer = anyone ? null : kept.get("customer");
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

/** Takes the drawer's HTML out of a reply that answers with a cart. */
export function split(body: any): { cart: any; drawer: string | undefined; rest: any } {
  if (!body || typeof body !== "object") return { cart: null, drawer: undefined, rest: body };
  const holds = body.cart && typeof body.cart === "object";
  const { drawer: inner, ...cart } = holds ? body.cart : body;
  // A completed cart still waiting for payment names its order twice; `open_order` is the one that
  // counts. The machine reads `placed` as paid.
  if (cart.open_order) cart.placed = null;
  if (holds) {
    const { drawer: outer, ...rest } = body;
    return { cart, drawer: inner ?? outer, rest: { ...rest, cart } };
  }
  return { cart: typeof cart.version === "number" ? cart : null, drawer: inner, rest: cart };
}

/** `<shop-cart base>` as a `page_base`: `/eu/fr`, "" for none, `undefined` without the attribute or
 *  when it cannot be one. A bad attribute must neither stop the cart nor lead a link elsewhere. */
export function pageBase(): string | undefined {
  const given = document.querySelector("shop-cart")?.getAttribute("base");
  if (given == null) return undefined;
  const base = given.replace(/\/+$/, "");
  if (base.length <= 100 && /^(\/[a-z0-9-]+){0,3}$/.test(base)) return base;
  console.warn(`cart.js: base="${given}" is ignored: use up to three parts of a-z, 0-9 and -, like /eu/fr`);
  return undefined;
}
