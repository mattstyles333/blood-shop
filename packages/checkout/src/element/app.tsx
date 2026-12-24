/**
 * The part the script tag loads: React, the pages and their stylesheet. All elements of a page
 * are drawn from one root under one `<BloodShop>`, so they share one basket.
 */
import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { forget, saved } from "../../../../sdk/src/cart/net.ts";
import { useStore } from "../react/index.ts";
import type { Store } from "../core/types.ts";
import { variables } from "../ui/brand.ts";
import css from "../ui/checkout.css";
import { BloodShop, CheckoutPage, useWords } from "../ui/index.ts";

export type Kind = "checkout";

export interface Config {
  url: string;
  key: string;
  locale: string;
  continueUrl: string;
  /** The brand as JSON, from a page that already has it, so that the first paint has its colours. */
  brand: string | null;
  /** A basket to take up, from the hosted page. */
  cart: string | null;
  cartToken: string | null;
}

const PAGES: Record<Kind, (config: Config) => ReactNode> = {
  checkout: (config) => <CheckoutPage {...(config.continueUrl && { continueUrl: config.continueUrl })} />,
};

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

/** The brand's colours are set on `.bsc`, which each element needs of its own. */
function Frame({ one }: { one: Placed }) {
  const brand = useStore()?.brand ?? read(one.config.brand);
  const say = useWords();
  return (
    <div className="bsc" lang={say.locale} style={brand ? (variables(brand) as CSSProperties) : undefined}>
      {PAGES[one.kind](one.config)}
    </div>
  );
}

function Elements() {
  const shown = useSyncExternalStore(subscribe, () => placed);
  return <>{shown.map((one) => createPortal(<Frame one={one} />, one.element, String(one.at)))}</>;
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
  kept.set("id", cart);
  kept.set("token", cartToken);
}

/** The first element's shop and language are the page's. */
function start(config: Config) {
  started = true;
  take(config);
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  const host = document.createElement("div");
  host.hidden = true;
  document.body.append(host);
  createRoot(host).render(
    <BloodShop url={config.url} publishableKey={config.key} {...(config.locale && { locale: config.locale })}>
      <Elements />
    </BloodShop>,
  );
}

export function mount(element: HTMLElement, kind: Kind, config: Config) {
  if (placed.some((each) => each.element === element)) return;
  if (!started) start(config);
  // What stood there while loading goes.
  element.replaceChildren();
  change([...placed, { element, kind, config, at: next++ }]);
}

export function unmount(element: HTMLElement) {
  change(placed.filter((each) => each.element !== element));
}
