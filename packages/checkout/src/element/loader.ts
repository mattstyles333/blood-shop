/**
 * `/checkout-ui.js`: the one script tag of a site without React. It only names the elements; the
 * checkout itself (React inside) is loaded once, when the first of them stands on the page.
 */
import type { Config, Kind } from "./app.tsx";

declare const CHUNK: string;

const own = new URL(import.meta.url);
const tag = [...document.querySelectorAll<HTMLScriptElement>("script[data-key]")].find((each) => each.src === own.href);

/** What can be put on a page. */
const KINDS: Record<string, Kind> = { "bloodshop-checkout": "checkout", "bloodshop-basket": "basket", "bloodshop-order": "order" };

for (const [name, kind] of Object.entries(KINDS)) {
  if (customElements.get(name)) continue;
  customElements.define(
    name,
    class extends HTMLElement {
      connectedCallback() {
        const said = (attribute: string) => this.getAttribute(attribute) ?? tag?.getAttribute(`data-${attribute}`) ?? "";
        const config: Config = {
          url: said("url") || own.origin,
          key: said("key"),
          locale: said("locale"),
          continueUrl: said("continue-url"),
          shopUrl: this.getAttribute("shop-url") ?? tag?.getAttribute("data-shop-url") ?? undefined,
          checkoutUrl: said("checkout-url"),
          drawerWallets: said("drawer-wallets"),
          head: said("head") !== "false",
          order: this.getAttribute("order"),
          orderToken: this.getAttribute("order-token"),
          brand: this.getAttribute("brand"),
          cart: this.getAttribute("cart"),
          cartToken: this.getAttribute("cart-token"),
        };
        if (!config.key) return console.error(`<${name}> needs data-key="pk_…" on its script tag.`);
        this.style.display ||= kind === "basket" ? "inline-block" : "block";
        // The button's room, so that a header does not move when it comes.
        if (kind === "basket") this.style.cssText += ";min-width:48px;min-height:48px;vertical-align:middle";
        void (import(new URL(CHUNK, own).href) as Promise<typeof import("./app.tsx")>).then((app) => {
          if (this.isConnected) app.mount(this, kind, config);
        });
      }
      disconnectedCallback() {
        // Moving an element disconnects and connects it at once: it stays as it is.
        queueMicrotask(() => {
          if (!this.isConnected) void (import(new URL(CHUNK, own).href) as Promise<typeof import("./app.tsx")>).then((app) => app.unmount(this));
        });
      }
    },
  );
}
