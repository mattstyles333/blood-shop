/** An order placed and not paid, opened from a mail's link: what it is, and one way to pay it. */
import { useCart, useCheckout, useOrder, usePayment, useStore } from "../../../react/index.ts";
import type { PaymentCode } from "../../../core/types.ts";
import { useParts } from "../../context.ts";
import { useWords } from "../../words.ts";
import { useCardRow } from "../../parts/card.tsx";
import { TestPayment } from "../payment.tsx";
import { Screen } from "./screen.tsx";
import { Cancelled, Confirming, Held, Unheard } from "./waiting.tsx";

export function OrderDue({ link, continueUrl, placed }: { link: { id: string; token?: string }; continueUrl: string; placed: import("react").ReactNode }) {
  const say = useWords();
  const { Choice, Notice } = useParts();
  const { order, error, refresh } = useOrder(link);
  const payment = usePayment(link);
  const card = useCardRow(payment);
  const { notices } = useCart();
  const confirming = useCheckout().status.step === "confirming";
  const mail = useStore()?.contact.email;
  const keep = (
    <a className="bsc-link" href={continueUrl}>
      {say("empty.keep")}
    </a>
  );
  if (!order || order.id !== link.id) {
    if (!error)
      return (
        <Screen title={say("open.h")}>
          <div className="bsc-bone" aria-hidden="true" />
        </Screen>
      );
    const missing = error.ok === false && error.code === "not_found";
    return (
      <Screen title={say(missing ? "ck.nolink" : "ck.down")}>
        <p role="alert">{say(missing ? "ck.nolink.msg" : "ck.unheard.msg")}</p>
        {!missing && (
          <button type="button" className="bsc-button" onClick={refresh}>
            {say("pay.again.plain")}
          </button>
        )}
        {mail && <a href={`mailto:${mail}`}>{say("help", { mail })}</a>}
        {keep}
      </Screen>
    );
  }
  if (order.status === "cancelled") return <Cancelled message={order.cancel_message} continueUrl={continueUrl} />;
  if (order.status !== "pending_payment") return placed;
  const last = order.payment;
  // While a press is sent the provider's field stays on the page.
  if (!payment.busy) {
    if (confirming) return <Confirming />;
    // A refusal the provider has since said ends the waiting.
    if (!last?.error_code && notices.some((each) => each.code === "check_orders")) return <Unheard number={order.number ?? null} onCheck={refresh} continueUrl={continueUrl} />;
    if (last && !last.error_code && (last.next === "wait" || last.status === "authorised")) return <Held number={order.number ?? null} onCheck={refresh} continueUrl={continueUrl} />;
  }
  // "Nothing has been taken" only where the last payment says so.
  const untouched = !last || !!last.error_code || last.status === "failed" || last.status === "cancelled";
  const { total } = order.totals;
  // While a price is still to come the sum is not the amount to pay: none is said.
  const due = order.total_is_partial ? null : (order.totals.due ?? total);
  const amount = order.total_is_partial ? "" : (payment.amount?.display ?? due?.display ?? "");
  return (
    <Screen title={say("ck.unpaid")}>
      {!payment.busy && <p>{say(untouched ? "ck.unpaid.msg" : "ck.unpaid.open")}</p>}
      <ul className="bsc-state-lines">
        {order.lines.map((line) => (
          <li key={line.id}>
            <span>
              {line.quantity > 1 ? `${line.quantity} × ` : ""}
              {line.title}
              {line.variant_title ? `, ${line.variant_title}` : ""}
            </span>
            <span>{line.total?.display}</span>
          </li>
        ))}
      </ul>
      {due && (
        <dl className="bsc-sums bsc-state-sum">
          {total && total.amount !== due.amount && (
            <div>
              <dt>{say("order.total")}</dt>
              <dd>{total.display}</dd>
            </div>
          )}
          <div>
            <dt>{say("due")}</dt>
            <dd>{due.display}</dd>
          </div>
        </dl>
      )}
      {!due && <p className="bsc-hint">{say("total.partial")}</p>}
      {(!due || due.amount > 0) && payment.methods.length > 1 && (
        <Choice legend={say("ck.payment")} value={payment.method} onChange={(code) => payment.choose(code as PaymentCode)} options={payment.methods.map((each) => ({ value: each.code, label: each.label }))} />
      )}
      <div className="bsc-card" {...card.row} />
      {card.wrong}
      {(!due || due.amount > 0) && <TestPayment />}
      {payment.busy ? null : payment.declined || order.payment?.error_code ? (
        <Notice tone="bad" role="alert" title={say("declined.h")}>
          <p>{payment.message ?? order.payment?.message ?? say("pay.e.declined")}</p>
          {payment.declined && payment.message && <p>{say("ck.nothing")}</p>}
        </Notice>
      ) : (
        payment.message && <Notice tone="bad" role="alert" title={payment.message} />
      )}
      {!payment.ownButton && (
        <button type="button" className="bsc-button" aria-busy={payment.busy} aria-disabled={payment.busy} onClick={payment.pay}>
          {payment.busy ? say("ck.sending") : due?.amount === 0 ? say("place.free") : amount ? say("pay.go", { x: amount }) : say("ck.pay")}
        </button>
      )}
      {mail && <a href={`mailto:${mail}`}>{say("help", { mail })}</a>}
      {keep}
    </Screen>
  );
}
