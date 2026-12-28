/**
 * An order's own page: the thank you after checkout, and the same page from the mail's link weeks
 * later. The steps, the headline and what is waited for are the server's; nothing is worked out here.
 */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useOrder, useSignIn, useSignOuts, useStore, type UseOrder } from "../../react/index.ts";
import type { Order } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { MoneyBack } from "../parts/back.tsx";
import { Leave } from "../parts/leave.tsx";
import { useShell } from "../shop.tsx";
import { chosen, Picture } from "../parts/lines.tsx";
import { Skeleton } from "../page/checkout.tsx";
import { SignIn } from "../page/details.tsx";
import { ShopNotes } from "../notes.tsx";
import { days, useWords } from "../words.ts";
import { addressLine } from "../page/collect.tsx";
import { Action, Said, type NextStep } from "./action.tsx";

export interface OrderPageProps {
  /** The order of a mail's link; left out, the one just placed. */
  order?: { id: string; token?: string };
  /** Lead with the thank you. Default: the order is less than a day old. */
  fresh?: boolean;
}

export function OrderPage({ order: asked, fresh }: OrderPageProps) {
  const say = useWords();
  const { Notice } = useParts();
  // With none asked for, the one shown is asked for again after a sign-out, which forgets it.
  const [was, setWas] = useState<{ id: string }>();
  const wanted = asked ?? was;
  const use = useOrder(wanted);
  const { signIn } = useSignIn();
  // The store may still hold the order this browser placed last: only the one asked for is drawn.
  const other = !!asked && !!use.order && use.order.id !== asked.id;
  const order = other ? null : use.order;
  const { loading, error, refresh } = use;
  // Signing out takes the order away, and signing in may bring it: it is asked for again, and the
  // answer says why it is not shown.
  const left = useSignOuts();
  const asOf = useRef(left);
  const who = signIn.customer?.id;
  const knew = useRef(who);
  const seen = useRef<string>(undefined);
  if (order) seen.current = order.id;
  useEffect(() => {
    if (loading) return;
    const signedOut = left !== asOf.current;
    const signedIn = !!who && who !== knew.current;
    asOf.current = left;
    knew.current = who;
    if (signedOut && !asked && seen.current) setWas({ id: seen.current });
    if (signedOut || (signedIn && !order) || (other && !error)) refresh();
  }, [left, who, order, asked, other, loading, error, refresh]);
  // Straight after paying, the page that was there is gone: the thank you takes focus.
  const head = useRef<HTMLHeadingElement>(null);
  const shown = !!order;
  useEffect(() => {
    if (fresh && shown) head.current?.focus();
  }, [fresh, shown]);
  if (!order) {
    // Not signed in, an order of another and one that never was are told alike: nothing of either.
    if (error && !error.ok && error.code === "not_found" && !signIn.customer) return <Closed signIn />;
    // Signed out with no order to ask for: nothing is on its way.
    if (!wanted && left > 0 && !loading && !error) return <Closed />;
    return use.error && !use.error.ok ? (
      <div className="bsc-order">
        <Notice tone="bad" role="alert" title={use.error.message}>
          <button type="button" className="bsc-quiet" onClick={use.refresh}>
            {say("broke.reload")}
          </button>
        </Notice>
      </div>
    ) : (
      <Skeleton />
    );
  }
  const thank = order.status !== "pending_payment" && order.status !== "cancelled" && (fresh ?? (Date.now() - Date.parse(order.created_at) < 86_400_000));
  const name = order.shipping_address?.first_name || order.billing_address?.first_name;
  const needs = order.needs_you;
  return (
    <div className="bsc-order">
      <div className="bsc-top">
        <Logo />
        <div className="bsc-o-lead">
          <h1 ref={head} tabIndex={-1}>{thank && name ? say("ck.thanks", { name }) : order.headline}</h1>
          {order.number && <p>{!thank ? say("order.h", { n: order.number }) : order.emailed ? say("ck.emailed", { n: order.number, email: order.email }) : say("ck.kept", { n: order.number })}</p>}
          {thank && order.headline && !needs && <p className="bsc-o-head">{order.headline}</p>}
          {order.status === "cancelled" && <MoneyBack order={order} />}
          {needs && <Action key={needs.code} step={needs} order={order} use={use} />}
        </div>
        <div className="bsc-o-pictures" style={{ "--bsc-n": Math.min(order.lines.length, 4), "--bsc-more": order.lines.length > 4 ? "3rem" : "0px" } as CSSProperties}>
          {order.lines.slice(0, 4).map((line) => (
            <Picture key={line.id} src={line.image?.url ?? null} srcset={line.image?.srcset} sizes={order.lines.length > 1 ? "96px" : "(min-width: 880px) 480px, 100vw"} alt={line.title} eager />
          ))}
          {order.lines.length > 4 && <span className="bsc-o-more">+{order.lines.length - 4}</span>}
        </div>
      </div>
      <div className="bsc-o-steps">
        <ol>
          {(order.next_steps ?? []).map((step) => (
            <Row key={step.code} step={step} shownAbove={step.code === needs?.code} />
          ))}
        </ol>
      </div>
      <div className="bsc-o-rest">
        <ShopNotes place="order" order={order} />
        <ShopNotes place="pay" order={order} />
        <Going order={order} />
        <Bought order={order} use={use} />
        <Sums order={order} use={use} />
        <Return order={order} use={use} />
        <Cancel order={order} use={use} onDone={() => head.current?.focus()} />
        <Contact />
        <Back />
      </div>
    </div>
  );
}

