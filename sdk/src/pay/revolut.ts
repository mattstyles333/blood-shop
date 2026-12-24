/**
 * Revolut in the page, as messages: one function `(data, tell, box)` that copies fields between
 * the app and Revolut's script. What to send and what an answer means are `packages/cart/wallet`.
 *
 * Revolut's script tells us nothing we trust: whatever it reports, the order is read to learn
 * what was paid. Amounts are the server's minor units, passed on as they are.
 */

/** `window.RevolutCheckout`, from Revolut's script: it publishes no types for that. */
const script = (): any => (window as any).RevolutCheckout;

let loading: Promise<void> | undefined;
/** The publishable key of `load`. */
let key = "";

function load(src: string): Promise<void> {
  if (script()) return Promise.resolve();
  loading ??= new Promise((done, failed) => {
    const tag = document.createElement("script");
    tag.src = src;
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

const asks: Record<number, (answer: any) => void> = {};
let asked = 0;
type Say = (is: string, more?: object) => void;
/** Asks the app something; the `answer` with the same number settles it. */
const ask = (say: Say, is: string, more: object) =>
  new Promise<any>((answer) => {
    asks[++asked] = answer;
    say(is, { ask: asked, ...more });
  });
/** The token of the order the app made, for Revolut's `createOrder`. */
const order = async (say: Say, is: string, more: object) => {
  const { token } = await ask(say, is, more);
  if (!token) throw new Error("The order waits for no payment");
  return { publicId: token };
};

/** A wallet's address (W3C) under the names the app reads. */
const address = (given: any) => ({
  name: given?.recipient,
  lines: given?.addressLine ?? [given?.streetLine1, given?.streetLine2],
  address: { city: given?.city, state: given?.region, postal_code: given?.postalCode || given?.postcode, country: given?.country || given?.countryCode },
});

const drawn: Record<string, { destroy(): void }[]> = {};

async function express(data: any, say: Say, box: HTMLElement) {
  const payments = await script().payments({ publicToken: key, locale: data.locale });
  const made: { destroy(): void }[] = (drawn[data.box] = []);
  for (const wallet of data.wallets) {
    let where = {};
    let amount = data.amount;
    const quote = async (rate?: string) => {
      say("opened");
      const { update } = await ask(say, "quote", { ...where, rate });
      if (!update) return { status: "fail", total: { amount } };
      amount = update.total.amount;
      return update;
    };
    const target = document.createElement("div");
    target.style.flex = "1";
    let rate: string | undefined;
    const button = payments.paymentRequest(target, {
      amount: data.amount,
      currency: data.currency,
      preferredPaymentMethod: wallet === "apple_pay" ? "applePay" : "googlePay",
      requestShipping: true,
      shippingOptions: data.options,
      buttonStyle: { height: "48px", action: "buy" },
      onShippingAddressChange: (given: any) => {
        where = address(given);
        return quote();
      },
      onShippingOptionChange: (option: { id: string }) => quote((rate = option.id)),
      // Before any order: the wallet hands over who and where.
      validate: (given: any) => {
        say("opened");
        where = { shipping: { ...address(given.shippingAddress), phone: given.shippingAddress?.phone }, billing: { ...address(given.billingAddress), email: given.email } };
      },
      createOrder: () => order(say, "authorise", { wallet, rate, ...where }),
      onSuccess: () => say("ended", { status: "approved" }),
      onError: () => say("ended", { status: "declined" }),
      onCancel: () => say("ended", { closed: true }),
    });
    if (await button.canMakePayment().catch(() => null)) {
      box.append(target);
      await button.render();
      made.push(button);
    } else button.destroy();
  }
  say("ready", { available: made.length || undefined });
}

/**
 * The card fields are Revolut's embedded checkout: the only card form of theirs that needs no
 * order before it is drawn. It has its own "Pay"; the press calls `createOrder`, which asks.
 */
let widget: { destroy(): void } | undefined;
function card(data: any, say: Say, box: HTMLElement) {
  const ended = (status: string) => () => say("ended", { status });
  const back = location.href;
  return script()
    .embeddedCheckout({
      publicToken: data.public_key,
      mode: data.mode,
      locale: data.locale,
      target: box,
      ...(data.email ? { email: data.email } : {}),
      ...(data.billing ? { billingAddress: data.billing } : {}),
      revolutPayOptions: { mobileRedirectUrls: { success: back, failure: back, cancel: back } },
      createOrder: () => order(say, "authorise", {}),
      onSuccess: ended("approved"),
      onError: ended("declined"),
      onCancel: () => say("ended", { closed: true }),
    })
    .then((made: { destroy(): void }) => {
      widget = made;
      say("ready", { own: true });
    });
}

export function inline(data: any, tell: (told: any) => void, box: HTMLElement): void {
  const say: Say = (is, more) => tell({ is, box: data.box, ...more });
  const fail = () => say("failed", { do: data.do });
  if (data.do === "load") {
    key = data.public_key;
    return void load(data.script).then(() => say("ready"), fail);
  }
  if (data.do === "answer") {
    asks[data.ask]?.(data);
    delete asks[data.ask];
    return;
  }
  if (data.do === "remove") {
    widget?.destroy();
    widget = undefined;
    for (const each of drawn[data.box]?.splice(0) ?? []) each.destroy();
    return;
  }
  if (data.do === "express") express(data, say, box).catch(fail);
  if (data.do === "card") card(data, say, box).catch(fail);
}
