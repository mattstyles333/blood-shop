/**
 * Where wallets hang (contract sections 17 and 18), served as `<api>/pay.js` and loaded only where
 * a wallet can show: `shop` for a page with `cart.js` (the drawer's slot and `<shop-express>`),
 * `hosted` for the server's own checkout pages. Each provider's part is `<api>/pay-<provider>.js`.
 */
import type { Ending, ExpressHooks, Method, PayAdapter, PayPage, Setup } from "./adapter.ts";

/** A provider's script that has not come by now is given up (contract section 18). */
const LOAD_MS = 5000;
/** When the order is read after the shopper approved. */
const READS = [1000, 1000, 2000, 4000, 7000, 15000, 30000];

const adapters = new Map<string, Promise<PayAdapter>>();

function adapterFor(api: string, setup: Setup): Promise<PayAdapter> {
  const known = adapters.get(setup.provider);
  if (known) return known;
  const made = Promise.race([
    import(`${api}/pay-${encodeURIComponent(setup.provider)}.js`).then(async ({ adapter }: { adapter: PayAdapter }) => {
      await adapter.load(setup);
      return adapter;
    }),
    new Promise<never>((_, failed) => setTimeout(() => failed(new Error("slow")), LOAD_MS)),
  ]);
  adapters.set(setup.provider, made);
  made.catch(() => adapters.delete(setup.provider));
  return made;
}

/** Draws the express buttons of every provider into `box`; the server named only wallets. */
async function wallets(box: HTMLElement, methods: Method[], setups: Setup[], page: Omit<PayPage, "setup">, hooks: ExpressHooks) {
  const drawn: { remove(): void }[] = [];
  for (const setup of setups) {
    try {
      const adapter = await adapterFor(page.api, setup);
      drawn.push(await adapter.express(box, methods, { ...page, setup }, hooks));
    } catch {
      // Blocked, slow or broken: the ordinary way to pay is there.
    }
  }
  return () => drawn.forEach((each) => each.remove());
}

/** A sentence under the buttons, said aloud; empty takes no room. */
function teller(after: Element) {
  const said = document.createElement("p");
  said.setAttribute("role", "status");
  said.style.cssText = "margin:0;font:14px/1.4 system-ui,sans-serif";
  after.after(said);
  return { say: (text: string) => void (said.textContent = text), remove: () => said.remove() };
}

/** What `cart.js` lends. */
export interface Shop {
  api: string;
  locale: string;
  market?: string | undefined;
  ask(method: string, path: string, body?: string, key?: string | null, token?: string | null, order?: string): Promise<{ status: number; body: any }>;
  /** `cart/express.ts`: the only way a product's attempt is made and settled. */
  attempts: { buy(wanted: any): Promise<any>; settle(): Promise<unknown>; done(): void };
  cart(): any;
  /** The drawer's place, as the drawn drawer describes it; null where it drew none. */
  drawn(): { box: HTMLElement; key: string; due: string; declined: string } | null;
  /** The cart's machine: its sheet opened, the wallet authorised, the provider's step ended. */
  sheet: {
    open(): void;
    pay(press: Record<string, unknown>): Promise<any>;
    ended(ending: Ending, order: string | undefined): void;
  };
  /** The drawer is on screen. */
  shown(): boolean;
  /** The sentence of a code, once the drawer is here. */
  text(code: string): string | undefined;
  /** A product's order is placed: the drawer says so and `paid` is told. */
  placed(order: { order_id: string; order_token?: string }): void;
  /** The basket is read again. */
  refresh(): void;
  ready(): Promise<unknown>;
}

interface Target {
  key: string;
  remove(): void;
}

