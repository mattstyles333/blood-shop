#!/usr/bin/env node
// Writes packages/engine/src/money/display_data.blood (how each language writes an amount) and
// display_tests.blood from CLDR, through the Intl of Node 22. Minor digits are the engine's own
// table, read from currency.blood.
//   node tools/money.mjs
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../packages/engine/src/money/", import.meta.url);
const LOCALES = ["en", "en-IE", "fr", "de", "de-AT", "de-CH", "nl", "es", "it", "pt", "pt-PT", "fr-CH", "it-CH", "es-MX", "pl", "sv", "da", "nb", "fi", "ja"];
const table = readFileSync(new URL("currency.blood", root), "utf8").split("pub fn currency_decimals")[1].split("\n}\n")[0];
const DIGITS = new Map();
for (const [, codes, n] of table.matchAll(/^\s*((?:"[A-Z]{3}"(?: \| )?)+) => (\d),$/gm))
  for (const c of codes.match(/[A-Z]{3}/g)) DIGITS.set(c, Number(n));
if (DIGITS.get("JPY") !== 0 || DIGITS.get("KWD") !== 3) throw new Error("minor digits not found in currency.blood");
const digits = (c) => DIGITS.get(c) ?? 2;
const CODES = Intl.supportedValuesOf("currency");

const format = (locale, currency) =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits(currency), maximumFractionDigits: digits(currency) });
const parts = (locale, currency, value) => format(locale, currency).formatToParts(value);
const part = (p, type) => p.find((x) => x.type === type)?.value;
const NUMBER = new Set(["integer", "group", "decimal", "fraction"]);
/** The text before and after the number, `¤` standing for the symbol. */
function around(p) {
  const text = p.map((x) => (x.type === "currency" ? "¤" : NUMBER.has(x.type) ? "#" : x.value)).join("");
  return [text.slice(0, text.indexOf("#")), text.slice(text.lastIndexOf("#") + 1)];
}
/** Whether CLDR's currency spacing applies: the symbol's edge next to the number is no symbol. */
function letters(locale, currency) {
  const p = parts(locale, currency, 1);
  const symbol = part(p, "currency");
  const before = p.findIndex((x) => x.type === "currency") < p.findIndex((x) => x.type === "integer");
  const edge = [...symbol].at(before ? -1 : 0);
  return !/[\p{S}\p{Z}]/u.test(edge);
}

const lit = (s) => JSON.stringify(s).slice(1, -1).replaceAll("$", "$$$$");
const data = LOCALES.map((locale) => {
  const many = parts(locale, "EUR", 1234567.5);
  const symbols = new Map();
  for (const c of CODES) {
    const text = part(parts(locale, c, 1), "currency");
    if (text !== c || !letters(locale, c)) symbols.set(c, [text, letters(locale, c)]);
  }
  // One template per sign and per kind of symbol, each from a currency of that kind.
  const template = (kind, value) => {
    const c = ["EUR", "GBP", "USD", "CHF", "JPY"].find((x) => letters(locale, x) === kind);
    return c ? around(parts(locale, c, value)) : null;
  };
  return {
    locale,
    group: part(many, "group"),
    decimal: part(many, "decimal"),
    smallestGrouped: part(parts(locale, "EUR", 1234), "group") ? 1000 : 10000,
    symbols,
    shapes: [true, false].map((kind) => [template(kind, 1), template(kind, -1)]),
  };
});

const key = (l) => l.replace("-", "_").toLowerCase();
const fill = ([pre, post]) => `"${lit(pre).replaceAll("¤", "${s}")}\${n}${lit(post).replaceAll("¤", "${s}")}"`;
let out = `/// How each language writes money, from CLDR ${process.versions.cldr}. Written by tools/money.mjs: do not edit.
namespace engine
`;
out += `
/// The separators of a language: between groups of three digits, before the minor units, and the
/// smallest whole number that is grouped at all.
priv struct NumberMarks { pub group: str, pub decimal: str, pub grouped_from: u64 }

priv fn number_marks(language: str) -> NumberMarks {
    match language {
`;
for (const d of data.slice(1))
  out += `        "${key(d.locale)}" => NumberMarks { group: "${lit(d.group)}", decimal: "${lit(d.decimal)}", grouped_from: ${d.smallestGrouped} },\n`;
