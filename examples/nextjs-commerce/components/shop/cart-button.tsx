"use client";

import { useCart } from "@bloodshop/checkout/react";
import OpenCart from "./open-cart";
import { useOpenCart } from "./provider";

export function CartButton() {
  const { count } = useCart();
  const open = useOpenCart();
  return (
    <button aria-label={`Open cart, ${count} items`} onClick={open}>
      <OpenCart quantity={count} />
    </button>
  );
}
