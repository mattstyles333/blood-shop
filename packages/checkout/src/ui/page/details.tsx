/** Who and where: email (with the sign-in code in place), one name field and the address. */
import { useEffect, useRef, useState } from "react";
import { useCheckout, useSignIn } from "../../react/index.ts";
import type { AddressInput } from "../../core/types.ts";
import type { CountryField } from "../../../../../sdk/src/generated/types.ts";
import { useParts } from "../context.ts";
import { AddressBox, AddressShown } from "../parts/address.tsx";
import { useWords } from "../words.ts";
import type { Draft, Key } from "./draft.ts";

export interface Said {
  draft: Draft;
  /** The sentence to show at a field, once it is wanted. */
  fault(key: string): string | undefined;
}

export function SignIn({ email }: { email: string }) {
  const say = useWords();
  const { Field } = useParts();
  const { signIn, requestCode, enterCode, signOut } = useSignIn();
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
    if (result.ok) setCode("");
    setError(result.ok ? "" : result.message);
  };
  const enter = async (typed: string) => {
    setCode(typed);
    // A code filled in by the phone goes by itself.
    if (typed.replace(/\D/g, "").length !== 6 || signIn.busy) return;
    const result = await enterCode(typed);
    setError(result.ok ? "" : result.code === "code_expired" ? say("ck.code.old") : result.code === "code_refused" ? say("e.otp") : result.message);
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
    // Once for each sign-in: a name taken out by hand does not come back under the fingers.
    if (id && (!own || filled.current === id)) return;
    filled.current = id;
    if (!own || draft.value("name") || values.shippingAddress?.name) return;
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

const FOLDED: Record<string, string> = { company: "ck.company.add", line2: "ck.line2.add", phone: "ck.phone.add" };

/** The order an address is read in; its fields are asked in another. */
const WRITTEN: Key[] = ["company", "line1", "line2", "city", "region", "postcode"];

/** The start of a postcode, which many type first ("SW1A 1"). */
const POSTCODE = /^[a-z]{1,2}\d[a-z\d]?(\s?\d[a-z]{0,2})?$/i;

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
    // What was typed here stands, also after a look at collection.
    if (!saved || values.shippingAddress || draft.value("line1") || used.current === saved.id) return;
    used.current = saved.id;
    const a = saved.address;
    draft.fill({ ...a, name: `${a.first_name} ${a.last_name}`.trim() } as Partial<Record<Key, string>>);
  }, [saved, values.shippingAddress, draft]);

  // Where the focus goes when the box and the fields change places.
  const [wanted, setWanted] = useState("");
  const [picked, setPicked] = useState(false);
  /** The search had no answer: said at the field that took what was typed. */
  const [unfound, setUnfound] = useState("");
  const [works, setWorks] = useState<boolean>();
  /** Searching for another address. The one there stays, and is shown, until the new one is chosen. */
  const [looking, setLooking] = useState(false);
  const byHand = (focus: string) => {
    setWanted(focus);
    setPicked(false);
    setLooking(false);
    setUnfound("");
    setManual(true);
  };
  /** An answer can come late: somebody typing elsewhere by then is left there. */
  const here = () => {
    const at = document.activeElement;
    return !at || at === document.body || at.getAttribute("name") === "address-search";
  };
  const noAnswer = (typed: string) => {
    const into = !looking && POSTCODE.test(typed.trim()) ? "postcode" : "line1";
    // Never put into another address: half of each would be sent.
    if (!looking) draft.change(into, typed);
    byHand(here() ? into : "");
    setWorks((was) => was ?? false);
    setUnfound(into);
  };
  const again = () => {
    setWanted("search");
    setPicked(false);
    setLooking(whole);
    setManual(false);
  };
  const take = (address: Partial<AddressInput>) => {
    const { company, line1, line2, city, region, postcode, country } = address;
    // Where the shop does not send to: not taken as an address of the country shown.
    if (country && !countries.some((each) => each.code === country)) return noAnswer(line1!);
    // Every field of the address is set, so that nothing of an earlier one is left.
    draft.fill({ company, line1, line2, city, region, postcode, ...(country && { country }) });
    setPicked(here());
    setLooking(false);
  };

  if (!land) return <div className="bsc-bone" />;
  const rest = land.fields.filter((each) => each.name !== "first_name" && each.name !== "last_name");
  const whole = !!draft.value("line1") && rest.every((each) => (!each.required || draft.value(each.name as Key)) && !fault(each.name));
  const abroad = !!draft.home && land.code !== draft.home;
  const box = (
    <AddressBox
      country={land.code}
      error={looking ? undefined : fault("line1") && say("ck.address.pick")}
      required={!looking}
      autoFocus={wanted === "search"}
      onFound={() => setWorks(true)}
      onPicked={take}
      onManual={(typed) => (typed ? noAnswer(typed) : byHand("line1"))}
    />
  );
  if (whole && !manual)
    return (
      <>
        <AddressShown
          parts={[signIn.customer && draft.value("name"), ...WRITTEN.map((key) => draft.value(key)), abroad && land.name]}
          focus={picked}
          onChange={() => byHand("line1")}
        />
        {looking && box}
      </>
    );
  const searching = !!searchAddress && !manual && !abroad && !draft.value("line1");

  // Not offered where it has never answered: it may be switched off.
  const back = !!searchAddress && !abroad && works !== false && (whole || !draft.value("line1"));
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
      autoFocus: wanted === key,
      ...(unfound === key && { hint: say("ck.address.none") }),
    };
    const type = (text: string) => {
      // Being typed: it does not fold into a block under the fingers.
      setManual(true);
      draft.change(key, text);
    };
    if (each.options)
      return <Select {...common} options={[{ value: "", label: "" }, ...each.options]} onChange={(event) => type(event.target.value)} />;
    return (
      <Field
        {...common}
        {...(each.inputmode && { inputMode: each.inputmode as "numeric" })}
        {...(key === "postcode" && { autoCapitalize: "characters", spellCheck: false, placeholder: "" })}
        {...(key === "phone" && { type: "tel", hint: say("phone.why") })}
        onChange={(event) => type(event.target.value)}
      />
    );
  };
  return (
    <>
      {searching ? (
        box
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
      {!searching && (folded.length > 0 || back) && (
        <p className="bsc-more">
          {back && (
            <button type="button" className="bsc-link" onClick={again}>
              {say("ck.address.search")}
            </button>
          )}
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
