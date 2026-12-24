/**
 * Revolut in the page (contract section 18): Apple Pay and Google Pay as express buttons, the
 * Revolut Pay button, card fields, and Revolut's own window for a payment that waits.
 *
 * Revolut's script tells us nothing we trust: whatever it reports, the order is read to learn
 * what was paid. Amounts are the server's minor units, passed on as they are.
 */
import type { Authorised, Ending, ExpressHooks, Method, PayAdapter, PayPage, Payment, Setup } from "./adapter.ts";

/** `window.RevolutCheckout`, from Revolut's script: it publishes no types for that. */
type Revolut = any;

let loading: Promise<void> | undefined;

function script(): Revolut {
  const found = (window as any).RevolutCheckout;
  if (!found) throw new Error("Revolut's script is not loaded");
  return found;
}

function load(setup: Setup): Promise<void> {
  if ((window as any).RevolutCheckout) return Promise.resolve();
  loading ??= new Promise((done, failed) => {
    const tag = document.createElement("script");
    tag.src = setup.script ?? "";
    tag.async = true;
    tag.onload = () => done();
    tag.onerror = () => {
      tag.remove();
      loading = undefined;
      failed(new Error("Revolut's script did not load"));
    };
    document.head.append(tag);
  });
  return loading;
}

const LANGUAGES = ["en", "nl", "fr", "de", "cs", "it", "lt", "pl", "pt", "es", "hu", "sk", "ja", "sv", "bg", "ro", "ru", "el", "hr"];

function language(locale: string): string {
  const short = locale.slice(0, 2).toLowerCase();
  return LANGUAGES.includes(short) ? short : "auto";
}

/** The country to quote for before the sheet gives one. */
function likelyCountry(locale: string): string {
  for (const each of [locale, ...navigator.languages]) {
    const found = /[-_]([A-Za-z]{2})\b/.exec(each);
    if (found) return found[1]!.toUpperCase();
  }
  return "GB";
}

const filled = (fields: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(fields).filter((each): each is [string, string] => !!each[1]));

/** A wallet's address (W3C) as the shop's. `name` is the fallback for one without a recipient. */
function shopAddress(given: any, name = ""): Record<string, string> {
  const [first = "", ...rest] = String(given?.recipient || name).trim().split(/\s+/);
  const lines: string[] = given?.addressLine ?? [given?.streetLine1, given?.streetLine2].filter(Boolean);
  return filled({
    first_name: first,
    last_name: rest.join(" ") || first,
    line1: lines[0],
    line2: lines.slice(1).join(", "),
    city: given?.city,
    region: given?.region,
    postcode: given?.postalCode || given?.postcode,
    country: String(given?.country || given?.countryCode || "").toUpperCase(),
  });
}

/** The part of an address a sheet gives before the shopper authorises. */
const partial = (given: any) => {
  const { country = "", region = "", city = "", postcode = "" } = shopAddress(given);
  return filled({ country, region, city, postcode });
};

/** The shop's address as Revolut's. */
function theirAddress(ours: Record<string, string> | undefined) {
  if (!ours?.country || !ours.postcode) return undefined;
  return filled({ countryCode: ours.country, postcode: ours.postcode, region: ours.region, city: ours.city, streetLine1: ours.line1, streetLine2: ours.line2 });
}

const person = (page: PayPage) => ({
  ...(page.email ? { email: page.email } : {}),
  ...(page.name ? { name: page.name } : {}),
  ...(theirAddress(page.billing) ? { billingAddress: theirAddress(page.billing) } : {}),
});

/** The delivery choices of a quote, the chosen one first: the sheet starts on the first. */
function options(quote: any) {
  const priced = (quote.shipping_options ?? []).filter((each: any) => each.amount);
  priced.sort((a: any, b: any) => Number(b.code === quote.shipping_option) - Number(a.code === quote.shipping_option));
  return priced.map((each: any) => ({ id: each.code, label: each.name, amount: each.amount.amount }));
}

const usable = (quote: any) => quote?.status === "ok" && quote.due && quote.totals?.total;

