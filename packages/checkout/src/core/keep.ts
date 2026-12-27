/**
 * The kept basket's id and token, written in one step. `cart.js` reads them under two names, so
 * the step is one write of both, `pair`, from which a tab that died half way is finished.
 */
import type { Saved } from "../../../../sdk/src/cart/net.ts";

export function keepBasket(kept: Saved, id: string, token: string) {
  kept.set("pair", JSON.stringify({ id, token, was: kept.get("id") }));
  finishKeep(kept);
}

export function finishKeep(kept: Saved) {
  const pair = kept.get("pair");
  if (!pair) return;
  try {
    const { id, token, was } = JSON.parse(pair);
    const is = kept.get("id");
    // Another basket kept since, as by `cart.js`, is newer than this one.
    if (is === was || is === id) {
      kept.set("token", token);
      kept.set("id", id);
    }
  } catch {
    // Not ours to read.
  }
  kept.set("pair", null);
}
