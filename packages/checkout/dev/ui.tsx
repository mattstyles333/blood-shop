/** The checkout as a shopper sees it: `dev/serve.sh`, then `/ui.html?url=…&key=pk_…[&add=SKU]`; an order: `&order=<id>&token=<ot_…>`, to pay it: `&pay=<id>&token=<ot_…>`. */
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { useCart } from "../src/react/index.ts";
import { BloodShop, CheckoutPage, OrderPage } from "../src/ui/index.ts";

const query = new URLSearchParams(location.search);

/** Puts `?add=` in an empty basket once, so that the page has something to show. */
function Starter() {
  const { cart, count, add } = useCart();
  const done = useRef(false);
  useEffect(() => {
    const sku = query.get("add");
    if (!sku || done.current || count || cart === undefined) return;
    done.current = true;
    void add({ sku, quantity: 1 });
  }, [cart, count, add]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <BloodShop url={query.get("url")!} publishableKey={query.get("key")!} testOutcome={() => query.get("outcome") ?? "paid"} head={query.get("head") !== "no"} {...(query.get("locale") && { locale: query.get("locale")! })}>
    {query.has("pay") ? (
      <CheckoutPage order={{ id: query.get("pay")!, token: query.get("token")! }} />
    ) : query.has("order") ? (
      <OrderPage order={{ id: query.get("order")!, token: query.get("token")! }} />
    ) : (
      <>
        <Starter />
        <CheckoutPage />
      </>
    )}
  </BloodShop>,
);