function Logo() {
  const store = useStore();
  const logo = store?.brand.logo;
  const { head } = useShell();
  if (!head) return null;
  return <div className="bsc-head">{logo ? <img className="bsc-logo" src={logo.url} alt={logo.alt || store.name} width={logo.width} height={logo.height} /> : <p className="bsc-logo">{store?.name}</p>}</div>;
}

/** No order to show: what to do about it, and the sign-in where that may bring it. */
function Closed({ signIn }: { signIn?: boolean }) {
  const say = useWords();
  const { Field, Notice } = useParts();
  const [email, setEmail] = useState("");
  return (
    <div className="bsc-order">
      <div className="bsc-closed">
        <Logo />
        <Notice tone="bad" role="alert" title={say("ck.nolink")}>
          <p>{say("ck.nolink.msg")}</p>
        </Notice>
        {signIn && (
          <>
            <p>{say("signin.why")}</p>
            <Field label={say("email")} name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} value={email} onChange={(event) => setEmail(event.target.value)} />
            <SignIn email={email.trim()} />
          </>
        )}
        <Contact />
        <Back />
      </div>
    </div>
  );
}

function Row({ step, shownAbove }: { step: NextStep; shownAbove: boolean }) {
  const say = useWords();
  const when = step.display ?? (step.date ? days(say, step.date) : step.date_from ? days(say, step.date_from, step.date_to) : "");
  return (
    <li data-state={step.state} aria-current={step.state === "now" ? "step" : undefined}>
      <h2>
        {step.title}
        {step.state === "done" && <span className="bsc-sr">: {say("ck.done")}</span>}
      </h2>
      {when && <p>{when}</p>}
      {!shownAbove && <Said text={step.detail} />}
      {step.tracking_url && (
        <a className="bsc-link" href={step.tracking_url} rel="noreferrer">
          {say("track")}
        </a>
      )}
    </li>
  );
}

/** The country by name, where it is not the shop's own. */
function useAbroad(country: string | undefined): string {
  const say = useWords();
  const store = useStore();
  const market = store?.markets.find((each) => each.is_default) ?? store?.markets[0];
  const home = market?.locale.split("-")[1];
  const own = home && market.countries.includes(home) ? home : market?.countries[0];
  if (!country || country === own) return "";
  return new Intl.DisplayNames(say.locale, { type: "region" }).of(country) ?? country;
}

function Going({ order }: { order: Order }) {
  const say = useWords();
  const abroad = useAbroad(order.shipping_address?.country);
  const to = order.shipping_address;
  const place = order.shipping_option?.place;
  const ready = order.shipping_option?.ready;
  if (!to && !place) return null;
  return (
    <section>
      <h2>{say(place ? "ck.collect" : "ck.going")}</h2>
      {place && (
        <>
          <p>{place.name}</p>
          <p>{addressLine(place.address)}</p>
          {place.hours && <p>{place.hours}</p>}
          {ready && <p>{say("collect.ready", { d: days(say, ready.from, ready.to) })}</p>}
          <Said text={place.instructions ?? ""} />
        </>
      )}
      {!place && <p>{[`${to!.first_name} ${to!.last_name}`, to!.company, to!.line1, to!.line2, [to!.city, to!.postcode].filter(Boolean).join(" "), abroad].filter(Boolean).join(", ")}</p>}
    </section>
  );
}

