/**
 * The payment adapters, `<api>/pay-<provider>.js`, and the messages they take
 * (`docs/payment-adapters.md`). The server's own pages build the same messages in
 * `packages/cart/wallet`.
 */
import type { Address, AddressInput, Cart, ExpressQuote, Order, PaymentAction, PaymentSetup, ShippingOption } from "../../../../sdk/src/generated/types.ts";

import { splitName } from "./name.ts";

export type Run = (data: any, tell: (told: any) => void, box: HTMLElement) => void;

/** A provider's script that has not come by now is given up. */
const LOAD_MS = 5000;

export const adapterOf = async (api: string, provider: string): Promise<Run> =>
  (await import(/* @vite-ignore */ /* webpackIgnore: true */ `${api.replace(/\/+$/, "")}/pay-${encodeURIComponent(provider)}.js`)).inline;

/** Sends `data` and waits for its `ready`; whatever comes after it goes to `then`. */
export const ready = (run: Run, data: unknown, box: HTMLElement, then: (told: any) => void = () => {}) =>
  new Promise<any>((done, failed) => {
    const timer = setTimeout(() => failed(new Error("timeout")), LOAD_MS);
    let is = false;
    run(data, (told) => {
      if (is) return then(told);
      if (told.is === "opened") return;
      clearTimeout(timer);
      if (told.is !== "ready") return failed(new Error(told.message ?? "failed"));
      is = true;
      done(told);
    }, box);
  });

/** Minor units as Stripe takes them; null: it cannot be charged exactly, and nothing is rounded. */
function stripeUnits(minor: number, currency: string): number | null {
  if (currency === "ISK" || currency === "UGX") return minor * 100;
  if (currency === "MGA") return minor % 100 ? null : minor / 100;
  if (["BHD", "JOD", "KWD", "OMR", "TND"].includes(currency)) return minor % 10 ? null : minor;
  return ["IQD", "LYD", "UYI", "CLF", "UYW"].includes(currency) ? null : minor;
}

const language = (locale: string, known: string) => {
  const short = locale.split(/[-_]/)[0] ?? "";
  return known.split(" ").includes(short) ? short : "auto";
};
const stripeLocale = (locale: string) => language(locale, "ar bg cs da de el en es et fi fr he hr hu id it ja ko lt lv ms mt nb nl pl pt ro ru sk sl sv th tr vi zh");
const revolutLocale = (locale: string) => language(locale, "en nl fr de cs it lt pl pt es hu sk ja sv bg ro ru el hr");

export const loadMessage = (setup: PaymentSetup, locale: string, box: string) => ({
  do: "load",
  box,
  script: setup.script ?? "",
  public_key: setup.public_key ?? "",
  options: { locale: stripeLocale(locale) },
});

/** Fields drawn before the intent exists must name the capture it will have. */
const stripeLater = (setup: PaymentSetup) => (setup.capture === "later" ? { captureMethod: "manual" } : {});

/** Card fields before any order exists. Null: they cannot be drawn, so the provider's page pays. */
export function cardMessage(setup: PaymentSetup, locale: string, cart: Pick<Cart, "totals" | "email" | "billing_address" | "shipping_address">): object | null {
  const due = cart.totals.due ?? cart.totals.total;
  const base = { do: "card", box: "card" };
  if (setup.provider === "test") return base;
  if (setup.provider === "stripe") {
    const amount = due && stripeUnits(due.amount, due.currency);
    return amount ? { ...base, elements: { mode: "payment", amount, currency: due!.currency.toLowerCase(), paymentMethodTypes: ["card"], ...stripeLater(setup) }, element: {} } : null;
  }
  if (setup.provider === "revolut") {
    const at: Address | null = cart.billing_address ?? cart.shipping_address;
    return {
      ...base,
      public_key: setup.public_key ?? "",
      mode: setup.mode === "live" ? "prod" : "sandbox",
      locale: revolutLocale(locale),
      email: cart.email ?? "",
      ...(at?.postcode && { billing: { countryCode: at.country, postcode: at.postcode, city: at.city, streetLine1: at.line1 } }),
    };
  }
  return null;
}

