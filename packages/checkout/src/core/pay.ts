/**
 * Paying: the press on "Pay", wallets, a bank's page and back, and the order shown after.
 * An order is made only of what was on screen at the press, a press never ends silent, and one
 * older than two minutes orders nothing.
 */
import { createShop, type CallOptions, type ShopProblem } from "../../../../sdk/src/index.ts";
import type { CheckoutInput, ExpressQuote, Order, OrderReply, PaymentCode, PaymentMethod } from "../../../../sdk/src/generated/types.ts";
import { random, saved } from "../../../../sdk/src/cart/net.ts";
import { adapterOf, addressOf, cardMessage, confirmMessage, endingOf, expressMessage, fieldMessage, hasField, loadMessage, payButtonMessage, payMessage, quoted, ready, submitMessage, type Run } from "./adapters.ts";
import { asPressed, stable, type Unsaved } from "./seen.ts";
import { statusOf } from "./status.ts";
import { failed, lost, type StoreParts } from "./store.ts";
import type { Cart, ExpressProduct, ExpressState, PaymentState } from "./types.ts";

const PRESS_LIFE = 120000;
/** A press this soon after the basket changed under it was for what stood there before. */
const LOOK = 1000;
/** Seconds after the provider was done at which the order is read; then the order is shown. */
const POLLS = [1, 2, 4, 8, 15, 30];

/** Wallet places on one page: an adapter keeps what it drew by the name of its box. */
let places = 0;

