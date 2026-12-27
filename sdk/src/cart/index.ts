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
import { start } from "./host.js";
import { asker, saved, random, forget, markOut } from "./net.ts";
import { wallets } from "./wallets.ts";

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

export type Event = "change" | "added" | "refused" | "checkout" | "paid" | "signin" | "ordered" | "discount";

/** Said where the app cannot be had, so no word table of its own can be asked. */
const LOST: Record<string, [string, string]> = {
  en: ["The basket cannot be opened here.", "Contact the shop"],
  fr: ["Le panier ne peut pas s’ouvrir ici.", "Contacter la boutique"],
  de: ["Der Warenkorb lässt sich hier nicht öffnen.", "Shop kontaktieren"],
};

/** A product bought from a wallet's sheet, the basket left alone. */
export interface Purchase {
  lines: Record<string, unknown>[];
  payment_method: string;
  email: string;
  phone?: string;
  shipping_address: Record<string, unknown>;
  billing_address?: Record<string, unknown>;
  shipping_option: string;
  /** Left out only while `totals.total` is null. */
  expected_total?: number;
  return_url?: string;
  /** `test` provider only: `widget` waits for its sheet. */
  test_outcome?: string;
}

/** One cart to a page, however often the file is run: an older one stays. */
const ONE = Symbol.for("bloodshop.cart");
/** Set once the page's `data-shop-add` buttons are a cart's. */
const WIRED = Symbol.for("bloodshop.cart.add");
const WIRE = Symbol.for("bloodshop.cart.wire");

export function createCart(options: CartOptions): ReturnType<typeof make_> {
  const page = window as any;
  if (page[ONE]) console.warn("cart.js: a cart is already running on this page, and it is the one used");
  return (page[ONE] ??= make_(options));
}

