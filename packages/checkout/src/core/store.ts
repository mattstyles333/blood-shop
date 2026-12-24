/**
 * One store per basket. Every write goes through one queue, one request at a time, each with its
 * own `Idempotency-Key`; the screen shows the server's cart with what is still queued on top.
 * No amount is worked out here.
 */
import { createShop, ShopProblem, type Shop, type TokenKind, type TokenStorage } from "../../../../sdk/src/index.ts";
import type { CartLineInput, CartPatch, Order, SavedAddress } from "../../../../sdk/src/generated/types.ts";
import { forget, random, saved } from "../../../../sdk/src/cart/net.ts";
import { paying } from "./pay.ts";
import { statusOf, titleOf } from "./status.ts";
import type {
  BasketLine,
  Cart,
  CheckoutFields,
  CheckoutStatus,
  CheckoutValues,
  Country,
  Customer,
  ExpressProduct,
  NewItem,
  Notice,
  PaymentCode,
  PaymentState,
  Result,
  SignedIn,
  SignInState,
  Totals,
} from "./types.ts";

export interface Options {
  url: string;
  publishableKey: string;
  market?: string;
  locale?: string;
  returnUrl?: string;
  /** How the `test` provider's payment should end. For trying a page out; other providers ignore it. */
  testOutcome?: () => string | undefined;
}

export interface Snapshot {
  cart: Cart | null;
  lines: BasketLine[];
  count: number;
  totals: Totals | null;
  amountsCurrent: boolean;
  /** As ticked, also before the server has answered. */
  useCredit: boolean;
  saving: boolean;
  offline: boolean;
  notices: Notice[];
  status: CheckoutStatus;
  values: CheckoutValues;
  countries: Country[];
  signIn: SignInState;
  payment: PaymentState;
  order: Order | null;
  orderLoading: boolean;
  orderError: Result | null;
}

/** One thing to do to the cart. `body` is fixed at its first send, so a repeat is the same request. */
export type Write =
  | { kind: "add"; key: string; item: CartLineInput; title: string; image: string | null; row: string; then?: number; sent?: boolean }
  | { kind: "set"; key: string; line: string; quantity: number; sent?: boolean }
  | { kind: "patch"; key: string; patch: CartPatch; codes?: { add?: string; remove?: string }; gift?: string; done: ((result: Result) => void)[]; sent?: boolean; body?: CartPatch };

/** The kept keys are `cart.js`'s (`bs.<key>.id`, `.token`, `.customer`), so both see one basket. */
const PATIENCE = 20000;
const MOST = 9999;

export const lost = (problem: unknown) => !(problem instanceof ShopProblem) || problem.status === 0 || problem.status >= 500 || problem.code === "idempotency_in_flight";

export function failed(problem: unknown): Extract<Result, { ok: false }> {
  if (!(problem instanceof ShopProblem)) return { ok: false, code: "network_error", message: "", fields: {} };
  return {
    ok: false,
    code: problem.code,
    message: problem.fields[0]?.message || problem.detail || problem.title,
    fields: Object.fromEntries(problem.fields.map((field) => [field.path, field.message])),
  };
}

