/** While money may be moving: nothing to press that could pay again. */
import { useEffect, useState } from "react";
import type { Notice, Order } from "../../../core/types.ts";
import { useParts } from "../../context.ts";
import { MoneyBack } from "../../parts/back.tsx";
import { useWords } from "../../words.ts";
import { SignIn } from "../details.tsx";
import { Screen } from "./screen.tsx";

export function Confirming() {
  const say = useWords();
  return (
    <Screen title={say("ck.confirming")}>
      <p role="alert">{say("say.confirming")}</p>
      <div className="bsc-bone" aria-hidden="true" />
      <p className="bsc-hint">{say("ck.confirming.why")}</p>
    </Screen>
  );
}

/** A minute passed and nothing says whether it was paid. */
export function Unheard({ number, onCheck, continueUrl }: { number: string | null; onCheck(): void; continueUrl: string }) {
  const say = useWords();
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(0), 4000);
    return () => clearTimeout(timer);
  }, [asked]);
  return (
    <Screen title={say("ck.unheard")}>
      <p>{say("ck.unheard.msg")}</p>
      {number && <p>{say("order.h", { n: number })}</p>}
      <button
        type="button"
        className="bsc-button"
        aria-busy={!!asked}
        onClick={() => {
          setAsked(Date.now());
          onCheck();
        }}
      >
        {say(asked ? "ck.sending" : "ck.check")}
      </button>
      <p className="bsc-hint" role="status">
        {asked ? say("ck.check.none") : ""}
      </p>
      <a className="bsc-link" href={continueUrl}>
        {say("empty.keep")}
      </a>
    </Screen>
  );
}

/** The provider still has it: read again for a minute, then said as not heard. */
export function Held({ number, onCheck, continueUrl }: { number: string | null; onCheck(): void; continueUrl: string }) {
  const [reads, setReads] = useState(0);
  useEffect(() => {
    if (reads >= 12) return;
    const timer = setTimeout(() => {
      onCheck();
      setReads(reads + 1);
    }, 5000);
    return () => clearTimeout(timer);
  }, [reads]);
  return reads < 12 ? <Confirming /> : <Unheard number={number} onCheck={onCheck} continueUrl={continueUrl} />;
}

/** The order was ended: never thanked for. */
export function Cancelled({ order, continueUrl }: { order: Order; continueUrl: string }) {
  const say = useWords();
  return (
    <Screen title={say("ck.cancelled")}>
      <p>{order.cancel_message ?? say("expired.away")}</p>
      {order.number && <p>{say("order.h", { n: order.number })}</p>}
      <MoneyBack order={order} />
      <a className="bsc-link" href={continueUrl}>
        {say("empty.keep")}
      </a>
    </Screen>
  );
}

/** The basket could not be read at all, or the shop refused it with a `message`: there is none to show yet. */
export function Unreached({ notice }: { notice: Notice | undefined }) {
  const say = useWords();
  const { Field } = useParts();
  const [email, setEmail] = useState("");
  const signIn = notice?.code === "sign_in_required";
  return (
    <Screen title={say(signIn ? "signin.go" : navigator.onLine ? "ck.down" : "sync.offline.h")}>
      <p role="alert">{notice?.message || say("ck.down.msg")}</p>
      {signIn && (
        <>
          <Field label={say("email")} name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} value={email} onChange={(event) => setEmail(event.target.value)} />
          <SignIn email={email.trim()} />
        </>
      )}
      <button type="button" className="bsc-button" onClick={() => location.reload()}>
        {say("pay.again.plain")}
      </button>
    </Screen>
  );
}
