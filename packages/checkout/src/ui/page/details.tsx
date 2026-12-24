/** Who and where: email (with the sign-in code in place), one name field and the address. */
import { useEffect, useRef, useState } from "react";
import { useCheckout } from "../../react/index.ts";
import type { CountryField } from "../../../../../sdk/src/generated/types.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";
import type { Draft, Key } from "./draft.ts";

export interface Said {
  draft: Draft;
  /** The sentence to show at a field, once it is wanted. */
  fault(key: string): string | undefined;
}

function SignIn({ email }: { email: string }) {
  const say = useWords();
  const { Field } = useParts();
  const { signIn, requestCode, enterCode, signOut } = useCheckout();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  // Nothing of an earlier sign-in is left in the box.
  useEffect(() => {
    if (signIn.codeSentTo) return;
    setCode("");
    setError("");
  }, [signIn.codeSentTo]);
  if (signIn.customer)
    return (
      <p className="bsc-signed">
        <span>{say("ck.signed", { email: signIn.customer.email ?? "" })}</span>
        <button type="button" className="bsc-link" onClick={signOut}>
          {say("ck.signout")}
        </button>
      </p>
    );
  const ask = async () => {
    const result = await requestCode(email);
    setError(result.ok ? "" : result.message);
  };
  const enter = async (typed: string) => {
    setCode(typed);
    // A code filled in by the phone goes by itself.
    if (typed.replace(/\D/g, "").length !== 6 || signIn.busy) return;
    const result = await enterCode(typed);
    setError(result.ok ? "" : result.message);
  };
  if (signIn.codeSentTo)
    return (
      <div className="bsc-signin">
        <p role="status">{say("code.sent", { email: signIn.codeSentTo })}</p>
        <Field label={say("otp")} name="one-time-code" autoFocus autoComplete="one-time-code" inputMode="numeric" value={code} onChange={(event) => void enter(event.target.value)}
          // Enter here sends the code; it does not pay.
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void enter(code);
          }}
          error={error || undefined} />
        <p className="bsc-sr" role="alert">{error}</p>
        <button type="button" className="bsc-link" onClick={() => void ask()}>
          {say("otp.again")}
        </button>
      </div>
    );
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  return (
    <>
      <button type="button" className="bsc-link" onClick={() => void ask()} aria-busy={signIn.busy}>
        {say("ck.known")}
      </button>
      {error && (
        <p className="bsc-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function Contact({ draft, fault }: Said) {
  const say = useWords();
  const { Field } = useParts();
  const { signIn, values } = useCheckout();
  const email = draft.value("email").trim();
  // The shop knows the name of who signed in: filled, not asked.
  const own = [signIn.customer?.first_name, signIn.customer?.last_name].filter(Boolean).join(" ");
  const filled = useRef<string>(undefined);
  useEffect(() => {
    const id = signIn.customer?.id;
    if (!own || filled.current === id || draft.value("name") || values.shippingAddress?.name) return;
    filled.current = id;
    draft.fill({ name: own });
  }, [own, signIn.customer, values.shippingAddress, draft]);
  // Said with the address below: not asked again.
  const known = !!(signIn.customer && values.shippingAddress?.line1 && values.shippingAddress.name && !draft.manual && !fault("name"));
  return (
    <>
      {!signIn.customer && (
        <Field
          label={say("email")}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="off"
          spellCheck={false}
          required
          value={draft.value("email")}
          onChange={(event) => draft.change("email", event.target.value)}
          onBlur={() => void draft.flush()}
          error={fault("email")}
        />
      )}
      <SignIn email={email} />
      {!known && (
        <Field
          label={say("ck.name")}
          name="name"
          autoComplete="name"
          required
          value={draft.value("name")}
          onChange={(event) => draft.change("name", event.target.value)}
          onBlur={() => void draft.flush()}
          error={fault("name")}
        />
      )}
    </>
  );
}

/** The site's lookup: type, press a line. "Enter it by hand" is always there. */
function Search({ draft, onPicked, manual, error }: { draft: Draft; onPicked: () => void; manual: () => void; error: string | undefined }) {
  const say = useWords();
  const { Field } = useParts();
  const { searchAddress } = useCheckout();
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ id: string; label: string }[]>([]);
  const asking = useRef<AbortController>(undefined);
  const country = draft.country?.code ?? "";
  const look = (typed: string) => {
    setText(typed);
    asking.current?.abort();
    const stop = (asking.current = new AbortController());
    searchAddress!.suggest(typed, country, stop.signal).then(setFound, () => {});
  };
  const pick = async (id: string) => {
    const address = await searchAddress!.pick(id, new AbortController().signal).catch(() => null);
    // The lookup failed: the fields are filled in by hand.
    if (!address) return manual();
    draft.fill(address as Partial<Record<Key, string>>);
    onPicked();
  };
  return (
    <div className="bsc-search">
      <Field label={say("ck.address")} name="address-search" autoComplete="off" placeholder={say("ck.address.hint")} value={text} error={error} onChange={(event) => look(event.target.value)} />
      {found.length > 0 && (
        <ul className="bsc-found">
          {found.map((each) => (
            <li key={each.id}>
              <button type="button" onClick={() => void pick(each.id)}>
                {each.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="bsc-link" onClick={manual}>
        {say("ck.address.manual")}
      </button>
    </div>
  );
}

const FOLDED: Record<string, string> = { company: "ck.company.add", line2: "ck.line2.add", phone: "ck.phone.add" };

export function Address({ draft, fault }: Said) {
  const say = useWords();
  const { Field, Select } = useParts();
  const { countries, searchAddress, signIn, values } = useCheckout();
  const { manual, setManual } = draft;
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const land = draft.country;
  const saved = signIn.savedAddresses.find((each) => each.is_default_shipping) ?? signIn.savedAddresses[0];
  // A person known to the shop has the address there, without a press.
  const used = useRef<string>(undefined);
  useEffect(() => {
    if (!saved || values.shippingAddress || used.current === saved.id) return;
    used.current = saved.id;
    const a = saved.address;
    draft.fill({ ...a, name: `${a.first_name} ${a.last_name}`.trim() } as Partial<Record<Key, string>>);
  }, [saved, values.shippingAddress, draft]);

  if (!land) return <div className="bsc-bone" />;
  const at = values.shippingAddress;
  const searching = searchAddress && !manual && !at?.line1 && !draft.value("line1");
  const shown = signIn.customer && at?.line1 && !manual;
  if (shown)
    return (
      <div className="bsc-known">
        <p>
          <strong>{say("ck.address")}</strong>
          <span>{[at.name, at.company, at.line1, at.line2, at.city, at.postcode].filter(Boolean).join(", ")}</span>
        </p>
        <button type="button" className="bsc-link" onClick={() => setManual(true)}>
          {say("change")}
        </button>
      </div>
    );

  const rest = land.fields.filter((each) => each.name !== "first_name" && each.name !== "last_name");
  const folded = rest.filter((each) => FOLDED[each.name] && !each.required && !draft.value(each.name as Key) && !opened[each.name]);
  // On a phone, company and second line are one link, so that the form ends higher.
  const both = ["company", "line2"].every((name) => folded.some((each) => each.name === name));
  const field = (each: CountryField) => {
    const key = each.name as Key;
    const common = {
      key,
      // "Address" while the second line is folded: there is no line 2 to tell it from.
      label: key === "line1" && folded.some((other) => other.name === "line2") ? say("ck.address") : each.label,
      name: each.name,
      autoComplete: each.autocomplete,
      required: each.required,
      value: draft.value(key),
      error: fault(key),
      onBlur: () => void draft.flush(),
    };
    if (each.options)
      return <Select {...common} options={[{ value: "", label: "" }, ...each.options]} onChange={(event) => draft.change(key, event.target.value)} />;
    return (
      <Field
        {...common}
        {...(each.inputmode && { inputMode: each.inputmode as "numeric" })}
        {...(key === "postcode" && { autoCapitalize: "characters", spellCheck: false, placeholder: "" })}
        {...(key === "phone" && { type: "tel", hint: say("phone.why") })}
        onChange={(event) => draft.change(key, event.target.value)}
      />
    );
  };
  return (
    <>
      {searching ? (
        <Search error={fault("line1")} draft={draft} manual={() => setManual(true)} onPicked={() => setManual(true)} />
      ) : (
        rest.filter((each) => !folded.includes(each)).map(field)
      )}
      {countries.length > 1 && (
        <Select
          label={say("country")}
          name="country"
          autoComplete="country"
          options={countries.map((each) => ({ value: each.code, label: each.name }))}
          value={land.code}
          onChange={(event) => draft.change("country", event.target.value)}
        />
      )}
      {!searching && folded.length > 0 && (
        <p className="bsc-more">
          {both && (
            <button type="button" className="bsc-link bsc-both" onClick={() => setOpened({ ...opened, company: true, line2: true })}>
              {say("ck.more.add")}
            </button>
          )}
          {folded.map((each) => (
            <button key={each.name} type="button" className={both && (each.name === "company" || each.name === "line2") ? "bsc-link bsc-each" : "bsc-link"} onClick={() => setOpened({ ...opened, [each.name]: true })}>
              {say(FOLDED[each.name]!)}
            </button>
          ))}
        </p>
      )}
    </>
  );
}
