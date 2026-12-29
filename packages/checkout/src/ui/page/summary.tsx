/** The dark top: what is bought, what it costs, when it comes. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCart, useStore } from "../../react/index.ts";
import type { Cart } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { chosen, Picture } from "../parts/lines.tsx";
import { days, useWords, type Said } from "../words.ts";
import { useShell } from "../shop.tsx";

/** When it arrives and what delivery costs, in one line; empty while nothing is known. */
export function deliveryLine(cart: Cart, say: Said): string {
  const option = cart.shipping_options.find((each) => each.selected);
  if (option?.kind === "collect") {
    const ready = option.ready ? say("collect.ready", { d: days(say, option.ready.from, option.ready.to) }) : "";
    const fee = option.amount && option.amount.amount !== 0 ? option.amount.display : "";
    return [option.place?.name ?? option.name, ready, fee].filter(Boolean).join(" · ");
  }
  const estimate = cart.delivery_estimate;
  const arrives = estimate?.arrives ?? option?.arrives;
  const cost = option?.amount ?? cart.delivery_from?.amount;
  const free = cost?.amount === 0;
  // Before one is chosen it is the lowest: "Delivery from £3.95".
  const x = cost && (option ? cost.display : say("delivery.from", { x: cost.display }));
  if (arrives) {
    const d = days(say, arrives.from, arrives.to);
    if (free) return say("ck.with.free", { d });
    return x ? say("ck.with.cost", { d, x }) : say("ck.with", { d });
  }
  const costs = x ? (free ? say("ck.delivery.free") : say("ck.delivery.cost", { x })) : "";
  // Made to order with no date yet: how long it takes, and what sending it costs.
  return [estimate?.text?.replace(/\.$/, ""), costs].filter(Boolean).join(". ");
}

function Logo() {
  const store = useStore();
  const logo = store?.brand.logo;
  if (logo) return <img className="bsc-logo" src={logo.url} alt={logo.alt || store.name} width={logo.width} height={logo.height} />;
  return <p className="bsc-logo">{store?.name}</p>;
}

/** The rows of the sum, as the server words them. */
function Sums({ cart }: { cart: Cart }) {
  const say = useWords();
  const { totals } = cart;
  const rows = [
    [say("subtotal"), totals.subtotal],
    ...cart.discounts.filter((each) => each.applied && each.amount && each.amount.amount !== 0).map((each) => [each.code ?? each.title, each.amount] as const),
    [say(cart.shipping_options.some((each) => each.selected && each.kind === "collect") ? "ck.collect" : "delivery"), totals.shipping],
    [say("total"), totals.total],
    [say("credit"), cart.use_credit ? cart.credit?.applied : null],
    ...(cart.gift_cards ?? []).map((each) => [say("gift.card", { n: each.last4 }), each.applied] as const),
    [say("due"), totals.due && totals.total && totals.due.amount !== totals.total.amount ? totals.due : null],
  ] as const;
  return (
    <dl className="bsc-sums">
      {rows.map(([label, money], at) =>
        money ? (
          <div key={at}>
            <dt>{label}</dt>
            <dd>{money.display}</dd>
          </div>
        ) : null,
      )}
      {cart.tax_included && totals.tax && totals.tax.amount > 0 && <p className="bsc-hint">{say("tax.incl", { x: totals.tax.display })}</p>}
    </dl>
  );
}

function CodeEntry() {
  const say = useWords();
  const { Field } = useParts();
  const { applyCode, cart } = useCart();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // A refused code the basket holds is said once, at its own row with Remove.
  const listed = cart?.discounts.some((each) => !each.applied && each.code?.toUpperCase() === typed);
  // Once that code is taken off or starts to count, its refusal is over.
  const held = useRef(false);
  useEffect(() => {
    if (held.current && !listed) setError("");
    held.current = !!listed;
  }, [listed]);
  if (!open)
    return (
      <button type="button" className="bsc-link bsc-code-open" onClick={() => setOpen(true)}>
        {say("ck.code.add")}
      </button>
    );
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    if (!code || busy) return;
    setBusy(true);
    setTyped(code.toUpperCase());
    const result = await applyCode(code);
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      setError("");
    } else setError(result.fields.code ?? result.message);
  };
  return (
    <form className="bsc-code" onSubmit={send} noValidate>
      <Field label={say("code.label")} name="code" autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} error={(!listed && error) || undefined} />
      <button type="submit" className="bsc-quiet" aria-busy={busy}>
        {say("code.apply")}
      </button>
    </form>
  );
}

