// The shop's own address search as an `AddressSearch`, used where the site brings none.
import type { Shop } from "../../../../sdk/src/index.ts";
import type { AddressSearch } from "./types.ts";

/** Slower than this is no help to somebody typing: the fields are shown instead. */
const PATIENCE = 6000;

/**
 * `GET /v1/addresses` for this basket or the signed-in customer. Nothing here fails the shopper:
 * no answer is an empty list or an empty address, and the page shows the fields.
 */
export function shopSearch(shop: Shop, cartId: () => string | null): AddressSearch {
  const basket = () => {
    const id = cartId();
    return id ? { cart_id: id } : {};
  };
  /** Asks until the page or the clock says stop. Only the page's own stop is thrown. */
  async function ask<T>(call: (signal: AbortSignal) => Promise<T>, nothing: T, stopped: AbortSignal): Promise<T> {
    const stop = new AbortController();
    const end = () => stop.abort();
    const timer = setTimeout(end, PATIENCE);
    stopped.addEventListener("abort", end, { once: true });
    if (stopped.aborted) end();
    try {
      return await call(stop.signal);
    } catch (problem) {
      if (stopped.aborted) throw problem;
      return nothing;
    } finally {
      clearTimeout(timer);
      stopped.removeEventListener("abort", end);
    }
  }
  return {
    suggest: (text, country, signal) => ask((until) => shop.addresses.list({ q: text, ...(country && { country }), ...basket() }, { signal: until }), [], signal),
    pick: (id, signal) =>
      ask(async (until) => {
        const found = await shop.addresses.get(id, basket(), { signal: until });
        return Object.fromEntries(Object.entries(found).filter(([, value]) => value !== null));
      }, {}, signal),
  };
}
