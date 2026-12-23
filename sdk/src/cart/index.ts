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
    },
    css: ":host{display:inline-block;min-width:10em;min-height:48px}",
    ...(outside && { outside }),
    calls: ["add", "open", "close", "paid"],
    slots: ["express"],
    lost: (element) => element.href,
  });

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
