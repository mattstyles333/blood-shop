/**
 * One store per basket. Every write goes through one queue, one request at a time, each with its
 * own `Idempotency-Key`; the screen shows the server's cart with what is still queued on top.
 * No amount is worked out here.
 */
import { createShop, ShopProblem, type Shop, type TokenKind, type TokenStorage } from "../../../../sdk/src/index.ts";
import type { CartAdd, CartCreate, CartLineInput, CartPatch, Company, Line, Order, SavedAddress } from "../../../../sdk/src/generated/types.ts";
import { forget, markOut, random, saved } from "../../../../sdk/src/cart/net.ts";
import { shopSearch } from "./address.ts";
import { arrived, type Campaign } from "./campaign.ts";
import { keepBasket } from "./keep.ts";
import { fullName, namePath, splitName } from "./name.ts";
import { paying } from "./pay.ts";
import { asSeen, isLineOf, stable } from "./seen.ts";
import { statusOf, titleOf } from "./status.ts";
import type {
  Added,
  AnswersResult,
  BasketChange,
  BasketLine,
  Cart,
  CheckoutFields,
  CheckoutStatus,
  CheckoutValues,
  Country,
  Customer,
  ExpressProduct,
  NewFile,
  NewItem,
  Notice,
  PaymentCode,
  PaymentState,
  Result,
  SignedIn,
  SignInState,
  Totals,
  LineChange,
  ReturnInput,
  QuoteResult,
  ShopEvent,
  Store,
  UploadFor,
  UploadResult,
} from "./types.ts";

export interface Options {
  url: string;
  publishableKey: string;
  market?: string;
  locale?: string;
  returnUrl?: string;
  /** How the `test` provider's payment should end. For trying a page out; other providers ignore it. */
  testOutcome?: () => string | undefined;
  /** For the shop's own measuring. */
  onEvent?: (event: ShopEvent) => void;
  /**
   * Called once with `keep` and `forget`: call `keep` when the visitor has agreed, and the address's
   * `utm_` tags are kept; call `forget` when they take that back, and the kept tags are deleted.
   */
  keepTags?: (keep: () => void, forget: () => void) => void;
  /**
   * The site asks for consent, so the address's `utm_` tags go with no new cart before `keep`.
   * Unset: true when `keepTags` is given.
   */
  tagsNeedConsent?: boolean;
}

export interface Snapshot {
  /** `GET /v1/store`; null until read. */
  shop: Store | null;
  cart: Cart | null;
  lines: BasketLine[];
  count: number;
  totals: Totals | null;
  amountsCurrent: boolean;
  /** As ticked, also before the server has answered. */
  useCredit: boolean;
  saving: boolean;
  offline: boolean;
  /** The site has said `keep` and not `forget` since. */
  agreed: boolean;
  notices: Notice[];
  /** Changed elsewhere and not yet agreed to by a press. */
  changed: BasketChange | null;
  status: CheckoutStatus;
  values: CheckoutValues;
  countries: Country[];
  signIn: SignInState;
  payment: PaymentState;
  order: Order | null;
  orderLoading: boolean;
  orderError: Result | null;
}

/**
 * One thing to do to the cart. A key goes with one request: `to` (the cart; null makes one),
 * `version` and `body` are fixed at the first send, and `renew` lets go of them with the key.
 * `denied`: refused after a try without an answer, so the basket is read before it is believed.
 */
export type Write = { to?: string | null; version?: number } & (
  | { kind: "add"; key: string; item: CartLineInput; title: string; image: string | null; price: string | null; row: string; then?: number; before?: Map<string, number>; body?: object; sent?: boolean; files: Upload[]; empty?: CartCreate; refused?: string; denied?: ShopProblem; done: (added: Added) => void }
  | { kind: "set"; key: string; line: string; quantity: number; sent?: boolean }
  | { kind: "edit"; key: string; line: string; change: { reference?: string; answers?: unknown }; done: (result: Result) => void; sent?: boolean; body?: object }
  | { kind: "patch"; key: string; patch: CartPatch; empty?: CartCreate; codes?: { add?: string; remove?: string }; gift?: string; done: ((result: Result) => void)[]; sent?: boolean; body?: CartPatch }
);

/** A file of an `add`. `cart` is the basket it went to under `key`: another basket needs it anew. */
type Upload = NewFile & { name: string; bytes?: Blob; cart?: string; key?: string; id?: string };

/** What a price that moved was, and the server's sentence about it. */
type Moved = { was: Line["was"]; problem: Line["problems"][number] };