export function shop(ctx: Shop) {
  const targets = new Map<HTMLElement, Target>();
  /** While a sheet is open nothing under it is drawn again. */
  let open = false;
  let again = false;
  const settled = () => {
    open = false;
    if (again) update();
  };

  /** The drawer's sheet: the machine pays, reads the order and reopens, and says what happened. */
  const basket = (declined: string, say: (text: string) => void): ExpressHooks => ({
    async quote(address) {
      const reply = await ctx.ask("POST", "/v1/express_quote", JSON.stringify({ cart: ctx.cart()?.id, ...address }));
      if (reply.status !== 200) throw reply.body ?? { code: "unreached" };
      return reply.body;
    },
    async authorise(answer) {
      const { payment_method, expected_total, expected_due, return_url, test_outcome, ...express } = answer;
      // A refusal is said by the drawer, in the server's words.
      return ctx.sheet.pay({ method: payment_method, shown_total: expected_total, shown_due: expected_due, return_url, test_outcome, express });
    },
    opened() {
      open = true;
      say("");
      ctx.sheet.open();
    },
    ended(ending, reply) {
      if (ending === "declined") say(declined);
      ctx.sheet.ended(ending, reply?.order?.id);
      settled();
    },
  });

  /** The order of a product is read until the money is seen; the provider's word is no proof. */
  const follow = async (reply: any, say: (text: string) => void) => {
    const { order, order_token } = reply;
    say(ctx.text("confirming") ?? "");
    for (const wait of READS) {
      await new Promise((next) => setTimeout(next, wait));
      const read = await ctx.ask("GET", `/v1/orders/${order.id}`, undefined, null, null, order_token);
      const now = read.body?.order ?? read.body;
      if (now?.payment_status === "paid" || now?.status === "confirmed") {
        ctx.attempts.done();
        ctx.placed({ order_id: order.id, order_token });
        say(ctx.text("order_placed") ?? "");
        return;
      }
    }
  };

  /** A product's sheet, the basket left alone. */
  const product = (lines: unknown[], say: (text: string) => void): ExpressHooks => ({
    async quote(address) {
      const body = { lines, market: ctx.market, locale: ctx.locale || undefined, ...address };
      const reply = await ctx.ask("POST", "/v1/express_quote", JSON.stringify(body));
      if (reply.status !== 200) throw reply.body ?? { code: "unreached" };
      return reply.body;
    },
    async authorise(answer) {
      try {
        return await ctx.attempts.buy({ lines, ...answer });
      } catch (problem: any) {
        say(problem?.detail ?? "");
        ctx.refresh();
        throw problem;
      }
    },
    opened() {
      open = true;
      say("");
    },
    async ended(ending, reply) {
      if (ending === "declined") say(ctx.text("declined") ?? "");
      if (reply?.already_paid) say(ctx.text("order_placed") ?? "");
      else if (reply?.order) {
        if (ending === "approved" || ending === "waiting") await follow(reply, say);
        else await ctx.attempts.settle();
        ctx.refresh();
      }
      settled();
    },
  });

  /**
   * No wallet after all: the place goes, with the line under it. In a drawer that is on screen
   * the room stays, so nothing moves under a finger.
   */
  const none = (el: HTMLElement) => {
    if (el.slot !== "express") return void (el.style.minHeight = "0");
    el.parentElement?.removeAttribute("data-drawn");
    el.parentElement?.setAttribute("data-nowallet", ctx.shown() ? "kept" : "gone");
  };

  /** Draws, redraws or takes away the buttons of one place. */
  const at = async (el: HTMLElement, key: string, lines: unknown[] | null, due = "", declined = "") => {
    if (targets.get(el)?.key === key) return;
    targets.get(el)?.remove();
    const target: Target = { key, remove: () => {} };
    targets.set(el, target);
    if (!key) return;
    let from: any = ctx.cart();
    if (lines) {
      const country = el.getAttribute("country") ?? undefined;
      const reply = await ctx.ask("POST", "/v1/express_quote", JSON.stringify({ lines, market: ctx.market, locale: ctx.locale || undefined, country }));
      if (reply.status !== 200) return none(el);
      from = reply.body;
      due = from.due?.display ?? "";
    }
    // The drawer's words say why a press did not go through.
    await ctx.ready();
    if (targets.get(el) !== target) return;
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;width:100%;min-height:48px";
    el.append(row);
    const said = teller(row);
    const gone = () => {
      row.remove();
      said.remove();
    };
    target.remove = gone;
    const hooks = lines ? product(lines, said.say) : basket(declined, said.say);
    const remove = await wallets(row, from?.payment_methods ?? [], from?.payment_setup ?? [], { api: ctx.api, locale: ctx.locale, shown: due, due: (lines ? from?.due : from?.totals?.due) ?? undefined, returnUrl: location.href }, hooks);
    const all = () => {
      remove();
      gone();
    };
    if (targets.get(el) !== target) return all();
    target.remove = all;
    if (row.childElementCount) {
      el.parentElement?.removeAttribute("data-nowallet");
      el.parentElement?.setAttribute("data-drawn", "");
    } else {
      row.remove();
      none(el);
    }
  };

  const update = () => {
    if (open) return void (again = true);
    again = false;
    const drawn = ctx.drawn();
    const basketAt = (el: HTMLElement) => void at(el, drawn?.key ?? "", null, drawn?.due, drawn?.declined);
    if (drawn) basketAt(drawn.box);
    for (const el of document.querySelectorAll<HTMLElement>("shop-express")) {
      const variant = el.getAttribute("variant");
      const sku = el.getAttribute("sku");
      if (!variant && !sku) {
        basketAt(el);
        continue;
      }
      const quantity = Number(el.getAttribute("quantity") || 1);
      // `variant` takes an ID or, as on the buttons beside it, a SKU.
      const line = variant?.startsWith("var_") ? { variant, quantity } : { sku: sku ?? variant, quantity };
      void at(el, JSON.stringify(line), [line]);
    }
  };
  return { update };
}

