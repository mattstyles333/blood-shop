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
      // Nothing to send, as for a basket that is collected: the sheet asks for no address.
      requestShipping: data.options.length > 0,
      ...(data.options.length > 0 ? { shippingOptions: data.options } : {}),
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
  // Live, `embeddedCheckout` hands back `{ destroy }`, not a promise, so this `.then` throws and the
  // page's button leads to Revolut's page instead. Leave it so: the live widget calls `createOrder`
  // as soon as it draws, which would order the basket before any press (docs/operate.md).
  return script()
    .embeddedCheckout({
      publicToken: data.public_key,
      mode: data.mode,
      locale: data.locale,
      target: box,
      ...(data.email ? { email: data.email } : {}),
      ...(data.billing ? { billingAddress: data.billing } : {}),
      revolutPayOptions: { mobileRedirectUrls: { success: back, failure: back, cancel: back } },
    buttonStyle: { radius: "small" },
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

/**
 * With `token` (a payment session's), Revolut's card field: card inputs only, submitted by the
 * page's own Pay button. It is opened for that one order.
 */
type Field = { submit(meta: object): void; validate(): void; destroy(): void };
let field: { made: Field; token: string; check(done: (error?: string) => void): void; sent(): void } | undefined;
/** One `card` supersedes the last: a field that loads late is thrown away. */
let drawing = 0;

async function cardField(data: any, say: Say, box: HTMLElement) {
  const turn = ++drawing;
  const revolut = await script()(data.token, data.mode);
  if (turn !== drawing) return void revolut.destroy?.();
  field?.made.destroy();
  // The form's last word on the card. It answers `validate` and a `submit` of a wrong card later,
  // by `onValidation`, and speaks on its own while the shopper types.
  let last: any[] = [];
  let heard: (() => void) | undefined;
  let sent = false;
  const ended = (more: object) => {
    sent = false;
    say("ended", more);
  };
  // What Revolut's frame may take from the page: its words in the colour and type around them.
  const look = getComputedStyle(box);
  const made: Field = revolut.createCardField({
    target: box,
    theme: look.colorScheme === "dark" ? "dark" : "light",
    styles: { default: { color: look.color, fontFamily: look.fontFamily, fontSize: "17px" }, invalid: { color: look.color } },
    ...(data.locale ? { locale: data.locale } : {}),
    // The billing address goes with `submit`: the form need not ask, and the number keeps its room.
    ...(data.billed ? { hidePostcodeField: true } : {}),
    onValidation: (errors: any[]) => {
      last = errors;
      if (heard) heard();
      // A wrong card at `submit` is told here and nowhere else: without this the page waits for good.
      else if (sent && errors.length) ended({ status: "invalid" });
    },
    onSuccess: () => ended({ status: "approved" }),
    onError: (error: any) => ended({ status: "declined", error: error?.message }),
    onCancel: () => ended({ closed: true }),
  });
  field = {
    made,
    token: data.token,
    sent: () => (sent = true),
    check(done) {
      const answer = () => {
        clearTimeout(timer);
        heard = undefined;
        done(last.length ? String(last[0]?.message ?? last[0]) : undefined);
      };
      // A form that never answers is taken at its last word; `submit` judges the card again.
      let timer = setTimeout(answer, 4000);
      // A word on its way from the typing may come first: the last of a moment counts.
      heard = () => {
        clearTimeout(timer);
        timer = setTimeout(answer, 150);
      };
      try {
        made.validate();
      } catch {
        answer();
      }
    },
  };
  say("ready");
}

/** Revolut Pay's own button, for the page that offers it beside the card field. */
const buttons: Record<string, { destroy(): void }> = {};

async function payButton(data: any, say: Say, box: HTMLElement) {
  const { revolutPay } = await script().payments({ publicToken: data.public_key ?? key, mode: data.mode, locale: data.locale });
  buttons[data.box]?.destroy();
  const back = location.href;
  const target = document.createElement("div");
  box.append(target);
  revolutPay.mount(target, {
    currency: data.currency,
    totalAmount: data.amount,
    buttonStyle: { radius: "small" },
    createOrder: () => order(say, "authorise", {}),
    mobileRedirectUrls: { success: back, failure: back, cancel: back },
  });
  revolutPay.on("click", () => say("opened"));
  revolutPay.on("payment", (event: any) => {
    if (event.type === "success") say("ended", { status: "approved" });
    else if (event.type === "error") say("ended", { status: "declined", error: event.error?.message });
    else say("ended", { closed: true });
  });
  buttons[data.box] = {
    destroy: () => {
      revolutPay.destroy?.();
      target.remove();
    },
  };
  say("ready", { own: true });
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
  if (data.do === "check") return field ? field.check((error) => say("checked", { error })) : say("checked");
  if (data.do === "submit") {
    const { token, name, email, billing } = data.confirm ?? {};
    // A field drawn for another order never pays this one.
    if (!field || field.token !== token) return fail();
    try {
      field.sent();
      return field.made.submit({ ...(name ? { name } : {}), ...(email ? { email } : {}), ...(billing ? { billingAddress: billing } : {}) });
    } catch {
      return fail();
    }
  }
  if (data.do === "remove") {
    drawing++;
    field?.made.destroy();
    field = undefined;
    buttons[data.box]?.destroy();
    delete buttons[data.box];
    widget?.destroy();
    widget = undefined;
    for (const each of drawn[data.box]?.splice(0) ?? []) each.destroy();
    return;
  }
  if (data.do === "express") express(data, say, box).catch(fail);
  if (data.do === "card") {
    // A shop with a card field, or a session with nothing left to pay: without a token nothing is drawn.
    if (!data.token && (data.form === "field" || "token" in data)) return fail();
    (data.token ? cardField : card)(data, say, box)?.catch(fail);
  }
  if (data.do === "pay_button") payButton(data, say, box).catch(fail);
}
