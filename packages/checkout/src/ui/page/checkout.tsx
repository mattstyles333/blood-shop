/** The checkout on one page: the dark summary, then what is typed, then Pay. */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useCart, useCheckout, useOrder, usePayment, useStore } from "../../react/index.ts";
import type { Notice as CartNotice } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { useShell } from "../shop.tsx";
import { useWords, type Said } from "../words.ts";
import { Address, Contact } from "./details.tsx";
import { useDraft } from "./draft.ts";
import { Delivery, Payment } from "./payment.tsx";
import { Summary } from "./summary.tsx";

/** The codes the browser raises itself have no sentence from the server. */
const OWN: Record<string, string> = {
  confirm_remove: "say.confirm.remove",
  quantity_range: "say.range",
  busy_paying: "say.paying",
  total_changed: "say.total",
  ask_again: "say.again",
  not_saved: "say.not.saved",
  check_orders: "say.orders",
  order_placed: "say.placed",
  sign_in: "say.sign.in",
};
const sentence = (notice: CartNotice, say: Said) => notice.message || say(OWN[notice.code] ?? "broke.msg");

/** The shape of the page while the basket is read. */
export function Skeleton() {
  const say = useWords();
  return (
    <div className="bsc-page" aria-busy="true">
      <div className="bsc-top">
        <p className="bsc-sr" role="status">
          {say("ck.loading")}
        </p>
        <div className="bsc-bone bsc-bone-logo" />
        <div className="bsc-bone bsc-bone-picture" />
        <div className="bsc-bone bsc-bone-amount" />
      </div>
      <div className="bsc-main">
        <div className="bsc-column">
          {[0, 1, 2].map((at) => (
            <div key={at} className="bsc-bone" />
          ))}
        </div>
      </div>
    </div>
  );
}

function Placed() {
  const say = useWords();
  const { order } = useOrder();
  const logo = useStore()?.brand.logo;
  const { Money } = useParts();
  if (!order) return <Skeleton />;
  const first = order.shipping_address?.first_name ?? "";
  return (
    <div className="bsc-page bsc-done">
      <div className="bsc-top">
        {logo && <img className="bsc-logo" src={logo.url} alt={logo.alt} width={logo.width} height={logo.height} />}
        <h1 tabIndex={-1} ref={(element) => element?.focus()}>
          {say("ck.thanks", { name: first })}
        </h1>
        <p>{say("ck.emailed", { n: order.number ?? "", email: order.email })}</p>
        <p>
          {say(order.payment_status === "paid" ? "paid" : "total")} <Money value={order.totals.total?.display} />
        </p>
      </div>
    </div>
  );
}

