/**
 * A plain page without styles that goes the whole way against a shop: `dev/serve.sh`, then
 * `http://localhost:8261/?url=<shop server>&key=<pk_…>`.
 */
import { createRoot } from "react-dom/client";
import { useRef, useState, type FormEvent } from "react";
import { CheckoutProvider, useCart, useCheckout, useExpress, useOrder, usePayment } from "../src/react/index.ts";

const query = new URLSearchParams(location.search);
let outcome = "paid";

/** The named fields of the form that was sent. */
const sent = (event: FormEvent<HTMLFormElement>): Record<string, string> => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
};

function Basket() {
  const cart = useCart();
  const [said, say] = useState("");
  return (
    <section aria-label="Basket">
      <h2>Basket ({cart.count})</h2>
      <form onSubmit={(event) => {
        const { sku, quantity, answers } = sent(event);
        cart.add({ sku: sku!, quantity: Number(quantity), ...(answers && { configuration: JSON.parse(answers) }) });
      }}>
        <label>SKU <input name="sku" required /></label> <label>Quantity <input name="quantity" type="number" defaultValue="1" /></label>{" "}
        <label>Answers <input name="answers" /></label> <button>Add</button>
      </form>
      <ul>
        {cart.lines.map((line) => (
          <li key={line.id}>
            {line.title} × <output>{line.quantity}</output> {line.line?.total?.display}{line.pending && " (saving)"}{" "}
            <button onClick={() => cart.setQuantity(line.id, line.quantity + 1)}>More</button>
            <button onClick={() => cart.setQuantity(line.id, line.quantity - 1)}>Less</button>
            <button onClick={() => cart.remove(line.id)}>Remove</button>
          </li>
        ))}
      </ul>
      <form onSubmit={async (event) => {
        const result = await cart.applyCode(sent(event).code!);
        say(result.ok ? "Code taken" : result.message);
      }}>
        <label>Code <input name="code" required /></label> <button>Apply</button> <output>{said}</output>
      </form>
      {cart.cart?.discounts.map((each) => each.code && <button key={each.code} onClick={() => cart.removeCode(each.code!)}>Remove {each.code}</button>)}
      {cart.cart?.credit && <label><input type="checkbox" checked={cart.useCredit} onChange={(event) => cart.setUseCredit(event.target.checked)} /> Use credit</label>}
      <p data-testid="total" style={{ opacity: cart.amountsCurrent ? 1 : 0.4 }}>Total {cart.totals?.total?.display} · to pay {cart.totals?.due?.display}</p>
      {cart.offline && <p>Offline</p>}
      <ul aria-label="Notices">
        {cart.notices.map((each, i) => <li key={i}>{each.place} {each.code} {each.message} <button onClick={() => cart.dismiss(each)}>Dismiss</button></li>)}
      </ul>
    </section>
  );
}

