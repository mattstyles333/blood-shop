/**
 * The drop-in cart (contract section 17). It is an app written in Blood (`packages/cart/app`),
 * run as WebAssembly by the one browser host (`docs/web.md`). This file only says where it is
 * and keeps the shop's names for it.
 *
 * ```ts
 * import { createCart } from "@bloodshop/sdk/cart";
 * const shop = createCart({ url: "https://shop.example", key: "pk_…" });
 * await shop.cart.add({ sku: "SKU" });
 * ```
 */
import { express } from "./express.ts";
import { start } from "./host.js";
import { asker, saved } from "./net.ts";

export interface CartOptions {
  url: string;
  key: string;
  market?: string;
  locale?: string;
}

export interface Item {
  sku?: string;
  variant?: string;
  quantity?: number;
  configuration?: unknown;
  reference?: string;
  /** Shown while the server answers; never sent. */
  title?: string | undefined;
  image?: string | undefined;
}

export type Event = "change" | "added" | "refused" | "checkout" | "paid";

/** One cart to a page, however often the file is run: an older one stays. */
const ONE = Symbol.for("bloodshop.cart");

export function createCart(options: CartOptions): ReturnType<typeof make_> {
  const page = window as any;
  if (page[ONE]) console.warn("cart.js: a cart is already running on this page, and it is the one used");
  return (page[ONE] ??= make_(options));
}