/** The shopper has pressed something: from here on nothing above their finger is taken away. */
let touched = false;
for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, () => (touched = true), { capture: true, once: true });

/**
 * The hosted checkout: the page holds no key, so the two operations go through its own form,
 * which carries the form token. `el` is the server's `[data-express]`.
 */
export async function hosted(el: HTMLElement) {
  const form = el.querySelector("form");
  if (!form || el.dataset["mounted"]) return;
  el.dataset["mounted"] = "1";
  const none = () => {
    if (touched) el.style.visibility = "hidden";
    else el.remove();
  };
  const page = form.action.split("?")[0]!;
  const send = async (op: string, body: unknown) => {
    const data = new URLSearchParams({ t: String(new FormData(form).get("t") ?? ""), op, body: JSON.stringify(body) });
    const reply = await fetch(page, { method: "POST", body: data, credentials: "same-origin" });
    return { ok: reply.ok, body: await reply.json().catch(() => null) };
  };
  try {
    const first = await send("carts.express_quote", {});
    if (!first.ok || first.body.prices_hidden) return none();
    const said = teller(el);
    const remove = await wallets(form, first.body.payment_methods ?? [], first.body.payment_setup ?? [], { api: location.origin, locale: document.documentElement.lang, shown: first.body.due?.display ?? "", due: first.body.due ?? undefined, returnUrl: `${page}/order` }, {
      async quote(address) {
        const reply = await send("carts.express_quote", address);
        if (!reply.ok) throw reply.body ?? { code: "unreached" };
        return reply.body;
      },
      async authorise(answer) {
        const { email, phone, shipping_address, billing_address, shipping_option, return_url: _, ...rest } = answer; // the server names its own
        const reply = await send("express.checkout", { express: { email, phone, shipping_address, billing_address, shipping_option }, ...rest });
        if (reply.ok && reply.body) return reply.body;
        said.say(reply.body?.detail ?? "");
        throw reply.body ?? { code: "unreached" };
      },
      opened: () => said.say(""),
      ended(ending, reply) {
        if (!reply?.order) return;
        if (ending === "approved" || ending === "waiting") return location.assign(`${page}/order`);
        if (ending === "declined") said.say(el.dataset["declined"] ?? "");
        void send("carts.reopen", {});
      },
    });
    const drawn = [...form.querySelectorAll<HTMLButtonElement>(":scope > button:not(:disabled)")];
    if (!drawn.length) {
      remove();
      said.remove();
      return none();
    }
    form.querySelectorAll("button:disabled").forEach((each) => each.remove());
    el.setAttribute("data-drawn", "");
  } catch {
    none();
  }
}

/**
 * The card fields of an order that waits in the page: `box` is the server's `[data-card]` inside
 * the order's "pay again" form. Without them the button posts that form, and the ordinary way pays.
 */
export async function cardFields(box: HTMLElement) {
  const form = box.closest("form");
  const { card: provider, payment: id, token, mode, key, script, amount, currency, due, declined, waiting } = box.dataset;
  if (!form || !provider || !id || box.dataset["mounted"]) return;
  box.dataset["mounted"] = "1";
  const setup: Setup = { provider, mode: mode ?? "", public_key: key ?? null, script: script ?? null };
  try {
    const adapter = await adapterFor(location.origin, setup);
    const field = await adapter.card(box, { id, status: "needs_action", action: { kind: "widget", provider, mode: mode ?? null, public_key: key ?? null, token: token ?? null } }, {
      api: location.origin,
      setup,
      locale: document.documentElement.lang,
      shown: due ?? "",
      due: amount && currency ? { amount: Number(amount), currency } : undefined,
      returnUrl: location.href,
      outcome: () => String(new FormData(form).get("test_outcome") ?? ""),
    });
    const said = teller(box);
    // Right above the button: the server's alert, and the block that goes into it.
    const refused = form.querySelector<HTMLElement>("[data-refused]");
    const block = refused?.nextElementSibling as HTMLTemplateElement | undefined;
    let busy = false;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      // `checkout.js` would take this as the page's one post.
      event.stopPropagation();
      if (busy) return;
      busy = true;
      said.say("");
      refused?.replaceChildren();
      const ending = await field.submit().catch(() => "closed" as const);
      if (ending === "approved") return location.reload();
      // Not known yet: nothing more can be pressed.
      if (ending === "waiting") return said.say(waiting ?? "");
      if (ending === "declined") {
        if (refused && block) {
          refused.replaceChildren(block.content.cloneNode(true));
          refused.scrollIntoView({ block: "nearest" });
        } else said.say(declined ?? "");
      }
      busy = false;
    });
  } catch {
    // Blocked, slow or broken: the button posts the form.
  }
}