async function express(box: HTMLElement, methods: Method[], page: PayPage, hooks: ExpressHooks) {
  const drawn: string[] = [];
  const made: Revolut[] = [];
  const remove = () => {
    for (const each of made.splice(0)) each.destroy();
    box.replaceChildren();
  };
  const wallets = methods.filter((each) => each.code === "apple_pay" || each.code === "google_pay");
  if (!wallets.length) return { drawn, remove };

  const country = likelyCountry(page.locale);
  // The sheet's total is only ever `due` of the last quote.
  let quote = await hooks.quote({ country });
  if (!usable(quote)) return { drawn, remove };
  const payments = await script().payments({ publicToken: page.setup.public_key, locale: language(page.locale) });

  for (const wallet of wallets) {
    const theirs = wallet.code === "apple_pay" ? "applePay" : "googlePay";
    let address: Record<string, string> = { country };
    let authorised: Omit<Authorised, "shipping_option" | "expected_total" | "expected_due"> | undefined;
    let reply: any;
    let open = false;

    const opened = () => {
      if (!open) hooks.opened();
      open = true;
    };
    const ended = (ending: Ending) => {
      const answered = reply;
      open = false;
      reply = undefined;
      authorised = undefined;
      hooks.ended(ending, answered);
    };
    const again = async (next: Record<string, string>) => {
      opened();
      try {
        const got = await hooks.quote(next);
        if (usable(got)) {
          quote = got;
          return { status: "success", shippingOptions: options(got), total: { amount: got.due.amount } };
        }
      } catch {
        // Refused in the sheet, which keeps the last total.
      }
      return { status: "fail", total: { amount: quote.due.amount } };
    };

    const target = document.createElement("div");
    target.style.flex = "1";
    const button = payments.paymentRequest(target, {
      amount: quote.due.amount,
      currency: quote.currency,
      preferredPaymentMethod: theirs,
      requestShipping: true,
      shippingOptions: options(quote),
      buttonStyle: { height: "48px", action: "buy" },
      onShippingAddressChange: (given: any) => {
        address = partial(given);
        return again(address);
      },
      onShippingOptionChange: (option: { id: string }) => again({ ...address, shipping_option: option.id }),
      // Before any order: the wallet hands over who and where.
      validate: (given: any) => {
        opened();
        const shipping = shopAddress(given.shippingAddress);
        const billing = given.billingAddress && shopAddress(given.billingAddress, given.shippingAddress?.recipient);
        if (!given.email || !shipping.country) throw new Error("The wallet gave no email or address");
        authorised = {
          payment_method: wallet.code,
          email: given.email,
          shipping_address: shipping,
          ...(billing?.line1 ? { billing_address: billing } : {}),
          ...(given.shippingAddress?.phone ? { phone: given.shippingAddress.phone } : {}),
          return_url: page.returnUrl,
        };
      },
      createOrder: async () => {
        if (!authorised) throw new Error("Nothing was authorised");
        reply = await hooks.authorise({
          ...authorised,
          shipping_option: quote.shipping_option,
          expected_total: quote.totals.total.amount,
          expected_due: quote.due.amount,
        });
        const token = reply?.payment?.action?.token;
        if (!token) throw new Error("The order waits for no payment");
        return { publicId: token };
      },
      onSuccess: () => ended("approved"),
      // An order with no token to pay is read, never reopened.
      onError: () => ended(reply && !reply.payment?.action?.token ? "waiting" : "declined"),
      onCancel: () => ended("closed"),
    });
    made.push(button);
    if (await button.canMakePayment().catch(() => null)) {
      box.append(target);
      await button.render();
      drawn.push(wallet.code);
    } else {
      made.pop();
      button.destroy();
    }
  }
  if (drawn.length) {
    box.style.display = "flex";
    box.style.gap = "8px";
  }
  return { drawn, remove };
}

async function button(box: HTMLElement, _method: Method, page: PayPage, order: () => Promise<Payment>, ended: (ending: Ending) => void) {
  // Revolut wants the amount before its button exists, and `shown` is text for the shopper.
  const due = page.due;
  if (!due) throw new Error("Revolut Pay needs the amount due");
  const { revolutPay } = await script().payments({ publicToken: page.setup.public_key, locale: language(page.locale) });
  const back = { success: page.returnUrl, failure: page.returnUrl, cancel: page.returnUrl };
  revolutPay.on("payment", (event: { type: string }) => {
    ended(event.type === "success" ? "approved" : event.type === "cancel" ? "closed" : "declined");
  });
  revolutPay.mount(box, {
    currency: due.currency,
    totalAmount: due.amount,
    // Phones may leave the page: coming back to the order's page proves nothing.
    mobileRedirectUrls: back,
    createOrder: async () => {
      const token = (await order()).action?.token;
      if (!token) throw new Error("The order waits for no payment");
      return { publicId: token };
    },
  });
  return { remove: () => revolutPay.destroy() };
}

/** Revolut's object for one order, known by its token. */
function orderOf(payment: Payment): Promise<Revolut> {
  const action = payment.action;
  if (!action?.token) return Promise.reject(new Error("The payment waits for no card"));
  return script()(action.token, action.mode === "live" ? "prod" : "sandbox");
}

async function confirm(payment: Payment, page: PayPage): Promise<Ending> {
  const instance = await orderOf(payment);
  return new Promise((done) => {
    instance.payWithPopup({
      locale: language(page.locale),
      ...person(page),
      onSuccess: () => done("approved"),
      onError: () => done("declined"),
      onCancel: () => done("closed"),
    });
  });
}

export const adapter: PayAdapter = { load, express, button, confirm };

/**
 * One press to pay, with Revolut's embedded checkout: the only card form of theirs that needs no
 * order before it is drawn. It has its own "Pay"; the press calls `createOrder`, which asks.
 */
let widget: { destroy(): void } | undefined;
const asks: Record<number, { done(order: { publicId: string }): void; failed(): void }> = {};
let asked = 0;
export function inline(data: any, tell: (told: any) => void, box: HTMLElement): void {
  const fail = () => tell({ is: "failed" });
  if (data.do === "load") return void load(data).then(() => tell({ is: "ready" }), fail);
  if (data.do === "answer") {
    const ask = asks[data.ask];
    delete asks[data.ask];
    return data.token ? ask?.done({ publicId: data.token }) : ask?.failed();
  }
  if (data.do === "remove") return widget?.destroy();
  if (data.do !== "card") return;
  const ended = (status: string) => () => tell({ is: "ended", status });
  const back = location.href;
  script()
    .embeddedCheckout({
      publicToken: data.public_key,
      mode: data.mode,
      locale: data.locale,
      target: box,
      ...(data.email ? { email: data.email } : {}),
      ...(data.billing ? { billingAddress: data.billing } : {}),
      revolutPayOptions: { mobileRedirectUrls: { success: back, failure: back, cancel: back } },
      createOrder: () =>
        new Promise((done, failed) => {
          asks[++asked] = { done, failed };
          tell({ is: "authorise", ask: asked });
        }),
      onSuccess: ended("approved"),
      onError: ended("declined"),
      onCancel: () => tell({ is: "ended", closed: true }),
    })
    .then((made: { destroy(): void }) => {
      widget = made;
      tell({ is: "ready", own: true });
    }, fail);
}
