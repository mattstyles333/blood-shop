/**
 * What is typed, kept by the page until the server has it: saved a moment after the last key and
 * on leaving a field, never cleared by a reply.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCart, useCheckout, useStore } from "../../react/index.ts";
import type { AddressFields, CheckoutFields, Country } from "../../core/types.ts";

export type Key = "email" | "name" | "company" | "line1" | "line2" | "city" | "region" | "postcode" | "country" | "phone" | "poNumber" | "note";
const ADDRESS: Key[] = ["name", "company", "line1", "line2", "city", "region", "postcode", "country", "phone"];
/** Typed in any of these, somebody is at the address; a name alone is typed before it. */
const PLACE: Key[] = ["company", "line1", "line2", "city", "region", "postcode"];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** One save of its own. */
interface Part {
  name: string;
  fields: CheckoutFields;
  prefix?: string;
}
interface Typed {
  draft: Partial<Record<Key, string>>;
  value(key: Key): string;
  country: Country | null;
  who: string | null;
  /** False for goods that need no address, as a gift card sent by mail. */
  posted: boolean;
}

/** What is typed, in the parts it is saved in, and whether some of it cannot be saved as it stands. */
function parts({ draft: typed, value: read, country: land, who, posted }: Typed): { ready: Part[]; email: boolean; address: boolean } {
  const ready: Part[] = [];
  const email = read("email").trim();
  // Who signed in has the address of the account; the box is not on the page.
  const mail = typed.email !== undefined && !who;
  if (mail && EMAIL.test(email)) ready.push({ name: "email", fields: { email } });
  const about = posted && ADDRESS.some((key) => typed[key] !== undefined);
  let whole = !about;
  if (about && land) {
    const address: Record<string, string> = { country: land.code, name: read("name").trim() };
    for (const field of land.fields) {
      if (field.name === "first_name" || field.name === "last_name") continue;
      const text = read(field.name as Key).trim();
      if (text) address[field.name] = text;
    }
    whole = !!address.name && land.fields.every((field) => !field.required || field.name === "first_name" || field.name === "last_name" || !!address[field.name]);
    if (whole) ready.push({ name: "address", fields: { name: address.name!, shippingAddress: address as AddressFields }, prefix: "shipping_address." });
    else if (typed.name !== undefined && address.name) ready.push({ name: "name", fields: { name: address.name } });
  }
  if (!about && typed.name !== undefined && read("name").trim()) ready.push({ name: "name", fields: { name: read("name").trim() } });
  if (typed.poNumber !== undefined) ready.push({ name: "po", fields: { poNumber: typed.poNumber } });
  if (typed.note !== undefined) ready.push({ name: "note", fields: { note: typed.note } });
  return { ready, email: !mail || EMAIL.test(email), address: whole };
}

