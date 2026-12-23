/**
 * Buying one product from a wallet's sheet (contract section 18, path 1). The basket is left
 * alone. Each attempt has a record of its own, saved before `carts.create`
 * and again before `carts.checkout`, so that a lost reply or a reload is settled before the next
 * press. A lost checkout is never sent again.
 */
import { type Answer, type Ask, type Saved, random } from "./net.ts";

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
  /** `test` provider only: `widget` waits for its sheet. */
  test_outcome?: string;
}

interface Held {
  key: string;
  body: string;
  /** What was bought, to tell a repeat from the next purchase. */
  lines: string;
  id?: string;
  token?: string;
  /** `carts.checkout` went out: an order may exist, or still come. */
  sent?: boolean;
  /** When it was pressed, in milliseconds. */
  at: number;
}

/** A create's key is kept 24 hours: after that a lost one cannot be asked about. */
const KEY_LIFE = 86400000;
/** No checkout is this late: a cart still without an order then will never have one. */
const LATE = 600000;
/** Answers that leave a checkout's outcome open. */
const UNSETTLED = ["cart_completed", "idempotency_in_flight"];

/** `gone`: nothing is left of it. `busy`: another tab is paying. `left`: read and not ended. */
export interface Settled {
  is: "gone" | "order" | "busy" | "left" | "pending" | "unknown";
  lines: string;
  order?: any;
}

