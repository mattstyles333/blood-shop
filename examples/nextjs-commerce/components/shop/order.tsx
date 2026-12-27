"use client";

import { OrderPage } from "@bloodshop/checkout/ui";
import { useEffect, useState } from "react";

/** A mail links an order as `/orders/<id>#token=…`: the part after `#` stays in the browser. */
export function Order({ id }: { id: string }) {
  const [order, setOrder] = useState<{ id: string; token?: string }>();
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    setOrder({ id, ...(token && { token }) });
  }, [id]);
  return order ? <OrderPage order={order} /> : null;
}
