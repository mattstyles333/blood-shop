"use client";

import OpenCart from "./open-cart";
import { intent, useShop } from "./provider";

export function CartButton() {
  const { count, open, warm } = useShop();
  return (
    <button
      aria-label={`Open cart, ${count} items`}
      onClick={open}
      {...intent(warm)}
    >
      <OpenCart quantity={count} />
    </button>
  );
}
