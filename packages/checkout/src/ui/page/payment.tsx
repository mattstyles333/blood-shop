/** Delivery where there is a choice, the way to pay, and the one button. */
import { useState } from "react";
import { useCart, useCheckout, usePayment, useStore } from "../../react/index.ts";
import type { PaymentCode } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { days, useWords } from "../words.ts";
import { deliveryLine } from "./summary.tsx";

export function Delivery() {
  const say = useWords();
  const { Choice, Money } = useParts();
  const { shippingOptions, chooseShipping } = useCheckout();
  if (shippingOptions.length < 2) return null;
  return (
    <Choice
      legend={say("delivery")}
      value={shippingOptions.find((each) => each.selected)?.code ?? null}
      onChange={chooseShipping}
      options={shippingOptions.map((each) => ({
        value: each.code,
        label: each.name,
        detail: each.arrives ? days(say.locale, each.arrives.from, each.arrives.to) : (each.description ?? undefined),
        side: <Money value={each.amount ? (each.amount.amount === 0 ? say("free") : each.amount.display) : say("onreq")} />,
      }))}
    />
  );
}

/** What stands beside the button: when it comes, returns and whom to ask. */
function Sure() {
  const say = useWords();
  const store = useStore();
  const { cart } = useCart();
  const returns = store?.policies.find((each) => each.code === "returns");
  const terms = store?.policies.find((each) => each.code === "terms");
  const mail = store?.contact.email;
  // The delivery line again only where it says a day.
  const dated = !!(cart?.delivery_estimate?.arrives || cart?.shipping_options.some((each) => each.selected && each.arrives));
  const when = cart && dated ? deliveryLine(cart, say) : "";
  return (
    <div className="bsc-sure">
      {when && <p>{when}</p>}
      <p>
        {returns && <a href={returns.url}>{returns.title}</a>}
        {terms && <a href={terms.url}>{terms.title}</a>}
        {mail && <a href={`mailto:${mail}`}>{say("help", { mail })}</a>}
      </p>
    </div>
  );
}

export function Payment({ waiting, moved }: { waiting: boolean; moved?: boolean }) {
  const say = useWords();
  const { Choice, Notice, PayBar } = useParts();
  const payment = usePayment();
  const { cart, totals } = useCart();
  const { status, requestApproval, requestQuote } = useCheckout();
  const [said, setSaid] = useState("");
  const full = cart!;
  const due = totals?.due ?? totals?.total;
  const amount = full.total_is_partial ? "" : (payment.amount?.display ?? due?.display ?? "");
  const asking = payment.withheld.find((each) => each.operation === "carts.request_approval");
  const quote = status.step === "quote";
  const approval = status.step === "approval";
  const label = quote
    ? say("quote.ask")
    : approval
      ? say("approval.ask")
      : full.needs_confirmation
        ? say("send.confirm")
        : due && due.amount === 0
          ? say("place.free")
          : payment.method === "invoice"
            ? say("place.account")
            : amount
              ? say("pay.go", { x: amount })
              : say("ck.pay");
  const busy = waiting || payment.busy;
  const ask = async (call: () => Promise<{ ok: boolean; message?: string }>, done: string) => {
    const result = await call();
    setSaid(result.ok ? done : (result.message ?? ""));
  };
  return (
    <section className="bsc-pay" aria-labelledby="bsc-pay-h">
      <h2 id="bsc-pay-h" className={quote || approval || (due && due.amount === 0) ? "bsc-sr" : undefined}>
        {say("ck.payment")}
      </h2>
      {!quote && !approval && due && due.amount > 0 && payment.methods.length > 1 && (
        <Choice legend={say("ck.payment")} value={payment.method} onChange={(code) => payment.choose(code as PaymentCode)} options={payment.methods.map((each) => ({ value: each.code, label: each.label }))} />
      )}
      {/* The provider's own fields: the element stays, so that they are drawn once. */}
      <div className="bsc-card" ref={payment.fieldsRef} hidden={status.step !== "payment"} />
      {payment.fieldsState === "loading" && <div className="bsc-bone" />}
      {payment.fieldsState === "failed" && <Notice tone="bad" role="alert" title={say("broke.msg")} />}
      {status.step === "payment" && payment.methods.find((each) => each.code === payment.method)?.provider === "test" && <p className="bsc-hint">{say("test.note")}</p>}
      {asking && !approval && (
        <Notice title={asking.message}>
          <button type="button" className="bsc-quiet" onClick={() => void ask(() => requestApproval(), say("approval.sent"))}>
            {say("approval.ask")}
          </button>
        </Notice>
      )}
      {payment.declined && (
        <Notice tone="bad" role="alert" title={say("declined.h")}>
          <p>{payment.message ?? say("pay.e.declined")}</p>
          {payment.message && <p>{say("ck.nothing")}</p>}
        </Notice>
      )}
      {!payment.declined && !moved && payment.message && <Notice tone="bad" role="alert" title={payment.message} />}
      {said && <Notice title={said} />}
      {!payment.ownButton && (
        <PayBar>
          <button
            type={quote || approval ? "button" : "submit"}
            className="bsc-button"
            aria-busy={busy}
            aria-disabled={busy}
            onClick={quote ? () => void ask(() => requestQuote(), say("quote.requested")) : approval ? () => void ask(() => requestApproval(), say("approval.sent")) : undefined}
          >
            {busy ? say("ck.sending") : label}
          </button>
        </PayBar>
      )}
      <Sure />
    </section>
  );
}
