/**
 * Where wallets hang (contract sections 17 and 18), served as `<api>/pay.js` and loaded only where
 * a wallet can show: `shop` for a page with `cart.js` (the drawer's slot and `<shop-express>`),
 * `hosted` for the server's own checkout pages. Each provider's part is `<api>/pay-<provider>.js`.
 */
import type { ExpressHooks, Method, PayAdapter, PayPage, Setup } from "./adapter.ts";

/** A provider's script that has not come by now is given up (contract section 18). */
const LOAD_MS = 5000;
/** When the order is read after the shopper approved. */
const READS = [1000, 1000, 2000, 4000, 7000, 15000, 30000];
/** What a sheet asks for, so no blocker of the basket. */
const SUPPLIED = ["email_missing", "shipping_address_missing", "shipping_address_invalid", "shipping_option_missing"];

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

/** Draws the express buttons of every provider the methods name into `box`. */
async function wallets(box: HTMLElement, methods: Method[], setups: Setup[], page: Omit<PayPage, "setup">, hooks: ExpressHooks) {
  const drawn: { remove(): void }[] = [];
  for (const setup of setups) {
    const own = methods.filter((each) => each.express && each.provider === setup.provider);
    if (!own.length) continue;
    try {
      const adapter = await adapterFor(page.api, setup);
      drawn.push(await adapter.express(box, own, { ...page, setup }, hooks));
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
  ask(method: string, path: string, body?: string, key?: string | null, token?: string): Promise<{ status: number; body: any }>;
  random(): string;
  /** `cart/express.ts`: the only way a product's attempt is made and settled. */
  attempts: { buy(wanted: any): Promise<any>; settle(): Promise<unknown>; done(): void };
  cart(): any;
  /** The drawer's place for wallets. */
  slot(): HTMLElement | null;
  /** The drawer is on screen. */
  shown(): boolean;
  /** The sentence of a code, once the drawer is here. */
  text(code: string): string | undefined;
  /** The order is placed: the drawer says so and `paid` is told. */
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

  const eligible = (cart: any) =>
    cart?.status === "open" && cart.lines?.length && !cart.open_order && !cart.prices_hidden && (cart.blockers ?? []).every((each: any) => SUPPLIED.includes(each.code));

  const country = async (el: HTMLElement) => {
    const own = el.getAttribute("country") ?? ctx.cart()?.shipping_address?.country;
    if (own) return own as string;
    const store = (await ctx.ask("GET", "/v1/store")).body;
    const market = store?.markets?.find((each: any) => (ctx.market ? each.code === ctx.market : each.is_default));
    return (market?.countries?.[0] ?? "GB") as string;
  };

  /** The order is read until the money is seen; the provider's word is no proof. */
  const follow = async (reply: any, say: (text: string) => void, done: () => void) => {
    const { order, order_token } = reply;
    say(ctx.text("confirming") ?? "");
    for (const wait of READS) {
      await new Promise((next) => setTimeout(next, wait));
      const read = await ctx.ask("GET", `/v1/orders/${order.id}`, undefined, null, order_token);
      const now = read.body?.order ?? read.body;
      if (now?.payment_status === "paid" || now?.status === "confirmed") {
        done();
        ctx.placed({ order_id: order.id, order_token });
        say(ctx.text("order_placed") ?? "");
        return;
      }
    }
  };

  const hooks = (el: HTMLElement, lines: any[] | null, say: (text: string) => void): ExpressHooks => ({
    async quote(address) {
      const what = lines ? { lines, market: ctx.market, locale: ctx.locale || undefined } : { cart: ctx.cart()?.id };
      const reply = await ctx.ask("POST", "/v1/express_quote", JSON.stringify({ ...what, ...address }));
      if (reply.status !== 200) throw reply.body ?? { code: "unreached" };
      return reply.body;
    },
    async authorise(answer) {
      try {
        if (lines) return await ctx.attempts.buy({ lines, ...answer });
        const { email, phone, shipping_address, billing_address, shipping_option, ...rest } = answer;
        const cart = ctx.cart();
        const body = { version: cart.version, express: { email, phone, shipping_address, billing_address, shipping_option }, ...rest };
        const reply = await ctx.ask("POST", `/v1/carts/${cart.id}/checkout`, JSON.stringify(body), ctx.random());
        if (reply.status >= 200 && reply.status < 300 && reply.body) return reply.body;
        throw reply.body ?? { code: "unreached" };
      } catch (problem: any) {
        say(problem?.detail ?? ctx.text("check_basket") ?? "");
        ctx.refresh();
        throw problem;
      }
    },
    opened() {
      open = true;
      say("");
    },
    async ended(ending, reply) {
      open = false;
      if (ending === "declined") say(ctx.text("declined") ?? "");
      if (reply?.already_paid) say(ctx.text("order_placed") ?? "");
      else if (reply?.order) {
        if (ending === "approved" || ending === "waiting") {
          await follow(reply, say, () => lines && ctx.attempts.done());
        } else if (lines) await ctx.attempts.settle();
        else {
          const id = ctx.cart()?.id;
          await ctx.ask("POST", `/v1/carts/${id}/reopen`, JSON.stringify({ order: reply.order.id }), ctx.random());
        }
        ctx.refresh();
      }
      if (again) update();
    },
  });

  /**
   * No wallet after all: the place goes, with the line under it. In a drawer that is on screen
   * the room stays, so nothing moves under a finger.
   */
  const none = (el: HTMLElement) => {
    if (el.slot !== "express") return void (el.style.minHeight = "0");
    el.parentElement?.setAttribute("data-nowallet", ctx.shown() ? "kept" : "gone");
  };

  /** Draws, redraws or takes away the buttons of one place. */
  const at = async (el: HTMLElement, key: string, lines: any[] | null) => {
    if (targets.get(el)?.key === key) return;
    targets.get(el)?.remove();
    const target: Target = { key, remove: () => {} };
    targets.set(el, target);
    if (!key) return;
    let methods: Method[];
    let setups: Setup[];
    let shown = "";
    if (lines) {
      const reply = await ctx.ask("POST", "/v1/express_quote", JSON.stringify({ lines, market: ctx.market, locale: ctx.locale || undefined, country: await country(el) }));
      if (reply.status !== 200 || reply.body.prices_hidden) return none(el);
      ({ payment_methods: methods = [], payment_setup: setups = [] } = reply.body);
      shown = reply.body.due?.display ?? "";
    } else {
      const cart = ctx.cart();
      ({ payment_methods: methods = [], payment_setup: setups = [] } = cart);
      shown = cart.totals?.due?.display ?? "";
    }
    // The drawer's words say why a press did not go through.
    await ctx.ready();
    if (targets.get(el) !== target) return;
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;width:100%;min-height:48px";
    el.append(row);
    const said = teller(row);
    target.remove = () => {
      row.remove();
      said.remove();
    };
    const remove = await wallets(row, methods, setups, { api: ctx.api, locale: ctx.locale, shown, returnUrl: location.href }, hooks(el, lines, said.say));
    const gone = () => {
      remove();
      row.remove();
      said.remove();
    };
    if (targets.get(el) !== target) return gone();
    target.remove = gone;
    if (row.childElementCount) el.parentElement?.removeAttribute("data-nowallet");
    else {
      row.remove();
      none(el);
    }
  };

  const update = () => {
    if (open) return void (again = true);
    again = false;
    const cart = ctx.cart();
    const basket = eligible(cart) ? `cart:${cart.id}:${cart.totals?.due?.amount}:${(cart.payment_methods ?? []).map((each: Method) => each.code)}` : "";
    const places = new Set<HTMLElement>(document.querySelectorAll<HTMLElement>("shop-express"));
    const slot = ctx.slot();
    if (slot) void at(slot, basket, null);
    for (const el of places) {
      const variant = el.getAttribute("variant");
      const sku = el.getAttribute("sku");
      if (!variant && !sku) {
        void at(el, basket, null);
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
  const line = el.querySelector<HTMLElement>(".or");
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
    const remove = await wallets(form, first.body.payment_methods ?? [], first.body.payment_setup ?? [], { api: location.origin, locale: document.documentElement.lang, shown: first.body.due?.display ?? "", returnUrl: `${page}/order` }, {
      async quote(address) {
        const reply = await send("carts.express_quote", address);
        if (!reply.ok) throw reply.body ?? { code: "unreached" };
        return reply.body;
      },
      async authorise(answer) {
        const { email, phone, shipping_address, billing_address, shipping_option, ...rest } = answer;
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
    if (line) line.style.animation = "none";
  } catch {
    none();
  }
}
