// The shop's own address search as an `AddressSearch`, used where the site brings none.
import type { Shop } from "../../../../sdk/src/index.ts";
import type { AddressSearch } from "./types.ts";

/**
 * `GET /v1/addresses` for this basket or the signed-in customer. Nothing here fails the shopper:
 * no answer is an empty list or an empty address, and the page shows the fields.
 */
export function shopSearch(shop: Shop, cartId: () => string | null): AddressSearch {
  const basket = () => {
    const id = cartId();
    return id ? { cart_id: id } : {};
  };
  return {
    async suggest(text, country, signal) {
      try {
        return await shop.addresses.list({ q: text, ...(country && { country }), ...basket() }, { signal });
      } catch (problem) {
        if (signal.aborted) throw problem;
        return [];
      }
    },
    async pick(id, signal) {
      try {
        const found = await shop.addresses.get(id, basket(), { signal });
        return Object.fromEntries(Object.entries(found).filter(([, value]) => value !== null));
      } catch (problem) {
        if (signal.aborted) throw problem;
        return {};
      }
    },
  };
}
