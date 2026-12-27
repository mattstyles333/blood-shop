"use client";

import { BasketDrawer, BloodShop } from "@bloodshop/checkout/ui";
import "@bloodshop/checkout/ui.css";
import { usePathname, useRouter } from "next/navigation";
import { createContext, ReactNode, useContext, useState } from "react";

const OpenCartContext = createContext<() => void>(() => {});
export const useOpenCart = () => useContext(OpenCartContext);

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
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  // The package's pages are drawn inside its own styles; ours are left outside them.
  const theirs = pathname === "/checkout" || pathname.startsWith("/orders/");
  return (
    <OpenCartContext.Provider value={() => setOpen(true)}>
      <BloodShop
        url={url}
        publishableKey={publishableKey}
        head={false}
        around={
          <>
            {header}
            {theirs ? null : <main>{children}</main>}
          </>
        }
      >
        <BasketDrawer
          open={open}
          onOpenChange={setOpen}
          onCheckout={() => {
            setOpen(false);
            router.push("/checkout");
          }}
        />
        {theirs ? <main>{children}</main> : null}
      </BloodShop>
    </OpenCartContext.Provider>
  );
}
