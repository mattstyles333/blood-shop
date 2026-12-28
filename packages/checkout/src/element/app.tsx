/**
 * The part the script tag loads: React, the pages and their stylesheet. All elements of a page
 * are drawn from one root under one `<BloodShop>`, so they share one basket.
 */
import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { forget, saved } from "../../../../sdk/src/cart/net.ts";
import { keepBasket } from "../core/keep.ts";
import { useStore } from "../react/index.ts";
import type { Store } from "../core/types.ts";
import { variables } from "../ui/brand.ts";
import css from "checkout-styles";
import { BloodShop, CheckoutPage, useWords } from "../ui/index.ts";
import { ShellContext, useShell } from "../ui/shop.tsx";
import { Basket } from "./basket.tsx";
import { named, OrderElement } from "./order.tsx";

export type Kind = "checkout" | "basket" | "order";

export interface Config {
  url: string;
  key: string;
  locale: string;
  continueUrl: string;
  /** The shop's address for "Back to the shop": empty leads nowhere, undefined adds nothing. */
  shopUrl?: string | undefined;
  /** Where the basket's "Check out" leads. */
  checkoutUrl: string;
  /** `after_consent` or `never` for the basket drawer's wallet buttons; empty or `always` loads them at once. */
  drawerWallets: string;
  /** False: no logo row of ours. */
  head: boolean;
  /** The order to show, where the page's address does not name it. */
  order: string | null;
  orderToken: string | null;
  /** The order as found when the element was put on the page. */
  named?: { id: string; token?: string } | null;
  /** The brand as JSON, from a page that already has it, so that the first paint has its colours. */
  brand: string | null;
  /** A basket to take up, from the hosted page. */
  cart: string | null;
  cartToken: string | null;
}

/** What the elements add to the pages' styles. The button takes the ground and the ink of where it stands;
 * `cart.js` makes itself a button where a page has none, which would be a second one. */
const OWN = `:root:has(bloodshop-basket) shop-cart{display:none}@layer bsc{.bsc-in-basket{background:none;color:inherit}.bsc-basket{position:relative;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;background:none}.bsc-basket>span{position:absolute;top:2px;right:0;min-width:20px;padding:0 5px;border-radius:10px;background:var(--bsc-accent);color:var(--bsc-on-accent);font-size:.8125rem;font-weight:700;line-height:20px;text-align:center}.bsc-refusal{position:fixed;z-index:99;top:16px;right:16px;width:min(360px,calc(100vw - 32px));background:var(--bsc-paper);color:var(--bsc-ink);text-align:start}.bsc-in-order .bsc-order>.bsc-notice{width:min(640px,calc(100% - 32px));margin:24px auto}.bsc-keep{padding:0 16px 32px;text-align:center}}`;

const PAGES: Record<Kind, (config: Config, first: boolean) => ReactNode> = {
  checkout: (config) => <CheckoutPage {...(config.continueUrl && { continueUrl: config.continueUrl })} />,
  basket: (config, first) => (
    <DrawerSetting said={config.drawerWallets}>
      <Basket checkoutUrl={config.checkoutUrl || "/checkout"} first={first} />
    </DrawerSetting>
  ),
  order: (config) => <OrderElement config={config} />,
};

/** The drawer's setting of the element that draws it. A value not known waits for consent. */
function DrawerSetting({ said, children }: { said: string; children: ReactNode }) {
  const drawerWallets = !said || said === "always" ? "always" : said === "never" ? "never" : "after_consent";
  return <ShellContext.Provider value={{ ...useShell(), drawerWallets }}>{children}</ShellContext.Provider>;
}

interface Placed {
  element: HTMLElement;
  kind: Kind;
  config: Config;
  at: number;
}

let placed: Placed[] = [];
let next = 0;
let started = false;
const listeners = new Set<() => void>();
const change = (to: Placed[]) => {
  placed = to;
  for (const each of listeners) each();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function read(brand: string | null): Store["brand"] | undefined {
  try {
    return brand ? (JSON.parse(brand) as Store["brand"]) : undefined;
  } catch {
    return undefined;
  }
}

/** What the element that draws the page says of it: the shop's address, and our logo row. */
function Shell({ said, children }: { said: Config; children: ReactNode }) {
  // The server's own page (it alone gives `brand`) has as `shop-url` the page the shopper came from,
  // not the shop's home: only its origin starts a page's address.
  const pagesUrl = said.brand && said.shopUrl ? new URL(said.shopUrl, location.href).origin : undefined;
  return <ShellContext.Provider value={{ ...useShell(), shopUrl: said.shopUrl, head: said.head, ...(pagesUrl && { pagesUrl }) }}>{children}</ShellContext.Provider>;
}

/** The brand's colours are set on `.bsc`, which each element needs of its own. */
function Frame({ one, first }: { one: Placed; first: boolean }) {
  const brand = useStore()?.brand ?? read(one.config.brand);
  const say = useWords();
  return (
    <div className={`bsc bsc-in-${one.kind}`} lang={say.locale} style={brand ? (variables(brand) as CSSProperties) : undefined}>
      <Shell said={one.config}>{PAGES[one.kind](one.config, first)}</Shell>
    </div>
  );
}

function Elements() {
  const shown = useSyncExternalStore(subscribe, () => placed);
  return <>{shown.map((one) => createPortal(<Frame one={one} first={shown.find((each) => each.kind === one.kind) === one} />, one.element, String(one.at)))}</>;
}

/**
 * Puts the hosted page's basket where the store looks for it. Another basket than the one kept is a
 * new visit: what an earlier one left (an order being paid, a sign-in) goes first, or it would be
 * shown in its place.
 */
function take({ key, cart, cartToken }: Config) {
  if (!cart || !cartToken) return;
  const kept = saved(key);
  if (kept.get("id") !== cart) forget(key, kept);
  // Without storage the store keeps nothing either; the page then shows an empty basket.
  keepBasket(kept, cart, cartToken);
}

/**
 * A page says the visitor agreed by putting `keep-tags` on any of its elements, then or later, and
 * that they took it back with `keep-tags="no"`.
 */
function keepTags(keep: () => void, forget: () => void) {
  let last: boolean | null = null;
  const look = () => {
    const said = [...document.querySelectorAll("[keep-tags]")];
    if (!said.length) return;
    const yes = said.every((each) => each.getAttribute("keep-tags") !== "no");
    if (yes === last) return;
    last = yes;
    (yes ? keep : forget)();
  };
  look();
  const watch = new MutationObserver(look);
  watch.observe(document.documentElement, { subtree: true, childList: true, attributeFilter: ["keep-tags"] });
}

/** The first element's shop and language are the page's. */
function start(config: Config) {
  started = true;
  take(config);
  const style = document.createElement("style");
  style.textContent = css + OWN;
  document.head.append(style);
  const host = document.createElement("div");
  host.hidden = true;
  document.body.append(host);
  createRoot(host).render(
    <BloodShop url={config.url} publishableKey={config.key} {...(config.locale && { locale: config.locale })} keepTags={keepTags} tagsNeedConsent={!!document.querySelector("[ask-tags]")}>
      <Elements />
    </BloodShop>,
  );
}

export function mount(element: HTMLElement, kind: Kind, config: Config) {
  if (placed.some((each) => each.element === element)) return;
  if (!started) start(config);
  if (kind === "order") config = { ...config, named: named(config) };
  // What stood there while loading goes.
  element.replaceChildren();
  change([...placed, { element, kind, config, at: next++ }]);
}

export function unmount(element: HTMLElement) {
  change(placed.filter((each) => each.element !== element));
}
