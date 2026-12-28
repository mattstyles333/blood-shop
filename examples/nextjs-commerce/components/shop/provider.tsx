"use client";

import type { Added, NewItem } from "@bloodshop/checkout/react";
import { usePathname } from "next/navigation";
import {
  createContext,
  lazy,
  ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { saved } from "../../../../sdk/src/cart/net";
import type { BasketApi } from "./basket";

/**
 * The checkout package (basket, drawer, checkout, order) is large, so it is fetched only when it is
 * wanted: a finger, pointer or focus on a basket button, a basket already kept in this browser, an
 * address that names a discount or campaign, or the checkout and order pages themselves.
 */
const load = () => import("./basket");
const Basket = lazy(load);

type Shop = {
  /** Units in the basket; 0 until the basket has been read. */
  count: number;
  open(): void;
  add(item: NewItem): Promise<Added>;
  /** Fetch the basket's code ahead of a press. */
  warm(): void;
};

const ShopContext = createContext<Shop | null>(null);

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("Put this inside <ShopProvider>.");
  return shop;
}

/** The events that say somebody is about to use what they are on. */
export const intent = (warm: () => void) => ({
  onPointerEnter: warm,
  onTouchStart: warm,
  onFocus: warm,
});

const FAILED = "The basket could not load. Check the connection and try again.";

/** The shop's basket, checkout and order pages around the template's own pages. */
export function ShopProvider({
  url,
  publishableKey,
  header,
  children,
}: {
  url: string;
  publishableKey: string;
  header: ReactNode;
  children: ReactNode;
}) {
  const [wanted, setWanted] = useState(false);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const pathname = usePathname();
  // The package's pages are drawn inside its own styles; ours are left outside them.
  const theirs = pathname === "/checkout" || pathname.startsWith("/orders/");
  // These pages need the basket's code, and it stays once mounted: unmounted on leaving, the next
  // add would go to a basket whose drawer is gone.
  if (theirs && !wanted) setWanted(true);

  const api = useRef<BasketApi | null>(null);
  const waiting = useRef<((ready: BasketApi) => void)[]>([]);
  const onReady = useCallback((ready: BasketApi) => {
    api.current = ready;
    for (const done of waiting.current.splice(0)) done(ready);
  }, []);

  /** False where the code could not be fetched. */
  const want = useCallback(
    () =>
      load().then(
        () => {
          setWanted(true);
          return true;
        },
        () => false,
      ),
    [],
  );

  useEffect(() => {
    // The name the package and `cart.js` keep the basket's id under.
    const kept = saved(publishableKey);
    const id = `bs.${publishableKey.slice(-12)}.id`;
    const look = () => {
      if (kept.get("id")) void want();
    };
    look();
    const named = [...new URLSearchParams(location.search).keys()];
    // The package reads these from the address when it starts: later they may be gone.
    if (named.some((name) => name === "discount" || name.startsWith("utm_")))
      void want();
    const stored = (event: StorageEvent) => {
      if (event.key === id) look();
    };
    addEventListener("storage", stored);
    addEventListener("pageshow", look);
    return () => {
      removeEventListener("storage", stored);
      removeEventListener("pageshow", look);
    };
  }, [publishableKey, want]);

  const shop = useMemo<Shop>(
    () => ({
      count,
      warm: () => void want(),
      open: () => {
        setOpen(true);
        void want().then((loaded) => {
          if (loaded) return;
          setOpen(false);
          toast.error(FAILED);
        });
      },
      add: async (item) => {
        if (!(await want()))
          return { ok: false, code: "network_error", message: FAILED };
        const ready =
          api.current ??
          (await new Promise<BasketApi>((done) => waiting.current.push(done)));
        return ready.add(item);
      },
    }),
    [count, want],
  );

  return (
    <ShopContext.Provider value={shop}>
      {header}
      {theirs ? null : <main>{children}</main>}
      {wanted ? (
        <Suspense fallback={null}>
          <Basket
            url={url}
            publishableKey={publishableKey}
            open={open}
            onOpenChange={setOpen}
            onReady={onReady}
            onCount={setCount}
          >
            {theirs ? <main>{children}</main> : null}
          </Basket>
        </Suspense>
      ) : null}
    </ShopContext.Provider>
  );
}
