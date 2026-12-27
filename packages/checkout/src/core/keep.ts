/** The kept basket's id and token, under the two names `cart.js` reads too. */
import type { Saved } from "../../../../sdk/src/cart/net.ts";

/**
 * The old id goes first, so a tab that dies half way leaves no basket, never an id beside another
 * basket's token. Nothing is left to be finished later: that could bring back a basket signed out of.
 */
export function keepBasket(kept: Saved, id: string, token: string) {
  // A new token for the basket already kept is one write.
  if (kept.get("id") !== id) kept.set("id", null);
  kept.set("token", token);
  kept.set("id", id);
}