export function CheckoutPage({ continueUrl = "/" }: { continueUrl?: string }) {
  const say = useWords();
  const { Notice, Lines, Wallets } = useParts();
  const cart = useCart();
  const { status, shippingOptions, chooseShipping, set } = useCheckout();
  const payment = usePayment();
  const draft = useDraft();
  const shell = useShell();
  const markets = useStore()?.markets;
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [press, setPress] = useState<{ amount: string; ready: boolean } | null>(null);
  const [note, setNote] = useState("");
  // A total still missing a part (delivery, a price on request) is not an amount to pay.
  const partial = !!cart.cart?.total_is_partial;
  const amount = partial ? null : (payment.amount?.display ?? cart.totals?.due?.display ?? cart.totals?.total?.display ?? null);

  const missing = new Map(status.missing.filter((each) => each.field).map((each) => [each.field!.replace(/^shipping_address\./, ""), each.message]));
  /** What to say at a field: the server's refusal, else after a press on Pay what is wrong. */
  const fault = (key: string): string | undefined => {
    const refused = draft.refused(key);
    if (refused) return refused;
    if (!tried) return undefined;
    const value = draft.value(key as Parameters<typeof draft.value>[0]).trim();
    if (key === "email") return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) ? say("e.email") : missing.get(key);
    const field = draft.country?.fields.find((each) => each.name === key);
    const required = key === "name" || field?.required;
    if (required && !value) return say("e.required", { x: key === "name" ? say("ck.name") : (field?.label ?? key) });
    return missing.get(key);
  };

  // A press on Pay: what is typed is saved first, and nothing is paid that was not on screen.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (press || payment.busy) return;
    setTried(true);
    setNote("");
    setPress({ amount: amount ?? "", ready: false });
    void draft.flush().then(() => setPress((was) => was && { ...was, ready: true }));
  };
  useEffect(() => {
    if (!press?.ready || cart.saving || !cart.amountsCurrent) return;
    setPress(null);
    const wrong = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (status.step !== "payment" || wrong) {
      const where = wrong ?? form.current?.querySelector<HTMLElement>("input:invalid, .bsc-notice");
      where?.focus();
      where?.scrollIntoView({ block: "center" });
      return;
    }
    if (amount !== press.amount) return setNote(say("say.total"));
    payment.pay();
  }, [press, cart.saving, cart.amountsCurrent, status.step, amount, payment, say]);

  // With nothing chosen and one way to send it, the server's choice stands; with a choice of several, the first.
  useEffect(() => {
    const first = shippingOptions[0];
    if (first && !shippingOptions.some((each) => each.selected) && !cart.saving) chooseShipping(first.code);
  }, [shippingOptions, cart.saving, chooseShipping]);

  if (status.step === "done") return <Placed />;
  if (status.step === "loading") return <Skeleton />;
  if (status.step === "empty" || status.step === "unavailable") {
    const closed = status.step === "unavailable";
    return (
      <div className="bsc-page bsc-done">
        <div className="bsc-top">
          <h1>{say(closed ? "closed.h" : "empty.msg")}</h1>
          {/* Paid in another tab or before a reload: said, not only an empty basket. */}
          {cart.notices.filter((each) => each.code === "order_placed").map((each) => <p key={each.code} role="status">{sentence(each, say)}</p>)}
          {closed && <p>{say("closed.msg")}</p>}
          <a className="bsc-button" href={continueUrl}>
            {say("empty.keep")}
          </a>
        </div>
      </div>
    );
  }

  // A basket still on its way has nothing to pay for yet.
  if (!cart.cart) return <Skeleton />;

  const faults = Object.fromEntries(status.missing.filter((each) => each.lineId).map((each) => [each.lineId!, each.message]));
  // A line that stops the checkout, or whose price is not the one the shopper was shown.
  const stuck = cart.lines.filter((row) => row.line && (faults[row.line.id] || row.line.problems.some((each) => each.code === "price_changed")));
  const elsewhere = status.missing.find((each) => each.markets.length);
  const confirming = status.step === "confirming";
  const notices = cart.notices.filter((each) => each.place !== "code");
  return (
    <div className="bsc-page">
      <div className="bsc-top">
        <Summary amount={status.step === "quote" ? say("onreq") : amount} />
      </div>
      <div className="bsc-main">
        <div className="bsc-column" style={{ paddingBottom: shell.bottomInset, "--bsc-inset": `${shell.bottomInset}px` } as CSSProperties}>
          {cart.offline && (
            <Notice tone="bad" title={say("sync.offline.h")}>
              <p>{say("sync.offline")}</p>
            </Notice>
          )}
          {notices.map((each) => (
            <Notice key={`${each.place}${each.ref}`} tone="bad" role="alert">
              <p>{sentence(each, say)}</p>
              <button type="button" className="bsc-link" onClick={() => cart.dismiss(each)}>
                ×<span className="bsc-sr">{say("remove")}</span>
              </button>
            </Notice>
          ))}
          {stuck.length > 0 && <Lines lines={stuck} current={cart.amountsCurrent} faults={faults} onRemove={cart.remove} />}
          {confirming ? (
            <Notice role="alert" title={say("say.confirming")}>
              <div className="bsc-bone" />
            </Notice>
          ) : (
            <>
              <Wallets />
              <form ref={form} onSubmit={submit} noValidate>
                <Contact draft={draft} fault={fault} />
                {status.step !== "quote" && (
                  <>
                    <Address draft={draft} fault={fault} />
                    {elsewhere && (
                      <Notice tone="bad" role="alert" title={elsewhere.message}>
                        {elsewhere.markets.map((market) => (
                          <button key={market} type="button" className="bsc-quiet" onClick={() => void set({ market })}>
                            {markets?.find((each) => each.code === market)?.name ?? market}
                          </button>
                        ))}
                      </Notice>
                    )}
                    <Delivery />
                  </>
                )}
                <Company draft={draft} />
                {note && <Notice role="alert" title={note} />}
                <Payment waiting={!!press} />
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** A company buyer's purchase order number. */
function Company({ draft }: { draft: ReturnType<typeof useDraft> }) {
  const say = useWords();
  const { Field } = useParts();
  const { cart } = useCart();
  if (!cart?.company) return null;
  return <Field label={say("po")} name="po" hint={say("po.why")} value={draft.value("poNumber")} onChange={(event) => draft.change("poNumber", event.target.value)} onBlur={() => void draft.flush()} />;
}