export function createStore(options: Options) {
  const kept = saved(options.publishableKey);
  const prefix = `bs.${options.publishableKey.slice(-12)}.`;
  const names: Record<TokenKind, string> = { cart: "token", customer: "customer", order: "order_token", quote: "quote_token" };
  const storage: TokenStorage = { get: (kind) => kept.get(names[kind]), set: (kind, token) => void kept.set(names[kind], token) };
  const locale = options.locale ?? globalThis.document?.documentElement.lang ?? "";
  const fetcher = (input: string, init: RequestInit) =>
    fetch(input, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), ...(locale && { "Accept-Language": locale }) },
      signal: init.signal ?? AbortSignal.timeout(PATIENCE),
    });
  const shop: Shop = createShop({ url: options.url, key: options.publishableKey, storage, fetch: fetcher, retries: 1 });

  const state = {
    loading: true,
    cart: null as Cart | null,
    queue: [] as Write[],
    notices: [] as Notice[],
    offline: false,
    /** A read is owed before anything more is shown as current. */
    stale: false,
    countries: [] as Country[],
    customer: null as Customer | null,
    savedAddresses: [] as SavedAddress[],
    codeSentTo: null as string | null,
    codeRequest: "",
    signingIn: false,
    order: null as Order | null,
    orderLoading: false,
    orderError: null as Result | null,
    /** Line ids of the server to the ids their rows were first shown under. */
    rows: new Map<string, string>(),
    values: {} as Partial<CheckoutValues>,
  };
  /** Rises when the person or the basket is changed: replies of an earlier time are dropped. */
  let time = 0;

  const listeners = new Set<() => void>();
  let snapshot: Snapshot | null = null;
  const emit = () => {
    snapshot = null;
    for (const each of listeners) each();
  };

  function say(notice: Notice) {
    state.notices = [...state.notices.filter((each) => !(each.place === notice.place && each.ref === notice.ref)), notice];
    emit();
  }
  const note = (place: Notice["place"], code: string, ref: string | null = null, message: string | null = null) => say({ place, code, ref, message });

  /** Takes the server's cart unless a newer one of the same basket is held. */
  function adopt(cart: Cart) {
    if (state.cart?.id === cart.id && cart.version < state.cart.version) return;
    state.cart = cart;
    state.stale = false;
    if (cart.email) delete state.values.email;
    if (cart.status === "completed" && !cart.open_order) {
      const placed = cart.placed;
      if (placed) {
        if (pay.waiting()) void pay.ordered(placed.order_id, placed.order_token);
        else note("cart", "order_placed", placed.order_id);
      }
      leaveCart();
    } else if (cart.status === "expired") leaveCart();
  }

  /** The cart is finished with: what was to be added goes into a new one. */
  function leaveCart() {
    kept.set("id", null);
    kept.set("token", null);
    state.cart = null;
    state.rows.clear();
    state.queue = state.queue.filter((write) => write.kind === "add" || write.kind === "patch");
    for (const write of state.queue) if (write.kind !== "set") write.key = `${write.key}-n`;
    void drain();
  }

  /** Other tabs and `cart.js` on other pages of the site are told that the basket changed. */
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(prefix) : null;
  const tell = () => channel?.postMessage("changed");

  async function read(): Promise<boolean> {
    const id = kept.get("id");
    if (!id) {
      state.cart = null;
      state.stale = false;
      return true;
    }
    const at = time;
    try {
      const cart = await shop.carts.get(id, { include: "pricing" });
      if (at === time && kept.get("id") === id) adopt(cart);
      state.offline = false;
      return true;
    } catch (problem) {
      if (at !== time) return true;
      if (lost(problem)) {
        state.offline = true;
        return false;
      }
      // Gone, or another person's: start afresh.
      if ((problem as ShopProblem).code === "not_found") leaveCart();
      else if ((problem as ShopProblem).code !== "session_ended") note("cart", (problem as ShopProblem).code, null, (problem as ShopProblem).detail);
      else signOut(false);
      return true;
    }
  }

  let draining: Promise<void> | null = null;
  /** Sends the queue, one write at a time. Resolves when nothing is left to send. */
  function drain(): Promise<void> {
    draining ??= (async () => {
      let wait = 1000;
      let conflicts = 0;
      let reopens = 0;
      while (state.queue.length || state.stale) {
        const at = time;
        if (state.stale && !(await read())) {
          await pause(wait);
          wait = Math.min(wait * 2, 30000);
          continue;
        }
        const write = state.queue[0];
        if (!write || at !== time) continue;
        // An unpaid order holds the basket: it is ended before anything is written.
        if (state.cart?.open_order) {
          if (await pay.change()) reopens = 0;
          else if (++reopens < 4) await pause(wait);
          else {
            state.queue = [];
            note("cart", "check_orders");
          }
          continue;
        }
        try {
          await send(write);
          if (at !== time) continue;
          state.offline = false;
          wait = 1000;
          conflicts = 0;
          tell();
        } catch (problem) {
          if (at !== time) continue;
          if (lost(problem)) {
            state.offline = true;
            emit();
            await pause(wait);
            wait = Math.min(wait * 2, 30000);
            continue;
          }
          const { code, detail } = problem as ShopProblem;
          // Somebody else wrote first: read their cart and say the same thing on it, under a new key.
          if (code === "version" && conflicts++ < 3) {
            write.key = `${write.key}-v`;
            if (write.kind === "patch") delete write.body;
            state.stale = true;
            continue;
          }
          if (code === "cart_completed" || (code === "not_found" && write.kind === "add")) {
            state.stale = true;
            continue;
          }
          state.queue.shift();
          if (code === "session_ended") signOut(false);
          else refuse(write, problem as ShopProblem, detail);
        }
        emit();
      }
    })().finally(() => {
      draining = null;
      emit();
    });
    return draining;
  }

  let wake: (() => void) | null = null;
  const pause = (ms: number) =>
    new Promise<void>((done) => {
      const timer = setTimeout(done, ms);
      wake = () => {
        clearTimeout(timer);
        done();
      };
    });

  function refuse(write: Write, problem: ShopProblem, detail: string) {
    state.stale = true;
    // What was pressed before "Pay" did not happen: the shopper looks again.
    pay.askAgain();
    // "Some fields were refused" says nothing: the field's own words do.
    detail = problem.fields[0]?.message || detail;
    if (write.kind === "patch") {
      const result = failed(problem);
      for (const done of write.done) done(result);
      const field = Object.keys(write.patch)[0] ?? "";
      if (write.codes?.add) note("code", problem.code, write.codes.add, detail);
      else if (!write.done.length) note("field", problem.code, field, detail);
      for (const name of Object.keys(write.patch)) delete (state.values as Record<string, unknown>)[camel(name)];
    } else if (write.kind === "add") note("item", problem.code, write.item.sku ?? write.item.variant_id ?? null, detail);
    else note("line", problem.code, state.rows.get(write.line) ?? write.line, detail);
  }

  async function send(write: Write): Promise<void> {
    const call = { idempotencyKey: write.key };
    const include = { include: "pricing" };
    const id = kept.get("id");
    const at = time;
    write.sent = true;
    if (write.kind === "add") {
      const before = new Map(state.cart?.lines.map((line) => [line.id, line.quantity]));
      let cart: Cart;
      if (id && state.cart) cart = await shop.carts.add_lines(id, { lines: [write.item], version: state.cart.version }, include, call);
      else if (id) {
        state.stale = true;
        write.sent = false;
        await read();
        return;
      } else {
        const made = await shop.carts.create(
          {
            lines: [write.item],
            ...(options.market && { market: options.market }),
            ...(locale && { locale }),
          },
          include,
          call,
        );
        if (at !== time) return;
        kept.set("id", made.cart.id);
        cart = made.cart;
      }
      if (at !== time) return;
      state.queue.shift();
      const item = write.item;
      const same = cart.lines.filter((line) => (item.sku ? line.sku === item.sku : line.variant_id === item.variant_id) && (line.configuration === null || item.answers !== undefined));
      const line = same.find((each) => each.quantity > (before.get(each.id) ?? 0)) ?? (same.length === 1 ? same[0] : undefined);
      if (line) {
        if (!before.has(line.id)) state.rows.set(line.id, write.row);
        // Changed while it was on its way: the line now has an id to say it of.
        if (write.then !== undefined) {
          const wanted = Math.max(line.quantity - (item.quantity ?? 1), 0) + write.then;
          state.queue.unshift({ kind: "set", key: `${write.key}-s`, line: line.id, quantity: Math.min(wanted, MOST) });
        }
      }
      adopt(cart);
      return;
    }
    if (!id || !state.cart) {
      if (id) {
        state.stale = true;
        write.sent = false;
        await read();
        return;
      }
      // Fields before there is a basket are kept here and go with the first one.
      if (write.kind === "set") state.queue.shift();
      else {
        const made = await shop.carts.create({ ...(options.market && { market: options.market }), ...(locale && { locale }) }, include, { idempotencyKey: `${write.key}-cart` });
        if (at !== time) return;
        kept.set("id", made.cart.id);
        adopt(made.cart);
        write.sent = false;
      }
      return;
    }
    const version = state.cart.version;
    let cart: Cart;
    if (write.kind === "set") {
      if (!state.cart.lines.some((line) => line.id === write.line)) {
        state.queue.shift();
        note("line", "gone", state.rows.get(write.line) ?? write.line);
        pay.askAgain();
        return;
      }
      cart = write.quantity
        ? await shop.carts.update_line(id, write.line, { quantity: write.quantity, version }, include, call)
        : await shop.carts.remove_line(id, write.line, { version, ...include }, call);
    } else {
      write.body ??= { ...write.patch, ...codesOf(write), version };
      cart = await shop.carts.update(id, write.body, include, call);
    }
    if (at !== time) return;
    state.queue.shift();
    adopt(cart);
    if (write.kind !== "patch") return;
    for (const name of Object.keys(write.patch)) delete (state.values as Record<string, unknown>)[camel(name)];
    // A code the server took but does not apply says why on the cart.
    const off = write.codes?.add && cart.discounts.find((each) => each.code?.toLowerCase() === write.codes!.add!.toLowerCase());
    const refused = off && !off.applied ? (off as { message?: string | null; reason?: string | null }) : null;
    const result: Result = refused ? { ok: false, code: refused.reason ?? "not_found", message: refused.message ?? "", fields: {} } : { ok: true };
    for (const done of write.done) done(result);
  }

  /** The typed codes after a press, from the server's own, so another tab's codes are kept. */
  function codesOf(write: Extract<Write, { kind: "patch" }>): CartPatch {
    const cart = state.cart!;
    if (write.gift) return { gift_cards: (cart.gift_cards ?? []).filter((each) => each.id !== write.gift).map((each) => each.id) };
    if (!write.codes) return {};
    const { add, remove } = write.codes;
    const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
    if (remove && cart.discounts.some((each) => each.source === "link" && each.code && same(each.code, remove))) return { link_code: null };
    const typed = cart.discounts.filter((each) => each.source === "typed" && each.code && !same(each.code, add ?? remove ?? "")).map((each) => each.code!);
    return { discount_codes: add ? [...typed, add] : typed };
  }

  const key = () => random();
  function push(write: Write) {
    state.queue.push(write);
    wake?.();
    emit();
    void drain();
  }

  /** The row's line, or the add that will make it. */
  const lineOf = (row: string) => [...state.rows].find(([, each]) => each === row)?.[0] ?? row;

  function setQuantity(row: string, quantity: number) {
    if (pay.blocksEdits()) return note("cart", "busy_paying");
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > MOST) return note("line", "quantity_range", row);
    if (quantity === 0) return note("line", "confirm_remove", row);
    change(row, quantity);
  }

  function change(row: string, quantity: number) {
    state.notices = state.notices.filter((each) => !(each.place === "line" && each.ref === row));
    pay.reopenFirst();
    const adding = state.queue.find((write) => write.kind === "add" && write.row === row) as Extract<Write, { kind: "add" }> | undefined;
    if (adding) {
      if (adding.sent) adding.then = quantity;
      else if (quantity) adding.item = { ...adding.item, quantity };
      else state.queue.splice(state.queue.indexOf(adding), 1);
      return emit();
    }
    const line = lineOf(row);
    const queued = state.queue.find((write) => write.kind === "set" && write.line === line && !write.sent) as Extract<Write, { kind: "set" }> | undefined;
    if (queued) {
      queued.quantity = quantity;
      return emit();
    }
    push({ kind: "set", key: key(), line, quantity });
  }

  function patch(body: CartPatch, more: { codes?: { add?: string; remove?: string }; gift?: string; wait?: boolean } = {}): Promise<Result> {
    if (pay.blocksEdits()) {
      note("cart", "busy_paying");
      return Promise.resolve({ ok: false, code: "busy_paying", message: "", fields: {} });
    }
    pay.reopenFirst();
    return new Promise((done) => {
      const tail = state.queue[state.queue.length - 1];
      if (tail?.kind === "patch" && !tail.sent && !more.codes && !more.gift && !tail.codes && !tail.gift) {
        Object.assign(tail.patch, body);
        if (more.wait) tail.done.push(done);
        else done({ ok: true });
        return emit();
      }
      push({ kind: "patch", key: key(), patch: body, ...(more.codes && { codes: more.codes }), ...(more.gift && { gift: more.gift }), done: more.wait ? [done] : [] });
      if (!more.wait) done({ ok: true });
    });
  }

  /** Forgets the person and everything kept of them before it returns. */
  function signOut(withServer = true) {
    // The request carries the token it reads now, ahead of the forgetting below.
    const session = kept.get("customer");
    if (withServer && session) void shop.auth.sign_out({ tokens: { customer: session } }).catch(() => {});
    time++;
    forget(options.publishableKey, kept);
    for (const write of state.queue) if (write.kind === "patch") for (const done of write.done) done({ ok: false, code: "signed_out", message: "", fields: {} });
    state.queue = [];
    state.cart = null;
    state.notices = [];
    state.rows.clear();
    state.values = {};
    state.customer = null;
    state.savedAddresses = [];
    state.codeSentTo = null;
    state.order = null;
    state.stale = false;
    pay.forget();
    wake?.();
    emit();
    tell();
  }

  async function person() {
    if (!kept.get("customer")) return;
    const at = time;
    try {
      const [me, addresses] = await Promise.all([shop.me.get(), shop.me.addresses()]);
      if (at !== time) return;
      state.customer = me.customer;
      state.savedAddresses = addresses;
    } catch (problem) {
      if (at === time && (problem as ShopProblem).code === "session_ended") signOut(false);
    }
    emit();
  }

  async function refresh() {
    await read();
    await drain();
    emit();
  }

  /** After a sign-in: the basket is the person's now. */
  async function signedIn(reply: SignedIn) {
    time++;
    kept.set("customer", reply.token);
    if (reply.cart) {
      kept.set("id", reply.cart.id);
      kept.set("token", reply.cart.token);
      state.cart = null;
    }
    state.customer = reply.customer;
    state.codeSentTo = null;
    state.stale = true;
    emit();
    tell();
    await Promise.all([drain(), person()]);
  }

  const store = {
    shop,
    options,
    kept,
    state,
    emit,
    note,
    read,
    drain,
    refresh,
    tell,
    leaveCart,
    time: () => time,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => (snapshot ??= view()),

    add(item: NewItem) {
      if (pay.blocksEdits()) return note("cart", "busy_paying");
      pay.reopenFirst();
      pay.closeOrder();
      const line: CartLineInput = {
        quantity: item.quantity ?? 1,
        ...(item.sku ? { sku: item.sku } : { variant_id: item.variant ?? null }),
        ...(item.configuration && { answers: item.configuration as never }),
        ...(item.reference && { reference: item.reference }),
      };
      const k = key();
      push({ kind: "add", key: k, item: line, title: item.title ?? item.sku ?? "", image: item.image ?? null, row: `pending-${k}` });
    },
    setQuantity,
    remove(row: string) {
      if (pay.blocksEdits()) return note("cart", "busy_paying");
      change(row, 0);
    },
    applyCode: (code: string) => patch({}, { codes: { add: code.trim() }, wait: true }),
    removeCode: (code: string) => void patch({}, { codes: { remove: code } }),
    removeGiftCard: (id: string) => void patch({}, { gift: id }),
    setUseCredit: (use: boolean) => void patch({ use_credit: use }),
    use(basket: { id: string; token: string }) {
      time++;
      kept.set("id", basket.id);
      kept.set("token", basket.token);
      state.cart = null;
      state.queue = [];
      state.rows.clear();
      state.stale = true;
      pay.forget();
      emit();
      tell();
      void drain();
    },
    dismiss(notice: Notice) {
      state.notices = state.notices.filter((each) => each !== notice);
      emit();
    },
    set(fields: CheckoutFields): Promise<Result> {
      Object.assign(state.values, fields);
      const body = Object.fromEntries(Object.entries(fields).map(([name, value]) => [snake(name), value])) as CartPatch;
      return patch(body, { wait: true });
    },
    chooseShipping: (code: string) => void patch({ shipping_option: code }),
    chooseDeliveryDay: (day: string) => void patch({ delivery_day: day }),
    async requestCode(email: string): Promise<Result> {
      state.signingIn = true;
      emit();
      try {
        const sent = await shop.auth.request_code({ email, return_url: location.href.split("#")[0]!, ...(locale && { locale }) });
        state.codeSentTo = email;
        state.codeRequest = sent.request_id;
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      } finally {
        state.signingIn = false;
        emit();
      }
    },
    async enterCode(code: string): Promise<Result> {
      state.signingIn = true;
      emit();
      try {
        await drain();
        const id = kept.get("id");
        await signedIn(await shop.auth.sign_in({ email: state.codeSentTo, code: code.trim(), request_id: state.codeRequest, ...(id && { cart_id: id }) }));
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      } finally {
        state.signingIn = false;
        emit();
      }
    },
    signedIn: (reply: SignedIn) => void signedIn(reply),
    signOut: () => signOut(),
    async requestApproval(note_?: string): Promise<Result> {
      await drain();
      const id = kept.get("id");
      if (!id) return { ok: false, code: "cart_empty", message: "", fields: {} };
      try {
        adopt(await shop.carts.request_approval(id, { ...(note_ && { note: note_ }) }, { include: "pricing" }));
        emit();
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
    choose: (code: PaymentCode) => pay.choose(code),
    mountFields: (element: HTMLElement | null) => pay.mountFields(element),
    pay: () => pay.press(),
    changeOrder: () => pay.change(),
    mountExpress: (element: HTMLElement, product: ExpressProduct | undefined, tell_: Parameters<typeof pay.express>[2]) => pay.express(element, product, tell_),
    showOrder: (id?: string, token?: string) => pay.show(id, token),
    closeOrder() {
      pay.closeOrder();
      emit();
    },
    async answer(body: { line_id?: string; answers?: Record<string, unknown> }): Promise<Result> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      try {
        state.order = await shop.orders.answer(state.order.id, body as never, pay.orderCall(state.order.id));
        emit();
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
    async cancel(): Promise<Result> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      try {
        state.order = (await shop.orders.cancel(state.order.id, {}, pay.orderCall(state.order.id))).order;
        emit();
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
    async reorder(): Promise<Result> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      try {
        const made = await shop.orders.reorder(state.order.id, pay.orderCall(state.order.id));
        pay.closeOrder();
        store.use({ id: made.cart.id, token: made.token });
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
  };

  function view(): Snapshot {
    const cart = state.cart;
    const sets = new Map<string, number>();
    for (const write of state.queue) if (write.kind === "set") sets.set(write.line, write.quantity);
    const lines: BasketLine[] = [];
    for (const line of cart?.lines ?? []) {
      const quantity = sets.get(line.id) ?? line.quantity;
      if (!quantity) continue;
      lines.push({
        id: state.rows.get(line.id) ?? line.id,
        quantity,
        line,
        title: titleOf(line),
        image: line.image?.url ?? null,
        pending: sets.has(line.id),
      });
    }
    for (const write of state.queue) {
      if (write.kind !== "add" || write.then === 0) continue;
      lines.push({ id: write.row, quantity: write.then ?? write.item.quantity ?? 1, line: null, title: write.title, image: write.image, pending: true });
    }
    const payment = pay.state();
    const values: CheckoutValues = {
      email: cart?.email ?? "",
      phone: cart?.phone ?? "",
      firstName: cart?.first_name ?? "",
      lastName: cart?.last_name ?? "",
      shippingAddress: cart?.shipping_address ?? null,
      billingAddress: cart?.billing_address ?? null,
      poNumber: cart?.po_number ?? "",
      note: cart?.note ?? "",
      marketingConsent: cart?.marketing_consent ?? false,
      ...state.values,
    };
    const unsaved = state.queue.length > 0;
    return {
      cart,
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      totals: cart?.totals ?? null,
      amountsCurrent: !unsaved && !state.stale,
      useCredit: state.queue.reduce((use, write) => (write.kind === "patch" && write.patch.use_credit !== undefined ? !!write.patch.use_credit : use), cart?.use_credit ?? false),
      saving: unsaved,
      offline: state.offline,
      notices: state.notices,
      status: statusOf(cart, { loading: state.loading, confirming: pay.confirming(), done: !!state.order && state.order.status !== "pending_payment" && !pay.blocksEdits(), unsaved }),
      values,
      countries: state.countries,
      signIn: { customer: state.customer, savedAddresses: state.savedAddresses, codeSentTo: state.codeSentTo, busy: state.signingIn },
      payment,
      order: state.order,
      orderLoading: state.orderLoading,
      orderError: state.orderError,
    };
  }

  const pay = paying({ ...store_(), adopt, signOut: () => signOut(false), locale, prefix });
  function store_() {
    return { shop, options, kept, state, emit, note, read, drain, tell, leaveCart, time: () => time };
  }

  let started = false;
  /** Reads what is kept and listens to the browser. Call once, in the browser. */
  function start() {
    if (started) return stop;
    started = true;
    channel?.addEventListener("message", heard);
    addEventListener("storage", stored);
    addEventListener("online", online);
    addEventListener("pageshow", shown);
    void (async () => {
      const query = locale ? { locale } : {};
      void shop.countries
        .list(query)
        .then((list) => {
          state.countries = list as unknown as Country[];
          emit();
        })
        .catch(() => {});
      await Promise.all([read(), person()]);
      await pay.resume();
      state.loading = false;
      emit();
      void drain();
    })();
    return stop;
  }
  const heard = () => {
    state.stale = true;
    emit();
    void drain();
  };
  /** Another tab signed in or out, or changed the basket. */
  const stored = (event: StorageEvent) => {
    if (event.key === `${prefix}customer`) {
      if (event.newValue === null) signOut(false);
      else void person().then(heard);
    } else if (event.key === `${prefix}id`) heard();
  };
  const online = () => {
    state.offline = false;
    wake?.();
    heard();
  };
  const shown = (event: PageTransitionEvent) => event.persisted && (pay.returned(), heard());
  function stop() {
    started = false;
    channel?.removeEventListener("message", heard);
    removeEventListener("storage", stored);
    removeEventListener("online", online);
    removeEventListener("pageshow", shown);
  }

  return Object.assign(store, { start });
}

export type Checkout = ReturnType<typeof createStore>;
export type StoreParts = Pick<Checkout, "shop" | "options" | "kept" | "state" | "emit" | "note" | "read" | "drain" | "tell" | "leaveCart" | "time"> & {
  adopt(cart: Cart): void;
  signOut(): void;
  locale: string;
  prefix: string;
};

const snake = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const camel = (name: string) => name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
