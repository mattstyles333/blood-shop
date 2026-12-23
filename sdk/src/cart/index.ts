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
import { asker, random, saved, split } from "./net.ts";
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

export function createCart(options: CartOptions) {
  const api = options.url.replace(/\/+$/, "");
  const kept = saved(options.key);
  const session = saved(options.key, () => sessionStorage);
  const locale = options.locale ?? document.documentElement.lang;
  const ask = asker(api, options.key, kept, locale);

  // What `carts.create` carries: where the shopper is and where they came from.
  const query = new URLSearchParams(location.search);
  const came = JSON.parse(kept.get("campaign") ?? "{}") as { link_code?: string; attribution?: Record<string, string> };
  const discount = query.get("discount");
  if (discount) came.link_code = discount;
  for (const [name, value] of query) if (name.startsWith("utm_")) (came.attribution ??= {})[name] = value;
  if (discount || came.attribution) kept.set("campaign", JSON.stringify(came));
  const create = (lines: unknown[]) => ({ market: options.market, locale: locale || undefined, ...came, lines });

  const listeners = new Map<Event, Set<(detail: any) => void>>();
  const emit = (event: Event, detail: unknown) => listeners.get(event)?.forEach((fn) => fn(detail));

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

  const changed = () => {
    emit("change", cart);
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
    if (waiting.length) drawer.note(navigator.onLine ? "sending" : "offline");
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
    create,
    forget,
    placed,
    unreadable() {
      // One reload, then the hosted cart: never a loop.
      if (session.get("reloaded")) {
        broken = true;
        hosted();
      } else {
        session.set("reloaded", "1");
        location.reload();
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
      count();
      changed();
      if (job.kind !== "read") tell();
      if (job.kind === "add") emit("added", job.line);
    },
    refused(problem, job) {
      if (problem.status === 404 && job.kind === "read") forget();
      if (problem.code === "session_ended") kept.set("customer", null);
      drawer.reset();
      count();
      const asked = job as { line?: any };
      const added = job.kind === "add" ? asked.line?.sku ?? asked.line?.variant : undefined;
      refusedFor(problem.detail, added, asked.line);
      drawer.note("check_basket", refusal ? `${refusal.title}: ${problem.detail}` : problem.detail);
      emit("refused", problem);
    },
    waiting: () => drawer.note(navigator.onLine ? "sending" : "offline"),
    drained: () => {
      prime();
      if (checkout && plain.idle()) void leave();
    },
  });

  function placed(order: unknown) {
    forget();
    ordered = true;
    drawer.ordered(order as any);
    drawer.note("order_placed");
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

  function run(event: unknown[]) {
    if (!step) return;
    if (event[0] === "tick") ticked = event[1] as number;
    const frame = step(event);
    if (!frame) return;
    last = frame;
    // A row the machine gave up without a reply was not added.
    settleAdds(frame, false);
    for (const effect of frame.effects) carry(effect);
    paint();
    if (frame.saved && checkout) void leave();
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
    if (!last || (id && !cart)) return;
    const said = named(last.said);
    if (!navigator.onLine) said.push(["cart", "", "offline", null]);
    if (ordered) said.push(["cart", "", "order_placed", null]);
    drawer.paint(last.screen, said, names);
    // The paint takes every notice away; this one is the only way out.
    if (broken) hosted();
  }

  function carry([kind, a, b, c, d, e]: Effect) {
    if (kind === "send") void send(a, b, c, d, e);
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
      drawer.note("order_placed");
      emit("paid", { order_id: a, order_token: b });
    } else if (kind === "reload") {
      session.set("reloaded", String(a));
      location.reload();
    } else if (kind === "hosted") broken = true;
    else if (kind === "readable") session.set("reloaded", null);
  }

  async function send(ticket: number, key: string | null, method: string, path: string, body: string) {
    if (body && method === "POST" && path.startsWith("/v1/carts?")) {
      const { lines, ...rest } = JSON.parse(body);
      body = JSON.stringify({ ...create(lines), ...rest });
    }
    const answer = await ask(method, path, body || undefined, key);
    let reply: [string, unknown] = ["unreached", null];
    let drawn: string | undefined;
    if (answer.status >= 200 && answer.status < 300) {
      const parts = split(answer.body);
      const route = path.split("?")[0]!;
      const name = route.endsWith("/checkout") ? "ordered" : route.endsWith("/reopen") ? "reopened" : method === "POST" && route === "/v1/carts" ? "created" : "cart";
      reply = answer.body ? [name, parts.rest] : ["unreadable", null];
      // One for a cart this page has since left changes nothing here.
      if (answer.body && (name === "created" || !parts.cart || parts.cart.id === id)) {
        drawn = parts.drawer;
        holds(parts.cart);
        if (method !== "GET") tell();
      }
    } else if (answer.status >= 400) reply = answer.body ? ["refused", answer.body] : ["unreached", null];
    const html = drawn === undefined ? undefined : drawer.read(drawn);
    if (html) await new Promise((next) => setTimeout(next));
    heard = Date.now();
    if (reply[0] === "refused") {
      const sent = body ? JSON.parse(body).lines?.[0] : undefined;
      refusedFor((reply[1] as any)?.detail, sent?.sku ?? sent?.variant, /\/lines\/([^/?]+)/.exec(path)?.[1]);
    }
    // The machine first, so what is painted over the new drawer is up to date.
    const frame = step!(["reply", ticket, ...reply]);
    if (!frame) return;
    last = frame;
    if (html) drawer.draw(html);
    for (const effect of frame.effects) carry(effect);
    paint();
    const failed = reply[0] === "refused" || reply[0] === "unreached" || reply[0] === "unreadable";
    // What the machine sends again by itself is no refusal.
    if (reply[0] === "refused" && !RETRIED.includes((reply[1] as any)?.code)) emit("refused", reply[1]);
    // Only the reply to an add says a row was taken: a read after a refusal drops one too.
    settleAdds(frame, !failed && method === "POST" && (path.startsWith("/v1/carts?") || /\/lines(\?|$)/.test(path)));
    if (reply[0] !== "unreached") changed();
    if (frame.saved && checkout) void leave();
  }

  /** The way to the hosted checkout, once all is saved. */
  let checkout = false;
  async function leave() {
    checkout = false;
    const reply = await ask("POST", `/v1/carts/${id}/checkout_link`, JSON.stringify({ return_url: location.href.split("#")[0] }), random());
    if (reply.status < 300 && typeof reply.body?.url === "string" && /^https?:/.test(reply.body.url)) location.assign(reply.body.url);
    else drawer.note("check_basket", reply.body?.detail);
  }
  function toCheckout() {
    emit("checkout", cart);
    checkout = true;
    if (broken || (step && primed ? last?.saved : plain.idle())) void leave();
    else drawer.note(navigator.onLine ? "sending" : "offline");
  }
  const hosted = () => {
    drawer.note("hosted");
    const note = drawer.root.querySelector(".said");
    const link = document.createElement("a");
    link.href = "#checkout";
    link.dataset["checkout"] = "";
    link.textContent = note?.textContent ?? "";
    note?.replaceChildren(link);
  };

  /** One change, the machine's way when it can, else one by one. */
  function press(event: unknown[], job: Job) {
    void start();
    if (step && primed) {
      if (Date.now() - ticked > 1000) run(["tick", Date.now()]);
      run(event);
    } else {
      plain.push(job);
      count();
    }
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
    if (step && primed) press(["typed", line, value], { kind: "read" });
    else if (/^[1-9]\d{0,3}$/.test(value)) quantity(line, Number(value));
    else input.value = input.getAttribute("value") ?? "";
  };
  drawer.box.addEventListener("focusout", (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === "quantity") typed(input);
  });

  drawer.box.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const button = (event as SubmitEvent).submitter as HTMLButtonElement | null;
    const row = form.closest<HTMLElement>("[data-line]");
    if (row) {
      if (button?.value === "remove") return remove(row.dataset["line"]!);
      return typed(form.querySelector('input[name="quantity"]')!);
    }
    if (button?.name === "use_credit") {
      const on = button.value === "true";
      return press(["field", "use_credit", on], { kind: "credit", on });
    }
    if (button?.name === "remove_code") return press(["field", "remove_code", button.value], { kind: "code", remove: button.value });
    const code = form.querySelector<HTMLInputElement>('input[name="discount_codes"]')?.value.trim();
    if (code) press(["field", "add_code", code], { kind: "code", add: code });
  });

  /** Fetches the drawer and the engine: when the page is idle, or at the first press. */
  function start(): Promise<void> {
    return (loading ??= (async () => {
      const where = `?${new URLSearchParams({ ...(options.market && { market: options.market }), ...(locale && { locale }) })}`;
      /** Asked until it comes: without it there is no drawer, or never an engine. */
      const fetched = async (path: string) => {
        for (let wait = 500; ; wait = Math.min(wait * 2, 15000)) {
          const reply = await ask("GET", path);
          if (reply.status === 200 && reply.body) return reply.body;
          await new Promise<void>((again) => {
            setTimeout(again, wait);
            addEventListener("online", () => again(), { once: true });
          });
        }
      };
      const asked = fetched(`/v1/cart_drawer${where}`).then((body) => {
        empty = body.drawer;
        drawer.setUp(body.drawer, body.adding, body.css, body.texts);
        count();
        drawn();
      });
      const store = fetched(`/v1/store${locale ? `?locale=${encodeURIComponent(locale)}` : ""}`);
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
    })());
  }

  addEventListener("online", () => run(["online", true]));
  addEventListener("offline", () => run(["online", false]));
  setInterval(() => {
    // Also for a minute after a reply: the machine may want to read again.
    if (step && primed && last && (!last.saved || Date.now() - heard < 70000)) run(["tick", Date.now()]);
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
    if (event.persisted) again();
  });

  const buy = express(ask, kept, create, (order) => emit("paid", order));
  void buy.settle();

  if ("requestIdleCallback" in window) requestIdleCallback(() => void start(), { timeout: 3000 });
  else setTimeout(() => void start(), 200);

  return {
    cart: {
      add(item: Item) {
        add(item);
      },
      async open() {
        void start();
        await shell;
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
    shop.cart.add({
      sku: d["shopAdd"]!,
      quantity: Number(d["shopQuantity"]) || 1,
      configuration,
      title: d["shopTitle"],
      image: d["shopImage"],
    });
    // One frame is painted busy even when the drawer is here already.
    void shop.cart.open().then(() => requestAnimationFrame(() => setTimeout(calm)));
  });
  return ((window as any).shop = shop);
}