out += `        _ => NumberMarks { group: "${lit(data[0].group)}", decimal: "${lit(data[0].decimal)}", grouped_from: ${data[0].smallestGrouped} },
    }
}

/// A currency's symbol, and whether it is set off from a number it touches.
priv struct CurrencySymbol { pub text: str, pub spaced: bool }

priv fn sym(text: str, spaced: bool) -> CurrencySymbol { CurrencySymbol { text: text.clone(), spaced } }
`;
for (const d of data) {
  out += `\npriv fn symbol_${key(d.locale)}(currency: str) -> CurrencySymbol {\n    match currency {\n`;
  for (const [c, [text, spaced]] of d.symbols) out += `        "${c}" => sym("${lit(text)}", ${spaced}),\n`;
  out += `        _ => sym(currency, true),\n    }\n}\n`;
}
out += `\npriv fn currency_symbol(language: str, currency: str) -> CurrencySymbol {\n    match language {\n`;
for (const d of data.slice(1)) out += `        "${key(d.locale)}" => symbol_${key(d.locale)}(currency),\n`;
out += `        _ => symbol_en(currency),\n    }\n}\n`;

const arm = (d) => {
  const [a, b] = d.shapes.map((x) => (x[0] ? x : null));
  const one = (shape) => `if negative { ${fill(shape[1])} } else { ${fill(shape[0])} }`;
  if (!a || !b || JSON.stringify(a) === JSON.stringify(b)) return one(a ?? b);
  return `if symbol.spaced { ${one(a)} } else { ${one(b)} }`;
};
out += `
/// The number \`n\` with its symbol and sign where the language puts them.
priv fn placed(language: str, symbol: CurrencySymbol, negative: bool, n: str) -> str {
    let s: str = symbol.text.clone()
    match language {
`;
for (const d of data.slice(1)) out += `        "${key(d.locale)}" => ${arm(d)},\n`;
out += `        _ => ${arm(data[0])},\n    }\n}\n`;
writeFileSync(new URL("display_data.blood", root), out);

const SAMPLE = ["GBP", "EUR", "USD", "CHF", "JPY", "SEK", "NOK", "DKK", "PLN", "AUD", "CAD", "BRL", "BHD", "ISK", "HUF", "CNY"];
const VALUES = [0, 5, -5, 123450, -100000, 123456789];
/** `minor` units as the exact decimal string Intl takes. */
function decimal(minor, n) {
  const size = (minor < 0n ? -minor : minor).toString().padStart(n + 1, "0");
  const whole = size.slice(0, size.length - n);
  return `${minor < 0n ? "-" : ""}${whole}${n ? "." + size.slice(-n) : ""}`;
}
const expect = (locale, c, minor) =>
  `    assert money_display(${minor}i64, "${c}", "${locale}") == "${lit(format(locale, c).format(decimal(BigInt(minor), digits(c))))}"\n`;
let tests = `/// Amounts per language against Intl (CLDR ${process.versions.cldr}). Written by tools/money.mjs: do not edit.
namespace engine
`;
for (const locale of LOCALES) {
  tests += `\ntest "amounts in ${locale}" {\n`;
  SAMPLE.forEach((c, i) => {
    tests += expect(locale, c, VALUES[i % VALUES.length]);
    tests += expect(locale, c, VALUES[(i + 3) % VALUES.length]);
  });
  for (const v of [99999, 100000, 1000000, -1234567]) tests += expect(locale, "EUR", v);
  tests += `}\n`;
}
tests += `
test "the smallest and the largest amount" {
${expect("en", "GBP", "-9223372036854775808")}${expect("de", "EUR", "9223372036854775807")}}

test "a tag of a language and a country" {
    assert money_display(199999i64, "EUR", "de-DE") == money_display(199999i64, "EUR", "de")
    assert money_display(199999i64, "EUR", "de_at") == money_display(199999i64, "EUR", "de-AT")
    assert money_display(199999i64, "USD", "en-GB") == money_display(199999i64, "USD", "en")
    assert money_display(199999i64, "EUR", "pt_pt") == money_display(199999i64, "EUR", "pt-PT")
    assert money_display(199999i64, "NOK", "no") == money_display(199999i64, "NOK", "nb")
}

test "an unknown or malformed language reads as English, an unknown currency as its code" {
    for tag in ["", "x", "zz-AT", "é", "dé-AT", "de-é"] {
        assert money_display(199999i64, "EUR", "zz") == money_display(199999i64, "EUR", "en")
        let _ = money_display(199999i64, "EUR", tag)
    }
    assert money_display(1999i64, "", "en") != ""
${expect("en", "XTS", 1999)}}
`;
writeFileSync(new URL("display_tests.blood", root), tests);
