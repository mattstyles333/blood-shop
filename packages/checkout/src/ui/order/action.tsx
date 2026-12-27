/** The one thing the order waits for from the shopper (`needs_you`), done in place. */
import { useState, type FormEvent } from "react";
import { useCart, useCheckout, usePayment, type UseOrder } from "../../react/index.ts";
import type { Order } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";
import { useCardRow } from "../parts/card.tsx";

export type NextStep = NonNullable<Order["next_steps"]>[number];

export function Action({ step, order, use }: { step: NextStep; order: Order; use: UseOrder }) {
  if (step.code === "pay") return <Pay id={order.id} partial={order.total_is_partial} />;
  if (step.code === "details") {
    const needs = order.needs.filter((each) => each.operation === "orders.answer" && each.status === "open" && each.line_id);
    return (
      <div className="bsc-o-act">
        {needs.slice(0, 1).map((need) => (
          <Answer key={need.code + need.line_id} need={need} order={order} use={use} />
        ))}
      </div>
    );
  }
  return <Post step={step} order={order} />;
}

/** Where to post it and what to put in the parcel, as the shop wrote it. */
function Post({ step, order }: { step: NextStep; order: Order }) {
  const say = useWords();
  // A label was made for one parcel: it is not offered once that has arrived, nor for a return.
  const waited = (each: Order["intakes"][number]) => each.status === "awaiting_item" || each.status === "on_its_way";
  const labels = step.code === "send_item" ? new Set(order.intakes.filter(waited).flatMap((each) => each.label_url ?? [])) : [];
  const told = step.code === "return" ? order.returns.find((each) => each.status === "approved")?.message : null;
  return (
    <div className="bsc-o-act">
      <h2>{step.title}</h2>
      <Said text={step.detail} />
      {told && <Said text={told} />}
      {[...labels].map((label) => (
        <a key={label} className="bsc-button" href={label} target="_blank" rel="noreferrer">
          {say("ck.label")}
        </a>
      ))}
    </div>
  );
}

