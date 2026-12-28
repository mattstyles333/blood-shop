/** Delivery where there is a choice, the way to pay, and the one button. */
import { useEffect, useRef, useState } from "react";
import { useCart, useCheckout, usePayment, useStore } from "../../react/index.ts";
import { cardMessage, hasField } from "../../core/adapters.ts";
import type { PaymentCode } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { ShopNotes } from "../notes.tsx";
import { days, useWords } from "../words.ts";
import { deliveryLine } from "./summary.tsx";
import { useCardRow } from "../parts/card.tsx";
import { usePage } from "../shop.tsx";

export function Delivery() {
  const say = useWords();
  const { Choice, Money } = useParts();
  const { shippingOptions: all, chooseShipping } = useCheckout();
  // Places to collect from are listed with the choice of collection.
  const shippingOptions = all.filter((each) => each.kind !== "collect");
  if (shippingOptions.length < 2) return null;
  return (
    <Choice
      legend={say("delivery")}
      value={shippingOptions.find((each) => each.selected)?.code ?? null}
      onChange={chooseShipping}
      options={shippingOptions.map((each) => ({
        value: each.code,
        label: each.name,
        detail: each.arrives ? days(say, each.arrives.from, each.arrives.to) : (each.description ?? undefined),
        side: <Money value={each.amount ? (each.amount.amount === 0 ? say("free") : each.amount.display) : say("onreq")} />,
      }))}
    />
  );
}

/** What stands beside the button: when it comes, returns and whom to ask. */
function Sure() {
  const say = useWords();
  const page = usePage();
  const store = useStore();
  const { cart } = useCart();
  const returns = store?.policies.find((each) => each.code === "returns");
  const terms = store?.policies.find((each) => each.code === "terms");
  const mail = store?.contact.email;
  // The delivery line again only where it says a day.
  const dated = !!(cart?.delivery_estimate?.arrives || cart?.shipping_options.some((each) => each.selected && (each.arrives || each.ready)));
  const when = cart && dated ? deliveryLine(cart, say) : "";
  return (
    <div className="bsc-sure">
      {when && <p>{when}</p>}
      <p>
        {returns && <a href={page(returns.url)}>{returns.title}</a>}
        {terms && <a href={page(terms.url)}>{terms.title}</a>}
        {mail && <a href={`mailto:${mail}`}>{say("help", { mail })}</a>}
      </p>
    </div>
  );
}

/** How a test payment is to end. Never beside a real provider. */
export function TestPayment() {
  const say = useWords();
  const { Choice } = useParts();
  const { testOutcome, chooseTestOutcome } = usePayment();
  if (testOutcome === null) return null;
  const ends = [["paid", "test.paid"], ["declined", "test.declined"], ["redirect", "test.bank"], ["timeout", "test.silent"]] as const;
  return (
    <>
      <p className="bsc-hint">{say("test.note")}</p>
      <Choice legend={say("test.h")} value={testOutcome} onChange={chooseTestOutcome} options={ends.map(([value, key]) => ({ value, label: say(key) }))} />
    </>
  );
}