/** The kept keys are `cart.js`'s (`bs.<key>.id`, `.token`, `.customer`), so both see one basket. */
const PATIENCE = 20000;
const MOST = 9999;
/** The longest wait between two tries: short while somebody looks, so that a press after an outage is saved in time. */
const longest = () => (document.visibilityState === "hidden" ? 30000 : 5000);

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
  /**
   * What the client keeps by itself. The basket's token is kept here with its id, never alone. What
   * the client forgets when a session has ended is the session only: the basket is still served to
   * its own token.
   */
  const storage: TokenStorage = {
    get: (kind) => kept.get(names[kind]),
    set(kind, token) {
      if (token !== null && kind !== "cart") kept.set(names[kind], token);
      else if (token === null && kind === "customer") {
        kept.set("customer", null);
        sessionEnded();
      }
    },
  };
  const locale = options.locale ?? globalThis.document?.documentElement.lang ?? "";
  /** The write being sent: how often under its key, and the seconds a 429 asked to wait. */
  let tried = { key: "", times: 0, later: 0 };
  const fetcher = async (input: string, init: RequestInit) => {
    const its = (init.headers as Record<string, string>)["Idempotency-Key"] === tried.key ? tried : null;
    if (its) its.times++;
    const reply = await fetch(input, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), ...(locale && { "Accept-Language": locale }) },
      signal: init.signal ?? AbortSignal.timeout(PATIENCE),
    });
    if (its) its.later = reply.status === 429 ? Math.min(Number(reply.headers.get("Retry-After")) || 0, 30) : 0;
    return reply;
  };
  const shop: Shop = createShop({ url: options.url, key: options.publishableKey, storage, fetch: fetcher, retries: 1 });

  const state = {
    loading: true,
    shop: null as Store | null,
    /** Names as typed, by the place they were typed at. */
    names: {} as { contact?: string; shipping?: string; billing?: string },
    cart: null as Cart | null,
    queue: [] as Write[],
    notices: [] as Notice[],
    offline: false,
    agreed: false,
    /** A read is owed before anything more is shown as current. Stays after a refused one. */
    stale: false,
    countries: [] as Country[],
    customer: null as Customer | null,
    savedAddresses: [] as SavedAddress[],
    company: null as Company | null,
    codeSentTo: null as string | null,
    codeRequest: "",
    signingIn: false,
    order: null as Order | null,
    orderLoading: false,
    orderError: null as Result | null,
    /** Line ids of the server to the ids their rows were first shown under. */
    rows: new Map<string, string>(),
    values: {} as Partial<CheckoutValues>,
    /** Prices that moved, by line, until the shopper keeps them: any save makes the server forget. */
    moved: {} as Record<string, Moved>,
    changed: null as BasketChange | null,
  };
  /** Rises when the person or the basket is changed: replies of an earlier time are dropped. */
  let time = 0;
  let campaign: Campaign | null = null;
  const newCart = () => ({ ...(options.market && { market: options.market }), ...(locale && { locale }), ...campaign?.create() });
  const event = (what: ShopEvent) => {
    try {
      options.onEvent?.(what);
    } catch (error) {
      // The site's measuring never stops a sale.
      console.error(error);
    }
  };
  /** Tells whoever waits for these writes that they will not be sent. */
  function drop(writes: Write[], code: string) {
    const result: Result = { ok: false, code, message: "", fields: {} };
    for (const write of writes) {
      if (write.kind === "patch") for (const done of write.done) done(result);
      else if (write.kind === "edit") write.done(result);
      else if (write.kind === "add") write.done({ ok: false, code, message: null });
    }
  }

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

  const priceMoved = (line: Line) => line.problems.find((each) => each.code === "price_changed");
  const keepMoved = () => kept.set("moved", Object.keys(state.moved).length ? JSON.stringify(state.moved) : null);
  /** Remembers each price that moved. One that is back where it was is forgotten, and so is a line that is gone. */
  function hold(cart: Cart) {
    const held: Record<string, Moved> = {};
    for (const line of cart.lines) {
      const before = state.moved[line.id];
      const problem = priceMoved(line);
      if (before && (problem || before.was?.unit?.amount !== line.unit?.amount)) held[line.id] = before;
      else if (problem) held[line.id] = { was: line.was, problem };
    }
    state.moved = held;
    keepMoved();
  }
  function letGo(line: string) {
    delete state.moved[line];
    keepMoved();
  }

  /** The order kept as placed when the basket was last read: a newer one was placed by another tab. */
  let placedBefore: string | null | undefined = null;

  /** The next read answers a change made on this page beside the queue; stays until one arrives. */
  let mine = false;
  /** The basket as the page last had it. While a wallet's order stands on it, the one before that. */
  let lastSeen: Cart | null = null;
  /**
   * The first write of the queue was sent and nobody knows whether it was done: it is asked again
   * before the basket is read, which would show it as somebody else's change.
   */
  let unanswered = false;
  /** A new request of the same write. */
  function renew(write: Write) {
    write.key = random();
    delete write.to;
    delete write.version;
    if (write.kind !== "set") delete write.body;
    if (write.kind === "add") {
      delete write.before;
      delete write.refused;
      delete write.denied;
    }
    if ("empty" in write) delete write.empty;
  }
  /**
   * Notes what in the cart as read is not as this page last had it: nothing is paid before it is
   * seen. `saved`: this page's own write that is in it too.
   */
  function compare(is: Cart, own = false, saved?: Write) {
    const was = state.cart && lastSeen;
    if (own || !was || was.id !== is.id || is.version < was.version || is.open_order?.express) return;
    // What this page is about to save itself is said by the page, not by the server.
    const saving = new Set(state.queue.flatMap((write) => (write.kind === "patch" ? Object.keys(write.patch) : [])));
    const chosen = (cart: Cart) => cart.shipping_options.find((each) => each.selected)?.code;
    // An unpaid order holds its own goods, which moves what is left in stock.
    const goods = (cart: Cart) =>
      stable(
        cart.lines.flatMap((line) => {
          let { quantity } = line;
          if (saved?.kind === "add" && isLineOf(line, saved.item)) return [];
          if (saved && "line" in saved && saved.line === line.id) {
            if (saved.kind === "edit") return [];
            if (cart === was) quantity = saved.quantity;
          }
          return quantity ? [[line.id, quantity, asSeen({ ...line, problems: [], availability: null } as unknown as Line)]] : [];
        }),
      );
    const due = (cart: Cart) => (cart.total_is_partial ? null : ((cart.totals.due ?? cart.totals.total)?.display ?? null));
    const what: BasketChange["what"] = [];
    if (!saving.has("email") && was.email && (was.email ?? "").toLowerCase() !== (is.email ?? "").toLowerCase()) what.push("email");
    // A choice of collection drops the address, and that is the page's own doing.
    if (!saving.has("shipping_address") && !saving.has("shipping_option") && stable(was.shipping_address) !== stable(is.shipping_address)) what.push("address");
    if (goods(was) !== goods(is)) what.push("goods");
    const moved = !saving.has("shipping_option") && chosen(was) && chosen(was) !== chosen(is);
    // Only a page that shows the day has one chosen; this one shows none.
    const day = !saving.has("shipping_option") && !saving.has("delivery_day") && was.delivery_day && was.delivery_day !== is.delivery_day;
    if (moved || day) what.push("delivery");
    const before = state.changed?.was ?? due(was);
    if (before && due(is) !== before) what.push("total");
    if (!what.length) return;
    const all = new Set([...(state.changed?.what ?? []), ...what]);
    if (!what.includes("total")) all.delete("total");
    state.changed = { what: (["email", "address", "goods", "delivery", "total"] as const).filter((each) => all.has(each)), was: before, at: Date.now() };
  }

  /** Takes the server's cart unless a newer one of the same basket is held. */
  function adopt(cart: Cart) {
    if (state.cart?.id === cart.id && cart.version < state.cart.version) return;
    state.cart = cart;
    if (!cart.open_order?.express && !unanswered) lastSeen = cart;
    state.stale = false;
    placedBefore = kept.get("placed");
    // The next basket is not the placed one.
    if (cart.status === "open" && cart.lines.length) state.notices = state.notices.filter((each) => each.code !== "order_placed");
    hold(cart);
    if (cart.email) delete state.values.email;
    if (cart.status === "completed" && !cart.open_order) {
      const placed = cart.placed;
      if (placed) {
        if (pay.waiting()) void pay.ordered(placed.order_id, placed.order_token, cart.id);
        else {
          kept.set(`order.${placed.order_id}`, placed.order_token);
          note("cart", "order_placed", placed.order_id);
        }
      }
      leaveCart(cart.id);
    } else if (cart.status === "expired") leaveCart(cart.id);
  }

  const keep = (id: string, token: string) => keepBasket(kept, id, token);

  /**
   * The cart `of` is finished with: what was to be added goes into a new one, or into the one that
   * another tab has begun since.
   */
  function leaveCart(of: string) {
    const is = kept.get("id");
    if (is === of) {
      kept.set("id", null);
      kept.set("token", null);
    } else if (is) {
      // What this page shows and sends is of that one already.
      if (state.cart?.id === is) return;
      state.stale = true;
    }
    state.cart = null;
    state.changed = null;
    state.rows.clear();
    drop(state.queue.filter((write) => write.kind === "edit"), "gone");
    state.queue = state.queue.filter((write) => write.kind === "add" || write.kind === "patch");
    // One on its way to another basket, or making one, stays as it was sent.
    const its = (write?: Write) => write?.to === undefined || write.to === of;
    if (its(state.queue[0])) unanswered = false;
    for (const write of state.queue) if (its(write)) renew(write);
    void drain();
  }

  /** Other tabs and `cart.js` on other pages of the site are told that the basket changed. */
  // None while a page is drawn on a server: an open channel would keep that process alive.
  const channel = typeof window !== "undefined" && typeof BroadcastChannel === "function" ? new BroadcastChannel(prefix) : null;
  const tell = () => channel?.postMessage("changed");

  /** Why the shop would not show the basket, as last told: not asked again until something changes. */
  let refused: string | null = null;
  function unrefused() {
    if (refused) state.notices = state.notices.filter((each) => each.place !== "cart" || each.code !== refused);
    refused = null;
  }

  /** Rises with each call of `drain`: a refusal of a read begun before the last one is out of date. */
  let asks = 0;
  /** The last refusal was out of date: not told, and the loop reads once more. */
  let outdated = false;

  /** False: the basket could not be read. Asked for again after a pause, unless it was `refused`. */
  async function read(own = mine): Promise<boolean> {
    const id = kept.get("id");
    if (!id) {
      // Another tab placed it and let the basket go: its order is said here too.
      const placed = kept.get("placed");
      if (state.cart?.lines.length && placed && placed !== placedBefore && !pay.waiting()) note("cart", "order_placed", placed);
      state.cart = null;
      state.stale = false;
      // Not while a write waits for its answer: that one says when the shop is back.
      if (!state.queue.length) state.offline = false;
      mine = false;
      unrefused();
      return true;
    }
    const at = time;
    const asked = asks;
    try {
      const cart = await shop.carts.get(id, { include: "pricing" });
      if (at === time && kept.get("id") === id) {
        if (own) mine = false;
        if (!unanswered) compare(cart, own);
        adopt(cart);
        unrefused();
      }
      state.offline = false;
      return true;
    } catch (problem) {
      if (at !== time) return true;
      const { code, detail, status } = problem as ShopProblem;
      // Forgotten by now, or another tab's sign-in stands in its place: asked again without it.
      if (code === "session_ended") return read(own);
      const again = lost(problem) || status === 429;
      // Asked for since, as after a sign-in in another tab: the loop's next read says how it is.
      if (!again && asked !== asks && code !== "not_found") {
        mine ||= own;
        outdated = true;
        return false;
      }
      unrefused();
      if (again) {
        mine ||= own;
        state.offline = true;
        emit();
        return false;
      }
      // Gone, or another person's: start afresh.
      if (code === "not_found") {
        state.offline = false;
        leaveCart(id);
      } else {
        mine ||= own;
        state.stale = true;
        // With no basket to show, the page says that it has none.
        state.offline = !state.cart;
        refused = code;
        note("cart", code, null, detail);
        return false;
      }
      return true;
    }
  }

  let draining: Promise<void> | null = null;
  /** The last loop came to its end, and was not cut off by a fault. */
  let ended = false;
  /**
   * Sends the queue, one write at a time. Resolves when nothing is left to send, or when the
   * basket is refused: what is queued then waits for the next call, as after a sign-in.
   */
  function drain(): Promise<void> {
    asks++;
    draining ??= (async () => {
      let wait = 1000;
      let conflicts = 0;
      let gone = 0;
      let reopens = 0;
      ended = false;
      while (state.queue.length || state.stale) {
        const at = time;
        outdated = false;
        const next = state.queue[0];
        const denied = next?.kind === "add" && !!next.denied;
        if (state.stale && !(unanswered && next && state.cart && !denied) && !(await read())) {
          if (at !== time || outdated) continue;
          if (refused) {
            // Nothing is paid on a basket that was not read, and nothing is added to it: that is
            // told, but for an add whose answer is lost, which may be in it.
            pay.askAgain();
            const said = state.notices.find((each) => each.place === "cart" && each.code === refused)?.message ?? null;
            const adds = state.queue.filter((write, i) => write.kind === "add" && !(unanswered && !i));
            state.queue = state.queue.filter((write) => !adds.includes(write));
            for (const write of adds) if (write.kind === "add") write.done({ ok: false, code: refused, message: said });
            return;
          }
          await pause(wait);
          wait = Math.min(wait * 2, longest());
          continue;
        }
        const write = state.queue[0];
        if (!write || at !== time) continue;
        // An unpaid order holds the basket: it is ended before anything is written.
        if (state.cart?.open_order && !(write.kind === "add" && write.denied)) {
          if (await pay.change()) reopens = 0;
          else if (++reopens < 4) await pause(wait);
          else {
            const { queue } = state;
            state.queue = [];
            drop(queue, "check_orders");
            unanswered = false;
            note("cart", "check_orders");
          }
          continue;
        }
        if (tried.key !== write.key) tried = { key: write.key, times: 0, later: 0 };
        try {
          await send(write);
          if (at !== time) continue;
          state.offline = false;
          wait = 1000;
          conflicts = gone = 0;
          tell();
        } catch (problem) {
          // Taken out of the queue while its file was on its way, or meant for somebody else by now.
          if (at !== time || state.queue[0] !== write) continue;
          // Not done, and asked again as a guest.
          if ((problem as ShopProblem).code === "session_ended") continue;
          // Sent before under this key, and what became of that is not known.
          const unsure = tried.key === write.key && tried.times > 1;
          if (lost(problem) || (unsure && (problem as ShopProblem).status === 429)) {
            state.offline = true;
            emit();
            await pause(Math.max(wait, tried.later * 1000));
            wait = Math.min(wait * 2, longest());
            continue;
          }
          unanswered = false;
          const { code, detail } = problem as ShopProblem;
          // Somebody else wrote first: read their cart and say the same thing on it, under a new key.
          if (code === "version" && conflicts++ < 3) {
            renew(write);
            state.stale = true;
            continue;
          }
          const { to } = write;
          // A file is refused as a `conflict` by a basket that is ordered.
          const closed = code === "cart_completed" || (write.kind === "add" && (code === "not_found" || (code === "conflict" && write.refused)));
          if (to && closed && gone++ < 8) {
            renew(write);
            state.stale = true;
            // Refused by a basket that reads as open: not asked again at once.
            if (!(await read()) || (at === time && kept.get("id") === to && !state.cart?.open_order)) {
              await pause(wait);
              wait = Math.min(wait * 2, longest());
            }
            continue;
          }
          // The earlier try may have put it in the basket: that is looked at first.
          if (unsure && write.kind === "add" && !write.denied) {
            write.denied = problem as ShopProblem;
            unanswered = state.stale = true;
            continue;
          }
          state.queue.shift();
          refuse(write, problem as ShopProblem, detail);
        }
        emit();
      }
      ended = true;
    })().finally(() => {
      draining = null;
      emit();
      // The page answers a saved write at once, as with its choice of delivery: what it queued after
      // the loop had looked for the last time, and before this ran, is sent too. Not after a fault.
      if (ended && (state.queue.length || state.stale)) return drain();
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
    } else if (write.kind === "edit") write.done(failed(problem));
    else if (write.kind === "add") {
      note("item", problem.code, write.item.sku ?? write.item.variant_id ?? null, detail || null);
      write.done({ ok: false, code: problem.code, message: detail || null, ...(write.refused && { file: write.refused }) });
    }
    else note("line", problem.code, state.rows.get(write.line) ?? write.line, detail);
  }

  /**
   * Makes a basket and keeps it, one tab at a time. Null: another one is kept by now, and what was to
   * go into the new one goes there; or the person changed.
   */
  async function begin(body: CartCreate, key: string) {
    const at = time;
    let ours = false;
    const make = async () => {
      ours = true;
      if (at !== time || kept.get("id")) return null;
      const made = await shop.carts.create(body, { include: "pricing" }, { idempotencyKey: key });
      // Looked at again: a browser without locks, a sign-in, or a page of the site without this package.
      if (at !== time || kept.get("id")) return null;
      keep(made.cart.id, made.token);
      return made.cart;
    };
    try {
      return await (globalThis.navigator?.locks ? navigator.locks.request(`${prefix}begin`, make) : make());
    } catch (problem) {
      // A page that may not lock begins without.
      if (ours) throw problem;
      return make();
    }
  }

  /** Sends one file of an add to basket `cart`, under a key that a retry repeats. */
  async function sendFile(write: Extract<Write, { kind: "add" }>, file: Upload, cart: string) {
    if (file.cart !== cart) Object.assign(file, { cart, key: random() });
    write.to = cart;
    write.refused = file.name;
    try {
      // Read once: a phone may take a picked photo away again, and each try must send the same.
      file.bytes ??= await file.file.arrayBuffer().then(
        (bytes) => new Blob([bytes], { type: file.file.type }),
        () => {
          throw new ShopProblem({ status: 422, code: "file_unreadable", title: "", detail: "", fix: "", fields: [], price: null, request_id: "" });
        },
      );
      const query = { cart_id: cart, purpose: file.purpose, filename: file.filename ?? "upload" };
      // A photo on a slow line takes longer than any other call.
      const { id } = await shop.files.create(file.bytes, query, { idempotencyKey: file.key!, signal: AbortSignal.timeout(PATIENCE * 6) });
      file.id = id;
      write.item = { ...write.item, answers: { ...(write.item.answers as object | undefined), [file.name]: id } as never };
      delete write.refused;
    } catch (problem) {
      // Refused: the next try is another request.
      if (!lost(problem)) delete file.cart;
      throw problem;
    }
  }

  async function send(write: Write): Promise<void> {
    const call = { idempotencyKey: write.key };
    const include = { include: "pricing" };
    const id = kept.get("id");
    const at = time;
    // Another basket is kept since, or none: that one is read, and written to as itself.
    if (write.to !== undefined && write.to !== id) {
      unanswered = false;
      renew(write);
      state.stale = true;
      return;
    }
    if (write.kind === "add" && write.denied) {
      if (!state.cart || !madeBy(write, state.cart).grown) throw write.denied;
      return added(write, state.cart);
    }
    if (write.kind === "add" && id && state.cart) {
      const file = write.files.find((each) => each.cart !== id || !each.id);
      // One a turn: the basket may have changed meanwhile, and the line may have been taken out.
      if (file) return sendFile(write, file, id);
    }
    write.sent = true;
    const asked = () => {
      unanswered = true;
      write.to = id;
      if (state.cart) write.version ??= state.cart.version;
      return write.version;
    };
    if (write.kind === "add") {
      write.before ??= new Map(state.cart?.lines.map((line) => [line.id, line.quantity]));
      let cart: Cart;
      if (id && state.cart) {
        const version = asked();
        cart = await shop.carts.add_lines(id, (write.body ??= { lines: [write.item], version }) as CartAdd, include, call);
      } else if (id) {
        state.stale = true;
        write.sent = false;
        return;
      } else if (write.files.length) {
        // A file needs a basket to go to.
        write.sent = false;
        return first(write);
      } else {
        asked();
        const made = await begin((write.body ??= { lines: [write.item], ...newCart() }) as CartCreate, write.key);
        // Asked again: its first look finds the basket kept meanwhile.
        if (!made) return;
        cart = made;
      }
      if (at === time) added(write, cart);
      return;
    }
    if (!id || !state.cart) {
      if (id) {
        state.stale = true;
        write.sent = false;
        return;
      }
      // Fields before there is a basket are kept here and go with the first one.
      if (write.kind === "set") state.queue.shift();
      else if (write.kind === "edit") drop([state.queue.shift()!], "gone");
      else {
        await first(write);
        write.sent = false;
      }
      return;
    }
    let cart: Cart;
    const was = write.kind === "patch" ? undefined : state.cart.lines.find((line) => line.id === write.line);
    if (write.kind !== "patch") {
      if (!was && !unanswered) {
        // Removed here and elsewhere: there is nothing to say.
        if (write.kind === "set" && !write.quantity) return void state.queue.shift();
        drop([state.queue.shift()!], "gone");
        note("line", "gone", state.rows.get(write.line) ?? write.line);
        pay.askAgain();
        return;
      }
    }
    const version = asked()!;
    if (write.kind === "edit") {
      write.body ??= { ...write.change, version };
      cart = await shop.carts.update_line(id, write.line, write.body, include, call);
    } else if (write.kind === "set") {
      cart = write.quantity
        ? await shop.carts.update_line(id, write.line, { quantity: write.quantity, version }, include, call)
        : await shop.carts.remove_line(id, write.line, { version, ...include }, call);
    } else {
      write.body ??= { ...write.patch, ...codesOf(write), version };
      cart = await shop.carts.update(id, write.body, include, call);
    }
    if (at !== time) return;
    answered(write, cart);
    if (write.kind === "set" && !write.quantity && was) event({ type: "removed", sku: was.sku, variant: was.variant_id, quantity: was.quantity, total: cart.totals.total });
    if (write.kind === "edit") return write.done({ ok: true });
    if (write.kind !== "patch") return;
    if (write.patch.shipping_option) {
      const chosen = cart.shipping_options.find((each) => each.selected);
      if (chosen) event({ type: "delivery_chosen", code: chosen.code, amount: chosen.amount });
    }
    for (const name of Object.keys(write.patch)) delete (state.values as Record<string, unknown>)[camel(name)];
    // A code the server took but does not apply says why on the cart.
    const off = write.codes?.add && cart.discounts.find((each) => each.code?.toLowerCase() === write.codes!.add!.toLowerCase());
    const refused = off && !off.applied ? (off as { message?: string | null; reason?: string | null }) : null;
    const result: Result = refused ? { ok: false, code: refused.reason ?? "not_found", message: refused.message ?? "", fields: {} } : { ok: true };
    for (const done of write.done) done(result);
  }

  /** The lines of an add's goods, and the one that has more than before it. */
  function madeBy(write: Extract<Write, { kind: "add" }>, cart: Cart) {
    const same = cart.lines.filter((line) => isLineOf(line, write.item));
    return { same, grown: same.find((each) => each.quantity > (write.before?.get(each.id) ?? 0)) };
  }

  /** The add is in the basket. */
  function added(write: Extract<Write, { kind: "add" }>, cart: Cart) {
    const { item } = write;
    const { same, grown } = madeBy(write, cart);
    const line = grown ?? (same.length === 1 ? same[0] : undefined);
    answered(write, cart);
    // Removed while it was on its way: what was asked for is not in the basket.
    if (write.then === 0) write.done({ ok: false, code: "removed", message: null });
    else write.done({ ok: true, lineId: line?.id ?? null, count: cart.lines.reduce((sum, each) => sum + each.quantity, 0) });
    if (line) {
      if (!write.before?.has(line.id)) state.rows.set(line.id, write.row);
      const queued = state.queue.find((each) => each.kind === "set" && each.line === line.id) as Extract<Write, { kind: "set" }> | undefined;
      // A number asked for before these units were in the line does not count them.
      if (queued) queued.quantity = Math.min(queued.quantity + (write.then ?? item.quantity ?? 1), MOST);
      // Changed while it was on its way: the line now has an id to say it of.
      else if (write.then !== undefined) {
        const wanted = Math.max(line.quantity - (item.quantity ?? 1), 0) + write.then;
        state.queue.unshift({ kind: "set", key: `${write.key}-s`, line: line.id, quantity: Math.min(wanted, MOST) });
      }
    }
    event({ type: "added", sku: line?.sku ?? item.sku ?? null, variant: line?.variant_id ?? item.variant_id ?? null, quantity: item.quantity ?? 1, total: cart.totals.total });
  }

  /** An empty basket for a write that needs one. */
  async function first(write: Extract<Write, { kind: "add" | "patch" }>) {
    const made = await begin((write.empty ??= newCart()), `${write.key}-cart`);
    if (made) adopt(made);
  }

  /**
   * Takes the reply to the first write of the queue. The server answers a repeat with the basket as
   * it is by then: past the one version the write made, somebody else's change is in it.
   */
  function answered(write: Write, cart: Cart) {
    unanswered = false;
    if (write.version !== undefined && cart.version > write.version + 1) compare(cart, mine, write);
    state.queue.shift();
    // Told of a change while this was on its way: the reply may be older than it.
    const { stale } = state;
    adopt(cart);
    if (state.cart) state.stale = stale;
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
      else drop(state.queue.splice(state.queue.indexOf(adding), 1), "removed");
      emit();
      return void drain();
    }
    const line = lineOf(row);
    const queued = state.queue.find((write) => write.kind === "set" && write.line === line && !write.sent) as Extract<Write, { kind: "set" }> | undefined;
    if (queued) {
      queued.quantity = quantity;
      emit();
      return void drain();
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
        emit();
        return void drain();
      }
      push({ kind: "patch", key: key(), patch: body, ...(more.codes && { codes: more.codes }), ...(more.gift && { gift: more.gift }), done: more.wait ? [done] : [] });
      if (!more.wait) done({ ok: true });
    });
  }

  /** Forgets the person and everything kept of them before it returns. */
  function signOut() {
    const session = kept.get("customer");
    // A client that keeps nothing: its late reply takes nothing from who has signed in since.
    const last = createShop({ url: options.url, key: options.publishableKey, storage: { get: () => null, set: () => {} }, fetch: fetcher, retries: 1 });
    if (session) void last.auth.sign_out({ tokens: { customer: session } }).catch(() => {});
    // First, so that another tab that hears of the sign-in finds the basket gone with it.
    kept.set("id", null);
    forget(options.publishableKey, kept);
    out = markOut(kept);
    forgetHere();
    tell();
  }

  /** The session of the person this page shows, or is asking after; null: a guest. */
  let who: string | null = null;
  /** The mark of the last sign-out this page knows of. A session that ran out leaves none. */
  let out = kept.get("out");
  let left = 0;

  /** The person is gone from this page. What is kept is left alone: another tab may use it already. */
  function forgetHere() {
    time++;
    left++;
    who = null;
    unanswered = false;
    const { queue } = state;
    state.queue = [];
    drop(queue, "signed_out");
    state.names = {};
    state.cart = null;
    state.notices = [];
    state.rows.clear();
    state.values = {};
    state.moved = {};
    state.changed = null;
    state.customer = null;
    state.savedAddresses = [];
    state.company = null;
    state.codeSentTo = null;
    state.order = null;
    state.stale = false;
    state.offline = false;
    refused = null;
    pay.forget();
    wake?.();
    emit();
  }

  /** The sign-in ran out: the shopper goes on as a guest with the basket and all that was typed. */
  function sessionEnded() {
    who = null;
    state.customer = null;
    state.savedAddresses = [];
    state.company = null;
    // Its prices may have been the customer's own.
    state.stale = true;
    note("cart", "session_ended", "customer");
    wake?.();
    void drain();
  }

  async function person() {
    who = kept.get("customer");
    if (!who) return;
    const at = time;
    try {
      const [me, addresses] = await Promise.all([shop.me.get(), shop.me.addresses()]);
      if (at !== time || !kept.get("customer")) return;
      state.customer = me.customer;
      state.savedAddresses = addresses;
      state.company = me.active_company;
    } catch {
      // Without them the page is a guest's. A session that has ended was told.
    }
    emit();
  }

  async function refresh() {
    if (unanswered) {
      mine = state.stale = true;
      wake?.();
    } else await read(true);
    await drain();
    emit();
  }

  /** After a sign-in: the basket is the person's now. */
  async function signedIn(reply: SignedIn) {
    time++;
    who = reply.token;
    kept.set("customer", who);
    state.notices = state.notices.filter((each) => each.code !== "session_ended");
    if (reply.cart) {
      // Mostly the same basket: a write without an answer is then asked again as it was.
      if (reply.cart.id !== kept.get("id")) {
        unanswered = false;
        for (const write of state.queue) renew(write);
      }
      lastSeen = null;
      keep(reply.cart.id, reply.cart.token);
      state.cart = null;
      state.changed = null;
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
    event,
    newCart,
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

    add(item: NewItem): Promise<Added> {
      if (pay.blocksEdits()) {
        note("cart", "busy_paying");
        return Promise.resolve({ ok: false, code: "busy_paying", message: null });
      }
      pay.reopenFirst();
      pay.closeOrder();
      const files = Object.entries(item.files ?? {}).map(([name, file]): Upload => ({ name, file: file.file, purpose: file.purpose, ...(file.filename && { filename: file.filename }) }));
      const line: CartLineInput = {
        quantity: item.quantity ?? 1,
        ...(item.sku ? { sku: item.sku } : { variant_id: item.variant ?? null }),
        ...((item.configuration || files.length) && { answers: (item.configuration ?? {}) as never }),
        ...(item.reference && { reference: item.reference }),
      };
      const k = key();
      return new Promise((done) => push({ kind: "add", key: k, item: line, title: item.title ?? "", image: item.image ?? null, price: item.price ?? null, row: `pending-${k}`, files, done }));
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
      unanswered = false;
      keep(basket.id, basket.token);
      state.cart = null;
      state.changed = null;
      const { queue } = state;
      state.queue = [];
      drop(queue, "gone");
      state.rows.clear();
      state.stale = true;
      pay.forget();
      emit();
      tell();
      void drain();
    },
    /** The shop's own address search, for the open basket or who is signed in. */
    addressSearch: shopSearch(shop, () => kept.get("id")),
    dismiss(notice: Notice) {
      state.notices = state.notices.filter((each) => each !== notice);
      emit();
    },
    async set(fields: CheckoutFields): Promise<Result> {
      const { name, shippingAddress, billingAddress, ...rest } = fields;
      const values: Record<string, unknown> = { ...rest };
      const named = new Set<string>();
      if (name !== undefined) {
        state.names.contact = name;
        const split = splitName(name);
        Object.assign(values, { firstName: split.first_name, lastName: split.last_name });
        named.add("");
      }
      for (const [field, place, path, given] of [
        ["shippingAddress", "shipping", "shipping_address", shippingAddress],
        ["billingAddress", "billing", "billing_address", billingAddress],
      ] as const) {
        if (given === undefined) continue;
        const { name: full, ...address } = given ?? {};
        if (full !== undefined) {
          state.names[place] = full;
          Object.assign(address, splitName(full));
          named.add(path);
        }
        values[field] = given && address;
      }
      Object.assign(state.values, values);
      const body = Object.fromEntries(Object.entries(values).map(([each, value]) => [snake(each), value])) as CartPatch;
      const result = await patch(body, { wait: true });
      if (result.ok || !named.size) return result;
      const at = (path: string) => (named.has(path.split(".").slice(0, -1).join(".")) ? namePath(path) : path);
      return { ...result, fields: Object.fromEntries(Object.entries(result.fields).map(([path, message]) => [at(path), message])) };
    },
    updateLine(row: string, change_: LineChange): Promise<Result> {
      if (pay.blocksEdits()) {
        note("cart", "busy_paying");
        return Promise.resolve({ ok: false, code: "busy_paying", message: "", fields: {} });
      }
      pay.reopenFirst();
      const change = {
        ...(change_.reference !== undefined && { reference: change_.reference }),
        ...(change_.configuration !== undefined && { answers: change_.configuration }),
      };
      // Other answers have another price of their own.
      if (change_.configuration !== undefined) letGo(lineOf(row));
      return new Promise((done) => push({ kind: "edit", key: key(), line: lineOf(row), change, done }));
    },
    /** The shopper takes the new price of a line. */
    async keepPrice(row: string): Promise<void> {
      const id = lineOf(row);
      const line = state.cart?.lines.find((each) => each.id === id);
      // A write makes the server take it as seen; where one already did, nothing is sent.
      if (line && priceMoved(line) && !(await patch({}, { wait: true })).ok) return;
      letGo(id);
      emit();
    },
    /**
     * Before the shop's own lens form changes a line: what is queued is saved and an unpaid order
     * is ended. The id the form takes, or null when the line cannot be changed now.
     */
    async openLine(row: string): Promise<string | null> {
      if (pay.blocksEdits()) {
        note("cart", "busy_paying");
        return null;
      }
      pay.reopenFirst();
      await drain();
      if (state.cart?.open_order && !(await pay.change())) {
        // Paid meanwhile: its order is shown, and there is nothing to check.
        if (state.cart?.open_order) note("cart", "check_orders");
        return null;
      }
      const id = lineOf(row);
      return state.cart?.lines.some((each) => each.id === id) ? id : null;
    },
    /** The lens form saved the line. */
    async lineSaved(line: string): Promise<void> {
      letGo(line);
      mine = true;
      state.stale = true;
      emit();
      await drain();
    },
    async lineAnswers(row: string): Promise<AnswersResult> {
      await drain();
      const id = kept.get("id");
      if (!id) return { ok: false, code: "cart_empty", message: "", fields: {} };
      try {
        return { ok: true, answers: await shop.carts.line_answers(id, lineOf(row)) };
      } catch (problem) {
        return failed(problem);
      }
    },
    async orderLineAnswers(line: string): Promise<AnswersResult> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      try {
        return { ok: true, answers: await shop.orders.line_answers(state.order.id, line, pay.orderCall(state.order.id)) };
      } catch (problem) {
        return failed(problem);
      }
    },
    /** For the basket, which is made first when there is none. */
    async uploadFile(file: Blob, to: UploadFor): Promise<UploadResult> {
      if (!kept.get("id")) await patch({}, { wait: true });
      await drain();
      const id = kept.get("id");
      if (!id) return { ok: false, code: "cart_empty", message: "", fields: {} };
      return upload(file, to, { cart_id: id }, {});
    },
    async uploadOrderFile(file: Blob, to: UploadFor): Promise<UploadResult> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      return upload(file, to, { order_id: state.order.id }, pay.orderCall(state.order.id));
    },
    async openDocument(document_: string): Promise<Result> {
      const order = state.order;
      if (!order) return { ok: false, code: "not_found", message: "", fields: {} };
      // Opened during the press, or the browser blocks it.
      const tab = window.open("", "_blank");
      try {
        const reply = await shop.documents.get(order.id, document_, pay.orderCall(order.id));
        const url = URL.createObjectURL(await reply.blob());
        if (tab) {
          tab.opener = null;
          tab.location.replace(url);
        } else Object.assign(document.createElement("a"), { href: url, download: `${document_}.pdf` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return { ok: true };
      } catch (problem) {
        tab?.close();
        return failed(problem);
      }
    },
    async requestQuote(note_?: string): Promise<QuoteResult> {
      // Two presses are one quote.
      asking ??= (async (): Promise<QuoteResult> => {
        await drain();
        const id = kept.get("id");
        if (!id || !state.cart) return { ok: false, code: "cart_empty", message: "", fields: {} };
        try {
          const made = await shop.carts.request_quote(id, { version: state.cart.version, ...(note_ && { note: note_ }) });
          kept.set(`quote.${made.quote.id}`, made.quote_token);
          await read();
          emit();
          return { ok: true, quote: made.quote, token: made.quote_token };
        } catch (problem) {
          state.stale = true;
          void drain();
          return failed(problem);
        }
      })().finally(() => (asking = null));
      return asking;
    },
    /** Once per basket: the shopper has reached the checkout. */
    begun() {
      const cart = state.cart;
      if (!cart?.lines.length || kept.get("begun") === cart.id) return;
      kept.set("begun", cart.id);
      event({ type: "checkout_begun", count: cart.lines.reduce((sum, line) => sum + line.quantity, 0), total: cart.totals.total, codes: cart.discounts.flatMap((each) => (each.code && each.applied ? [each.code] : [])) });
    },
    payFor: (order?: { id: string; token?: string }) => pay.payFor(order),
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
    /** For a basket still the buyer's own while they act for a company (`cart_not_for_company`). */
    async buyFor(company: boolean): Promise<Result> {
      const id = kept.get("id");
      try {
        await shop.me.select_company({ company_id: company ? (state.company?.id ?? null) : null, ...(id && { cart_id: id }) });
        if (!company) state.company = null;
        await refresh();
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
    requestApproval: (note_?: string) => approval((id) => shop.carts.request_approval(id, { ...(note_ && { note: note_ }) }, { include: "pricing" })),
    withdrawApproval: () => approval((id) => shop.carts.withdraw_approval(id, { include: "pricing" })),
    declineApproval: (message?: string) => approval((id) => shop.carts.decline_approval(id, { ...(message && { message }) }, { include: "pricing" })),
    choose: (code: PaymentCode) => pay.choose(code),
    chooseTestOutcome: (outcome: string) => pay.chooseTestOutcome(outcome),
    mountFields: (element: HTMLElement | null) => pay.mountFields(element),
    pay: () => pay.press(),
    /** Whether the page holds details the server does not have yet, or cannot take: nothing is paid then. */
    owe: (is: boolean) => pay.owe(is),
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
    async requestReturn(body: ReturnInput): Promise<Result> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      try {
        state.order = await shop.orders.request_return(state.order.id, body, pay.orderCall(state.order.id));
        emit();
        return { ok: true };
      } catch (problem) {
        return failed(problem);
      }
    },
    async cancel(): Promise<Result> {
      if (!state.order) return { ok: false, code: "not_found", message: "", fields: {} };
      const { id } = state.order;
      try {
        state.order = (await shop.orders.cancel(id, { refund: "full" }, pay.orderCall(id))).order;
        emit();
        return { ok: true };
      } catch (problem) {
        // Refused, as when it was cancelled elsewhere, or the answer is lost: the order says how it is.
        const is = await shop.orders.get(id, pay.orderCall(id)).catch(() => null);
        if (is && state.order?.id === id) {
          state.order = is;
          emit();
        }
        return is?.status === "cancelled" ? { ok: true } : failed(problem);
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

  let asking: Promise<QuoteResult> | null = null;

  async function approval(call: (id: string) => Promise<Cart>): Promise<Result> {
    await drain();
    const id = kept.get("id");
    if (!id) return { ok: false, code: "cart_empty", message: "", fields: {} };
    try {
      adopt(await call(id));
      emit();
      return { ok: true };
    } catch (problem) {
      return failed(problem);
    }
  }

  async function upload(file: Blob, to: UploadFor, on: { cart_id?: string; order_id?: string }, call: object): Promise<UploadResult> {
    const filename = to.filename ?? (file as Blob & { name?: string }).name ?? "upload";
    try {
      // A photo on a slow line takes longer than any other call.
      return { ok: true, file: await shop.files.create(file, { ...on, purpose: to.purpose, filename }, { ...call, signal: AbortSignal.timeout(PATIENCE * 6) }) };
    } catch (problem) {
      return failed(problem);
    }
  }

  function view(): Snapshot {
    const cart = state.cart;
    const sets = new Map<string, number>();
    const edited = new Set<string>();
    for (const write of state.queue) {
      if (write.kind === "set") sets.set(write.line, write.quantity);
      else if (write.kind === "edit") edited.add(write.line);
    }
    const lines: BasketLine[] = [];
    for (const line of cart?.lines ?? []) {
      const quantity = sets.get(line.id) ?? line.quantity;
      if (!quantity) continue;
      const held = state.moved[line.id];
      lines.push({
        id: state.rows.get(line.id) ?? line.id,
        quantity,
        line: held && !priceMoved(line) ? { ...line, was: held.was, problems: [...line.problems, held.problem] } : line,
        title: titleOf(line),
        image: line.image?.url ?? null,
        price: null,
        pending: sets.has(line.id) || edited.has(line.id),
      });
    }
    for (const write of state.queue) {
      if (write.kind !== "add" || write.then === 0) continue;
      lines.push({ id: write.row, quantity: write.then ?? write.item.quantity ?? 1, line: null, title: write.title, image: write.image, price: write.price, pending: true });
    }
    const payment = pay.state();
    const merged = {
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
    const named = <T extends { first_name?: string | null; last_name?: string | null }>(address: T | null, typed?: string) => address && { ...address, name: fullName(typed, address.first_name, address.last_name) };
    const values = {
      ...merged,
      name: fullName(state.names.contact, merged.firstName, merged.lastName),
      shippingAddress: named(merged.shippingAddress, state.names.shipping),
      billingAddress: named(merged.billingAddress, state.names.billing),
    } as CheckoutValues;
    const status = statusOf(cart, { loading: state.loading || (!cart && state.stale), confirming: pay.confirming(), done: !!state.order && state.order.status !== "pending_payment" && !pay.blocksEdits(), unsaved: state.queue.length > 0, quotes: !!state.shop?.capabilities.includes("quotes") });
    // A refusal of either half of a name belongs to the one field it was typed in.
    for (const each of status.missing) {
      const place = each.field?.startsWith("shipping_address.") ? state.names.shipping : each.field?.startsWith("billing_address.") ? state.names.billing : state.names.contact;
      if (each.field && place !== undefined) each.field = namePath(each.field);
    }
    const unsaved = state.queue.length > 0;
    return {
      shop: state.shop,
      cart,
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      totals: cart?.totals ?? null,
      amountsCurrent: !unsaved && !state.stale,
      useCredit: state.queue.reduce((use, write) => (write.kind === "patch" && write.patch.use_credit !== undefined ? !!write.patch.use_credit : use), cart?.use_credit ?? false),
      saving: unsaved,
      offline: state.offline,
      agreed: state.agreed,
      notices: state.notices,
      changed: state.changed,
      status,
      values,
      countries: state.countries,
      signIn: { customer: state.customer, savedAddresses: state.savedAddresses, company: state.company, left, codeSentTo: state.codeSentTo, busy: state.signingIn },
      payment,
      order: state.order,
      orderLoading: state.orderLoading,
      orderError: state.orderError,
    };
  }

  const pay = paying({ ...store_(), adopt, compare, locale, prefix });
  function store_() {
    return { shop, options, kept, state, emit, note, event, newCart, read, drain, tell, leaveCart, time: () => time };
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
    document.addEventListener("visibilitychange", seen);
    const here = (campaign = arrived(location.href, kept, options.tagsNeedConsent ?? !!options.keepTags));
    const agree = (yes: boolean) => {
      (yes ? here.keep : here.forget)();
      state.agreed = yes;
      emit();
    };
    options.keepTags?.(() => agree(true), () => agree(false));
    try {
      state.moved = JSON.parse(kept.get("moved") ?? "{}");
    } catch {
      // Not ours to read.
    }
    void (async () => {
      const query = locale ? { locale } : {};
      void shop.store
        .get(query)
        .then((read_) => {
          state.shop = read_;
          emit();
        })
        .catch(() => {});
      void shop.countries
        .list(query)
        .then((list) => {
          state.countries = list as unknown as Country[];
          emit();
        })
        .catch(() => {});
      const [found] = await Promise.all([read(), person()]);
      if (!found) state.stale = true;
      await pay.resume();
      // A code in the address is told to the basket that is already there.
      const link = campaign?.said;
      const tellLink = () => {
        if (link && state.cart?.status === "open" && !state.cart.open_order) void patch({ link_code: link });
      };
      if (found) tellLink();
      state.loading = false;
      emit();
      // A refusal was told; what cures it asks again.
      if (!refused) await drain();
      if (!found) tellLink();
    })();
    return stop;
  }
  const heard = () => {
    state.stale = true;
    emit();
    void drain();
  };
  /** Another person is kept now, or none. `gone`: the one shown here has signed out. */
  function changedPerson(gone: boolean) {
    const id = kept.get("id");
    // Signed out by a press, so not run out: also one who was a guest here.
    const pressed = kept.get("out") !== out;
    out = kept.get("out");
    if (kept.get("customer")) {
      if (gone || pressed) forgetHere();
      void person().then(heard);
    }
    // The basket is still there: only the sign-in ran out.
    else if (!pressed && id && id === state.cart?.id) sessionEnded();
    else {
      forgetHere();
      // A basket begun since is a guest's.
      if (id) heard();
    }
  }
  /** Another tab signed in or out, or changed the basket. It has forgotten what was to be forgotten. */
  const stored = (event: StorageEvent) => {
    // Heard late: somebody may have signed in since the one shown here went.
    if (event.key === `${prefix}customer`) changedPerson(event.newValue === null);
    // Mostly told by the line above already; a guest who signs out has no session to lose.
    else if (event.key === `${prefix}out`) kept.get("out") !== out && changedPerson(true);
    else if (event.key === `${prefix}id`) heard();
  };
  const online = () => {
    state.offline = false;
    wake?.();
    heard();
  };
  /** Looked at again: what waits is tried now, not at the end of a hidden page's long wait. */
  const seen = () => document.visibilityState === "visible" && wake?.();
  /** Back from the browser's page cache, where a page hears nothing of what other tabs did. */
  const shown = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    pay.returned();
    if (kept.get("customer") === who && kept.get("out") === out) heard();
    else changedPerson(who !== null);
  };
  function stop() {
    started = false;
    channel?.removeEventListener("message", heard);
    removeEventListener("storage", stored);
    removeEventListener("online", online);
    removeEventListener("pageshow", shown);
    document.removeEventListener("visibilitychange", seen);
  }

  return Object.assign(store, { start });
}

export type Checkout = ReturnType<typeof createStore>;
export type StoreParts = Pick<Checkout, "shop" | "options" | "kept" | "state" | "emit" | "note" | "event" | "newCart" | "read" | "drain" | "tell" | "leaveCart" | "time"> & {
  adopt(cart: Cart): void;
  /** Notes what in a cart about to be adopted is not as the page had it. */
  compare(cart: Cart): void;
  locale: string;
  prefix: string;
};

const snake = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const camel = (name: string) => name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
