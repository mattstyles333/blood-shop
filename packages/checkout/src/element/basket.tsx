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
  cart: { on(event: "added" | "refused", heard: (said?: { detail?: string; fields?: { message: string }[] }) => void): () => void; open(): Promise<void>; close(): void };
}

/** Every basket button of a page opens the same drawer, which the first of them draws. */
let show: (() => void) | null = null;

export function Basket({ checkoutUrl, first }: { checkoutUrl: string; first: boolean }) {
  const say = useWords();
  const { count } = useCart();
  return (
    <>
      <button type="button" className="bsc-basket" aria-haspopup="dialog" aria-label={say("cart.h") && `${say("cart.h")}, ${say(count === 1 ? "items.short.one" : "items.short", { n: count })}`} onClick={() => show?.()}>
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
  const { refresh } = useCart();
  const read = useRef(refresh);
  read.current = refresh;
  useEffect(() => {
    show = () => setOpen(true);
    const opened = () => {
      read.current();
      setOpen(true);
    };
    // An order's question answered says `shop:added` too.
    const added = (event: Event) => (wire(), !(event as CustomEvent).detail?.order && read.current());
    const pressed = () => (wire(), setRefusal(""));
    let off: (() => void) | undefined;
    // Its own drawer is not shown beside this one (`OWN` in `app.tsx`): its calls open and close this.
    const wire = () => {
      const cart = (window as unknown as Record<symbol, CartJs | undefined>)[CART]?.cart;
      if (off || !cart) return;
      const { open: before, close } = cart;
      const unheard = [cart.on("added", opened), cart.on("refused", (said) => setRefusal(said?.fields?.[0]?.message ?? said?.detail ?? ""))];
      Object.assign(cart, { open: async () => opened(), close: () => setOpen(false) });
      off = () => {
        for (const each of unheard) each();
        Object.assign(cart, { open: before, close });
      };
    };
    wire();
    // `cart.js` may stand after this tag, or be made by npm later: looked for as scripts load
    // (`load` does not bubble, so it is caught) and at each press.
    document.addEventListener("load", wire, true);
    document.addEventListener("click", pressed, true);
    document.addEventListener("shop:added", added);
    document.addEventListener("shop:open-cart", opened);
    return () => {
      show = null;
      off?.();
      document.removeEventListener("load", wire, true);
      document.removeEventListener("click", pressed, true);
      document.removeEventListener("shop:added", added);
      document.removeEventListener("shop:open-cart", opened);
    };
  }, []);
  return (
    <>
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
