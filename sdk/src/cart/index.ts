/**
 * The drop-in cart (contract section 17). The server draws it, the engine's machine decides what
 * is sent and shown, and this carries it out. While there is no engine, changes go one by one to
 * the server and its drawer is shown.
 *
 * ```ts
 * import { createCart } from "@bloodshop/sdk/cart";
 * const shop = createCart({ url: "https://shop.example", key: "pk_…" });
 * await shop.cart.add({ sku: "SKU" });
 * ```
 */
import { type Effect, type Frame, type Said, type Step, load } from "./engine.ts";
import { express } from "./express.ts";
import { asker, pageBase, random, saved, split } from "./net.ts";
import { type Job, simple } from "./simple.ts";
import { type Drawer, type Named, drawerIn } from "./view.ts";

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

/** Codes the machine answers by reading or sending again. */
const RETRIED = ["version", "cart_completed", "rate_limited", "idempotency_in_flight", "idempotency_mismatch", "unavailable", "payment_in_progress"];

/** One cart to a page, however often the file is run: an older one stays. */
const ONE = Symbol.for("bloodshop.cart");
const WIRED = Symbol.for("bloodshop.cart.add");
/** A press waits this long at most for the way to the checkout (contract section 18). */
const PRESS_LIFE = 120000;
const MONTH = 30 * 86400000;

export function createCart(options: CartOptions): ReturnType<typeof make_> {
  const page = window as any;
  if (page[ONE]) console.warn("cart.js: a cart is already running on this page, and it is the one used");
  return (page[ONE] ??= make_(options));
}

function make_(options: CartOptions) {
  const api = options.url.replace(/\/+$/, "");
  const kept = saved(options.key);
  const session = saved(options.key, () => sessionStorage);
  const locale = options.locale ?? document.documentElement.lang;
  const ask = asker(api, options.key, kept, locale);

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
  const create = (lines: unknown[]) => ({ market: options.market, locale: locale || undefined, page_base: pageBase(), ...campaign, lines });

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
    kept.set("base", pageBase() ?? "");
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
    },
  });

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
    // The language or market may have changed since the cart was made.
    const base = pageBase();
    // Only a change is sent: it moves the cart's version on, which an approval asked for would see.
    if (base !== undefined && base !== (kept.get("base") ?? "")) {
      const said = await ask("PATCH", `/v1/carts/${asked}`, JSON.stringify({ page_base: base }), random());
      if (said.status < 300) kept.set("base", base);
    }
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
  });

  const typed = (input: HTMLInputElement) => {
    if (!input.dataset["typed"]) return;
    delete input.dataset["typed"];
    const line = input.closest<HTMLElement>("[data-line]")!.dataset["line"]!;
    const value = input.value.trim();
    if (step && primed) {
      press(["typed", line, value], { kind: "read" });
      unsaid = true;
      paint();
    }
    else if (/^[1-9]\d{0,3}$/.test(value)) quantity(line, Number(value));
    else input.value = input.getAttribute("value") ?? "";
  };
  drawer.box.addEventListener("focusout", (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === "quantity") typed(input);
  });

  /** Ends the unpaid order, so that the basket can be changed. */
  const reopen = () => {
    const order = cart?.open_order?.id;
    if (order) press(["reopen", order], { kind: "reopen" });
  };
  /** Every form the server draws into the drawer, by its operation: false for a button not known. */
  const FORMS: Record<string, (form: HTMLFormElement, button: HTMLButtonElement | null) => boolean | void> = {
    "carts.update_line": (form, button) => {
      const line = form.closest<HTMLElement>("[data-line]")!.dataset["line"]!;
      if (button?.value === "remove") remove(line);
      else typed(form.querySelector('input[name="quantity"]')!);
    },
    "carts.update": (form, button) => {
      if (button?.name === "use_credit") {
        const on = button.value === "true";
        return press(["field", "use_credit", on], { kind: "credit", on });
      }
      if (button?.name === "remove_code") return press(["field", "remove_code", button.value], { kind: "code", remove: button.value });
      const input = form.querySelector<HTMLInputElement>('input[name="discount_codes"]');
      if (!input) return false;
      const code = input.value.trim();
      if (code) press(["field", "add_code", code], { kind: "code", add: code });
    },
    // "Continue to payment" of a waiting order.
    "carts.get": toCheckout,
    "carts.reopen": reopen,
  };
  drawer.box.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const handle = FORMS[form.dataset["op"] ?? ""];
    // What this file does not know is done in the hosted checkout.
    if (!handle || handle(form, (event as SubmitEvent).submitter as HTMLButtonElement | null) === false) toCheckout();
  });

  /** Fetches the drawer and the engine: when the page is idle, or at the first press. */
  function start(): Promise<void> {
    return (loading ??= (async () => {
      const where = `?${new URLSearchParams({ ...(options.market && { market: options.market }), ...(locale && { locale }) })}`;
      /** Asked five times, at growing intervals or when the network is back. */
      const fetched = async (path: string) => {
        for (let tries = 0, wait = 500; tries < 5; tries++, wait *= 2) {
          const reply = await ask("GET", path);
          if (reply.status === 200 && reply.body) return reply.body;
          if (reply.status === 401 || reply.status === 403) break;
          await new Promise<void>((done) => {
            setTimeout(done, wait);
            sleepers.push(done);
          });
        }
        throw new Error(path);
      };
      const asked = fetched(`/v1/cart_drawer${where}`).then((body) => {
        empty = body.drawer;
        drawer.setUp(body.drawer, body.adding, body.css, body.texts);
        count();
        drawn();
      });
      const store = fetched(`/v1/store${locale ? `?locale=${encodeURIComponent(locale)}` : ""}`);
      store.catch(() => {});
      await asked;
      if (id && !cart) plain.push({ kind: "read" });
      engine = (await store).engine?.cart;
      if (engine) {
        try {
          step = await load(new URL(engine.url, api + "/").href, engine.hash);
          prime();
        } catch {
          // The server's drawer does all of it, one reply at a time.
        }
      }
    })().catch(() => {
      // The next press asks again.
      loading = undefined;
    }));
  }

  /** Waits that end early when the network is back. */
  const sleepers: (() => void)[] = [];
  addEventListener("online", () => {
    for (const wake of sleepers.splice(0)) wake();
    run(["online", true]);
    paint();
    onward();
  });
  addEventListener("offline", () => {
    run(["online", false]);
    paint();
  });
  setInterval(() => {
    // Also for a minute after a reply: the machine may want to read again.
    if (step && primed && last && (!last.saved || Date.now() - heard < 70000)) run(["tick", Date.now()]);
    onward();
  }, 1000);
  const again = () => {
    const now = kept.get("id");
    if (step && primed) {
      // Gone in another tab while something waits here: the machine finds that out itself.
      if (now !== id && (now || last?.saved)) {
        id = now;
        cart = null;
        run(["switch", now]);
      } else run(["refresh"]);
    } else if (loading) {
      if (now !== id) {
        cart = null;
        if (!now && empty) drawer.draw(empty);
        count();
      }
      id = now;
      plain.push({ kind: "read" });
    }
  };
  addEventListener("storage", (event) => {
    if (event.key?.endsWith(".changed")) again();
  });
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    // Back from the checkout.
    leaving = false;
    pressed = 0;
    paint();
    again();
  });

  const buy = express(ask, kept, session, create, (order) => emit("paid", order), (code) => drawer.text(code));
  void buy.settle();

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

  return {
    cart: {
      add(item: Item) {
        add(item);
      },
      async open() {
        // Also done when the drawer cannot be fetched: the press is let go of.
        await Promise.race([shell, start()]);
        drawer.open();
      },
      close: () => drawer.close(),
      /** The cart as the API gave it last. */
      get state(): any {
        return cart;
      },
      on(event: Event, fn: (detail: any) => void): () => void {
        const set = listeners.get(event) ?? new Set();
        listeners.set(event, set.add(fn));
        return () => void set.delete(fn);
      },
    },
    express: buy,
    /** Loads what a press needs, ahead of it. */
    ready: start,
  };
}

