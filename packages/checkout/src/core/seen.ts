/**
 * What a press of "Pay" stands for: an order is made only of what was on screen then. The rules
 * are those of the basket's state machine (`packages/cart/state/pay.blood`).
 */
import type { Cart, CartLineInput, Line } from "../../../../sdk/src/generated/types.ts";

/** What the page had asked for and the server had not yet answered. */
export interface Unsaved {
  adds: CartLineInput[];
  /** Line id to the number it should come to; 0 for a removal. */
  sets: Record<string, number>;
  /** Line id to what was changed of it. */
  edits: Record<string, { reference?: string | null; answers?: unknown }>;
  /** A patch of the cart, as sent. */
  patch: Record<string, unknown>;
}

/** A line as compared: what moves with the quantity or is not on screen is set aside. */
export function asSeen(line: Line): string {
  const { quantity: _q, unit: _u, total: _t, tax: _x, subtotal: _s, discount: _d, compare_at: _c, was: _w, ...rest } = line as Line & Record<string, unknown>;
  const out: any = rest;
  delete out.max_quantity;
  if (out.availability) out.availability = { ...out.availability, quantity: null };
  if (out.configuration) {
    const { visible_steps: _v, hidden_fields: _h, hidden_options: _o, price_lines: _p, unit: _cu, line_charge: _lc, line_total: _lt, ...answers } = out.configuration;
    out.configuration = answers;
  }
  return stable(out);
}

/** JSON with keys in order, so two equal values are one text. */
export function stable(value: unknown): string {
  return JSON.stringify(value, (_, each) =>
    each && typeof each === "object" && !Array.isArray(each) ? Object.fromEntries(Object.keys(each).sort().map((key) => [key, each[key]])) : each,
  );
}

export const isLineOf = (line: Line, item: CartLineInput) =>
  (line.configuration === null || item.answers !== undefined) && (item.sku ? line.sku === item.sku : line.variant_id === item.variant_id);

const lower = (value: string | null | undefined) => (value ?? "").trim().toLowerCase();

function fields(cart: Cart, patch: Record<string, unknown>) {
  const typed = cart.discounts.filter((each) => each.code).map((each) => each.code!.toLowerCase());
  const given: any = {
    email: cart.email,
    phone: cart.phone,
    first_name: cart.first_name,
    last_name: cart.last_name,
    po_number: cart.po_number,
    note: cart.note,
    marketing_consent: cart.marketing_consent,
    shipping_address: cart.shipping_address,
    billing_address: cart.billing_address,
    shipping_option: cart.shipping_options.find((each) => each.selected)?.code,
    delivery_day: cart.delivery_day,
    use_credit: cart.use_credit,
    market: cart.market,
    currency: cart.currency,
    locale: cart.locale,
    discount_codes: typed,
    gift_cards: (cart.gift_cards ?? []).map((each) => each.id),
    ...patch,
  };
  // A server may write these its own way: case, and spaces in a postcode.
  for (const name of ["email", "phone", "first_name", "last_name", "po_number", "note"]) given[name] = lower(given[name]);
  for (const name of ["shipping_address", "billing_address"]) {
    const address = given[name];
    given[name] = address
      ? Object.fromEntries(Object.entries(address).flatMap(([key, value]) => (value ? [[key, key === "postcode" ? String(value).replace(/\s/g, "").toLowerCase() : value]] : [])))
      : null;
  }
  given.discount_codes = [...(given.discount_codes ?? [])].map(lower).sort();
  return given;
}

/**
 * Whether the server's cart is what was on screen with what was still unsaved applied, and nothing
 * else. A wallet sheet brings its own contact, addresses and delivery.
 */
export function asPressed(seen: Cart, unsaved: Unsaved, now: Cart, express: boolean): boolean {
  const before = new Map(seen.lines.map((line) => [line.id, line]));
  for (const line of now.lines) {
    const old = before.get(line.id);
    const edit = unsaved.edits[line.id];
    // New answers make a new configuration: the total still has to be the one pressed.
    if (!old || edit?.answers !== undefined) continue;
    if (asSeen(edit?.reference === undefined ? old : { ...old, reference: edit.reference || null }) !== asSeen(line)) return false;
  }
  const units = new Map(seen.lines.map((line) => [line.id, unsaved.sets[line.id] ?? line.quantity]));
  const adds = unsaved.adds.map((item) => ({ item, left: item.quantity ?? 1 }));
  for (const line of now.lines) {
    let extra = line.quantity - (units.get(line.id) ?? 0);
    units.delete(line.id);
    if (extra < 0) return false;
    for (const add of adds) {
      if (!extra || !isLineOf(line, add.item)) continue;
      const take = Math.min(extra, add.left);
      extra -= take;
      add.left -= take;
    }
    if (extra) return false;
  }
  if ([...units.values()].some((left) => left > 0) || adds.some((add) => add.left > 0)) return false;
  const was = fields(seen, unsaved.patch);
  const is = fields(now, {});
  const names = Object.keys(was).filter(
    (name) => !(express && ["email", "phone", "first_name", "last_name", "shipping_address", "billing_address", "shipping_option", "delivery_day"].includes(name)),
  );
  // What was asked for and not named by the cart (a page's address) is not compared.
  return names.every((name) => name === "link_code" || stable(was[name]) === stable(is[name]));
}