/** A card field under the page's own Pay button: it is drawn for one order of the provider. */
export const hasField = (setup: PaymentSetup | undefined) => setup?.card_form === "field";

/** `billed`: a billing postcode goes with `submit`, so the field need not ask for one. */
export const fieldMessage = (setup: PaymentSetup, locale: string, token: string, billed = false) => ({
  billed,
  do: "card",
  box: "card",
  form: "field",
  token,
  public_key: setup.public_key ?? "",
  mode: setup.mode === "live" ? "prod" : "sandbox",
  locale: revolutLocale(locale),
});

/** Revolut Pay's own button, for the page that offers it beside the card field. */
export const payButtonMessage = (setup: PaymentSetup, locale: string, due: { amount: number; currency: string }) => ({
  do: "pay_button",
  box: "card",
  public_key: setup.public_key ?? "",
  mode: setup.mode === "live" ? "prod" : "sandbox",
  locale: revolutLocale(locale),
  amount: due.amount,
  currency: due.currency,
});

/** Submits the field, only once the order answers `submit`. */
export function submitMessage(provider: string, token: string, outcome: string, order: Pick<Order, "email" | "billing_address" | "shipping_address">): object {
  if (provider === "test") return { do: "submit", box: "card", confirm: { payment: token, outcome } };
  const at: Address | null = order.billing_address ?? order.shipping_address;
  return {
    do: "submit",
    box: "card",
    confirm: {
      token,
      email: order.email ?? "",
      ...(at && { name: `${at.first_name} ${at.last_name}`.trim() }),
      // Without a postcode the field asks for one itself: nothing empty is sent over it.
      ...(at?.postcode && { billing: { countryCode: at.country, postcode: at.postcode, city: at.city, streetLine1: at.line1 } }),
    },
  };
}

/** What the card box is sent once the order and its payment exist. */
export function payMessage(action: PaymentAction, payment: string, returnUrl: string, outcome: string, ask: number): object | null {
  const token = action.token;
  if (!token) return null;
  if (action.provider === "stripe") return { do: "submit", box: "card", confirm: { clientSecret: token, confirmParams: { return_url: returnUrl } } };
  if (action.provider === "revolut") return { do: "answer", box: "card", ask, token };
  if (action.provider === "test") return { do: "submit", box: "card", confirm: { payment, outcome } };
  return null;
}

export type Ending = "approved" | "declined" | "closed" | "invalid" | "waiting";

export function endingOf(provider: string, told: any): Ending {
  if (told.closed !== undefined) return "closed";
  const status: string = told.status ?? "";
  if (provider !== "stripe") {
    if (status === "approved" || status === "other_amount") return "approved";
    return status === "declined" || status === "closed" || status === "invalid" ? status : "waiting";
  }
  if (status === "succeeded" || status === "requires_capture") return "approved";
  if (status === "processing") return "waiting";
  if (status === "canceled" || status === "requires_action") return "closed";
  const kind: string = told.error?.type ?? "";
  if (kind === "validation_error") return "invalid";
  if (kind === "card_error") return "declined";
  return kind && !status ? "closed" : "waiting";
}

const delivery = (quote: ExpressQuote): ShippingOption[] =>
  quote.shipping_options.filter((each) => each.amount).sort((a, b) => Number(b.code === quote.shipping_option) - Number(a.code === quote.shipping_option));

const usable = (quote: ExpressQuote) => quote.status === "ok" && !!quote.due && quote.due.amount > 0;

const revolutOptions = (quote: ExpressQuote) => delivery(quote).map((each) => ({ id: each.code, label: each.name, amount: each.amount!.amount }));

function stripeRates(quote: ExpressQuote) {
  const rates = delivery(quote).map((each) => ({ id: each.code, displayName: each.name, amount: stripeUnits(each.amount!.amount, each.amount!.currency) }));
  return rates.some((each) => each.amount === null) ? null : rates;
}

/** The page says which colour a provider's wallet button is to be, to stand out on its ground. */
export const walletButton = { colour: (): "black" | "white" => "black" };