/** `outside`: the page's own buttons that are the cart's. */
function make_(options: CartOptions, outside?: string) {
  const api = options.url.replace(/\/+$/, "");
  const locale = options.locale ?? document.documentElement.lang;

<<<<<<< HEAD
  const app = start({
    tag: "shop-cart",
    prefix: `bs.${options.key.slice(-12)}.`,
    start: { api, key: options.key, market: options.market, locale: options.locale },
    async file() {
      const query = locale ? `?locale=${encodeURIComponent(locale)}` : "";
      const reply = await fetch(`${api}/v1/store${query}`, { headers: { Authorization: `Bearer ${options.key}` } });
      if (!reply.ok) throw new Error("store");
      const file = (await reply.json()).engine?.drawer;
      // A server built without it: the page's links lead to the hosted checkout.
      if (!file) throw new ReferenceError("no drawer");
      return [new URL(file.url, `${api}/`).href, file.hash];
=======
  // What `carts.create` carries: where the shopper is and where they came from.
  const query = new URLSearchParams(location.search);
  let came: { link_code?: string; attribution?: Record<string, string>; at?: number } = {};
  try {
    came = JSON.parse(kept.get("campaign") ?? "{}") ?? {};
  } catch {
    // Not ours, or cut off: forgotten.
  }
  if (came.at && Date.now() - came.at > MONTH) came = {};
  const discount = query.get("discount");
  if (discount) came.link_code = discount.slice(0, 200);
  let tagged = false;
  for (const [name, value] of query) if (name.startsWith("utm_")) (((came.attribution ??= {})[name.slice(0, 40)] = value.slice(0, 200)), (tagged = true));
  // The server refuses more than 4,000 characters.
  if (new TextEncoder().encode(JSON.stringify(came.attribution ?? {})).length > 3500) delete came.attribution;
  if (discount || tagged) kept.set("campaign", JSON.stringify((came = { ...came, at: Date.now() })));
  const { at: _, ...campaign } = came;
  const create = (lines: unknown[]) => ({ market: options.market, locale: locale || undefined, ...campaign, lines });

  const listeners = new Map<Event, Set<(detail: any) => void>>();
  // What a shop's listener throws is reported, and nothing of ours depends on its return.
  const emit = (event: Event, detail: unknown) =>
    listeners.get(event)?.forEach((fn) => {
      try {
        fn(detail);
      } catch (error) {
        reportError(error);
      }
    });

  /** A tag this file put there, because the page had none yet. */
  let own: Element | null = null;
  const make = () => document.body.appendChild((own = document.createElement("shop-cart")));
  /** Wallet buttons live in the page: an empty box until something fills it. */
  const slotted = (at: Element) => {
    if (at.querySelector('[slot="express"]')) return;
    const slot = document.createElement("div");
    slot.slot = "express";
    slot.style.cssText = "display:block;flex:1;min-height:48px";
    at.append(slot);
  };
  let host = document.querySelector("shop-cart") ?? make();
  const drawer: Drawer = drawerIn(host);
  slotted(host);
  const move = (to: Element) => {
    const old = host;
    host = to;
    drawer.move(to);
    slotted(to);
    if (old === own) old.remove();
  };
  // A framework may draw its `<shop-cart>` after this ran, or draw it again.
  if (!customElements.get("shop-cart")) {
    customElements.define(
      "shop-cart",
      class extends HTMLElement {
        connectedCallback() {
          if (this !== host && this !== own && (host === own || !host.isConnected)) move(this);
        }
        disconnectedCallback() {
          queueMicrotask(() => {
            if (this !== host || this.isConnected) return;
            move([...document.querySelectorAll("shop-cart")][0] ?? make());
          });
        }
      },
    );
  }

  let cart: any = null;
  let id = kept.get("id");
  let step: Step | null = null;
  let loading: Promise<void> | undefined;
  /** Done once the drawer is here: opening it does not wait for the engine. */
  let drawn = () => {};
  const shell = new Promise<void>((done) => (drawn = done));
  let primed = false;
  let engine: { url: string; hash: string } | undefined;
  let last: Frame | null = null;
  let ticked = 0;
  const names = new Map<string, Named>();
  /** The last refusal's sentence, and what it was about. */
  let refusal: { message: string; title: string } | null = null;
  const refusedFor = (message: unknown, sku: unknown, line: unknown) => {
    const title = typeof sku === "string" ? names.get(sku)?.title : (cart?.lines ?? []).find((l: any) => l.id === line)?.title;
    refusal = typeof message === "string" && title ? { message, title } : null;
  };
  /** The server's sentence does not name the item: it is put before it. */
  const named = (said: Said[]): Said[] =>
    said.map(([place, id, code, message]) => (place !== "line" && refusal && message === refusal.message ? [place, id, code, `${refusal.title}: ${message}`] : [place, id, code, message]));
  /** Lines the machine is still adding, by the id of their row. */
  const adds = new Map<string, unknown>();
  /** The empty drawer as the server drew it. */
  let empty = "";
  let broken = false;
  /** Said until the next add: the basket it was about is gone. */
  let ordered = false;
  let heard = 0;
  /** A notice about a press: it stays until the next one. */
  let notice: Said | null = null;
  /** When "Checkout" was pressed, while that press still waits; else 0. */
  let pressed = 0;
  let leaving = false;
  /** The plain way had no reply and will send again. */
  let stalled = false;
  /** A change was pressed and its new total has not been said. */
  let unsaid = false;
  /** Nothing pressed is still on its way to the server. */
  const settled = () => plain.idle() && (!primed || !!last?.saved);

  const changed = () => {
    emit("change", cart);
    wallets();
  };
  const tell = () => {
    // Other tabs read again.
    kept.set("changed", random());
  };
  const holds = (next: any) => {
    if (!next) return;
    if (cart && next.id === cart.id && next.version < cart.version) return;
    cart = next;
    id = next.id;
  };
  const show = (body: any) => {
    const reply = split(body);
    const stale = reply.cart && cart && reply.cart.id === cart.id && reply.cart.version < cart.version;
    holds(reply.cart);
    if (reply.drawer && !stale) drawer.draw(reply.drawer);
    return reply;
  };
  /** The count and the waiting rows while there is no machine to paint them. */
  const count = () => {
    const units = (cart?.lines ?? []).reduce((n: number, l: any) => n + l.quantity, 0);
    const waiting = plain.pending();
    drawer.count(waiting.reduce((n, row) => n + row[4], units));
    drawer.adding(waiting, names);
    paint();
  };
  const keepToken = (body: any) => {
    if (typeof body?.token !== "string") return;
    const made = (body.cart ?? body).id;
    kept.set("id", made);
    kept.set("token", body.token);
  };

  const plain = simple({
    ask,
    cart: () => cart,
    id: () => id,
    current: () => kept.get("id"),
    create,
    forget,
    placed,
    unreadable() {
      // One reload, then the hosted cart: never a loop.
      if (!session.get("reloaded") && session.set("reloaded", "1")) location.reload();
      else {
        broken = true;
        paint();
      }
    },
    took(body, job) {
      // A read clears only what a read caused: a checkout's reload is cleared by a checkout.
      if (["1", "3"].includes(session.get("reloaded") ?? "")) session.set("reloaded", null);
      keepToken(body);
      const { cart: got } = show(body);
      // A completed cart still waiting for payment names its order: it is not placed.
      if (got && got.status !== "open" && got.status !== "quoted" && !got.open_order) {
        if (got.status === "completed") placed(got.placed);
        else forget();
      }
      stalled = false;
      count();
      changed();
      if (job.kind !== "read") tell();
      if (job.kind === "add") emit("added", job.line);
    },
    refused(problem, job) {
      if (problem.status === 404 && job.kind === "read") forget();
      if (problem.code === "session_ended") kept.set("customer", null);
      drawer.reset();
      stalled = false;
      const asked = job as { line?: any };
      const added = job.kind === "add" ? asked.line?.sku ?? asked.line?.variant : undefined;
      refusedFor(problem.detail, added, asked.line);
      // Not on to the checkout with a basket that is not what was asked for.
      pressed = 0;
      unsaid = false;
      const code = problem.status === 401 ? "sign_in" : "check_basket";
      notice = ["cart", "", code, refusal ? `${refusal.title}: ${problem.detail}` : (problem.detail ?? null)];
      count();
      emit("refused", problem);
    },
    waiting: () => {
      stalled = true;
      paint();
    },
    drained: () => {
      stalled = false;
      prime();
      onward();
      paint();
>>>>>>> origin/main
    },
    css: ":host{display:inline-block;min-width:10em;min-height:48px}",
    ...(outside && { outside }),
    calls: ["add", "open", "close", "paid", "use", "token", "sheet", "pay", "ended", "reopen", "refresh", "placed"],
    slots: ["express"],
    lost: (element) => element.href,
  });

<<<<<<< HEAD
  // The calls that answer: the app says the number back.
  let asked = 0;
  const waiting = new Map<number, (value: any) => void>();
  app.on("answered", ({ n, value }: { n: number; value: unknown }) => {
    waiting.get(n)?.(value);
    waiting.delete(n);
=======
  function placed(order: unknown) {
    forget();
    ordered = true;
    drawer.ordered(order as any);
    paint();
    emit("paid", order ?? {});
  }

  function forget() {
    // Another tab may already have kept a new cart.
    if (kept.get("id") === id) for (const name of ["id", "token"]) kept.set(name, null);
    cart = null;
    id = null;
    if (empty) drawer.draw(empty);
    drawer.count(0);
  }

  /**
   * Hands over to the machine once nothing of the plain way is left. It is answered its first
   * read from the cart held here, so there is no moment when it knows of none.
   */
  function prime() {
    if (!step || primed || !plain.idle() || (id && !cart)) return;
    const reloaded = Number(session.get("reloaded") ?? 0);
    const first = [step(["new", random(), id, reloaded]), step(["tick", Date.now()])];
    ticked = Date.now();
    primed = true;
    // The newest frame first: answering the read below makes a newer one still.
    last = first[1] ?? first[0] ?? null;
    for (const effect of first.flatMap((frame) => frame?.effects ?? [])) {
      if (effect[0] === "send" && effect[3] === "GET" && cart) run(["reply", effect[1], "cart", cart]);
      else carry(effect);
    }
    if (!navigator.onLine) run(["online", false]);
    paint();
  }

  /** False when the machine gave no frame: its last good state stands. */
  function run(event: unknown[]): boolean {
    if (!step) return false;
    if (event[0] === "tick") ticked = event[1] as number;
    const frame = step(event);
    if (!frame) return false;
    last = frame;
    // A row the machine gave up without a reply was not added.
    settleAdds(frame, false);
    for (const effect of frame.effects) carry(effect);
    paint();
    onward();
    return true;
  }

  /** Says `added` for a row that went because the server took it, and forgets any other. */
  function settleAdds(frame: Frame, taken: boolean) {
    const waiting = new Set(frame.screen.adding.flatMap(([row, earlier]) => [row, ...earlier]));
    for (const [row, line] of adds) {
      if (waiting.has(row)) continue;
      adds.delete(row);
      if (taken) emit("added", line);
    }
  }

  function paint() {
    // Before the first read the machine knows of no cart: the server's drawer stands.
    const machine = primed && !(id && !cart) ? last : null;
    const said: Said[] = machine ? named(machine.said) : [];
    if (!navigator.onLine) said.push(["cart", "", "offline", null]);
    else if (pressed || (!primed && (stalled || plain.pending().length))) said.push(["cart", "", "sending", null]);
    if (ordered) said.push(["cart", "", "order_placed", null]);
    if (notice) said.push(notice);
    if (broken) said.push(["cart", "", "hosted", null]);
    if (machine) drawer.paint(machine.screen, said, names);
    else drawer.say(said, names);
    drawer.vat(settled());
    if (unsaid && settled() && drawer.updated()) unsaid = false;
  }

  function carry([kind, a, b, c, d, e]: Effect) {
    if (kind === "send") {
      if (waiting && d.split("?")[0].endsWith("/checkout")) waiting.sent = true;
      void send(a, b, c, d, e);
    }
    else if (kind === "save") {
      id = a;
      kept.set("id", a);
      kept.set("token", b);
    } else if (kind === "forget") forget();
    else if (kind === "signout") kept.set("customer", null);
    else if (kind === "pay") emit("checkout", { order: a, order_token: b });
    else if (kind === "order") {
      ordered = true;
      drawer.ordered({ order_id: a, order_token: b });
      emit("paid", { order_id: a, order_token: b });
    } else if (kind === "reload") {
      // A reload that cannot be remembered could go on for ever.
      if (session.set("reloaded", String(a))) location.reload();
      else broken = true;
    } else if (kind === "hosted") broken = true;
    else if (kind === "readable") session.set("reloaded", null);
  }

  async function send(ticket: number, key: string | null, method: string, path: string, body: string) {
    if (body && method === "POST" && path.startsWith("/v1/carts?")) {
      const { lines, ...rest } = JSON.parse(body);
      body = JSON.stringify({ ...create(lines), ...rest });
    }
    const answer = await ask(method, path, body || undefined, key);
    const ok = answer.status >= 200 && answer.status < 300;
    if (waiting && path.split("?")[0]!.endsWith("/checkout") && (ok || (answer.status >= 400 && answer.status < 500))) {
      waiting.answer(ok, answer.body);
      waiting = undefined;
    }
    let reply: [string, unknown] = ["unreached", null];
    let parts: ReturnType<typeof split> | undefined;
    if (ok) {
      parts = split(answer.body);
      const route = path.split("?")[0]!;
      const name = route.endsWith("/checkout") ? "ordered" : route.endsWith("/reopen") ? "reopened" : method === "POST" && route === "/v1/carts" ? "created" : "cart";
      reply = answer.body ? [name, parts.rest] : ["unreadable", null];
    } else if (answer.status >= 400 && answer.status < 500) {
      // A refusal with no words, from something in front of the server, is one all the same.
      if (answer.body) reply = ["refused", answer.body];
      else if (answer.status !== 408 && answer.status !== 429)
        reply = ["refused", { type: "about:blank", title: "refused", status: answer.status, code: "refused", detail: drawer.text("check_basket") ?? "", fix: "", fields: [] }];
    }
    /** Older than what is shown: it draws nothing. */
    const stale = () => !!parts?.cart && parts.cart.id === cart?.id && parts.cart.version < cart.version;
    const html = parts?.drawer === undefined || stale() ? undefined : drawer.read(parts.drawer);
    if (html) await new Promise((next) => setTimeout(next));
    heard = Date.now();
    // What the machine sends again by itself is no refusal.
    const refused = reply[0] === "refused" && !RETRIED.includes((reply[1] as any)?.code);
    if (refused) {
      pressed = 0;
      unsaid = false;
    }
    if (reply[0] === "refused") {
      const sent = body ? JSON.parse(body).lines?.[0] : undefined;
      refusedFor((reply[1] as any)?.detail, sent?.sku ?? sent?.variant, /\/lines\/([^/?]+)/.exec(path)?.[1]);
    }
    let frame = step!(["reply", ticket, ...reply]);
    if (!frame) {
      // The machine could not take it: said, and asked for again.
      notice = ["cart", "", "check_basket", null];
      frame = step!(["reply", ticket, "unreached", null]);
    }
    if (frame) {
      last = frame;
      for (const effect of frame.effects) carry(effect);
    }
    // The page follows the machine: a cart it has not saved, or has left, is not this page's.
    if (parts?.cart && parts.cart.id === id && !stale()) {
      holds(parts.cart);
      if (html) drawer.draw(html);
    }
    paint();
    // Only now: the other tabs read what has been saved.
    if (ok && method !== "GET") tell();
    const failed = reply[0] === "refused" || reply[0] === "unreached" || reply[0] === "unreadable";
    if (refused) emit("refused", reply[1]);
    // Only the reply to an add says a row was taken: a read after a refusal drops one too.
    if (frame) settleAdds(frame, !failed && method === "POST" && (path.startsWith("/v1/carts?") || /\/lines(\?|$)/.test(path)));
    if (reply[0] !== "unreached") changed();
    onward();
  }

  /** To the hosted checkout, once all is saved, for a press that still waits. */
  function onward() {
    if (!pressed || leaving) return;
    if (Date.now() - pressed > PRESS_LIFE) {
      pressed = 0;
      notice = ["cart", "", "press_again", null];
      paint();
    } else if (navigator.onLine && (broken || settled())) {
      if (id) void leave();
      else {
        pressed = 0;
        paint();
      }
    }
  }
  async function leave() {
    leaving = true;
    const asked = id;
    const reply = await ask("POST", `/v1/carts/${asked}/checkout_link`, JSON.stringify({ return_url: location.href.split("#")[0] }), random());
    // Refused meanwhile: the press is over. Changed meanwhile: asked for again once that is saved.
    if (!pressed || (!broken && (id !== asked || !settled()))) {
      leaving = false;
      paint();
      return onward();
    }
    if (reply.status >= 200 && reply.status < 300 && typeof reply.body?.url === "string" && /^https?:/.test(reply.body.url)) {
      // "Sending" stays, and nothing else is asked, until the page has gone.
      location.assign(reply.body.url);
      return;
    }
    leaving = false;
    pressed = 0;
    notice = ["cart", "", reply.status === 401 ? "sign_in" : "check_basket", reply.body?.detail ?? null];
    paint();
  }
  /** A new press: what was said about the last one goes. */
  const fresh = () => {
    notice = null;
    drawer.hush();
  };
  function toCheckout() {
    fresh();
    emit("checkout", cart);
    pressed = Date.now();
    // A change that waits, after a sign-in refusal say, is tried again.
    if (primed && last && !last.saved) run(["refresh"]);
    paint();
    onward();
  }

  /** One change, the machine's way when it can, else one by one. */
  function press(event: unknown[], job: Job) {
    void start();
    fresh();
    if (job.kind !== "read" && job.kind !== "reopen") unsaid = true;
    if (step && primed) {
      if (Date.now() - ticked > 1000) run(["tick", Date.now()]);
      if (run(event)) return;
      // The machine could not take it: it goes the plain way, and that is said.
      notice = ["cart", "", "check_basket", null];
    }
    plain.push(job);
    count();
  }

  function add(item: Item) {
    ordered = false;
    refusal = null;
    const quantity = item.quantity ?? 1;
    const answers = item.configuration === undefined ? undefined : item.configuration;
    const line = { sku: item.sku, variant: item.variant, quantity, reference: item.reference };
    names.set(item.sku ?? item.variant ?? "", { title: item.title, image: item.image });
    press(["add", { ...line, answers: answers === undefined ? undefined : JSON.stringify(answers) }], {
      kind: "add",
      line: { ...line, answers },
      units: quantity,
    });
    // The rows this press made, if the machine took it.
    if (step && primed) for (const [row] of last?.screen.adding ?? []) if (!adds.has(row)) adds.set(row, JSON.parse(JSON.stringify(line)));
  }

  const quantity = (line: string, value: number) => press(["qty", line, value], { kind: "qty", line, quantity: value });
  const remove = (line: string) => press(["remove", line], { kind: "remove", line });

  drawer.box.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (target.closest("[data-checkout]")) {
      event.preventDefault();
      return toCheckout();
    }
    const button = target.closest<HTMLButtonElement>("button[data-step]");
    if (!button) return;
    const row = button.closest<HTMLElement>("[data-line]")!;
    const input = row.querySelector<HTMLInputElement>('input[name="quantity"]')!;
    const next = Number(input.value) + Number(button.dataset["step"]);
    if (!(next >= 1)) return;
    delete input.dataset["typed"];
    input.value = String(next);
    quantity(row.dataset["line"]!, next);
>>>>>>> origin/main
  });
  const ask = <T>(call: (n: number) => void) => new Promise<T>((done) => (waiting.set(++asked, done), call(asked)));

  // Wallet buttons, which make carts of their own.
  const kept = saved(options.key);
  const buy = express(
    asker(api, options.key, kept, locale),
    kept,
    saved(options.key, () => sessionStorage),
    (lines) => ({ ...(app.get("create") ?? { market: options.market, locale: locale || undefined }), lines }),
    (order) => app.paid(order ?? {}),
    (code) => app.get("texts")?.[code],
  );
  void buy.settle();

  // `pay.js` draws the wallets; it is fetched only where one can show (contract section 18).
  const tag = () => document.querySelector<HTMLElement>("shop-cart");
  const inDrawer = (selector: string) => tag()?.shadowRoot?.querySelector<HTMLElement>(selector);
  const lent = {
    api,
    locale,
    market: options.market,
    ask: asker(api, options.key, kept, locale),
    attempts: buy,
    cart: () => app.get("cart"),
    drawn() {
      const at = inDrawer('slot[name="express"]');
      const box = tag()?.querySelector<HTMLElement>(':scope > [slot="express"]');
      return at && box ? { box, key: at.dataset["key"] ?? "", due: at.dataset["due"] ?? "", declined: at.dataset["declined"] ?? "" } : null;
    },
    sheet: {
      open: () => void app.sheet(true),
      /** The machine pays; the checkout's reply comes back here. */
      pay: (press: unknown) =>
        ask<{ ok: boolean; body: unknown }>((n) => app.pay(press, n)).then((reply) => {
          if (!reply.ok) throw reply.body;
          return reply.body;
        }),
      ended(ending: string, order: string | undefined) {
        if (!order) app.sheet(false);
        else if (ending === "approved" || ending === "waiting") app.ended();
        else app.reopen(order);
      },
    },
    shown: () => !!inDrawer(".drawer")?.matches(":popover-open, [open]"),
    text: (code: string) => app.get("texts")?.[code],
    placed: (order: unknown) => void app.placed(order),
    refresh: () => void app.refresh(),
    ready: () => app.ready(),
  };
  let pay: Promise<{ update(): void }> | undefined;
  function wallets() {
    if (!pay && !document.querySelector("shop-express") && !app.get("cart")?.payment_methods?.some((each: any) => each.express)) return;
    (pay ??= import(`${api}/pay.js`).then((file) => file.shop(lent))).then(
      (each) => each.update(),
      () => {
        pay = undefined;
        tag()?.setAttribute("data-nowallet", lent.shown() ? "kept" : "gone");
      },
    );
  }
  app.on("change", wallets);
  // A page's own `<shop-express>`, also one a framework draws later.
  if (!customElements.get("shop-express"))
    customElements.define(
      "shop-express",
      class extends HTMLElement {
        connectedCallback() {
          this.style.cssText ||= "display:block;min-height:48px";
          queueMicrotask(wallets);
        }
      },
    );

<<<<<<< HEAD
=======
  /** The press of a wallet that waits for its order. */
  let waiting: { sent: boolean; answer(ok: boolean, body: any): void } | undefined;
  /** A wallet's sheet in the drawer, told to the machine, which pays and follows the order. */
  const sheet = {
    open: () => void run(["sheet", true]),
    pay: (press: Record<string, unknown>) =>
      new Promise<any>((done, failed) => {
        const mine = { sent: false, answer: (ok: boolean, body: any) => (ok ? done(body) : failed(body)) };
        waiting = mine;
        run(["pay", press]);
        // Nothing went out: the machine refused the press and said why.
        if (!mine.sent) {
          waiting = undefined;
          run(["cancelpay"]);
          failed({});
        }
      }),
    ended(ending: string, order: string | undefined) {
      if (!order) run(["sheet", false]);
      else if (ending === "approved" || ending === "waiting") run(["ended"]);
      else run(["reopen", order]);
    },
  };

  /** `pay.js` draws the wallets; it is fetched only where one can show (contract section 18). */
  let pay: Promise<{ update(): void }> | undefined;
  function wallets() {
    if (!pay && !document.querySelector("shop-express") && !cart?.payment_methods?.some((each: any) => each.express)) return;
    const lent = {
      api,
      locale,
      market: options.market,
      ask,
      attempts: buy,
      cart: () => cart,
      drawn: () => {
        const at = drawer.box.querySelector<HTMLElement>('slot[name="express"]');
        const box = host.querySelector<HTMLElement>('[slot="express"]');
        return at && box ? { box, key: at.dataset["key"] ?? "", due: at.dataset["due"] ?? "", declined: at.dataset["declined"] ?? "" } : null;
      },
      sheet,
      /** The drawer is on screen: what is in it does not move. */
      shown: () => !!drawer.box.querySelector(".drawer")?.matches(":popover-open, [open]"),
      text: (code: string) => drawer.text(code),
      placed,
      refresh: () => press(["refresh"], { kind: "read" }),
      ready: start,
    };
    (pay ??= import(`${api}/pay.js`).then((file) => file.shop(lent))).then(
      (each) => each.update(),
      () => {
        pay = undefined;
        host.setAttribute("data-nowallet", lent.shown() ? "kept" : "gone");
      },
    );
  }
  // A page's own `<shop-express>`, also one a framework draws later.
  if (!customElements.get("shop-express"))
    customElements.define(
      "shop-express",
      class extends HTMLElement {
        connectedCallback() {
          this.style.cssText ||= "display:block;min-height:48px";
          queueMicrotask(wallets);
        }
      },
    );

  if ("requestIdleCallback" in window) requestIdleCallback(() => void start(), { timeout: 3000 });
  else setTimeout(() => void start(), 200);

>>>>>>> origin/main
  return {
    cart: {
      add(item: Item) {
        app.add(item);
      },
      open(): Promise<void> {
        app.open();
        return app.ready();
      },
      close() {
        app.close();
      },
      /** Takes over a basket the page made. One with lines is kept unless `replace`. */
      use: (basket: { id: string; token: string }, options?: { replace?: boolean }) =>
        ask<{ shown: "given" | "present"; id: string } | null>((n) => app.use(basket, !!options?.replace, n)),
      /** The basket `<shop-cart>` has, made empty if there is none. */
      token: () => ask<{ id: string; token: string } | null>((n) => app.token(n)),
      /** The cart as the API gave it last. */
      get state(): any {
        return app.get("cart") ?? null;
      },
      on: (event: Event, fn: (detail: any) => void): (() => void) => app.on(event, fn),
    },
    express: buy,
    /** Loads what a press needs, ahead of it. */
    ready: () => app.ready(),
  };
}

export type Shop = ReturnType<typeof createCart>;

/** `<script type="module" src="…/cart.js" data-key="pk_…">`: the tag alone is a cart. */
export function boot(script: HTMLScriptElement | null = document.querySelector("script[data-key]")): Shop | undefined {
  if (!script?.dataset["key"]) return;
  const page = window as any;
  return (page.shop = page[ONE] ??= make_(
    {
      url: script.dataset["api"] ?? new URL(script.src, location.href).origin,
      key: script.dataset["key"],
      ...(script.dataset["market"] && { market: script.dataset["market"] }),
      ...(script.dataset["locale"] && { locale: script.dataset["locale"] }),
    },
    "[data-shop-add]",
  ));
}
