/**
 * Every sentence comes from the shop server (`GET /v1/checkout_words`, from `packages/cart/words`)
 * in the shopper's language. A page can hand in its own for any key.
 */
import { createContext, useContext } from "react";

export type Words = Record<string, string>;

export interface Said {
  /** The words of `key` with each `{name}` filled; empty while the words are on their way. */
  (key: string, values?: Record<string, string | number>): string;
  /** The language the words are in, for dates. */
  locale: string;
  /** The shop's words are here; until then a page shows its skeleton, never an empty label. */
  ready: boolean;
}

export const WordsContext = createContext<Said>(Object.assign(() => "", { locale: "en-GB", ready: true }));
export const useWords = () => useContext(WordsContext);

export const saying = (words: Words, locale: string, ready = true): Said =>
  Object.assign((key: string, values: Record<string, string | number> = {}) => (words[key] ?? "").replace(/\{(\w+)\}/g, (hole, name: string) => String(values[name] ?? hole)), { locale, ready });

export interface WordsReply {
  locale: string;
  words: Words;
}

/** Reads the words once; a page drawn on a server may read them there and hand them in. */
export async function readWords(url: string, publishableKey: string, locale: string, signal?: AbortSignal): Promise<WordsReply> {
  const reply = await fetch(`${url.replace(/\/+$/, "")}/v1/checkout_words${locale ? `?locale=${encodeURIComponent(locale)}` : ""}`, {
    headers: { Authorization: `Bearer ${publishableKey}`, ...(locale && { "Accept-Language": locale }) },
    ...(signal && { signal }),
  });
  if (!reply.ok) throw new Error(`checkout_words ${reply.status}`);
  const body = (await reply.json()) as { locale: string; texts: { code: string; text: string }[] };
  return { locale: body.locale, words: Object.fromEntries(body.texts.map((each) => [each.code, each.text])) };
}

/** A day of the server's (`2026-01-06`) or a range of two, in words: "29 to 30 December". */
export function days(say: Said, from: string, to: string = from): string {
  const day = (text: string) => new Date(`${text.slice(0, 10)}T12:00:00Z`);
  const format = new Intl.DateTimeFormat(say.locale, { day: "numeric", month: "long", timeZone: "UTC" });
  if (from.slice(0, 10) === to.slice(0, 10)) return format.format(day(from));
  let a = format.format(day(from));
  // Within one month it is named once.
  if (from.slice(0, 7) === to.slice(0, 7)) {
    a = new Intl.DateTimeFormat(say.locale, { day: "numeric", timeZone: "UTC" }).format(day(from));
    if (say.locale.startsWith("de") && !a.endsWith(".")) a += ".";
  }
  return say("ck.days", { a, b: format.format(day(to)) }) || format.formatRange(day(from), day(to));
}