export function Summary({ amount }: { amount: string | null }) {
  const say = useWords();
  const { Money, Lines, LineExtra } = useParts();
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const lines = cart.lines;
  const { head } = useShell();
  const only = lines.length === 1 ? lines[0]! : null;
  const full = cart.cart;
  if (!full) return null;
  const image = only?.line?.image;
  // Without a photo, as a gift card, the line stands as text: no empty box above it.
  const photo = image?.url ?? only?.image;
  const name = only ? (only.line?.product?.title ?? only.title) : say("items.short", { n: cart.count });
  const what = only ? chosen(only.line) || only.line?.variant_title : "";
  // A product with one variant may give it its own name: said once.
  const under = what === name ? "" : what;
  return (
    <>
      {head && (
        <header className="bsc-head">
          <Logo />
        </header>
      )}
      <h1 className="bsc-sr">{say("checkout")}</h1>
      <div className="bsc-pair" data-one={only ? "" : undefined}>
        {only ? (
          photo && <Picture src={photo} srcset={image?.srcset} sizes="(min-width:880px) 45vw, 100vw" alt={image?.alt ?? ""} eager />
        ) : (
          <div className="bsc-strip" aria-hidden="true">
            {lines.slice(0, 5).map((row) => (
              <Picture key={row.id} src={row.line?.image?.url ?? row.image} srcset={row.line?.image?.srcset} sizes="72px" alt={row.title} eager />
            ))}
          </div>
        )}
        <button type="button" className="bsc-name" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>{name}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
            <path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        </button>
        {only && under && <p className="bsc-chosen">{under}</p>}
        {only?.line && !open && <LineExtra line={only.line} />}
      </div>
      {open && (
        <div className="bsc-open">
          <Lines lines={lines} current={cart.amountsCurrent} edit />
          <Sums cart={full} />
        </div>
      )}
      <p className="bsc-total" aria-live="polite" aria-atomic="true">
        <span className="bsc-sr">{say("total")} </span>
        <Money value={amount} current={cart.amountsCurrent} big />
      </p>
      <p className="bsc-when">{deliveryLine(full, say)}</p>
      {full.discounts.map((each) =>
        each.code ? (
          <p key={each.code} className={each.applied ? "bsc-saves" : "bsc-unsaved"}>
            <span>{each.applied && each.amount ? say("ck.saves", { code: each.code, x: each.amount.display }) : each.message?.includes(each.code) ? each.message : `${each.code}: ${each.message ?? ""}`}</span>
            <button type="button" className="bsc-link" onClick={() => cart.removeCode(each.code!)}>
              {say("remove")}
              <span className="bsc-sr"> {each.code}</span>
            </button>
          </p>
        ) : null,
      )}
      {(full.gift_cards ?? []).map((each) => (
        <p key={each.id} className="bsc-saves">
          <span>
            {say("gift.card", { n: each.last4 })} {each.applied?.display}
          </span>
          <button type="button" className="bsc-link" onClick={() => cart.removeGiftCard(each.id)}>
            {say("remove")}
            <span className="bsc-sr"> {say("gift.card", { n: each.last4 })}</span>
          </button>
        </p>
      ))}
      <CodeEntry />
      {full.credit?.available && full.credit.available.amount > 0 && (
        <label className="bsc-check">
          <input type="checkbox" checked={cart.useCredit} onChange={(event) => cart.setUseCredit(event.target.checked)} />
          <span>{say("credit.have", { x: full.credit.available.display })}</span>
        </label>
      )}
    </>
  );
}