export function Payment({ waiting, moved, owed, lacks }: { waiting: boolean; moved?: boolean; owed: boolean; lacks: boolean }) {
  const say = useWords();
  const { Choice, Field, Notice, PayBar } = useParts();
  const payment = usePayment();
  const { cart, totals } = useCart();
  const { status, requestApproval, withdrawApproval, requestQuote } = useCheckout();
  const [said, setSaid] = useState("");
  const [why, setWhy] = useState("");
  const full = cart!;
  const due = totals?.due ?? totals?.total;
  const amount = full.total_is_partial ? "" : (payment.amount?.display ?? due?.display ?? "");
  const asking = payment.withheld.find((each) => each.operation === "carts.request_approval");
  const quote = status.step === "quote";
  const approval = status.step === "approval";
  // Asked and not yet answered: said once, not asked twice.
  const asked = full.approval?.status === "requested" && !full.approval.changed;
  const quoted = quote && full.quote?.status === "requested";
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
  const pays = !quote && !approval && !!due && due.amount > 0;
  // A list to choose from only where the choice is a real one: a company that may pay on account.
  const listed = payment.methods.length > 1 && payment.methods.some((each) => each.code === "invoice");
  const main = payment.methods.find((each) => each.code === "card") ?? payment.methods[0];
  const others = payment.methods.filter((each) => each !== main && each.code !== "none");
  const setup = full.payment_setup.find((each) => each.provider === payment.methods.find((one) => one.code === payment.method)?.provider);
  // Fields are to come here: a way to pay that leaves for the provider's page has none, nor has a
  // sum the provider's fields cannot take.
  const drawable = !!setup && (hasField(setup) || !due || !!cardMessage(setup, "", full));
  const waits = drawable && payment.method === "card" && payment.methods.find((each) => each.code === "card")?.kind !== "page" && (payment.fieldsState === "none" || payment.fieldsState === "loading");
  const early = payment.ownButton && (status.step !== "payment" || owed || waiting);
  const card = useCardRow(payment);
  // What became of the press is read whole: on a phone the button stands over the end of the page.
  const outcome = useRef<HTMLDivElement>(null);
  const told = !payment.busy && (payment.declined || (!moved && !!payment.message));
  const pressed = useRef(false);
  useEffect(() => {
    // Only what a press came to: fields that fail to draw leave somebody typing where they are.
    const after = pressed.current || payment.declined;
    pressed.current = payment.busy;
    if (told && after) outcome.current?.scrollIntoView({ block: "center" });
  }, [told, payment.busy, payment.declined]);
  const ask = async (call: () => Promise<{ ok: boolean; message?: string }>, done: string) => {
    const result = await call();
    setSaid(result.ok ? done : (result.message ?? ""));
  };
  const send = () => void ask(() => requestApproval(why.trim() || undefined), "");
  const reason = (
    <Field
      label={say("approval.note")}
      name="approval-note"
      value={why}
      onChange={(event) => setWhy(event.target.value)}
      // Enter here asks; it does not pay.
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        send();
      }}
    />
  );
  return (
    <section className="bsc-pay" aria-labelledby="bsc-pay-h">
      <h2 id="bsc-pay-h" className={quote || approval || (due && due.amount === 0) ? "bsc-sr" : undefined}>
        {say("ck.payment")}
      </h2>
      {pays && listed && (
        <Choice legend={say("ck.payment")} value={payment.method} onChange={(code) => payment.choose(code as PaymentCode)} options={payment.methods.map((each) => ({ value: each.code, label: each.label }))} />
      )}
      {/* The provider's own fields: the element stays, so that they are drawn once. Its room is kept
          from the start; a button of the provider's own cannot be pressed before the form is saved. */}
      <div className={early ? "bsc-card bsc-early" : "bsc-card"} {...card.row} hidden={!pays} inert={early} data-room={waits ? (setup!.card_form ?? "widget") : undefined} />
      {pays && card.wrong}
      {payment.ownButton && pays && (lacks || status.step !== "payment") && <p className="bsc-hint">{say("ck.details.first")}</p>}
      {payment.fieldsState === "failed" && <Notice tone="bad" role="alert" title={say("broke.msg")} />}
      {pays && <TestPayment />}
      {/* Card first: every other way is one quiet line under its fields. */}
      {pays && !listed && others.length > 0 && (
        <p className="bsc-ways">
          {others.map((each) => {
            const back = payment.method === each.code;
            const to = back ? main! : each;
            return (
              <button key={each.code} type="button" className="bsc-link" onClick={() => payment.choose(to.code)}>
                {!back && to.kind === "page" ? say("ck.pay.page") : !back ? say("ck.pay.with", { x: to.label }) : to.code === "card" ? say("ck.pay.card") : say("ck.pay.with", { x: to.label })}
              </button>
            );
          })}
        </p>
      )}
      {asked ? (
        <Notice title={say("approval.sent")}>
          <button type="button" className="bsc-link" onClick={() => void ask(withdrawApproval, "")}>
            {say("approval.withdraw")}
          </button>
        </Notice>
      ) : (
        <>
          {asking && !approval && (
            <Notice title={asking.message}>
              {reason}
              <button type="button" className="bsc-quiet" onClick={send}>
                {say("approval.ask")}
              </button>
            </Notice>
          )}
          {approval && reason}
        </>
      )}
      {quoted && <Notice title={say("quote.requested")} />}
      <div ref={outcome}>
        {payment.declined && (
          <Notice tone="bad" role="alert" title={say("declined.h")}>
            <p>{payment.message ?? say("pay.e.declined")}</p>
            {payment.message && <p>{say("ck.nothing")}</p>}
          </Notice>
        )}
        {!payment.declined && !moved && payment.message && <Notice tone="bad" role="alert" title={payment.message} />}
      </div>
      {said && <Notice title={said} />}
      <ShopNotes place="pay" />
      {!payment.ownButton && !quoted && !(approval && asked) && (
        <PayBar>
          <button
            type={quote || approval ? "button" : "submit"}
            className="bsc-button"
            aria-busy={busy}
            aria-disabled={busy}
            onClick={quote ? () => void ask(() => requestQuote(), "") : approval ? send : undefined}
          >
            {busy ? say("ck.sending") : label}
          </button>
        </PayBar>
      )}
      <Sure />
    </section>
  );
}
