/** A shop's page with the basket drawer: `dev/serve.sh`, then `/drawer.html?url=…&key=pk_…&sku=A,B[&locale=fr]`. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useCart } from "../src/react/index.ts";
import { BasketDrawer, BloodShop } from "../src/ui/index.ts";

const query = new URLSearchParams(location.search);

function Page({ basket }: { basket(): void }) {
  const { add, count } = useCart();
  return (
    <p style={{ padding: 16 }}>
      {(query.get("sku") ?? "").split(",").map((sku) => (
        <button key={sku} onClick={() => add({ sku })}>Add {sku}</button>
      ))}
      <button onClick={basket}>Basket ({count})</button>
    </p>
  );
}

function App() {
  const [open, setOpen] = useState(false);
  return (
    <BloodShop url={query.get("url")!} publishableKey={query.get("key")!} testOutcome={() => "paid"} {...(query.get("locale") && { locale: query.get("locale")! })} around={<Page basket={() => setOpen(true)} />}>
      <BasketDrawer open={open} onOpenChange={setOpen} changeHref={(line) => `#change-${line.id}`} />
    </BloodShop>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