function Details() {
  const checkout = useCheckout();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [said, say] = useState("");
  const { status, values, signIn } = checkout;
  const at = values.shippingAddress;
  return (
    <section aria-label="Details">
      <p>Step <output data-testid="step">{status.step}</output> ready <output data-testid="ready">{String(status.ready)}</output></p>
      <ul aria-label="Missing">{status.missing.map((each) => <li key={each.code + each.lineId}>{each.step}: {each.message} {each.markets.map((market) => <button key={market} onClick={() => void checkout.set({ market })}>Shop in {market}</button>)}</li>)}</ul>

      <h2>Sign in</h2>
      {signIn.customer ? (
        <p>Signed in as {signIn.customer.email} <button onClick={checkout.signOut}>Sign out</button></p>
      ) : (
        <>
          <form onSubmit={async (event) => { const result = await checkout.requestCode(sent(event).email!); say(result.ok ? "Code sent" : result.message); }}>
            <label>Sign-in email <input name="email" type="email" required /></label> <button>Send code</button>
          </form>
          <form onSubmit={async (event) => { const result = await checkout.enterCode(sent(event).code!); say(result.ok ? "" : result.message); }}>
            <label>Sign-in code <input name="code" required /></label> <button>Sign in</button>
          </form>
        </>
      )}
      <output>{said}</output>

      <h2>Address</h2>
      <form key={`${values.email}|${at?.line1}`} onSubmit={async (event) => {
        const { email, ...address } = sent(event);
        const result = await checkout.set({ email: email!, shippingAddress: Object.fromEntries(Object.entries(address).filter(([, value]) => value)) as never });
        setErrors(result.ok ? {} : { ...result.fields, form: result.message });
      }}>
        <label>Email <input name="email" type="email" defaultValue={values.email} /></label>
        <label>Country <select name="country" defaultValue={at?.country ?? "GB"} key={checkout.countries.length}>
          {checkout.countries.map((each) => <option key={each.code} value={each.code}>{each.name}</option>)}
        </select></label>
        {(["first_name", "last_name", "line1", "city", "region", "postcode", "phone"] as const).map((name) => (
          <label key={name}> {name} <input name={name} defaultValue={(at as Record<string, string | null> | null)?.[name] ?? ""} /></label>
        ))}
        <button>Save details</button>
      </form>
      <ul aria-label="Errors">{Object.entries(errors).map(([field, message]) => <li key={field}>{field}: {message}</li>)}</ul>

      <h2>Delivery</h2>
      {checkout.shippingOptions.map((each) => (
        <label key={each.code}>
          <input type="radio" name="delivery" checked={each.selected} onChange={() => checkout.chooseShipping(each.code)} /> {each.name} {each.amount?.display}
        </label>
      ))}
      {status.step === "approval" && <button onClick={() => void checkout.requestApproval().then((result) => say(result.ok ? "Asked" : result.message))}>Ask for approval</button>}
    </section>
  );
}

function Pay() {
  const payment = usePayment();
  const express = useExpress();
  const { status, requestApproval } = useCheckout();
  const [said, say] = useState("");
  return (
    <section aria-label="Payment">
      <h2>Express</h2>
      <div ref={express.ref} />
      <p>{express.state} {express.message}</p>
      <h2>Pay</h2>
      {payment.methods.map((each) => (
        <label key={each.code}><input type="radio" name="method" checked={payment.method === each.code} onChange={() => payment.choose(each.code)} /> {each.label}</label>
      ))}
      {payment.withheld.map((each) => <p key={each.code}>{each.message} {each.operation === "carts.request_approval" && <button onClick={() => void requestApproval().then((result) => say(result.ok ? "Asked for approval" : result.message))}>Ask for approval</button>}</p>)}
      <output>{said}</output>
      <label> Test ending <select onChange={(event) => (outcome = event.target.value)}>
        {["paid", "declined", "redirect", "timeout"].map((each) => <option key={each}>{each}</option>)}
      </select></label>
      <div ref={payment.fieldsRef} />
      <p>Card fields: <output data-testid="fields">{payment.fieldsState}</output></p>
      {!payment.ownButton && <button onClick={payment.pay} disabled={payment.busy || status.step !== "payment"}>Pay {payment.amount?.display}</button>}
      {payment.declined && <p role="alert">Declined: {payment.message}</p>}
      {!payment.declined && payment.message && <p role="alert">{payment.message}</p>}
    </section>
  );
}

/** `?product=<sku>`: the wallet buttons of one product, beside the basket's. */
function Product({ sku }: { sku: string }) {
  const express = useExpress({ sku });
  return (
    <section aria-label="Product">
      <h2>Buy {sku} now</h2>
      <div ref={express.ref} />
      <p>{express.state} {express.message}</p>
    </section>
  );
}

function Placed() {
  const order = useOrder();
  if (!order.order) return null;
  return (
    <section aria-label="Order">
      <h2>Order <output data-testid="order">{order.order.number ?? order.order.id}</output></h2>
      <p>{order.order.status} · {order.order.payment_status} · {order.order.totals.total?.display}</p>
      <button onClick={order.close}>Continue shopping</button>
    </section>
  );
}

function App() {
  const url = useRef(query.get("url") ?? "http://localhost:8260").current;
  return (
    <CheckoutProvider url={url} publishableKey={query.get("key") ?? ""} {...(query.get("market") && { market: query.get("market")! })} testOutcome={() => outcome}>
      <Placed />
      {query.get("product") && <Product sku={query.get("product")!} />}
      <Basket />
      <Details />
      <Pay />
    </CheckoutProvider>
  );
}

createRoot(document.getElementById("app")!).render(<App />);