/** The shop's own words, with their line breaks, and each web address a link. */
export function Said({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="bsc-o-said">
      {text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:)])/).map((part, at) =>
        at % 2 ? (
          <a key={at} href={part} rel="noreferrer">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

type Need = Order["needs"][number];

/** A prescription and the like: a photo of it, or typed in. */
function Answer({ need, order, use }: { need: Need; order: Order; use: UseOrder }) {
  const say = useWords();
  const steps = [need.input, need.or_input];
  const form = steps.find((each) => each?.kind === "form");
  // Parts of an answer are typed in, not photographed again.
  const file = form && need.missing.length ? undefined : steps.find((each) => each?.kind === "file");
  const [typing, setTyping] = useState(!file);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const line = order.lines.find((each) => each.id === need.line_id);
  const send = async (answers: () => Promise<Record<string, unknown> | string>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const made = await answers();
    const result = typeof made === "string" ? null : await use.answer({ line_id: need.line_id!, answers: made });
    setBusy(false);
    if (typeof made === "string") setError(made);
    else if (result && !result.ok) setError([...new Set([result.message, ...Object.values(result.fields)])].filter(Boolean).join(" "));
  };
  const photo = (chosen: File) =>
    send(async () => {
      const sent = await use.uploadFile(chosen, { purpose: file!.id });
      return sent.ok ? { [file!.id]: sent.file.id } : sent.message;
    });
  return (
    <>
      <h2>{(need.missing.length ? null : (typing ? form : file)?.label) ?? need.message}</h2>
      {order.lines.length > 1 && line && <p>{line.title}</p>}
      {file && (
        <>
          <label className="bsc-button bsc-o-file" aria-busy={busy}>
            {say(busy ? "ck.sending" : "photo.label")}
            <input type="file" className="bsc-sr" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={busy} onChange={(event) => event.target.files?.[0] && void photo(event.target.files[0])} />
          </label>
          <p>{say("photo.how")}</p>
        </>
      )}
      {form && file && (
        <button type="button" className="bsc-link" aria-expanded={typing} onClick={() => setTyping(!typing)}>
          {say("ck.rx.type")}
        </button>
      )}
      {form && typing && <Typed step={form} only={need.missing} busy={busy} quiet={!!file} send={(value) => void send(async () => ({ [form.id]: value }))} />}
      <p className="bsc-error" role="alert">
        {error}
      </p>
    </>
  );
}

type Step = NonNullable<Need["input"]>;
type Input = Step["fields"][number];

function Typed({ step, only, busy, quiet, send }: { step: Step; only: string[]; busy: boolean; quiet: boolean; send: (value: Record<string, string | number>) => void }) {
  const say = useWords();
  const { Field, Select } = useParts();
  const [more, setMore] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = [...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value).trim()] as const);
    // A number field goes as a number; what is not one goes as typed, for the server to refuse.
    const numbers = new Set(step.fields.filter((each) => each.kind === "number").map((each) => each.id));
    send(Object.fromEntries(typed.filter(([, value]) => value).map(([key, value]) => [key, numbers.has(key) && Number.isFinite(Number(value)) ? Number(value) : value])));
  };
  // With parts of an answer missing, those alone are asked for; the rest is kept.
  const asked = only.length ? step.fields.filter((each) => only.includes(each.id)) : step.fields;
  const late = (each: Input) => !only.length && (each.folded || !!each.asked_by);
  const shown = asked.filter((each) => more || !late(each));
  const field = (each: Input) =>
    each.options.length ? (
      <Select key={each.id} name={each.id} label={each.label} options={[{ value: "", label: "–" }, ...each.options.map((option) => ({ value: option.id, label: option.label }))]} />
    ) : (
      // An iPhone's decimal keypad has no minus sign, so only a field that cannot be negative.
      <Field key={each.id} name={each.id} label={each.label} hint={each.help || undefined} autoComplete="off" {...(each.kind === "number" && typeof each.min === "number" && each.min >= 0 && { inputMode: "decimal" as const })} />
    );
  return (
    <form onSubmit={submit} noValidate>
      {(["right", "left", null] as const).map((side) => {
        const fields = shown.filter((each) => each.side === side);
        if (!fields.length) return null;
        return (
          <fieldset key={side ?? "both"} className="bsc-o-eye">
            <legend className={side ? undefined : "bsc-sr"}>{side ? say(`rx.${side}`) : step.label}</legend>
            {fields.map(field)}
          </fieldset>
        );
      })}
      {!more && asked.some(late) && (
        <button type="button" className="bsc-link" onClick={() => setMore(true)}>
          {say("rx.more")}
        </button>
      )}
      <button type="submit" className={quiet ? "bsc-quiet" : "bsc-button"} aria-busy={busy}>
        {say(only.length ? "save" : "rx.save")}
      </button>
    </form>
  );
}

/** An unpaid order, paid here. Drawn only when the order waits for money: it takes the page's payment. */
function Pay({ id, partial }: { id: string; partial: boolean }) {
  const say = useWords();
  const { Choice, Notice } = useParts();
  const payment = usePayment({ id });
  const card = useCardRow(payment);
  const { notices } = useCart();
  const { status } = useCheckout();
  const busy = payment.busy || status.step === "confirming";
  // What ended a press without a message of the payment's own.
  const ended = notices.filter((each) => (each.code === "ask_again" || each.code === "check_orders") && each.message !== payment.message);
  return (
    <div className="bsc-o-act">
      {payment.methods.length > 1 && <Choice legend={say("ck.payment")} value={payment.method} options={payment.methods.map((each) => ({ value: each.code, label: each.label }))} onChange={(code) => payment.choose(code as NonNullable<typeof payment.method>)} />}
      <div className="bsc-card" {...card.row} />
      {card.wrong}
      {payment.fieldsState === "loading" && <div className="bsc-bone" />}
      {payment.fieldsState === "failed" && <Notice tone="bad" role="alert" title={say("broke.msg")} />}
      {payment.declined && (
        <Notice tone="bad" role="alert" title={say("declined.h")}>
          <p>{payment.message ?? say("pay.e.declined")}</p>
        </Notice>
      )}
      {!payment.declined && payment.message && <Notice tone="bad" role="alert" title={payment.message} />}
      {ended.map((each) => (
        <Notice key={each.code} tone="bad" role="alert" title={each.message ?? ""} />
      ))}
      {!payment.ownButton && (
        <button type="button" className="bsc-button" aria-busy={busy} aria-disabled={busy} onClick={busy ? undefined : payment.pay}>
          {busy ? say("ck.sending") : payment.amount && !partial ? say("pay.go", { x: payment.amount.display }) : say("ck.pay")}
        </button>
      )}
    </div>
  );
}