/** The wallet buttons for a quote; null: draw none. */
export function expressMessage(setup: PaymentSetup, locale: string, box: string, quote: ExpressQuote): object | null {
  const methods = quote.payment_methods.filter((each) => each.express && each.provider === setup.provider);
  if (!methods.length || !usable(quote)) return null;
  const due = quote.due!;
  const has = (code: string) => methods.some((each) => each.code === code);
  if (setup.provider === "test") return { do: "express", box, wallets: methods.map((each) => ({ code: each.code, label: each.label })) };
  if (setup.provider === "revolut") {
    const wallets = ["apple_pay", "google_pay"].filter(has);
    return wallets.length ? { do: "express", box, wallets, locale: revolutLocale(locale), amount: due.amount, currency: quote.currency, options: revolutOptions(quote) } : null;
  }
  if (setup.provider !== "stripe") return null;
  const amount = stripeUnits(due.amount, due.currency);
  const rates = stripeRates(quote);
  if (amount === null || !rates) return null;
  const shown = (code: string) => (has(code) ? "auto" : "never");
  const sheet = { emailRequired: true, billingAddressRequired: true, ...(rates.length && { phoneNumberRequired: true, shippingAddressRequired: true, shippingRates: rates }) };
  return {
    do: "express",
    box,
    elements: { mode: "payment", amount, currency: quote.currency.toLowerCase(), paymentMethodTypes: ["card", "link"], ...stripeLater(setup) },
    element: {
      buttonHeight: 48,
      buttonTheme: { applePay: walletButton.colour(), googlePay: walletButton.colour() },
      paymentMethods: { applePay: shown("apple_pay"), googlePay: shown("google_pay"), link: shown("link"), amazonPay: "never", paypal: "never", klarna: "never" },
    },
    sheet,
  };
}

/** The `answer` to a `quote`. A null quote: refused, and the sheet keeps the last total. */
export function quoted(provider: string, box: string, ask: number, quote: ExpressQuote | null): object {
  const head = { do: "answer", box, ask };
  if (!quote) return head;
  if (provider === "test") return { ...head, reply: quote };
  if (!usable(quote)) return head;
  if (provider === "revolut") return { ...head, update: { status: "success", shippingOptions: revolutOptions(quote), total: { amount: quote.due!.amount } } };
  const amount = stripeUnits(quote.due!.amount, quote.due!.currency);
  const rates = stripeRates(quote);
  if (amount === null || !rates) return head;
  return { ...head, update: { amount }, reply: rates.length ? { shippingRates: rates } : {} };
}

/** The `answer` to an `authorise`. `token` "": the order waits for nothing more; null: refused. */
export function confirmMessage(provider: string, box: string, ask: number, payment: string, token: string | null, returnUrl: string): object {
  const head = { do: "answer", box, ask };
  if (provider === "stripe") return token ? { ...head, confirm: { clientSecret: token, confirmParams: { return_url: returnUrl } } } : { ...head, reply: { reason: "fail" } };
  if (token === null) return { ...head, failed: true };
  if (provider === "revolut") return { ...head, token };
  return token ? { ...head, confirm: { payment } } : { ...head, placed: true };
}

/** An address as a sheet gives it (Stripe's names, which every adapter uses). */
export function addressOf(holder: any, fallbackName = ""): AddressInput | null {
  if (!holder?.address?.country) return null;
  const named = splitName(String(holder.name || fallbackName));
  const lines: string[] = (holder.lines ?? [holder.address.line1, holder.address.line2]).filter(Boolean);
  return {
    first_name: named.first_name,
    // A sheet has no field to send the shopper back to: one word is both.
    last_name: named.last_name || named.first_name,
    line1: lines[0] ?? "",
    ...(lines[1] && { line2: lines.slice(1).join(", ") }),
    city: holder.address.city ?? "",
    ...(holder.address.state && { region: holder.address.state }),
    ...(holder.address.postal_code && { postcode: holder.address.postal_code }),
    country: holder.address.country,
    ...(holder.phone && { phone: holder.phone }),
  } as AddressInput;
}
