/**
 * `<bloodshop-basket>`: the button with its count, and the drawer behind it. It hears what
 * `cart.js` and the lens form of the same page add, and opens as they ask.
 */
import { useEffect, useRef, useState } from "react";
import { useCart } from "../react/index.ts";
import { useParts } from "../ui/context.ts";
import { BasketDrawer, useWords } from "../ui/index.ts";

/** Where `cart.js` keeps the page's one cart, also one made by npm (`sdk/src/cart/index.ts`). */
const CART = Symbol.for("bloodshop.cart");
interface CartJs {
  ready(): Promise<unknown>;
  cart: { add(item: unknown): void; on(event: "added" | "refused", heard: (said?: { detail?: string; fields?: { message: string }[] }) => void): () => void; open(): Promise<void>; close(): void };
}

/** How long an add may go unanswered before it is said. */
const ADD_WAIT = 5_000;

/** Every basket button of a page opens the same drawer, which the first of them draws. */
let show: (() => void) | null = null;

export function Basket({ checkoutUrl, first }: { checkoutUrl: string; first: boolean }) {
  const say = useWords();
  const { cart, count, amountsCurrent } = useCart();
  // Not read yet: no number is said, which would be 0.
  const unread = !cart && !count && !amountsCurrent;
  return (
    <>
      <button type="button" className="bsc-basket" aria-haspopup="dialog" aria-label={unread ? say("cart.h") : say("cart.h") && `${say("cart.h")}, ${say(count === 1 ? "items.short.one" : "items.short", { n: count })}`} onClick={() => show?.()}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h16l-1 12H5zM8.5 8V7a3.5 3.5 0 0 1 7 0v1" />
        </svg>
        {count > 0 && <span>{count}</span>}
      </button>
      {first && <Drawer checkoutUrl={checkoutUrl} />}
    </>
  );
}

function Drawer({ checkoutUrl }: { checkoutUrl: string }) {
  const [open, setOpen] = useState(false);
  // Why the shop did not take what `cart.js` added, until the next press.
  const [refusal, setRefusal] = useState("");
  const { Notice } = useParts();
  // What `cart.js` was asked to add and the shop has not answered: it keeps it and goes on trying.
  const [unsent, setUnsent] = useState<"offline" | "down" | null>(null);
  const say = useWords();
  const { refresh, lineSaved, count } = useCart();
  const latest = useRef({ refresh, lineSaved, count });
  latest.current = { refresh, lineSaved, count };
  useEffect(() => {
    show = () => setOpen(true);
    // One change is told up to three ways: by its own event, by one that asks to open, and to every
    // tab over the channel the store hears. `lineSaved` starts the read at the first, and the
    // store's queue takes the channel's into it; the second comes in the same task.
    let told = false;
    let reading = Promise.resolve();
    const changed = (line = "") => {
      if (told) return;
      told = true;
      setTimeout(() => (told = false));
      // A change made while an earlier one is being read is read after it.
      reading = reading.then(() => latest.current.lineSaved(line));
    };
    // `cart.js` opens its own drawer too, unseen: this one opens after it, which closes that one.
    // The other way round the first Escape would go to the unseen one.
    const openLast = () => setTimeout(() => setOpen(true));
    const opened = () => {
      if (!told) latest.current.refresh();
      openLast();
    };
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const answered = () => {
      clearTimeout(waiting);
      waiting = undefined;
      setUnsent(null);
    };
    // `cart.js` counts what it keeps unsent and this basket does not. What it turned down at once
    // (more than there is) it neither counts nor tells. Not loaded yet, it has the press waiting.
    const held = () => {
      const shown = document.querySelector("shop-cart")?.shadowRoot?.querySelector("[data-count]")?.textContent;
      return !shown || !(Number(shown) <= latest.current.count);
    };
    const wait = () => {
      answered();
      waiting = setTimeout(() => held() && unanswered(), ADD_WAIT);
    };
    const unanswered = () => setUnsent(navigator.onLine ? "down" : "offline");
    const asked = (cart: CartJs) => {
      wait();
      // Where its own file cannot be had nothing is kept, and it says so at the button.
      const lost = () => document.querySelector("[data-shop-lost]") && answered();
      void cart.ready().then(lost, lost);
      if (!navigator.onLine) unanswered();
    };
    const unplugged = () => waiting !== undefined && held() && unanswered();
    const plugged = () => waiting !== undefined && wait();
    // An order's question answered says `shop:added` too.
    const added = (event: Event) => {
      wire();
      const { order, line } = (event as CustomEvent).detail ?? {};
      if (!order) changed(line ?? "");
    };
    const pressed = (event: Event) => {
      const cart = wire();
      setRefusal("");
      setUnsent(null);
      if (cart && (event.target as Element).closest?.("[data-shop-add]")) asked(cart);
    };
    let off: (() => void) | undefined;
    // Its own drawer is not shown beside this one (`OWN` in `app.tsx`): its calls open and close this.
    const wire = () => {
      const shop = (window as unknown as Record<symbol, CartJs | undefined>)[CART];
      if (off || !shop) return shop;
      const { cart } = shop;
      const { add, open: before, close } = cart;
      const unheard = [
        cart.on("added", () => (wait(), changed(), openLast())),
        cart.on("refused", (said) => (answered(), setRefusal(said?.fields?.[0]?.message ?? said?.detail ?? ""))),
      ];
      Object.assign(cart, { add: (item: unknown) => (add(item), asked(shop)), open: async () => opened(), close: () => setOpen(false) });
      off = () => {
        for (const each of unheard) each();
        Object.assign(cart, { add, open: before, close });
      };
      return shop;
    };
    wire();
    // `cart.js` may stand after this tag, or be made by npm later: looked for as scripts load
    // (`load` does not bubble, so it is caught) and at each press.
    document.addEventListener("load", wire, true);
    document.addEventListener("click", pressed, true);
    addEventListener("offline", unplugged);
    addEventListener("online", plugged);
    document.addEventListener("shop:added", added);
    document.addEventListener("shop:open-cart", opened);
    return () => {
      show = null;
      off?.();
      clearTimeout(waiting);
      removeEventListener("offline", unplugged);
      removeEventListener("online", plugged);
      document.removeEventListener("load", wire, true);
      document.removeEventListener("click", pressed, true);
      document.removeEventListener("shop:added", added);
      document.removeEventListener("shop:open-cart", opened);
    };
  }, []);
  return (
    <>
      {unsent && !refusal && !open && (
        <div className="bsc-refusal">
          <Notice tone="bad" role="alert" title={say(unsent === "offline" ? "sync.offline.h" : "ck.down")}>
            <p>{say(unsent === "offline" ? "sync.offline" : "say.sending")}</p>
          </Notice>
        </div>
      )}
      {refusal && (
        <div className="bsc-refusal">
          <Notice tone="bad" role="alert">
            <p>{refusal}</p>
          </Notice>
        </div>
      )}
      <BasketDrawer open={open} onOpenChange={setOpen} checkoutUrl={checkoutUrl} />
    </>
  );
}
