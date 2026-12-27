/** A shop's page with the basket drawer: `dev/serve.sh`, then `/drawer.html?url=…&key=pk_…&sku=A,B[&locale=fr][&wallets=after_consent][&head=no]`. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useCart } from "../src/react/index.ts";
import { BasketDrawer, BloodShop } from "../src/ui/index.ts";

const query = new URLSearchParams(location.search);

function Page({ basket, consent }: { basket(): void; consent: { keep(): void; forget(): void } }) {
  const { add, count } = useCart();
  return (
    <p style={{ padding: 16 }}>
      {(query.get("sku") ?? "").split(",").map((sku) => (
        <button key={sku} onClick={() => add({ sku })}>Add {sku}</button>
      ))}
      <button onClick={basket}>Basket ({count})</button>
      <button onClick={() => consent.keep()}>Accept</button>
      <button onClick={() => consent.forget()}>Decline</button>
    </p>
  );
}

function App() {
  const [open, setOpen] = useState(false);
  const [consent] = useState({ keep: () => {}, forget: () => {} });
  return (
    <BloodShop url={query.get("url")!} publishableKey={query.get("key")!} testOutcome={() => "paid"} {...(query.get("locale") && { locale: query.get("locale")! })} around={<Page basket={() => setOpen(true)} consent={consent} />} keepTags={(keep, forget) => Object.assign(consent, { keep, forget })} drawerWallets={(query.get("wallets") as "after_consent" | null) ?? "always"} head={query.get("head") !== "no"}>
      <BasketDrawer open={open} onOpenChange={setOpen} changeHref={(line) => `#change-${line.id}`} />
    </BloodShop>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
