/** The checkout on one page: the dark summary, then what is typed, then Pay. */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useCart, useCheckout, useOrder, usePayment, useStore } from "../../react/index.ts";
import { hasField } from "../../core/adapters.ts";
import type { Notice as CartNotice } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { OrderPage } from "../order/order.tsx";
import { Leave } from "../parts/leave.tsx";
import { ShopNotes } from "../notes.tsx";
import { useShell } from "../shop.tsx";
import { useWords, type Said } from "../words.ts";
import { cheapest, useWay, Way } from "./collect.tsx";
import { Address, Contact } from "./details.tsx";
import { useDraft } from "./draft.ts";
import { Delivery, Payment } from "./payment.tsx";
import { Summary } from "./summary.tsx";
import { OrderDue } from "./states/order.tsx";
import { Covered } from "./states/part.tsx";
import { Trouble } from "./states/trouble.tsx";
import { Cancelled, Confirming, Unheard, Unreached } from "./states/waiting.tsx";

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
  session_ended: "say.session",
};
/** How long a press waits for what is typed to be saved before it is dropped. */
const PRESS_WAIT = 15_000;
const sentence = (notice: CartNotice, say: Said) => notice.message || say(OWN[notice.code] ?? "broke.msg");

/** The shape of the page while the basket is read. */
export function Skeleton() {
  const say = useWords();
  const { head } = useShell();
  return (
    <div className="bsc-page" aria-busy="true">
      <div className="bsc-top">
        <p className="bsc-sr" role="status">
          {say("ck.loading")}
        </p>
        {head && <div className="bsc-bone bsc-bone-logo" />}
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

export interface CheckoutPageProps {
  continueUrl?: string;
  /** An unpaid order to pay instead of the basket, as a mail's link names it. */
  order?: { id: string; token?: string };
}

export function CheckoutPage({ continueUrl = "/", order }: CheckoutPageProps) {
  if (order) return <OrderDue link={order} continueUrl={continueUrl} placed={<OrderPage order={order} />} />;
  return <BasketPage continueUrl={continueUrl} />;
}

function BasketPage({ continueUrl }: { continueUrl: string }) {
  const say = useWords();
  const { Notice, Lines, Wallets } = useParts();
  const cart = useCart();
  const { status, shippingOptions, chooseShipping, set } = useCheckout();
  const payment = usePayment();
  /** An order another tab placed, once the shopper asks to see it. */
  const [see, setSee] = useState("");
  const shown = useOrder(see ? { id: see } : undefined);
  /** The amount on the button at the last press. */
  const [pressed, setPressed] = useState("");
  const way = useWay();
  const draft = useDraft(way.collecting);
  const shell = useShell();
  const markets = useStore()?.markets;
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [press, setPress] = useState<{ amount: string; until: number; ready: boolean; seen: number; refused?: boolean } | null>(null);
  const [note, setNote] = useState("");
  const alert = useRef<HTMLDivElement>(null);
  const auto = useRef("");
  const pressedAt = useRef(0);
  const changedAt = cart.changed?.at;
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
    setPressed(amount ?? "");
    const until = Date.now() + PRESS_WAIT;
    setPress({ amount: amount ?? "", until, ready: false, seen: cart.changed?.at ?? 0 });
    pressedAt.current = Date.now();
    const before = draft.refusals();
    // Only this press is made ready: an older one's saves may answer after it was dropped.
    void draft.flush().then(() => setPress((was) => (was?.until === until ? { ...was, ready: true, refused: draft.refusals() !== before } : was)));
  };
  // A press that cannot be saved soon is dropped: nothing is charged later without a new one.
  const waiting = !!press;
  useEffect(() => {
    if (!press) return;
    const drop = () => {
      setPress(null);
      setNote("again");
    };
    // The browser itself has no network: said at once. A shop that does not answer is asked again
    // until the time is over, and the same press goes on when it does.
    if (!navigator.onLine) return drop();
    const timer = setTimeout(drop, Math.max(0, press.until - Date.now()));
    addEventListener("offline", drop);
    return () => {
      clearTimeout(timer);
      removeEventListener("offline", drop);
    };
  }, [press]);
  useEffect(() => {
    if (!press?.ready || cart.saving || !cart.amountsCurrent) return;
    setPress(null);
    // A computer that slept past the limit runs this before the timer does.
    if (Date.now() > press.until) return setNote("again");
    // Changed elsewhere since the press: that is said, and the next press is for it.
    if (cart.changed && cart.changed.at !== press.seen) {
      // Another tab's unpaid order took the card field away: ended now, so the next press can pay.
      const way = payment.methods.find((each) => each.code === payment.method);
      const field = way?.code === "card" && way.kind !== "page" && hasField(cart.cart?.payment_setup.find((each) => each.provider === way.provider));
      if (field && cart.cart?.open_order && payment.fieldsState === "none") payment.change();
      return;
    }
    const wrong = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (status.step !== "payment" || wrong || press.refused) {
      const where = wrong ?? (status.step !== "payment" ? form.current?.querySelector<HTMLElement>("input:invalid") : null);
      // No field to go to: the server's sentence is shown and takes the focus.
      if (!where) return setNote("missing");
      where.focus();
      where.scrollIntoView({ block: "center" });
      return;
    }
    if (amount !== press.amount) return setNote("total");
    payment.pay();
  }, [press, cart.saving, cart.amountsCurrent, status.step, amount, payment, say, cart.changed]);

  // The last line that stopped the checkout went with the button just pressed: on to the form.
  const stopped = cart.lines.filter((row) => row.line && (row.line.problems.length || status.missing.some((each) => each.lineId === row.line!.id))).length;
  const stoppedBefore = useRef(0);
  useEffect(() => {
    if (stoppedBefore.current && !stopped && document.activeElement === document.body) form.current?.focus();
    stoppedBefore.current = stopped;
  }, [stopped]);

  // With nothing chosen and one way to send it, the server's choice stands; with several, the cheapest.
  useEffect(() => {
    if (cart.saving || shippingOptions.some((each) => each.selected)) return;
    const first = cheapest(shippingOptions, way.ships);
    if (!first) return;
    // Asked once for each state of the basket: a refused choice is not sent again and again.
    const ask = `${first.code}@${cart.cart?.version}`;
    if (auto.current === ask) return;
    auto.current = ask;
    chooseShipping(first.code);
  }, [shippingOptions, way.ships, cart.saving, cart.cart?.version, chooseShipping]);
  useEffect(() => {
    if (note !== "missing" && note !== "again") return;
    alert.current?.focus();
    alert.current?.scrollIntoView({ block: "center" });
  }, [note]);

  // A press that the change stopped is answered where the shopper is taken to.
  useEffect(() => {
    if (!changedAt || Date.now() - pressedAt.current > PRESS_WAIT) return;
    alert.current?.focus();
    alert.current?.scrollIntoView({ block: "center" });
  }, [changedAt]);

  // Without the shop's words there is nothing to say yet.
  if (!say.ready) return <Skeleton />;
  if (status.step === "done") return shown.order?.status === "cancelled" ? <Cancelled order={shown.order} continueUrl={continueUrl} /> : <OrderPage fresh />;
  const unread = cart.offline && !cart.cart;
  if (status.step === "loading" && !unread) return <Skeleton />;
  if (status.step === "confirming") return <Confirming />;
  const unheard = cart.notices.some((each) => each.code === "check_orders");
  // The provider said no and the order stands: it is paid again or left, not waited for.
  if (unheard && shown.order?.status === "pending_payment" && shown.order.payment?.error_code) return <OrderDue link={{ id: shown.order.id }} continueUrl={continueUrl} placed={<OrderPage fresh />} />;
  if (unheard && (!shown.order || shown.order.status === "pending_payment") && shown.order?.payment?.status !== "failed")
    return <Unheard continueUrl={continueUrl} number={shown.order?.number ?? null} onCheck={shown.order ? shown.refresh : () => location.reload()} />;
  // Nothing was read at all: an unreadable basket is not an empty one.
  if (unread) return <Unreached notice={cart.notices.find((each) => each.place === "cart")} />;
  if (status.step === "empty" || status.step === "unavailable") {
    const closed = status.step === "unavailable";
    // Paid in another tab: said with a way to the order, not as an empty basket.
    const placed = cart.notices.find((each) => each.code === "order_placed" && each.ref);
    const failed = see && !shown.loading && shown.error?.ok === false ? shown.error : null;
    if (placed && !closed)
      return (
        <div className="bsc-page bsc-done">
          <div className="bsc-top">
            <h1 role="status">{sentence(placed, say)}</h1>
            {failed && <p role="alert">{say(failed.code === "not_found" ? "ck.nolink.msg" : "ck.down")}</p>}
            <button type="button" className="bsc-button" aria-busy={!!see && shown.loading} onClick={() => (see === placed.ref ? shown.refresh() : setSee(placed.ref!))}>
              {say("say.see.order")}
            </button>
            <Leave continueUrl={continueUrl} />
          </div>
        </div>
      );
    return (
      <div className="bsc-page bsc-done">
        <div className="bsc-top">
          <h1>{say(closed ? "closed.h" : "empty.msg")}</h1>
          {closed && <p>{say("closed.msg")}</p>}
          {closed && cart.notices.some((each) => each.code === "check_orders" || each.code === "payment_in_progress") && <p role="alert">{say("ck.closed.paying")}</p>}
          <Leave className="bsc-button" continueUrl={continueUrl} />
        </div>
      </div>
    );
  }

  // A basket still on its way has nothing to pay for yet.
  if (!cart.cart) return <Skeleton />;

  const faults = Object.fromEntries(status.missing.filter((each) => each.lineId).map((each) => [each.lineId!, each.message]));
  // A line that stops the checkout, or whose price is not the one the shopper was shown.
  const stuck = cart.lines.filter((row) => row.line && (faults[row.line.id] || row.line.problems.some((each) => each.code === "price_changed")));
  const halted = (note === "missing" || note === "again") && !press && !payment.busy;
  // Said as soon as the address is saved, not only at Pay; the press then says it itself.
  const elsewhere = status.missing.find((each) => each.markets.length || (each.code === "not_deliverable" && !(halted && note === "missing" && each === status.missing[0])));
  // A press that paid nothing because the sum moved says both sums, and stands until the next one.
  const { changed } = cart;
  const moved = !changed && !!pressed && !!amount && pressed !== amount && !payment.busy && !press && (note === "total" || cart.notices.some((each) => each.code === "total_changed" || each.code === "ask_again") || !!payment.message);
  const blocked = draft.lacks && !!cart.cart.shipping_address;
  const notices = cart.notices.filter((each) => each.place !== "code" && !((moved || changed) && (each.code === "total_changed" || each.code === "ask_again")));
  return (
    <div className="bsc-page">
      <div className="bsc-top">
        <Summary amount={status.step === "quote" ? say("onreq") : amount} />
      </div>
      <div className="bsc-main">
        <div className="bsc-column" style={{ paddingBottom: shell.bottomInset, "--bsc-inset": `${shell.bottomInset}px` } as CSSProperties}>
          <Trouble />
          <OwnBasket />
          {notices.map((each) => (
            <Notice key={`${each.place}${each.ref}`} tone="bad" role="alert">
              <p>{sentence(each, say)}</p>
              <button type="button" className="bsc-link" onClick={() => cart.dismiss(each)}>
                ×<span className="bsc-sr">{say("remove")}</span>
              </button>
            </Notice>
          ))}
          {stuck.length > 0 && <Lines lines={stuck} current={cart.amountsCurrent} faults={faults} onRemove={cart.remove} />}
          {/* Not to be paid by a wallet either while a saved address stands emptied on the page. */}
          <div inert={blocked} className={blocked ? "bsc-early" : undefined}>
            <Wallets />
          </div>
          <form ref={form} tabIndex={-1} onSubmit={submit} noValidate>
            <ShopNotes place="checkout" />
            {status.step !== "quote" && <Way way={way} onCollect={draft.hold} />}
            <Contact draft={draft} fault={fault} />
            {status.step !== "quote" && (
              <>
                {draft.posted && <Address draft={draft} fault={fault} />}
                {elsewhere && (
                  <Notice tone="bad" role="alert" title={elsewhere.message}>
                    {elsewhere.markets.map((market) => (
                      <button key={market} type="button" className="bsc-quiet" onClick={() => void set({ market })}>
                        {markets?.find((each) => each.code === market)?.name ?? market}
                      </button>
                    ))}
                  </Notice>
                )}
                {!way.collecting && <Delivery />}
              </>
            )}
            <Company draft={draft} />
            <Covered />
              {moved && (
                <Notice role="alert" title={say("e.total.h")}>
                  <p>{say("e.total", { was: pressed, now: amount })}</p>
                </Notice>
              )}
            {changed && !halted && (
              <div ref={alert} tabIndex={-1}>
                <Notice role="alert">
                  <p>{say("ck.changed", { x: changed.what.map((each) => say(`ck.changed.${each}`, { was: changed.was ?? "" }) + (each === "address" && draft.other ? ` (${draft.other})` : "")).join(", ") })}</p>
                </Notice>
              </div>
            )}
            {halted && (
              <div ref={alert} tabIndex={-1}>
                <Notice tone="bad" role="alert" title={note === "again" ? say("ck.again") : status.missing[0]?.message || say("say.check")} />
              </div>
            )}
            <Payment waiting={waiting} moved={moved || !!changed} owed={draft.owed} lacks={draft.lacks} />
          </form>
        </div>
      </div>
    </div>
  );
}

/** A buyer acting for a company, with a basket still their own: the server takes it only once they say for whom it is. */
function OwnBasket() {
  const say = useWords();
  const { Notice } = useParts();
  const { status, signIn, buyFor } = useCheckout();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState("");
  const own = status.missing.find((each) => each.code === "cart_not_for_company");
  if (!own) return null;
  const pick = (company: boolean) => {
    setBusy(true);
    setRefused("");
    void buyFor(company).then((result) => {
      if (!result.ok) setRefused(result.message || say("ck.down"));
      setBusy(false);
    });
  };
  return (
    <Notice tone="bad" role="alert" title={own.message}>
      {refused && <p>{refused}</p>}
      {signIn.company && (
        <button type="button" className="bsc-quiet" disabled={busy} onClick={() => pick(true)}>
          {say("ck.forco", { co: signIn.company.name })}
        </button>
      )}
      <button type="button" className="bsc-quiet" disabled={busy} onClick={() => pick(false)}>
        {say("ck.forme")}
      </button>
    </Notice>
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