function make_(options: CartOptions) {
  const api = options.url.replace(/\/+$/, "");
  const locale = options.locale ?? document.documentElement.lang;

  // Where a shopper gets help, once the store has said; and what they last pressed, to answer beside it.
  let help = "";
  let pressed: Element | null = null;
  document.addEventListener("click", (event) => (pressed = (event.target as Element).closest?.("[data-shop-add]") ?? null), true);
  function cannot() {
    const [sentence, link] = LOST[locale.slice(0, 2)] ?? LOST["en"]!;
    const note = document.querySelector("[data-shop-lost]") ?? document.createElement("p");
    note.setAttribute("data-shop-lost", "");
    note.setAttribute("role", "status");
    note.textContent = `${sentence} `;
    if (help) note.append(Object.assign(document.createElement("a"), { href: help, textContent: link }));
    const at = pressed ?? document.querySelector("shop-cart");
    if (at) at.after(note);
  }

  const tag = () => document.querySelector<HTMLElement>("shop-cart");
  const inDrawer = (selector: string) => tag()?.shadowRoot?.querySelector<HTMLElement>(selector);
  const places = wallets({
    api,
    tag,
    shown: () => !!inDrawer(".drawer")?.matches(":popover-open, [open]"),
    places: (list) => void app.places(list),
    offered: () => !!app.get("cart")?.payment_methods?.some((each: any) => each.express),
  });
  const prefix = `bs.${options.key.slice(-12)}.`;
  const kept = saved(options.key);
  /** The session this page knows of. */
  let who = kept.get("customer");
  /** The person is gone: nothing of theirs stays, and the basket starts empty. */
  function leave() {
    who = null;
    forget(options.key, kept);
    app.signed_out();
    tellParts();
  }
  // Another tab signed out. Heard ahead of the app, so it has nothing of theirs to write back.
  addEventListener("storage", (event) => {
    if (event.key !== `${prefix}customer`) return;
    if (event.newValue === null) leave();
    else who = event.newValue;
  });
  // A session that ended by itself: the drawer and the lens form forget the token and say this.
  document.addEventListener("shop:signin", () => queueMicrotask(() => who && !kept.get("customer") && leave()));

  const app: ReturnType<typeof start> = start({
    tag: "shop-cart",
    adapters: places.adapters,
    observed: ["base", "signin", "keep-tags"],
    prefix,
    start: { api, key: options.key, market: options.market, locale: options.locale },
    async file() {
      const query = locale ? `?locale=${encodeURIComponent(locale)}` : "";
      const reply = await fetch(`${api}/v1/store${query}`, { headers: { Authorization: `Bearer ${options.key}` } });
      if (!reply.ok) throw new Error("store");
      const store = await reply.json();
      const { email, phone } = store.contact ?? {};
      help = email ? `mailto:${email}` : phone ? `tel:${phone.replace(/\s+/g, "")}` : "";
      const file = store.engine?.drawer;
      // A server built without it: the page's links lead to the hosted checkout.
      if (!file) throw new ReferenceError("no drawer");
      return [new URL(file.url, `${api}/`).href, file.hash];
    },
    css: ":host{display:inline-block;min-width:10em;min-height:48px}",
    calls: ["add", "open", "close", "use", "token", "reread", "signed_out", "places", "buy", "settle", "done"],
    slots: ["express"],
    // Wasm or the store cannot be had: what waits for an answer is told there is none.
    lost(more: any) {
      const n = more?.args?.at(-1);
      if (more?.name === "token" || more?.name === "use" || more?.name === "reread") answer(n, null);
      else if (more?.name === "buy") answer(n, { ok: false, body: { code: "unreached" } });
      else if (more?.name === "add" || more?.data?.shopAdd) console.warn("cart.js: the basket could not be loaded, so nothing was added");
      // The drawer's own checkout is the app's: without it, the hosted one of the kept basket.
      if (more?.href === "#checkout") return void hosted();
      if (!more?.href && (more?.name === "add" || more?.name === "open" || more?.data?.shopAdd)) cannot();
      return more?.href;
    },
  });

  async function hosted() {
    const id = kept.get("id");
    if (!id) return;
    const back = JSON.stringify({ return_url: location.href.split("#")[0] });
    const { body } = await asker(api, options.key, kept, locale)("POST", `/v1/carts/${id}/checkout_link`, back, random());
    if (body?.url) location.assign(body.url);
  }

  let said = " ";
  new MutationObserver(() => {
    const tag = document.querySelector("shop-cart");
    const now = `${tag?.getAttribute("base") ?? ""} ${tag?.getAttribute("signin") ?? ""} ${tag?.hasAttribute("keep-tags") ?? ""}`;
    if (now !== said) app.attrs();
    said = now;
  }).observe(document.documentElement, { subtree: true, childList: true, attributeFilter: ["base", "signin", "keep-tags"] });

  // The calls that answer: the app says the number back.
  let asked = 0;
  const waiting = new Map<number, [done: (value: any) => void, fail: (why: Error) => void]>();
  function answer(n: number, value: unknown) {
    waiting.get(n)?.[0](value);
    waiting.delete(n);
  }
  // The drawer's "Sign in", and a session that ended: told to the page as the lens form tells it.
  app.on("signin", () => (document.querySelector("shop-cart") ?? document).dispatchEvent(new CustomEvent("shop:signin", { bubbles: true, composed: true })));
  // It could be done after all.
  app.on("change", () => document.querySelector("[data-shop-lost]")?.remove());
  app.on("warn", (said: string) => console.warn(said));
  app.on("answered", ({ n, value }: { n: number; value: unknown }) => answer(n, value));
  const ask = <T>(call: (n: number) => void) => new Promise<T>((done, fail) => (waiting.set(++asked, [done, fail]), call(asked)));
  // The app started afresh and has forgotten what it was asked.
  app.on("restart", () => {
    for (const [, fail] of waiting.values()) fail(new Error("cart.js: the basket restarted, so this was not answered"));
    waiting.clear();
    // Sheets and locks it had are dropped; the places are told afresh and attempts read again.
    places.reset();
    queueMicrotask(settle);
  });

  // An attempt of a product that was not ended is settled when a page is opened again.
  function settle() {
    if ([() => localStorage, () => sessionStorage].some((box) => { try { return Object.keys(box()).some((name) => name.startsWith(`${prefix}express.`)); } catch { return false; } })) app.settle();
    places.update();
  }
  settle();

  const update = () => queueMicrotask(places.update);
  app.on("change", update);
  app.on("place", places.place);
  // A page's own `<shop-express>`, also one a framework draws later.
  if (!customElements.get("shop-express"))
    customElements.define(
      "shop-express",
      class extends HTMLElement {
        connectedCallback() {
          this.style.cssText ||= "display:block;min-height:48px";
          update();
        }
      },
    );

  /** Lens forms on the page read again too. */
  const tellParts = () => document.dispatchEvent(new Event("shop:refresh"));
  function reread(basket: unknown) {
    const done = ask<null>((n) => app.reread(basket, n));
    tellParts();
    return done.then(() => {});
  }

  return {
    [WIRE]: () => app.outside("[data-shop-add]"),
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
      /** Takes over a basket the page made, also as `carts.create` or `orders.reorder` answered it. One with lines is kept unless `replace`. */
      use: (basket: { id: string; token: string } | { cart: { id: string }; token: string }, options?: { replace?: boolean }) =>
        ask<{ shown: "given" | "present"; id: string } | null>((n) => app.use(basket, !!options?.replace, n)),
      /** The basket `<shop-cart>` has, made empty if there is none. */
      token: () => ask<{ id: string; token: string } | null>((n) => app.token(n)),
      /** After the page's own sign-in: the reply of `POST /v1/auth/sessions`, or its token. */
      signed_in(reply: string | { token: string; cart?: { id: string; token: string } | null }): Promise<void> {
        const { token, cart } = typeof reply === "string" ? { token: reply, cart: null } : reply;
        kept.set("customer", (who = token));
        return reread(cart ?? null);
      },
      /** Forgets who signed in and everything kept of them, at once: the page may leave right after. */
      signed_out() {
        leave();
        markOut(kept);
      },
      /** The kept customer token, for the page's own calls. */
      customer: (): string | null => kept.get("customer") ?? null,
      /** After a change of company or an approval: basket and forms are read again. */
      refresh: () => reread(null),
      /** The cart as the API gave it last, with `last_order` while a placed order is not yet seen. */
      get state(): any {
        const cart = app.get("cart") ?? null;
        const last_order = kept.get("last_order") && app.get("last_order");
        return last_order ? { ...cart, last_order } : cart;
      },
      on: (event: Event, fn: (detail: any) => void): (() => void) => app.on(event, fn),
    },
    express: {
      /** Makes the cart and checks it out. Throws the server's problem, or `unreached`. */
      buy: (wanted: Purchase): Promise<any> =>
        ask<{ ok: boolean; body: unknown }>((n) => app.buy(wanted, n)).then((reply) => {
          if (!reply.ok) throw reply.body;
          return reply.body;
        }),
      settle: () => void app.settle(),
      /** This page's order is placed or ended: nothing of it is left to settle. */
      done: () => void app.done(),
    },
    /** Loads what a press needs, ahead of it. */
    ready: () => app.ready(),
  };
}

export type Shop = ReturnType<typeof createCart>;

/** `<script type="module" src="…/cart.js" data-key="pk_…">`: the tag alone is a cart. */
export function boot(script: HTMLScriptElement | null = document.querySelector("script[data-key]")): Shop | undefined {
  if (!script?.dataset["key"]) return;
  const page = window as any;
  const shop = (page[ONE] ??= make_({
    url: script.dataset["api"] ?? new URL(script.src, location.href).origin,
    key: script.dataset["key"],
    ...(script.dataset["market"] && { market: script.dataset["market"] }),
    ...(script.dataset["locale"] && { locale: script.dataset["locale"] }),
  }));
  // A cart made by `createCart` from npm has no listener for the page's buttons yet.
  if (!page[WIRED]) {
    page[WIRED] = true;
    shop[WIRE]?.();
  }
  return (page.shop = shop);
}