export type Shop = ReturnType<typeof createCart>;

/** `<script type="module" src="…/cart.js" data-key="pk_…">`: the tag alone is a cart. */
export function boot(script: HTMLScriptElement | null = document.querySelector("script[data-key]")): Shop | undefined {
  if (!script?.dataset["key"]) return;
  const shop = createCart({
    url: script.dataset["api"] ?? new URL(script.src, location.href).origin,
    key: script.dataset["key"],
    ...(script.dataset["market"] && { market: script.dataset["market"] }),
    ...(script.dataset["locale"] && { locale: script.dataset["locale"] }),
  });
  // A cart made by `createCart` from npm has no listener for the page's buttons yet.
  const page = window as any;
  if (page[WIRED]) return shop;
  page[WIRED] = true;
  document.addEventListener("click", (event) => {
    const button = (event.target as Element).closest?.<HTMLElement>("[data-shop-add]");
    if (!button || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    // Before anything else: nothing may stand between the press and its sign.
    button.setAttribute("aria-busy", "true");
    button.style.opacity = "0.6";
    const calm = () => {
      button.removeAttribute("aria-busy");
      button.style.opacity = "";
    };
    const d = button.dataset;
    let configuration: unknown;
    try {
      configuration = d["shopConfiguration"] ? JSON.parse(d["shopConfiguration"]) : undefined;
    } catch {
      return calm();
    }
    const quantity = Number(d["shopQuantity"] || 1);
    if (!Number.isInteger(quantity) || quantity < 1) {
      console.warn(`cart.js: data-shop-quantity="${d["shopQuantity"]}" is not a whole number above 0, so nothing was added`);
      return calm();
    }
    shop.cart.add({
      sku: d["shopAdd"]!,
      quantity,
      configuration,
      title: d["shopTitle"],
      image: d["shopImage"],
    });
    // One frame is painted busy even when the drawer is here already.
    void shop.cart.open().then(() => requestAnimationFrame(() => setTimeout(calm)));
  });
  return ((window as any).shop = shop);
}
