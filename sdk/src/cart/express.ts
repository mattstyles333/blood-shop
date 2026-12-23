/**
 * Buying one product from a wallet's sheet (contract section 18, path 1). The basket is left
 * alone. The key is saved before the cart is made and the cart's token after, so a lost reply or
 * a reload is settled before the next press.
 */
import { type Ask, type Saved, random } from "./net.ts";

export interface Purchase {
  lines: Record<string, unknown>[];
  payment_method: string;
  email: string;
  phone?: string;
  shipping_address: Record<string, unknown>;
  billing_address?: Record<string, unknown>;
  shipping_option: string;
  expected_total: number;
  expected_due?: number;
  return_url?: string;
}

interface Held {
  key: string;
  body: string;
  /** What was bought, to tell a repeat from the next purchase. */
  lines?: string;
  id?: string;
  token?: string;
  /** When it was pressed, in milliseconds. */
  at: number;
}

/** A create's key is kept 24 hours: after that a lost one cannot be asked about. */
const KEY_LIFE = 86400000;
/** A cart's private data goes after 30 days; nothing is left to settle by then. */
const CART_LIFE = 30 * KEY_LIFE;

export function express(ask: Ask, kept: Saved, create: (lines: unknown[]) => Record<string, unknown>, paid: (order: any) => void) {
  // One record per attempt, under its key: another tab's purchase is never written over.
  const name = (key: string) => `express.${key}`;
  const keep = (record: Held) => kept.set(name(record.key), JSON.stringify(record));
  const drop = (record: Held) => kept.set(name(record.key), null);
  const held = (): Held[] => kept.names("express.").flatMap((each) => JSON.parse(kept.get(each) ?? "[]"));

  const made = async (record: Held): Promise<Held | null> => {
    const reply = await ask("POST", "/v1/carts", record.body, record.key, null);
    if (reply.status >= 400 && reply.status < 500) drop(record);
    if (!reply.body?.token) return null;
    const next = { ...record, id: (reply.body.cart ?? reply.body).id, token: reply.body.token };
    keep(next);
    return next;
  };

  /** Ends what one earlier press left behind: false when that cannot be found out yet, the order
   * when it turns out to have been placed. */
  const settleOne = async (start: Held): Promise<any> => {
    let record: Held | null = start;
    if (Date.now() - record.at > (record.id ? CART_LIFE : KEY_LIFE)) {
      drop(record);
      return true;
    }
    if (!record.id) {
      record = await made(record);
      if (!record) return kept.get(name(start.key)) === null;
    }
    const read = await ask("GET", `/v1/carts/${record.id}`, undefined, null, record.token);
    if (read.status === 404) {
      drop(record);
      return true;
    }
    const cart = read.body?.cart ?? read.body;
    if (read.status !== 200 || !cart) return false;
    let order: any = null;
    if (cart.open_order) {
      // Made and not paid: it is ended, unless the money was faster.
      const body = JSON.stringify({ order_id: cart.open_order.id });
      const reply = await ask("POST", `/v1/carts/${record.id}/reopen`, body, random(), record.token);
      const { status, code, cart: after, order: paidOrder } = reply.body ?? {};
      if (status === "paid" || code === "order_fixed") order = after?.placed ?? { order_id: paidOrder?.id ?? cart.open_order.id };
      else if (status !== "open") return false;
    } else if (cart.status === "completed") order = cart.placed ?? {};
    // No order yet: the record stays, as another tab may be paying with it.
    else if (cart.status === "open") return true;
    drop(record);
    if (order) paid(order);
    return order ? { order, lines: record.lines } : true;
  };

  /** Settles every record: false when one cannot be yet, else the orders found placed. */
  const settle = async (): Promise<false | { order: any; lines?: string }[]> => {
    const results = await Promise.all(held().map(settleOne));
    return results.includes(false) ? false : results.filter((result) => result !== true);
  };

  /** One at a time: a second press while the first runs is the same purchase. */
  let buying: Promise<any> | undefined;
  /** This page's own last attempt. */
  let last: Held | undefined;
  let settling: Promise<any> | undefined;
  const settled = () => (settling ??= settle().finally(() => (settling = undefined)));

  const purchase = async (wanted: Purchase): Promise<any> => {
    const earlier = await settled();
    if (!earlier) throw { code: "unreached" };
    const { lines, ...press } = wanted;
    // The same thing again is that purchase; anything else is the next one.
    const same = earlier.find((each: { lines?: string }) => each.lines === JSON.stringify(lines));
    if (same) return { order: same.order, already_paid: true };
    const first: Held = { key: random(), body: JSON.stringify({ ...create(lines), express: true }), lines: JSON.stringify(lines), at: Date.now() };
    keep(first);
    last = first;
    const record = await made(first);
    if (!record) throw { code: "unreached" };
    const read = await ask("GET", `/v1/carts/${record.id}`, undefined, null, record.token);
    const version = (read.body?.cart ?? read.body)?.version;
    const { email, phone, shipping_address, billing_address, shipping_option, payment_method, ...expected } = press;
    const body = JSON.stringify({
      version,
      payment_method,
      express: { email, phone, shipping_address, billing_address, shipping_option },
      // Always compared: a new cart takes no credit, so what is due is the total.
      expected_due: press.expected_total,
      ...expected,
    });
    const reply = await ask("POST", `/v1/carts/${record.id}/checkout`, body, random(), record.token);
    if (reply.status >= 200 && reply.status < 300) {
      // Nothing left to pay: it is placed, and the next press is another purchase.
      if (reply.body?.payment?.action?.kind === "none") drop(record);
      return reply.body;
    }
    throw reply.body ?? { code: "unreached" };
  };

  return {
    settle: settled,
    /** Makes the cart and checks it out. Throws the server's problem, or `unreached`. */
    buy: (wanted: Purchase): Promise<any> => (buying ??= purchase(wanted).finally(() => (buying = undefined))),
    /** This page's order is placed or ended: nothing of it is left to settle. */
    done: () => last && drop(last),
  };
}