export function paying(store: StoreParts) {
  const { shop, options, kept, state, emit, note, event } = store;
  const now = {
    method: null as PaymentCode | null,
    fields: "none" as PaymentState["fieldsState"],
    own: false,
    busy: false,
    message: null as string | null,
    declined: false,
    cardWrong: false,
    confirming: false,
    taken: false,
    outcome: null as string | null,
  };
  /** How a `test` payment is to end: as chosen on the page, else as the site says. */
  const outcomeNow = () => now.outcome ?? options.testOutcome?.();
  const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const returnUrl = () => options.returnUrl ?? location.href.split("#")[0]!;
  const changed = (more: Partial<typeof now>) => {
    Object.assign(now, more);
    emit();
  };

  /** The order kept for this browser, so a reload or a bank's page finds it again. */
  const tokenOf = (id: string) => kept.get(`order.${id}`);
  const orderCall = (id: string): CallOptions => {
    const token = tokenOf(id);
    return token ? { tokens: { order: token } } : {};
  };
  const keepOrder = (id: string, token: string) => void kept.set(`order.${id}`, token);

  /** Kept lists, newest last: two tabs may pay at once, and neither takes the other's place. */
  const listed = (name: string) => (kept.get(name) ?? "").split(",").filter(Boolean);
  const list = (name: string, all: string[]) => void kept.set(name, all.slice(-5).join(",") || null);
  /** What this tab left for a bank's page with. */
  const tab = saved(options.publishableKey, () => sessionStorage);
  /** This order is being paid: `paying` is the newest of them, `also` those before it. */
  const begin = (id: string) => {
    const is = kept.get("paying");
    if (is === id) return;
    list("also", [...listed("also").filter((each) => each !== id), ...(is ? [is] : [])]);
    kept.set("paying", id);
  };
  /** It is not any more. Another tab's order stays where it is found again. */
  const over = (id: string) => {
    const also = listed("also").filter((each) => each !== id);
    if (kept.get("paying") === id) kept.set("paying", also.pop() ?? null);
    list("also", also);
    if (tab.get("paying") === id) tab.set("paying", null);
  };
  /** The checkout of this basket is answered: its key is not used again. */
  const answered = (cart: string | undefined) => {
    try {
      if (cart && JSON.parse(kept.get("sent") ?? "null")?.cart === cart) kept.set("sent", null);
    } catch {
      // Not ours to read.
    }
  };
  /** Which basket an order was made of: a sign-in may bring another one while it is being paid. */
  const madeOf = (order: string, cart: string) => list("from", [...listed("from").filter((each) => !each.startsWith(`${order} `)), `${order} ${cart}`]);
  const cartOf = (order: string) => listed("from").find((each) => each.startsWith(`${order} `))?.split(" ")[1];
  /** The page no longer has the basket this order was made of: the one it has is left alone. */
  const elsewhere = (id: string) => {
    const cart = cartOf(id);
    const is = kept.get("id");
    return !!cart && cart !== is && (!!is || !state.cart);
  };
  /** Rises when everything about the person is forgotten: nothing is asked for them any more. */
  let life = 0;
  /** The newest asking after each order; an older one of the same order stops. */
  const asks = new Map<string, object>();

  /** The order an order page pays, in place of the basket. */
  let target: string | null = null;
  const targeted = () => (target && state.order?.id === target ? state.order : null);
  /** What a press pays: the basket, or that order. */
  const subject = () => (target ? targeted() : state.cart);
  const setupOf = (provider: string | null | undefined) => subject()?.payment_setup.find((each) => each.provider === provider);
  /**
   * Revolut Pay is a way of its own only beside a card field: the embedded widget draws it itself.
   * The `test` provider has no button to draw for it.
   */
  const methods = (): PaymentMethod[] =>
    (subject()?.payment_methods ?? []).filter((each) => !each.express && !(each.kind === "button" && (each.provider === "test" || (each.provider === "revolut" && !hasField(setupOf("revolut"))))));
  /** Card fields first: they are what a page can show at once. */
  const method = () => methods().find((each) => each.code === now.method) ?? methods().find((each) => each.code === "card") ?? methods()[0] ?? null;

  /** The card goes into a field of ours: it needs an order at the provider before it is drawn. */
  const inField = () => {
    const chosen = method();
    return chosen?.code === "card" && chosen.kind !== "page" && hasField(setupOf(chosen.provider));
  };

  /**
   * The `test` provider's inputs need no session to be drawn: they stand from the start and keep
   * what is typed while the sum changes. Their session is made at the press.
   */
  const early = () => !target && inField() && method()?.provider === "test";
  const earlyKey = () => `early:${store.locale}`;
  /** The page holds an address or other details the server does not have: no button pays then. */
  let owed = false;

  // The card fields.
  let element: HTMLElement | null = null;
  let box: HTMLElement | null = null;
  let run: Run | null = null;
  let drawn = "";
  let drawing = 0;
  /** What waits for the adapter: `checked`, `ended`. */
  let hear: ((told: any) => void) | null = null;
  /** The number a provider's own button asked under. */
  let asked = 0;

  /** The session the field on screen was drawn for, with its token; null: none. */
  let session: { id: string; token: string | null } | null = null;
  /** An order that waits for the card to be submitted: its field stays, and nothing is ordered again. */
  let armed: { order: string; token: string; provider: string } | null = null;
  const armedNow = () => (armed && (target ? target === armed.order : state.cart?.open_order?.id === armed.order) ? armed : null);

  function undraw() {
    drawing++;
    if (run && box) run({ do: "remove", box: "card" }, () => {}, box);
    box?.remove();
    box = run = null;
    drawn = "";
    session = null;
    now.fields = "none";
    now.own = false;
    now.taken = false;
    now.cardWrong = false;
  }

  /** What belongs on screen: how to tell it from what is there, and the message that draws it. */
  function wanted(): { key: string; message: () => Promise<object | null> } | null {
    const cart = subject();
    const chosen = method();
    const setup = setupOf(chosen?.provider);
    if (!element || !cart || !chosen || !setup) return null;
    const due = cart.totals.due ?? cart.totals.total;
    if (chosen.code === "revolut_pay") {
      if (!hasField(setup) || !due?.amount) return null;
      const message = payButtonMessage(setup, store.locale, due);
      return { key: stable(message), message: async () => message };
    }
    if (chosen.code !== "card" || chosen.kind === "page") return null;
    if (!hasField(setup)) {
      const message = cardMessage(setup, store.locale, cart);
      return message && { key: stable(message), message: async () => message };
    }
    const at = cart.billing_address ?? cart.shipping_address;
    const billed = !!at?.postcode;
    const waiting = armedNow();
    if (waiting) return { key: `order:${waiting.token}`, message: async () => fieldMessage(setup, store.locale, waiting.token, billed) };
    // An order page draws once its order has answered `submit`.
    if (target) return null;
    const basket = cart as Cart;
    // Bound to no order: they stay, with what is typed, while an order of another tab holds the basket.
    if (early()) return { key: earlyKey(), message: async () => fieldMessage(setup, store.locale, "") };
    if (basket.status !== "open" || basket.open_order) return null;
    if (!statusOf(basket, { loading: false, confirming: false, done: false, unsaved: false, quotes: false }).ready) return null;
    return {
      key: stable({ cart: basket.id, due, use_credit: basket.use_credit, locale: store.locale, billed }),
      message: async () => {
        const made = await shop.payment.sessions_create(basket.id, { payment_method: "card", use_credit: basket.use_credit });
        session = { id: made.id, token: made.token };
        return made.token ? fieldMessage(setup, store.locale, made.token, billed) : null;
      },
    };
  }

  /** Draws the card fields when they belong on screen, and again when what they were drawn for changed. */
  function draw() {
    // While a press is on its way nothing is taken from under it, and a change not yet answered
    // does not throw away what was typed.
    if (now.busy || now.confirming || (!target && state.queue.length)) return;
    const next = wanted();
    if ((next?.key ?? "") === drawn) return;
    undraw();
    if (!next) return;
    drawn = next.key;
    now.fields = "loading";
    const at = drawing;
    const setup = setupOf(method()!.provider)!;
    const own = (box = element!.appendChild(document.createElement("div")));
    void (async () => {
      try {
        const adapter = await adapterOf(options.url, setup.provider);
        await ready(adapter, loadMessage(setup, store.locale, "card"), own);
        if (at !== drawing) return;
        const message = await next.message();
        if (at !== drawing) return;
        // Nothing to type: the money is already taken.
        if (!message) return changed({ fields: "ready", taken: true });
        const answer = await ready(adapter, message, own, (told) => {
          if (told.is === "authorise") {
            if (now.busy || now.confirming) return adapter({ do: "answer", box: "card", ask: told.ask }, () => {}, own);
            asked = told.ask;
            void press(true);
          } else hear?.(told);
        });
        if (at !== drawing) return;
        run = adapter;
        changed({ fields: "ready", own: !!answer.own });
      } catch (problem) {
        if (at !== drawing) return;
        own.remove();
        changed({ fields: "failed", message: (problem as ShopProblem).detail ?? now.message });
      }
    })();
  }

  const unsaved = (): Unsaved => {
    const out: Unsaved = { adds: [], sets: {}, edits: {}, patch: {} };
    for (const write of state.queue) {
      if (write.kind === "add") out.adds.push({ ...write.item, quantity: write.then ?? write.item.quantity ?? 1 });
      else if (write.kind === "set") out.sets[write.line] = write.quantity;
      else if (write.kind === "edit") out.edits[write.line] = { ...out.edits[write.line], ...write.change };
      else Object.assign(out.patch, write.patch);
    }
    return out;
  };

  /** A press not yet sent is called off: something done before it did not happen. */
  let off = false;
  const askAgain = () => {
    if (now.busy) off = true;
  };

  function end(code: string | null, message: string | null = null) {
    if (run && box && asked) run({ do: "answer", box: "card", ask: asked }, () => {}, box);
    asked = 0;
    changed({ busy: false, message });
    if (code) note("pay", code, null, message);
  }

  /** False: the card fields refused what is typed. */
  async function checked(fromProvider: boolean): Promise<boolean> {
    if (fromProvider || !run || !box || now.own || method()?.code !== "card") return true;
    const told = await new Promise<any>((done) => {
      hear = done;
      run!({ do: "check", box: "card" }, done, box!);
    });
    if (told.error && inField()) now.cardWrong = true;
    return !(told.error || told.is === "failed");
  }

  /** Pays the unpaid order of an order page. One key for the press: asked twice, charged once. */
  async function payOrder(fromProvider: boolean) {
    const order = targeted();
    const chosen = method();
    const due = order?.totals.due;
    if (!order || !due || (due.amount > 0 && !chosen)) return end("ask_again");
    if (!fromProvider && chosen?.code === "card" && now.fields === "loading") return end("ask_again");
    const at = Date.now();
    changed({ busy: true, message: null, declined: false, cardWrong: false });
    if (!fromProvider) asked = 0;
    try {
      if (!(await checked(fromProvider))) return end(null);
      const code: PaymentCode = due.amount === 0 ? "none" : chosen!.code;
      const outcome = outcomeNow();
      const body = { payment_method: code, return_url: returnUrl(), expected_due: due.amount, ...(chosen?.provider === "test" && outcome && { test_outcome: outcome }) };
      const call = { ...orderCall(order.id), idempotencyKey: random() };
      // Paying an order leaves the basket as it is, unless it is the order made of this basket:
      // kept, because a bank's page may come in between.
      kept.set("beside", order.id);
      if (state.cart?.open_order?.id === order.id) madeOf(order.id, state.cart.id);
      event({ type: "payment_tried", method: code, total: order.totals.total });
      for (let wait = 1000; ; wait *= 2) {
        try {
          return await placed(await shop.orders.pay(order.id, body, call));
        } catch (problem) {
          if (!lost(problem)) {
            const { code: refused, detail } = problem as ShopProblem;
            await show(order.id);
            return end(refused === "price_changed" ? "total_changed" : refused, detail);
          }
        }
        if (Date.now() - at >= PRESS_LIFE) return end("check_orders");
        await sleep(wait);
      }
    } catch (problem) {
      end((problem as ShopProblem).code ?? "network_error", failed(problem).message);
    }
  }

  async function press(fromProvider = false) {
    if (now.busy || now.confirming) return;
    if (owed && !target) return end("ask_again");
    if (!target && state.changed) {
      if (Date.now() - state.changed.at < LOOK) return end(null);
      // Seen and pressed: agreed to.
      state.changed = null;
    }
    const waiting = armedNow();
    if (waiting && inField()) return again(waiting);
    armed = null;
    if (target) return payOrder(fromProvider);
    const cart = state.cart;
    const chosen = method();
    if (!cart?.totals.total || cart.blockers.some((each) => each.code !== "express_order" && each.code !== "cart_completed") || (!cart.lines.length && !state.queue.length)) {
      return end("ask_again");
    }
    // Card fields still on their way are not paid around.
    if (!fromProvider && chosen?.code === "card" && now.fields === "loading") return end("ask_again");
    // A field that is not on screen yet has had no card typed into it: nothing is ordered.
    if (inField() && now.fields === "none") {
      if (cart.open_order) await change();
      return end("ask_again");
    }
    const at = Date.now();
    const seen = { cart, unsaved: unsaved() };
    const total = cart.totals.total.amount;
    const due = cart.totals.due?.amount ?? total;
    off = false;
    changed({ busy: true, message: null, declined: false, cardWrong: false });
    if (!fromProvider) asked = 0;
    try {
      if (!(await checked(fromProvider))) return end(null);
      await Promise.race([store.drain(), sleep(PRESS_LIFE)]);
      // Found changed while the press was on its way: that is said first.
      if (state.changed) {
        await giveBack();
        return end(null);
      }
      let fresh = state.cart;
      if (off || !fresh || Date.now() - at >= PRESS_LIFE) return end("ask_again");
      const same = (is: Cart) => {
        const owed = is.use_credit || (is.gift_cards?.length ?? 0) > 0;
        if (is.totals.total?.amount !== total || (owed && is.totals.due?.amount !== due)) return "total_changed";
        return asPressed(seen.cart, seen.unsaved, is, false) ? null : "ask_again";
      };
      let why = same(fresh);
      if (why) return end(why);
      if (fresh.open_order) {
        const ok = await change();
        if (!ok) return end("ask_again");
        // Another address or sum came back with the basket: that is said first.
        if (state.changed) return end(null);
        fresh = state.cart!;
        why = same(fresh);
        if (why) return end(why);
      }
      if (due !== 0 && early()) {
        const made = await shop.payment.sessions_create(fresh.id, { payment_method: "card", use_credit: fresh.use_credit });
        session = { id: made.id, token: made.token };
      }
      // Something typed while the answer was on its way: the press was not for that.
      if (off || owed) return end("ask_again");
      await checkout(fresh, due === 0 ? "none" : (chosen?.code ?? "card"), at);
    } catch (problem) {
      const { code } = problem as ShopProblem;
      // The basket is not as this page has it, as when another tab ordered it: it is read and shown.
      if (code === "invalid_state") {
        await store.read();
        return end(state.changed ? null : "ask_again");
      }
      if (code === "payment_in_progress" && state.cart) return settling(state.cart, failed(problem).message);
      end(code ?? "network_error", failed(problem).message);
    }
  }

  /**
   * Money of this basket may be on its way, as from a card sent in another tab. Nothing is paid
   * again: the card payment is asked after until it is taken, and then its order is made.
   */
  async function settling(cart: Cart, detail: string | null): Promise<unknown> {
    changed({ confirming: true, busy: false, message: null });
    const mine = life;
    // By the clock too: slow answers, or one that never comes, do not stretch the wait.
    const until = Date.now() + PRESS_LIFE;
    for (const wait of POLLS) {
      await sleep(wait * 1000);
      if (mine !== life) return;
      const left = until - Date.now();
      if (left <= 0) break;
      let made;
      try {
        made = await Promise.race([shop.payment.sessions_create(cart.id, { payment_method: "card", use_credit: cart.use_credit }), sleep(left).then(() => null)]);
        if (mine !== life) return;
        if (!made) break;
      } catch (problem) {
        const { code } = problem as ShopProblem;
        if (lost(problem) || code === "payment_in_progress" || code === "unavailable") continue;
        // Ordered meanwhile, or taken for another sum: the basket is read and it is said.
        await store.read();
        if (mine !== life) return;
        changed({ confirming: false });
        // A shop closed meanwhile refuses the basket (`cart_not_ready`), which says nothing of the
        // payment: it is still on its way.
        if (statusOf(state.cart, { loading: false, confirming: false, done: false, unsaved: false, quotes: false }).step === "unavailable") return end("payment_in_progress", detail);
        return end(code, failed(problem).message);
      }
      await store.read();
      if (mine !== life) return;
      changed({ confirming: false });
      // It can still be paid, so nothing was taken: the shopper may press again.
      if (made.token || !state.cart) return end("ask_again");
      session = { id: made.id, token: null };
      changed({ method: "card", busy: true });
      return checkout(state.cart, "card", Date.now());
    }
    changed({ confirming: false });
    end("payment_in_progress", detail);
  }

  /** Submits the card for an order that exists, after a try that did not pay it. */
  async function again(waiting: NonNullable<typeof armed>) {
    if (now.fields !== "ready") return end("ask_again");
    changed({ busy: true, message: null, declined: false, cardWrong: false });
    try {
      if (!(await checked(false))) return end(null);
      const order = await shop.orders.get(waiting.order, orderCall(waiting.order));
      if (order.status !== "pending_payment") return done(order);
      // The provider is working on a payment of it: the card is not sent a second time.
      if (working(order)) return confirm(order.id);
      await submit(order, waiting);
    } catch (problem) {
      end((problem as ShopProblem).code ?? "network_error", failed(problem).message);
    }
  }

  /** The key of a checkout without an answer is kept: the same cart and version make one order. */
  function keyFor(cart: Cart): string {
    try {
      const sent = JSON.parse(kept.get("sent") ?? "null");
      if (sent?.cart === cart.id && sent.version === cart.version && sent.session === (session?.id ?? null)) return sent.key;
    } catch {
      // Not ours to read.
    }
    const key = random();
    kept.set("sent", JSON.stringify({ cart: cart.id, version: cart.version, session: session?.id ?? null, key }));
    return key;
  }

  async function checkout(cart: Cart, code: PaymentCode, at: number): Promise<unknown> {
    const total = cart.totals.total!.amount;
    const outcome = outcomeNow();
    const chosen = methods().find((each) => each.code === code);
    const body: CheckoutInput = {
      version: cart.version,
      payment_method: code,
      expected_total: total,
      expected_due: cart.totals.due?.amount ?? total,
      use_credit: cart.use_credit,
      return_url: returnUrl(),
      ...(chosen?.provider === "test" && outcome && { test_outcome: outcome }),
      ...(code === "card" && inField() && session && { payment_session: session.id }),
    };
    // Signed out in another tab at this moment: no key is left behind for who comes next.
    if (kept.get("id") !== cart.id) return end("ask_again");
    const key = keyFor(cart);
    const token = kept.get("token");
    const mine = life;
    event({ type: "payment_tried", method: code, total: cart.totals.total });
    for (let wait = 1000; ; wait *= 2) {
      // After a sign-in to another basket nothing is ordered any more, only asked.
      if (kept.get("id") === cart.id) try {
        const made = await shop.carts.checkout(cart.id, body, { idempotencyKey: key });
        madeOf(made.order.id, cart.id);
        return await placed(made);
      } catch (problem) {
        if (!lost(problem)) {
          answered(cart.id);
          const { code: refused, detail } = problem as ShopProblem;
          // The session may be over with the refusal: the field is asked for anew.
          if (session && !early()) undraw();
          await store.read();
          await giveBack();
          if (refused === "payment_in_progress" && state.cart) return settling(state.cart, detail);
          return end(refused === "price_changed" ? "total_changed" : refused === "version" ? "ask_again" : refused, detail);
        }
        state.offline = true;
        emit();
      }
      // Nothing came back: the cart says whether an order was made.
      await sleep(wait);
      const read = await store.read();
      // The basket read as ordered, and its order is being asked for.
      if (mine !== life || now.confirming) return;
      let is = read ? state.cart : null;
      const other = read && is?.id !== cart.id;
      if (other) {
        try {
          is = await shop.carts.get(cart.id, {}, token ? { tokens: { cart: token } } : {});
        } catch (problem) {
          if (!lost(problem) && (problem as ShopProblem).status !== 429) return end("check_orders");
          is = null;
        }
        if (mine !== life) return;
      }
      if (!is) {
        if (Date.now() - at >= PRESS_LIFE) return end("check_orders");
        continue;
      }
      const made = is.open_order ?? (is.placed && { id: is.placed.order_id, order_token: is.placed.order_token });
      if (made) {
        if (made.order_token) keepOrder(made.id, made.order_token);
        madeOf(made.id, cart.id);
        end("check_orders");
        return confirm(made.id);
      }
      // The request without an answer may still be at work.
      if (other && wait < 8000) continue;
      if (other || is.version !== cart.version || Date.now() - at >= PRESS_LIFE) return end("ask_again");
    }
  }

  async function placed(made: OrderReply) {
    const { order, payment } = made;
    keepOrder(order.id, made.order_token);
    kept.set("last_order", JSON.stringify({ id: order.id, number: order.number, url: "" }));
    const action = payment?.action;
    if (payment?.status === "failed") return declined(order.id, payment.message);
    if (!action || action.kind === "none") return order.status === "pending_payment" && payment?.next === "wait" ? confirm(order.id) : done(order);
    if (action.url) {
      begin(order.id);
      tab.set("paying", order.id);
      return location.assign(action.url);
    }
    if (action.kind === "submit" && action.token && action.provider) {
      const waiting = (armed = { order: order.id, token: action.token, provider: action.provider });
      // The field on screen was drawn for this order: the card goes now. Else it is drawn first.
      if (run && box && session?.token === waiting.token) {
        drawn = `order:${waiting.token}`;
        return submit(order, waiting);
      }
      undraw();
      await store.read();
      return end("ask_again");
    }
    if (action.kind !== "widget") return confirm(order.id);
    let message = payMessage(action, payment!.id, returnUrl(), outcomeNow() ?? "paid", asked);
    // A way to pay with no fields on the page: its adapter is loaded for this one step.
    if (!run || !box) {
      const setup = subject()?.payment_setup.find((each) => each.provider === action.provider);
      if (!setup) return end("check_orders");
      const own = (box = (element ?? document.body).appendChild(document.createElement("div")));
      run = await adapterOf(options.url, setup.provider);
      await ready(run, loadMessage(setup, store.locale, "card"), own);
      // The `test` adapter is told where to answer by its `card`.
      if (setup.provider === "test") await ready(run, { do: "card", box: "card" }, own, (each) => hear?.(each));
      if (setup.provider === "stripe") message = { do: "confirm", box: "card", secret: action.token };
      drawn = "";
    }
    // Revolut takes an order's token only as the answer to its widget's own button.
    if (!message || (action.provider === "revolut" && !asked)) return end("check_orders");
    begin(order.id);
    asked = 0;
    const told = await outcomeOf(order.id, message);
    if (told.is === "gone") return;
    const ending = told.is === "failed" ? "waiting" : endingOf(action.provider ?? "", told);
    if (ending === "approved" || ending === "waiting") return confirm(order.id);
    over(order.id);
    const is = await shop.orders.get(order.id, orderCall(order.id)).catch(() => null);
    if (is && is.status !== "pending_payment") return done(is);
    await store.read();
    // Refused or closed while the order still waits on a payment: it may succeed, so nothing is called refused.
    if (working(is) || (ending === "declined" && is?.payment?.next === "wait")) return confirm(order.id);
    if (ending === "declined") return declined(order.id, is?.payment?.message ?? told.error?.message ?? null);
    end(null, told.error?.message ?? null);
  }

  /**
   * Sends `message` and waits for how the provider ends. A bank's check may take minutes, so
   * nothing is paid again: the order is read meanwhile, and after ten silent minutes it is shown.
   */
  async function outcomeOf(id: string, message: object): Promise<any> {
    let open = true;
    const mine = life;
    const told = new Promise<any>((heard) => {
      hear = (each) => (each.is === "ended" || each.is === "failed") && heard(each);
      run!(message, (each) => hear?.(each), box!);
    });
    const watched = (async () => {
      for (let reads = 0; reads < 60; reads++) {
        await sleep(10000);
        if (mine !== life) return { is: "gone" };
        if (!open) break;
        const order = await shop.orders.get(id, orderCall(id)).catch(() => null);
        if (order && order.status !== "pending_payment") return { is: "ended", status: "approved" };
      }
      return { is: "ended", status: "waiting" };
    })();
    const first = await Promise.race([told, watched]);
    open = false;
    // Signed out or another basket meanwhile: that order is not this page's any more.
    return mine === life ? first : { is: "gone" };
  }

  async function submit(order: Order, waiting: NonNullable<typeof armed>) {
    begin(order.id);
    const told = await outcomeOf(order.id, submitMessage(waiting.provider, waiting.token, outcomeNow() ?? "paid", order));
    if (told.is === "gone") return;
    // The field could not send it: nothing was taken, and it is drawn again.
    if (told.is === "failed") {
      over(order.id);
      undraw();
      return end("ask_again", told.message ?? null);
    }
    const ending = endingOf(waiting.provider, told);
    if (ending === "approved" || ending === "waiting") return confirm(order.id);
    over(order.id);
    const is = await shop.orders.get(order.id, orderCall(order.id)).catch(() => null);
    if (is && is.status !== "pending_payment") return done(is);
    await store.read();
    if (working(is) || (ending === "declined" && is?.payment?.next === "wait")) return confirm(order.id);
    // The order and its field stay: the next press sends the card for this same order.
    if (ending === "invalid" && waiting.provider !== "stripe") {
      now.cardWrong = true;
      return end(null);
    }
    if (ending !== "declined") return end(null, told.error?.message ?? told.error ?? null);
    // An order page keeps its field for another try; a basket is given back.
    if (!target) return declined(order.id, is?.payment?.message ?? told.error ?? null);
    event({ type: "declined", method: "card" });
    changed({ busy: false, declined: true, message: is?.payment?.message ?? told.error ?? null });
  }

  async function declined(id: string, message?: string | null) {
    armed = null;
    over(id);
    event({ type: "declined", method: method()?.code ?? null });
    const other = elsewhere(id);
    if (other || kept.get("beside") !== id) answered(cartOf(id));
    // An order paid beside the basket is read again; the basket and its own order stay.
    if (other || kept.get("beside") === id || !cartOf(id)) await show(id);
    else {
      await store.read();
      // The basket is the shopper's again at once, so the next press is for what is on screen: a
      // closed cart does not show all of it (a code that was not taken). An order another tab has
      // made of it since is not this one's to end.
      if (state.cart?.open_order?.id === id) await change();
      // A field or button drawn for the ended order is drawn again; inputs bound to none stay as typed.
      if (early() && run && box) drawn = earlyKey();
      else undraw();
    }
    asked = 0;
    changed({ busy: false, confirming: false, declined: true, message: message ?? null });
  }

  const revolut = (order: Order | null) => order?.payment?.action?.provider === "revolut";
  /** Revolut is working on a payment of it: nothing may be sent or offered again. */
  const working = (order: Order | null) => revolut(order) && order?.payment?.next === "wait";

  /** Reads until the order says what became of its payment; after a minute it is shown as it is. */
  async function confirm(id: string) {
    begin(id);
    changed({ confirming: true, busy: false });
    // Goes on over a sign-in; ends when the person is forgotten or a newer asking has begun.
    const mine = {};
    asks.set(id, mine);
    const stopped = () => asks.get(id) !== mine;
    let waited = false;
    for (const wait of [0, ...POLLS]) {
      await sleep(wait * 1000);
      if (stopped()) return;
      const order = await shop.orders.get(id, orderCall(id)).catch(() => null);
      if (stopped()) return;
      if (!order) continue;
      if (order.status === "cancelled") return declined(id, order.cancel_message);
      if (order.status !== "pending_payment") return done(order);
      if (order.payment?.status === "failed") return declined(id, order.payment.message);
      // The provider's last word was no: paying again is offered at once, not after a minute.
      waited ||= working(order);
      if (waited && (order.payment?.status === "cancelled" || order.payment?.next === "pay_again")) return declined(id, order.payment.error_code ? order.payment.message : null);
      if (order.payment?.error_code && location.search.includes(order.payment.id)) return wants === id ? changed({ confirming: false, declined: true, message: order.payment.message ?? null }) : declined(id, order.payment.message); // Refused on the bank's page this one came back from.
    }
    const order = await shop.orders.get(id, orderCall(id)).catch(() => null);
    if (stopped()) return;
    if (order && order.status !== "pending_payment") return done(order);
    // Nothing says it was paid: the basket stays, and the order is there to look at.
    if (order) {
      over(id);
      state.order = order;
      state.orderError = null;
    }
    changed({ confirming: false, message: null });
    note("pay", "check_orders");
  }

  function done(order: Order) {
    const cart = cartOf(order.id);
    over(order.id);
    answered(cart);
    kept.set("placed", order.id);
    state.order = order;
    state.orderError = null;
    if (order.status !== "cancelled" && !listed("announced").includes(order.id)) {
      list("announced", [...listed("announced"), order.id]);
      event({ type: "paid", number: order.number, total: order.totals.total, codes: order.discounts.flatMap((each) => (each.code && each.applied ? [each.code] : [])), paymentStatus: order.payment_status });
    }
    undraw();
    Object.assign(now, { busy: false, confirming: false, declined: false, message: null });
    // Only the basket it was made of is left: a product bought by a wallet has none here.
    if (cart && !elsewhere(order.id)) store.leaveCart(cart);
    store.tell();
    emit();
  }

  /**
   * After a press that another tab's unpaid order stopped: a card field drawn for the basket went
   * with that order, so it is ended now and the next press finds the field.
   */
  async function giveBack() {
    if (state.cart?.open_order && inField() && !early() && (await change())) undraw();
  }

  /** Ends an unpaid order, which gives the basket back. False: it could not be. */
  async function change(): Promise<boolean> {
    const cart = state.cart;
    if (!cart?.open_order) return true;
    const order = cart.open_order;
    if (order.order_token) keepOrder(order.id, order.order_token);
    try {
      const back = await shop.carts.reopen(cart.id, { order_id: order.id });
      if (back.status === "paid") {
        madeOf(order.id, cart.id);
        await confirm(order.id);
        return false;
      }
      if (back.status === "pending") return false;
      answered(cart.id);
      over(order.id);
      // The order that was on screen is ended with it.
      if (state.order?.id === order.id) state.order = null;
      if (back.cart) {
        store.compare(back.cart);
        store.adopt(back.cart);
      }
      else await store.read();
      emit();
      return !state.cart?.open_order;
    } catch (problem) {
      if (!lost(problem)) await store.read();
      return false;
    }
  }

  /** The order a page asked for by its id, beside the basket's own. */
  let wants: string | null = null;

  /** A link's token is kept once the shop has taken it: one cut short does not replace a good one. */
  async function openOrder(id: string, token?: string): Promise<Order> {
    if (!token || token === tokenOf(id)) return shop.orders.get(id, orderCall(id));
    const at = store.time();
    try {
      const order = await shop.orders.get(id, { tokens: { order: token } });
      if (at === store.time()) keepOrder(id, token);
      return order;
    } catch (problem) {
      if (lost(problem) || !tokenOf(id)) throw problem;
      return shop.orders.get(id, orderCall(id));
    }
  }

  async function show(id?: string, token?: string) {
    if (!id) return;
    wants = id;
    state.orderLoading = true;
    state.orderError = null;
    emit();
    const at = store.time();
    try {
      // A sign-in that has ended is forgotten by now: a guest reads it by the order's own token.
      const order = await openOrder(id, token).catch((problem) => (problem.code === "session_ended" ? openOrder(id, token) : Promise.reject(problem)));
      if (at === store.time()) state.order = order;
    } catch (problem) {
      if (at === store.time()) state.orderError = failed(problem);
    }
    state.orderLoading = false;
    emit();
  }

  /**
   * After a load: an order being paid is read; a placed one not yet left is shown. A page that
   * asked for another order gets that one alone: the kept ones wait for the checkout page.
   */
  async function resume() {
    const under = [...listed("also"), ...listed("paying")];
    const left = tab.get("paying");
    tab.set("paying", null);
    // Another tab has heard already that it is paid.
    if (left && !wants && listed("announced").includes(left)) return show(left);
    const paid = wants ? under.find((each) => each === wants) : left && tokenOf(left) ? left : under.pop();
    if (paid) return void confirm(paid);
    const shown = kept.get("placed");
    if (shown && !wants && !state.stale && !state.cart?.lines.length) await show(shown);
  }

  // Wallets.
  function express(holder: HTMLElement, product: ExpressProduct | undefined, say: (state: ExpressState) => void) {
    let gone = false;
    const name = `express-${++places}`;
    const made: { run: Run; box: HTMLElement }[] = [];
    const current: ExpressState = { state: "loading", busy: false, message: null };
    const tell = (more: Partial<ExpressState>) => !gone && say({ ...Object.assign(current, more) });
    /** A product's wallet makes a cart of its own, whose tokens never replace the basket's. */
    const own = product
      ? createShop({
          url: options.url,
          key: options.publishableKey,
          // The signed-in customer buys as themself.
          storage: { get: (kind) => (kind === "customer" ? kept.get("customer") : undefined), set: () => {} },
          retries: 1,
        })
      : shop;
    const item = product && {
      quantity: product.quantity ?? 1,
      ...(product.sku ? { sku: product.sku } : { variant_id: product.variant ?? null }),
      ...(product.configuration && { answers: product.configuration as never }),
    };
    const market = { ...(options.market && { market: options.market }), ...(store.locale && { locale: store.locale }) };
    let last: ExpressQuote | null = null;
    /** `express_quote` reads the basket with its token, which the generated client does not send there. */
    const quoter = createShop({
      url: options.url,
      key: options.publishableKey,
      storage: { get: (kind) => (kind === "customer" ? kept.get("customer") : undefined), set: () => {} },
      retries: 1,
      fetch: (input, init) => {
        const token = !item && kept.get("token");
        return fetch(input, token ? { ...init, headers: { ...(init.headers as Record<string, string>), "Cart-Token": token } } : init);
      },
    });
    const quote = (where: any = {}, rate?: string) =>
      quoter.carts.express_quote({
        ...(item ? { lines: [item], ...market } : { cart_id: state.cart!.id }),
        ...(where.country && { country: where.country }),
        ...(!where.country && product?.country && { country: product.country }),
        ...(where.state && { region: where.state }),
        ...(where.city && { city: where.city }),
        ...(where.postal_code && { postcode: where.postal_code }),
        ...(rate && { shipping_option: rate }),
      });

    async function authorise(provider: string, adapter: Run, at: HTMLElement, told: any) {
      const send = (token: string | null, payment = "") => adapter(confirmMessage(provider, name, told.ask, payment, token, returnUrl()), heard, at);
      const shipping = addressOf(told.shipping);
      const billing = told.billing?.lines?.some(Boolean) || told.billing?.address?.line1 ? addressOf(told.billing, told.shipping?.name) : null;
      const email = told.billing?.email ?? "";
      // A sheet for a basket that is collected asks for no address.
      const collected = !item && !!state.cart?.shipping_options.some((each) => each.selected && each.kind === "collect");
      if ((!shipping && !collected) || !email || !last?.totals.total) return send(null);
      tell({ busy: true, message: null });
      try {
        let cart = state.cart!;
        let token: string | undefined;
        if (item) {
          const created = await own.carts.create({ lines: [item], ...store.newCart(), express: true });
          cart = created.cart;
          token = created.token;
        } else {
          await store.drain();
          cart = state.cart!;
          // Changed after the sheet was opened: it does not show that.
          if (state.changed && state.changed.at > (opened || Date.now() - LOOK)) {
            opened = 0;
            send(null);
            return tell({ busy: false });
          }
          state.changed = null;
          // The basket could not be read; or an address was saved and the page shows another, or a part of it emptied.
          if (state.stale || state.queue.length || (owed && cart.shipping_address)) {
            send(null);
            tell({ busy: false });
            return note("pay", "ask_again");
          }
          if (cart.open_order && !(await change())) return send(null);
          if (state.changed) {
            opened = 0;
            send(null);
            return tell({ busy: false });
          }
          cart = state.cart!;
        }
        const reply = await own.carts.checkout(
          cart.id,
          {
            version: cart.version,
            payment_method: told.wallet,
            expected_total: last.totals.total.amount,
            expected_due: last.due?.amount ?? last.totals.total.amount,
            use_credit: cart.use_credit,
            return_url: returnUrl(),
            express: {
              email,
              ...((told.shipping?.phone || told.billing?.phone) && { phone: told.shipping?.phone || told.billing.phone }),
              ...(shipping && !collected && { shipping_address: shipping }),
              ...(billing && { billing_address: billing }),
              ...((told.rate || last.shipping_option) && { shipping_option: told.rate || last.shipping_option! }),
            },
          },
          token ? { tokens: { cart: token } } : {},
        );
        const { order, payment } = reply;
        order_ = order.id;
        basket = !item;
        if (item) kept.set("beside", order.id);
        else madeOf(order.id, cart.id);
        keepOrder(order.id, reply.order_token);
        begin(order.id);
        event({ type: "payment_tried", method: told.wallet, total: order.totals.total });
        const secret = payment?.action?.token ?? "";
        send(provider === "test" && payment?.action?.kind === "widget" ? secret || "test" : secret, payment?.id);
        if (!secret && !(provider === "test" && payment?.action)) finish(order.id);
      } catch (problem) {
        send(null);
        opened = 0;
        if (!item) {
          // The press closes the card field's session: the field is drawn again.
          if (session) undraw();
          await store.read();
          emit();
        }
        // Money of this basket may be on its way: waited for as after the Pay button.
        if (!item && (problem as ShopProblem).code === "payment_in_progress" && state.cart) {
          tell({ busy: false, message: null });
          return settling(state.cart, failed(problem).message);
        }
        // What changed is said by the page.
        tell({ busy: false, message: !item && state.changed ? null : failed(problem).message });
      }
    }
    let order_ = "";
    let basket = true;
    /** When the sheet on screen first asked for sums; 0: none is open. */
    let opened = 0;
    async function finish(id: string) {
      order_ = "";
      tell({ busy: false });
      return confirm(id);
    }

    /** What the sheet has asked about. One that names only a delivery keeps the address. */
    let where: any = {};
    let rate: string | undefined;
    let turn = 0;
    let heard: (told: any) => void = () => {};
    void (async () => {
      try {
        if (!item && (!state.cart?.lines.length || state.cart.status !== "open")) return tell({ state: "none" });
        last = await quote();
        const providers = [...new Set(last.payment_methods.filter((each) => each.express && each.provider).map((each) => each.provider!))];
        for (const provider of providers) {
          const setup = last.payment_setup.find((each) => each.provider === provider);
          const message = setup && expressMessage(setup, store.locale, name, last);
          if (!message || gone) continue;
          const at = holder.appendChild(document.createElement("div"));
          at.style.cssText = "display:flex;gap:8px;flex:1";
          try {
            const adapter = await adapterOf(options.url, provider);
            await ready(adapter, loadMessage(setup, store.locale, name), at);
            heard = async (told) => {
              if (told.is === "quote") {
                opened ||= Date.now();
                if (told.address?.country) where = told.address;
                if (told.rate) rate = told.rate;
                const mine = ++turn;
                const got = await quote(where, rate).catch(() => null);
                // Only a usable quote of the newest question is what the shopper is shown.
                const usable = mine === turn && got?.status === "ok" ? got : null;
                if (usable) last = usable;
                adapter(quoted(provider, name, told.ask, usable), heard, at);
              } else if (told.is === "authorise") await authorise(provider, adapter, at, told);
              else if (told.is === "failed") tell({ busy: false, message: told.message ?? null });
              else if (told.is === "ended" && order_) {
                opened = 0;
                const ending = endingOf(provider, told);
                if (ending === "approved" || ending === "waiting") return finish(order_);
                const id = order_;
                order_ = "";
                over(id);
                if (basket && !elsewhere(id) && (await store.read())) await change();
                // `none` is refused once money was taken: an order that was paid after all stays.
                else await shop.orders.cancel(id, { refund: "none" }, orderCall(id)).catch(() => {});
                tell({ busy: false, message: told.error?.message ?? null });
              } else if (told.is === "ended") {
                opened = 0;
                tell({ busy: false });
              }
            };
            const drawn = await ready(adapter, message, at, (told) => void heard(told));
            if (!drawn.available) at.remove();
            else made.push({ run: adapter, box: at });
          } catch {
            at.remove();
          }
        }
        tell({ state: made.length ? "ready" : "none" });
      } catch (problem) {
        tell({ state: "none", message: failed(problem).message });
      }
    })();
    return () => {
      gone = true;
      for (const each of made) {
        each.run({ do: "remove", box: name }, () => {}, each.box);
        each.box.remove();
      }
      holder.replaceChildren();
      // Revolut's `remove` takes its card widget with it: that one is drawn again.
      if (made.length && method()?.provider === "revolut") {
        undraw();
        emit();
      }
    };
  }

  return {
    /** An order page takes the card fields and the press; undefined gives them back. */
    payFor(order?: { id: string; token?: string }) {
      if ((order?.id ?? null) === target) return;
      const held = now.busy || now.confirming;
      // A press on its way is not moved to another order; a page left gives the basket back.
      if (held && order) return;
      if (!held) undraw();
      target = order?.id ?? null;
      Object.assign(now, { method: null, message: null, declined: false });
      emit();
      if (order && state.order?.id !== order.id) void show(order.id, order.token);
    },
    state(): PaymentState {
      draw();
      const cart = subject();
      return {
        methods: methods(),
        withheld: cart?.withheld_methods ?? [],
        method: method()?.code ?? null,
        fieldsState: now.fields,
        ownButton: now.own,
        amount: (!target && (state.queue.length || state.stale)) || cart?.total_is_partial ? null : (cart?.totals.due ?? cart?.totals.total ?? null),
        taken: now.taken,
        busy: now.busy,
        message: now.message,
        declined: now.declined,
        cardWrong: now.cardWrong,
        testOutcome: method()?.provider === "test" ? (outcomeNow() ?? "paid") : null,
      };
    },
    choose(code: PaymentCode) {
      changed({ method: code, message: null, declined: false, cardWrong: false });
    },
    chooseTestOutcome(outcome: string) {
      changed({ outcome });
    },
    mountFields(next: HTMLElement | null) {
      if (next === element) return;
      undraw();
      element = next;
      emit();
    },
    press: () => void press(),
    owe(is: boolean) {
      owed = is;
    },
    change,
    express,
    show,
    resume,
    orderCall,
    askAgain,
    reopenFirst: () => {
      if (now.message || now.declined) Object.assign(now, { message: null, declined: false });
    },
    blocksEdits: () => now.busy || now.confirming,
    confirming: () => now.confirming,
    waiting: () => now.busy || !!kept.get("sent") || !!kept.get("paying"),
    async ordered(id: string, token: string, cart: string) {
      keepOrder(id, token);
      madeOf(id, cart);
      await confirm(id);
    },
    closeOrder() {
      if (!state.order) return;
      kept.set("placed", null);
      state.order = null;
      state.orderError = null;
    },
    /** Back from the browser's cache: the press that left the page is over. */
    returned() {
      changed({ busy: false });
    },
    forget() {
      life++;
      asks.clear();
      off = true;
      asked = 0;
      undraw();
      target = null;
      armed = null;
      Object.assign(now, { busy: false, confirming: false, declined: false, message: null, method: null });
    },
  };
}