export function express(ask: Ask, kept: Saved, backup: Saved, create: (lines: unknown[]) => Record<string, unknown>, paid: (order: any) => void, word: (code: string) => string | undefined) {
  // One record per attempt, under its key: another tab's purchase is never written over.
  const name = (key: string) => `express.${key}`;
  // Where the lasting store refuses, the tab's own is tried, then memory: never is a purchase stopped.
  const write = (at: string, value: string | null) => {
    const lasting = kept.set(at, value);
    backup.set(at, lasting ? null : value);
  };
  const keep = (record: Held) => write(name(record.key), JSON.stringify(record));
  const stored = (at: string) => backup.get(at) ?? kept.get(at);
  const held = (): Held[] =>
    [...new Set([...kept.names("express."), ...backup.names("express.")])].flatMap((each) => {
      try {
        const record = JSON.parse(stored(each) ?? "null");
        return record ? [record as Held] : [];
      } catch {
        write(each, null);
        return [];
      }
    });

  /** The browser's locks this tab holds, by attempt. A closed or crashed tab frees its own. */
  const mine = new Map<string, () => void>();
  const free = (key: string) => {
    mine.get(key)?.();
    mine.delete(key);
  };
  /** Null where there are no locks to be had: some browsers have them and throw. */
  const claim = (key: string) =>
    new Promise<boolean | null>((got) => {
      if (mine.has(key)) return got(true);
      try {
        navigator.locks
          .request(`bloodshop.express.${key}`, { ifAvailable: true }, (lock) => {
            got(!!lock);
            return lock ? new Promise<void>((release) => mine.set(key, release)) : undefined;
          })
          .catch(() => got(null));
      } catch {
        got(null);
      }
    });
  const drop = (record: Held) => {
    write(name(record.key), null);
    free(record.key);
  };

  /** A refusal that says nothing was done. A 408 does not say that. */
  const refusal = (reply: Answer) => reply.status >= 400 && reply.status < 500 && reply.status !== 408 && !UNSETTLED.includes(reply.body?.code);

  /** The record with its cart, or null when there is none to be had now. */
  const made = async (record: Held): Promise<Held | null> => {
    const reply = await ask("POST", "/v1/carts", record.body, record.key, null);
    if (refusal(reply)) drop(record);
    if (!reply.body?.token) return null;
    const next = { ...record, id: (reply.body.cart ?? reply.body).id, token: reply.body.token };
    keep(next);
    return next;
  };

  /** Finds out what became of one attempt and, when `end` allows, ends it. */
  const look = async (start: Held, end: boolean): Promise<Settled> => {
    let record = start;
    const is = (is: Settled["is"], order?: any): Settled => ({ is, lines: record.lines, order });
    const gone = () => (drop(record), is("gone"));
    const placed = (order: any) => {
      drop(record);
      paid(order);
      return is("order", order);
    };
    if (!record.id) {
      if (!end) return is("left");
      const next = await made(record);
      if (!next) return is(stored(name(record.key)) === null ? "gone" : "unknown");
      record = next;
    }
    for (let turn = 0; turn < 3; turn++) {
      const read = await ask("GET", `/v1/carts/${record.id}`, undefined, null, record.token);
      if (read.status === 401 && read.body?.code === "session_ended") {
        kept.set("customer", null);
        continue;
      }
      // It can never be read: it must not hold express up for ever.
      if (read.status === 401 || read.status === 403 || read.status === 404) return gone();
      const cart = read.body?.cart ?? read.body;
      // Unreadable for a day: its order has expired or been paid, and the mail has gone.
      if (read.status !== 200 || !cart) return Date.now() - record.at > KEY_LIFE ? gone() : is("unknown");
      if (cart.status === "completed" && !cart.open_order) return placed(cart.placed ?? {});
      if (cart.status === "open" && !cart.open_order && Date.now() - record.at > LATE) return gone();
      if (!end) return is("left");
      if (cart.open_order) {
        // Made and not paid: it is ended, unless the money was faster.
        const body = JSON.stringify({ order: cart.open_order.id });
        const reply = await ask("POST", `/v1/carts/${record.id}/reopen`, body, random(), record.token);
        const { status, code, cart: after, order } = reply.body ?? {};
        if (status === "paid" || code === "order_fixed") {
          // Which order was paid is for the cart to say.
          const now = await ask("GET", `/v1/carts/${record.id}`, undefined, null, record.token);
          return placed((now.body?.cart ?? now.body)?.placed ?? after?.placed ?? { order_id: order?.id ?? cart.open_order.id });
        }
        return status === "open" ? gone() : is(status === "pending" ? "pending" : "unknown");
      }
      // No checkout went out, or the cart has been ended already.
      if (!record.sent || !cart.lines?.length) return gone();
      // The checkout may still be on its way: a line is taken out, so that it has an old version.
      const reply = await ask("DELETE", `/v1/carts/${record.id}/lines/${cart.lines[0].id}`, JSON.stringify({ version: cart.version }), random(), record.token);
      if (reply.status >= 200 && reply.status < 300) return gone();
      if (!["cart_completed", "version"].includes(reply.body?.code) && reply.status !== 404) break;
    }
    return is("unknown");
  };

  /** `press`: the shopper asked, which may end an attempt where the browser has no locks. */
  const settleOne = async (record: Held, press: boolean): Promise<Settled> => {
    if (!record.id && Date.now() - record.at > KEY_LIFE) {
      drop(record);
      return { is: "gone", lines: record.lines };
    }
    const paying = mine.has(record.key);
    const locked = await claim(record.key);
    if (locked === null) return look(record, press);
    if (!locked) {
      const seen = await look(record, false);
      return seen.is === "left" ? { ...seen, is: "busy" } : seen;
    }
    try {
      return await look(record, true);
    } finally {
      if (!paying) free(record.key);
    }
  };
  const settle = (press: boolean) => Promise.all(held().map((record) => settleOne(record, press)));

  /** One at a time: a second press while the first runs is the same purchase. */
  let buying: Promise<any> | undefined;
  /** This page's own last attempt. */
  let last: Held | undefined;
  /** What a page load started: a press waits for it first. */
  let settling: Promise<unknown> = Promise.resolve();
  const problem = (code: string) => ({ code, detail: word(code) });

  const purchase = async (wanted: Purchase): Promise<any> => {
    await settling;
    const { lines, ...press } = wanted;
    const bought = JSON.stringify(lines);
    const results = await settle(true);
    // The same thing again is that purchase; anything else is the next one.
    const same = results.find((each) => each.is === "order" && each.lines === bought);
    if (same) return { order: same.order, already_paid: true };
    if (results.some((each) => each.is === "busy" && each.lines === bought)) throw problem("paying_elsewhere");
    if (results.some((each) => each.is === "pending")) throw problem("confirming");
    if (results.some((each) => each.is === "unknown")) throw { code: "unreached" };
    const first: Held = { key: random(), body: JSON.stringify({ ...create(lines), express: true }), lines: bought, at: Date.now() };
    // Held from the press until the outcome is known.
    await claim(first.key);
    keep(first);
    last = first;
    let record = await made(first);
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
    record = { ...record, sent: true };
    keep(record);
    const reply = await ask("POST", `/v1/carts/${record.id}/checkout`, body, random(), record.token);
    if (reply.status >= 200 && reply.status < 300 && reply.body) {
      // Nothing left to pay: it is placed, and the next press is another purchase.
      if (!reply.body.payment || reply.body.payment.action?.kind === "none") drop(record);
      return reply.body;
    }
    // Refused: no order was made.
    if (refusal(reply)) drop(record);
    throw reply.body ?? { code: "unreached" };
  };

  return {
    settle: () => (settling = settle(false).catch(() => {})),
    /** Makes the cart and checks it out. Throws the server's problem, or `unreached`. */
    buy: (wanted: Purchase): Promise<any> => (buying ??= purchase(wanted).finally(() => (buying = undefined))),
    /** This page's order is placed or ended: nothing of it is left to settle. */
    done: () => last && drop(last),
  };
}
