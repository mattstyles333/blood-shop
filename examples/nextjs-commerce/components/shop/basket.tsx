"use client";

import { useCart, type UseCart } from "@bloodshop/checkout/react";
import { BasketDrawer, BloodShop } from "@bloodshop/checkout/ui";
import "@bloodshop/checkout/ui.css";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";

export type BasketApi = Pick<UseCart, "add">;

/** Tells the header, which is outside the package's provider, what the basket holds. */
function Bridge({
  onReady,
  onCount,
}: {
  onReady(api: BasketApi): void;
  onCount(count: number): void;
}) {
  const { add, count } = useCart();
  useEffect(() => onReady({ add }), [add, onReady]);
  useEffect(() => onCount(count), [count, onCount]);
  return null;
}

/** Everything of the checkout package. Read through `provider.tsx` only, which fetches it late. */
export default function Basket({
  url,
  publishableKey,
  open,
  onOpenChange,
  onReady,
  onCount,
  children,
}: {
  url: string;
  publishableKey: string;
  open: boolean;
  onOpenChange(open: boolean): void;
  onReady(api: BasketApi): void;
  onCount(count: number): void;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <BloodShop url={url} publishableKey={publishableKey} head={false}>
      <Bridge onReady={onReady} onCount={onCount} />
      <BasketDrawer
        open={open}
        onOpenChange={onOpenChange}
        onCheckout={() => {
          onOpenChange(false);
          router.push("/checkout");
        }}
      />
      {children}
    </BloodShop>
  );
}
