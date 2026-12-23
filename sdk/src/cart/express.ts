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
  id?: string;
  token?: string;
}

export function express(ask: Ask, kept: Saved, create: (lines: unknown[]) => Record<string, unknown>, paid: (order: any) => void) {
  const held = (): Held | null => JSON.parse(kept.get("express") ?? "null");
  const keep = (value: Held | null) => kept.set("express", value && JSON.stringify(value));

  const made = async (record: Held): Promise<Held | null> => {
    const reply = await ask("POST", "/v1/carts", record.body, record.key, null);
    if (reply.status >= 400 && reply.status < 500) keep(null);
    if (!reply.body?.token) return null;
    const next = { ...record, id: (reply.body.cart ?? reply.body).id, token: reply.body.token };
    keep(next);
    return next;
  };

  /** Ends what an earlier press left behind. False when that cannot be found out yet. */
  const settle = async (): Promise<boolean> => {
    let record = held();
    if (!record) return true;
    if (!record.id) {
      record = await made(record);
      if (!record) return !held();
    }
    const read = await ask("GET", `/v1/carts/${record.id}`, undefined, null, record.token);
    if (read.status === 404) {
      keep(null);
      return true;
    }
    const cart = read.body?.cart ?? read.body;
    if (read.status !== 200 || !cart) return false;
    if (cart.status === "completed" && cart.placed) paid(cart.placed);
    else if (cart.open_order) {
      const body = JSON.stringify({ order_id: cart.open_order.id });
      const reply = await ask("POST", `/v1/carts/${record.id}/reopen`, body, random(), record.token);
      const status = reply.body?.status;
      if (status === "completed") paid(reply.body.cart?.placed ?? { order_id: cart.open_order.id });
      else if (status !== "open") return false;
    }
    keep(null);
    return true;
  };

  /** One at a time: a second press while the first runs is the same purchase. */
  let buying: Promise<any> | undefined;
  let settling: Promise<boolean> | undefined;
  const settled = () => (settling ??= settle().finally(() => (settling = undefined)));

  const purchase = async (wanted: Purchase): Promise<any> => {
    if (!(await settled())) throw { code: "unreached" };
    const { lines, ...press } = wanted;
    const first: Held = { key: random(), body: JSON.stringify({ ...create(lines), express: true }) };
    keep(first);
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
    if (reply.status >= 200 && reply.status < 300) return reply.body;
    throw reply.body ?? { code: "unreached" };
  };

  return {
    settle: settled,
    /** Makes the cart and checks it out. Throws the server's problem, or `unreached`. */
    buy: (wanted: Purchase): Promise<any> => (buying ??= purchase(wanted).finally(() => (buying = undefined))),
    /** The order is placed or ended: nothing is left to settle. */
    done: () => keep(null),
  };
}
