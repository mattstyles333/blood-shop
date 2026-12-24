/**
 * What is typed, kept by the page until the server has it: saved a moment after the last key and
 * on leaving a field, never cleared by a reply.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart, useCheckout, useStore } from "../../react/index.ts";
import type { AddressFields, CheckoutFields, Country } from "../../core/types.ts";

export type Key = "email" | "name" | "company" | "line1" | "line2" | "city" | "region" | "postcode" | "country" | "phone" | "poNumber" | "note";
const ADDRESS: Key[] = ["name", "company", "line1", "line2", "city", "region", "postcode", "country", "phone"];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function useDraft() {
  const checkout = useCheckout();
  const store = useStore();
  const [draft, setDraft] = useState<Partial<Record<Key, string>>>({});
  const [refused, setRefused] = useState<Record<string, string>>({});
  // The address is being typed over what is known: the name is then asked with it.
  const [manual, setManual] = useState(false);
  const { values, countries } = checkout;
  const at = values.shippingAddress;

  // The country of the market's own language where it sends there (en-GB: GB), else its first.
  const market = store?.markets.find((each) => each.is_default) ?? store?.markets[0];
  const home = market?.locale.split("-")[1];
  const marketCountry = home && market.countries.includes(home) ? home : market?.countries[0];
  const value = (key: Key): string => {
    if (draft[key] !== undefined) return draft[key]!;
    if (key === "email") return values.email;
    if (key === "name") return at?.name || values.name;
    if (key === "poNumber") return values.poNumber;
    if (key === "note") return values.note;
    if (key === "country") return at?.country ?? marketCountry ?? countries[0]?.code ?? "";
    return (at as Partial<Record<Key, string | null>> | null)?.[key] ?? (key === "phone" ? values.phone : "") ?? "";
  };
  const country: Country | null = countries.find((each) => each.code === value("country")) ?? countries[0] ?? null;

  // The newest of everything, for a save that runs after a timer.
  const live = useRef({ draft, value, country, checkout });
  live.current = { draft, value, country, checkout };
  const sent = useRef<Record<string, string>>({});
  const bad = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const running = useRef<Promise<unknown>>(Promise.resolve());

  const send = (name: string, fields: CheckoutFields, prefix = "") => {
    const body = JSON.stringify(fields);
    if (sent.current[name] === body) return;
    sent.current[name] = body;
    const call = live.current.checkout.set(fields).then((result) => {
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
  const who = checkout.signIn.customer?.id ?? null;
  const basket = useCart().cart?.id ?? null;
  const before = useRef({ who, basket });
  useEffect(() => {
    const was = before.current;
    before.current = { who, basket };
    if (was.who && was.who !== who) {
      clearTimeout(timer.current);
      live.current.draft = {};
      sent.current = {};
      setDraft({});
      setRefused({});
      setManual(false);
    }
    // A new basket holds nothing of what an earlier one was sent.
    else if (was.basket !== basket) sent.current = {};
  }, [who, basket]);

  /** Sends what is complete enough to send. Resolves when the server has answered it all. */
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const { draft: typed, value: read, country: land } = live.current;
    const email = typed.email?.trim();
    if (email && EMAIL.test(email)) send("email", { email });
    if (ADDRESS.some((key) => typed[key] !== undefined) && land) {
      const address: Record<string, string> = { country: land.code, name: read("name").trim() };
      for (const field of land.fields) {
        if (field.name === "first_name" || field.name === "last_name") continue;
        const text = read(field.name as Key).trim();
        if (text) address[field.name] = text;
      }
      const whole = !!address.name && land.fields.every((field) => !field.required || field.name === "first_name" || field.name === "last_name" || !!address[field.name]);
      if (whole) send("address", { name: address.name!, shippingAddress: address as AddressFields }, "shipping_address.");
      else if (typed.name !== undefined && address.name) send("name", { name: address.name });
    }
    if (typed.poNumber !== undefined) send("po", { poNumber: typed.poNumber });
    if (typed.note !== undefined) send("note", { note: typed.note });
    await running.current;
  }, []);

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

  return {
    value,
    manual,
    setManual,
    change,
    fill,
    flush,
    /** How many saves the server has refused: a press compares it before and after. */
    refusals: () => bad.current,
    country,
    /** The shop's own country: the address search is offered there. */
    home: marketCountry,
    /** The server's refusal of what was sent, by field. */
    refused: (key: string): string | undefined => refused[key]?.split("\n")[1],
  };
}

export type Draft = ReturnType<typeof useDraft>;