function Bought({ order, use }: { order: Order; use: UseOrder }) {
  const say = useWords();
  const { LineExtra } = useParts();
  // A value of its own, or one for each eye.
  const told = (row: { value: string | null; right: string | null; left: string | null }) =>
    row.value ?? [row.right && `${say("rx.right")} ${row.right}`, row.left && `${say("rx.left")} ${row.left}`].filter(Boolean).join(", ");
  const [entered, setEntered] = useState<Record<string, [string, string][]>>({});
  const [failed, setFailed] = useState<Record<string, string>>({});
  return (
    <section>
      <ul className="bsc-o-lines">
        {order.lines.map((line) => {
          const rows = line.configuration?.summary ?? [];
          return (
            <li key={line.id}>
              <h2>
                {line.title}
                {line.quantity > 1 && ` × ${line.quantity}`}
              </h2>
              {!rows.length && <p>{chosen(line)}</p>}
              <dl>
                {(entered[line.id] ?? rows.map((row) => [row.label, row.value ?? ""] as [string, string])).filter(([, value]) => value).map(([label, value], at) => (
                  <div key={at}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <LineExtra line={line} />
              {line.total && <p className="bsc-money">{line.total.display}</p>}
              {rows.some((row) => row.private) && !entered[line.id] && (
                <button
                  type="button"
                  className="bsc-link"
                  onClick={() =>
                    void use.lineAnswers(line.id).then((result) => {
                      setFailed((was) => ({ ...was, [line.id]: result.ok ? "" : result.code === "internal" || result.code === "unavailable" ? say("broke.msg") : result.message || say("broke.msg") }));
                      if (result.ok) setEntered((was) => ({ ...was, [line.id]: result.answers.rows.map((row) => [row.label, told(row)] as [string, string]) }));
                    })
                  }
                >
                  {say("ck.entered")}
                </button>
              )}
              <p className="bsc-error" role="alert">
                {failed[line.id]}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Sums({ order, use }: { order: Order; use: UseOrder }) {
  const say = useWords();
  const [error, setError] = useState("");
  const { totals } = order;
  const paid = order.payment_status === "paid";
  const rows = [
    [say("subtotal"), totals.subtotal],
    ...order.discounts.filter((each) => each.applied && each.amount && each.amount.amount !== 0).map((each) => [each.code ?? each.title, each.amount] as const),
    // A delivery price still to be given is stored as 0: it is not free, so nothing is said of it.
    [say(order.shipping_option?.place ? "ck.collect" : "delivery"), order.total_is_partial && totals.shipping?.amount === 0 ? null : totals.shipping],
  ] as const;
  return (
    <section>
      <dl className="bsc-sums">
        {rows.map(([label, money], at) =>
          money ? (
            <div key={at}>
              <dt>{label}</dt>
              <dd>{money === totals.shipping && money.amount === 0 ? say("free") : money.display}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {totals.total && !order.total_is_partial && <p className="bsc-o-total">{paid ? say("ck.paid", { x: totals.total.display }) : `${say("order.total")} ${totals.total.display}`}</p>}
      {order.total_is_partial && <p className="bsc-hint">{say("total.partial")}</p>}
      {order.tax_included && totals.tax && totals.tax.amount > 0 && <p className="bsc-hint">{say("tax.incl", { x: totals.tax.display })}</p>}
      {order.documents.map((each) => (
        <button key={each.id} type="button" className="bsc-link bsc-o-doc" onClick={() => void use.openDocument(each.id).then((result) => setError(result.ok ? "" : result.message))}>
          {say(each.kind === "credit_note" ? "doc.credit" : "doc.invoice", { n: each.number, d: days(say, each.issued_at) })}
        </button>
      ))}
      <p className="bsc-error" role="alert">
        {error}
      </p>
    </section>
  );
}

/** Send something back, or say something is wrong with it: offered once any of it has left. */
function Return({ order, use }: { order: Order; use: UseOrder }) {
  const say = useWords();
  const { Field, Select } = useParts();
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!["shipped", "part_shipped", "delivered"].includes(order.fulfilment_status)) return null;
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const lines = order.lines.map((line) => ({ line_id: line.id, quantity: Number(form.get(line.id)) })).filter((each) => each.quantity > 0);
    setBusy(true);
    const result = await use.requestReturn({ lines, reason: String(form.get("reason")).trim() });
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      setError("");
      setSaid(say("return.next"));
    } else setError([result.message, ...Object.values(result.fields)].filter((each, at, all) => each && all.indexOf(each) === at).join(" "));
  };
  return (
    <section>
      <h2>{say("returns.h")}</h2>
      <ShopNotes place="returns" order={order} />
      <p role="status">{said}</p>
      <button type="button" className="bsc-link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {say("return.start")}
      </button>
      {open && (
        <form onSubmit={send} noValidate>
          {order.lines.map((line) => (
            <Select key={line.id} name={line.id} label={say("return.units", { t: line.title })} options={Array.from({ length: line.quantity + 1 }, (_, n) => ({ value: String(n), label: String(n) }))} />
          ))}
          <Field name="reason" label={say("return.why")} />
          <p className="bsc-error" role="alert">
            {error}
          </p>
          <button type="submit" className="bsc-quiet" aria-busy={busy}>
            {say("return.ask")}
          </button>
        </form>
      )}
    </section>
  );
}

/** Cancel the whole order: offered while the server says it may be, and asked twice. */
function Cancel({ order, use, onDone }: { order: Order; use: UseOrder; onDone: () => void }) {
  const say = useWords();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const start = useRef<HTMLButtonElement>(null);
  const sure = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) sure.current?.focus();
  }, [open]);
  // A refusal takes the offer away; what it said stays, and has the focus the button lost.
  const refused = !order.can_cancel && !!error;
  const why = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (refused) why.current?.focus();
  }, [refused]);
  // Cancelled, also where its answer was lost: nothing said of a try stays beside it.
  if (order.status === "cancelled") return null;
  if (refused)
    return (
      <p ref={why} tabIndex={-1} className="bsc-error" role="alert">
        {error}
      </p>
    );
  if (!order.can_cancel) return null;
  const keep = () => {
    setOpen(false);
    setError("");
    // The button is drawn again before it can take focus.
    requestAnimationFrame(() => start.current?.focus());
  };
  const cancel = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await use.cancel();
    setBusy(false);
    // The button is gone with the offer: the headline says what became of the order.
    if (result.ok) onDone();
    else {
      setError(result.code === "internal" || result.code === "unavailable" ? say("broke.msg") : result.message || say("broke.msg"));
      // Refused: the order is not as it was drawn.
      use.refresh();
    }
  };
  return (
    <section>
      {!open ? (
        <button ref={start} type="button" className="bsc-link" onClick={() => setOpen(true)}>
          {say("agree_cancel")}
        </button>
      ) : (
        <>
          <h2 ref={sure} tabIndex={-1}>
            {say("ck.cancel.sure")}
          </h2>
          {order.payment_status === "paid" && <p>{say("ck.cancel.back")}</p>}
          <p className="bsc-error" role="alert">
            {error}
          </p>
          <div className="bsc-o-sure">
            <button type="button" className="bsc-quiet" aria-busy={busy} onClick={() => void cancel()}>
              {say("agree_cancel")}
            </button>
            <button type="button" className="bsc-link" onClick={keep}>
              {say("ck.cancel.keep")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Only where the shop's address was given: a site with its own header has its own way. */
function Back() {
  const { shopUrl } = useShell();
  if (!shopUrl) return null;
  return (
    <section>
      <Leave className="bsc-link" />
    </section>
  );
}

function Contact() {
  const say = useWords();
  const contact = useStore()?.contact;
  if (!contact) return null;
  return (
    <section>
      {contact.email && <a className="bsc-link" href={`mailto:${contact.email}`}>{say("help", { mail: contact.email })}</a>}
      <p className="bsc-hint">{[contact.phone, contact.hours].filter(Boolean).join(" · ")}</p>
    </section>
  );
}