export function useDraft(collecting = false) {
  const checkout = useCheckout();
  const store = useStore();
  const [draft, setDraft] = useState<Partial<Record<Key, string>>>({});
  const [refused, setRefused] = useState<Record<string, string>>({});
  // The address is being typed over what is known: the name is then asked with it.
  const [manual, setManual] = useState(false);
  /** What the server has taken, by part, as it was sent. */
  const [taken, setTaken] = useState<Record<string, string>>({});
  const { values, countries } = checkout;
  const at = values.shippingAddress;

  // The country of a market's own language where it sends there (en-GB: GB), else its first.
  const countryOf = (market = store?.markets.find((each) => each.is_default) ?? store?.markets[0]) => {
    const home = market?.locale.split("-")[1];
    return home && market.countries.includes(home) ? home : market?.countries[0];
  };
  // The form starts in the market the basket is bought in, which need not be the shop's own.
  const bought = useCart().cart?.market;
  const start = countryOf(store?.markets.find((each) => each.code === bought));
  const value = (key: Key): string => {
    if (draft[key] !== undefined) return draft[key]!;
    if (key === "email") return values.email;
    if (key === "name") return at?.name || values.name;
    if (key === "poNumber") return values.poNumber;
    if (key === "note") return values.note;
    if (key === "country") return at?.country ?? start ?? countries[0]?.code ?? "";
    return (at as Partial<Record<Key, string | null>> | null)?.[key] ?? (key === "phone" ? values.phone : "") ?? "";
  };
  const country: Country | null = countries.find((each) => each.code === value("country")) ?? countries[0] ?? null;

  // The newest of everything, for a save that runs after a timer.
  const who = checkout.signIn.customer?.id ?? null;
  // Nothing of an address is saved while the goods are collected: that would turn back to sending.
  const posted = !collecting && (!!at || checkout.status.missing.some((each) => each.step === "address"));
  const live = useRef({ draft, value, country, checkout, who, posted });
  live.current = { draft, value, country, checkout, who, posted };
  const sent = useRef<Record<string, string>>({});
  const bad = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const running = useRef<Promise<unknown>>(Promise.resolve());

  const send = ({ name, fields, prefix = "" }: Part) => {
    const body = JSON.stringify(fields);
    if (sent.current[name] === body) return;
    sent.current[name] = body;
    const mark = (to: string) => setTaken((was) => ({ ...was, [name]: to }));
    mark("");
    const call = live.current.checkout.set(fields).then((result) => {
      if (result.ok) mark(body);
      setRefused((was) => {
        const next = Object.fromEntries(Object.entries(was).filter(([, each]) => !each.startsWith(`${name}\n`)));
        if (!result.ok) {
          bad.current++;
          for (const [field, message] of Object.entries(result.fields)) next[field.replace(prefix, "")] = `${name}\n${message}`;
          delete sent.current[name];
        }
        return next;
      });
    });
    running.current = Promise.all([running.current, call]);
  };

  // Shared devices: what one person typed or had saved is not left for the next.
  const basket = useCart().cart?.id ?? null;
  const { left } = checkout.signIn;
  const before = useRef({ who, basket, left });
  useEffect(() => {
    const was = before.current;
    before.current = { who, basket, left };
    if ((was.who && was.who !== who) || was.left !== left) {
      clearTimeout(timer.current);
      live.current.draft = {};
      sent.current = {};
      setTaken({});
      setDraft({});
      setRefused({});
      setManual(false);
    }
    // A new basket holds nothing of what an earlier one was sent.
    else if (was.basket !== basket) {
      sent.current = {};
      setTaken({});
      if (basket) void flush();
    }
  }, [who, basket, left]);

  // Changed elsewhere: the form shows the basket as it is now, not what was typed here before. An
  // address being typed is kept, whole as it stood, and the other one is told with the change.
  const { changed } = useCart();
  const known = useRef(0);
  const last = useRef<{ typing: boolean; shown: Partial<Record<Key, string>> }>({ typing: false, shown: {} });
  const [other, setOther] = useState("");
  useLayoutEffect(() => {
    if (!changed || changed.at === known.current) return;
    known.current = changed.at;
    const moved = changed.what.includes("address");
    const keep = moved && last.current.typing;
    // What the shown fields took from the basket stands with them: half of each would be sent.
    const stood = keep ? last.current.shown : {};
    if (moved) setOther(keep && at ? [at.name, at.line1, at.city, at.postcode].filter(Boolean).join(", ") : "");
    const gone: Key[] = [...(moved && !keep ? ADDRESS : []), ...(changed.what.includes("email") ? (["email"] as const) : [])];
    if (!gone.length && !keep) return;
    const without = <T,>(all: Record<string, T>, names: string[]) => Object.fromEntries(Object.entries(all).filter(([name]) => !names.includes(name)));
    const sections = [...(changed.what.includes("address") ? ["address", "name"] : []), ...(changed.what.includes("email") ? ["email"] : [])];
    live.current.draft = { ...stood, ...without(live.current.draft as Record<string, string>, gone) };
    sent.current = without(sent.current, sections);
    setTaken((was) => without(was, sections));
    setDraft((was) => ({ ...stood, ...without(was as Record<string, string>, gone) }));
    setRefused((was) => without(was, gone));
    if (moved) setManual(keep);
  }, [changed]);

  /** Sends what is complete enough to send. Resolves when the server has answered it all. */
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    for (const part of parts(live.current).ready) send(part);
    await running.current;
  }, []);

  // The server keeps no delivery address for a collection: the page does, and saves it again.
  const held = useRef(false);
  const hold = () => {
    held.current = true;
    const { checkout: now_, value: read } = live.current;
    if (now_.values.shippingAddress) {
      const kept = Object.fromEntries(ADDRESS.map((key) => [key, read(key)] as const).filter(([, text]) => text));
      setDraft((was) => ({ ...kept, ...was }));
    }
    delete sent.current.address;
    delete sent.current.name;
    setTaken(({ address: _, name: __, ...rest }) => rest);
  };
  useEffect(() => {
    if (!posted || !held.current) return;
    held.current = false;
    void flush();
  }, [posted, flush]);

  const change = (key: Key, text: string) => {
    setDraft((was) => ({ ...was, [key]: text }));
    setRefused((was) => {
      if (!(key in was)) return was;
      const { [key]: _, ...rest } = was;
      return rest;
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Puts a whole address in, as a saved one or a looked-up one is. */
  const fill = (address: Partial<Record<Key, string | null | undefined>>) => {
    setDraft((was) => ({ ...was, ...Object.fromEntries(Object.entries(address).map(([key, text]) => [key, text ?? ""])) }));
    setFilled((was) => was + 1);
  };
  // Saved once it is drawn: a timer may run before that and would send what stood there before.
  const [filled, setFilled] = useState(0);
  useEffect(() => {
    if (filled) void flush();
  }, [filled, flush]);

  // The server still holds the last whole address and email: nothing is paid with those once the
  // form shows others, or a field of them emptied.
  const now = parts(live.current);
  const owed = !now.email || !now.address || now.ready.some((part) => taken[part.name] !== JSON.stringify(part.fields));
  const unsaved = !now.address || now.ready.some((part) => part.name === "address" && taken.address !== JSON.stringify(part.fields));
  useLayoutEffect(() => {
    last.current = { typing: unsaved && PLACE.some((key) => draft[key] !== undefined), shown: Object.fromEntries(ADDRESS.map((key) => [key, value(key)])) };
  });
  const { owe } = checkout;
  useEffect(() => {
    owe(owed);
    return () => owe(false);
  }, [owe, owed]);

  return {
    value,
    /** The form shows something the server does not have. */
    owed,
    /** A part of it is empty or no address of mail: it cannot be saved as it stands. */
    lacks: !now.email || !now.address,
    manual,
    setManual,
    change,
    fill,
    flush,
    /** Before turning to collection. */
    hold,
    /** How many saves the server has refused: a press compares it before and after. */
    refusals: () => bad.current,
    /** The address another tab saved while one was typed here, in one line; else empty. */
    other,
    country,
    /** Whether the goods need an address; else none is asked for. */
    posted,
    /** The shop's own country: the address search is offered there. */
    home: countryOf(),
    /** The server's refusal of what was sent, by field. */
    refused: (key: string): string | undefined => refused[key]?.split("\n")[1],
  };
}

export type Draft = ReturnType<typeof useDraft>;
