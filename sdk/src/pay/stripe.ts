/**
 * Stripe in the page, as messages: one function `(data, tell, box)` that copies fields between the
 * app and Stripe.js. What to send and what an answer means are `packages/cart/wallet`.
 *
 * Told: `ready`, `opened`, `quote` and `authorise` (each with `ask`, answered by `answer`),
 * `ended` (`status`, `error` or `closed`), `failed` (`do`: what could not be done).
 */
let loading: Promise<unknown> | undefined;
let stripe: any;
/** One object per key and options: Stripe refuses to confirm another object's fields. */
const made: Record<string, unknown> = {};
let asked = 0;
const asks: Record<number, (answer: any) => void> = {};
const drawn: Record<string, { stripe: any; elements: any; element: any }> = {};

const script = (src: string) =>
  (loading ??= new Promise((done, failed) => {
    if ((window as any).Stripe) return done(0);
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = done;
    tag.onerror = () => {
      tag.remove();
      loading = undefined;
      failed(new Error("Stripe's script did not load"));
    };
    document.head.append(tag);
  }));

export function inline(data: any, tell: (told: any) => void, box: HTMLElement | null): void {
  const name = data.box;
  const say = (is: string, more?: object) => tell({ is, box: name, ...more });
  const fail = (error?: any) => say("failed", { do: data.do, message: error?.message });
  const ask = (is: string, more: object, settle: (answer: any) => void) => {
    asks[++asked] = settle;
    say(is, { ask: asked, ...more });
  };
  const ended = (result: any) => say("ended", { status: (result.paymentIntent ?? result.error?.payment_intent)?.status, error: result.error });
  const pay = (confirm: object, { stripe, elements }: { stripe: any; elements: any }, sheet?: any) =>
    stripe.confirmPayment({ ...confirm, elements, redirect: "if_required" }).then(ended, (error: any) => {
      // Not asked at all: the wallet's sheet is told, or it waits for ever.
      sheet?.paymentFailed();
      fail(error);
    });
  const remove = () => {
    drawn[name]?.element.destroy();
    delete drawn[name];
  };
  const draw = (type: string) => {
    remove();
    const elements = stripe.elements(data.elements);
    const element = elements.create(type, data.element);
    const own = { stripe, elements, element };
    drawn[name] = own;
    element.on("ready", (event: any) => say("ready", { available: event?.availablePaymentMethods }));
    element.on("loaderror", (event: any) => fail(event.error));
    return own;
  };
  const express = () => {
    const own = draw("expressCheckout");
    const { elements, element } = own;
    const quoted = (event: any) => (answer: any) => {
      if (answer.update) elements.update(answer.update);
      if (answer.reply) event.resolve(answer.reply);
      else event.reject();
    };
    element.on("click", (event: any) => {
      event.resolve(data.sheet);
      say("opened");
    });
    element.on("shippingaddresschange", (event: any) => ask("quote", { address: event.address, name: event.name }, quoted(event)));
    element.on("shippingratechange", (event: any) => ask("quote", { rate: event.shippingRate.id }, quoted(event)));
    element.on("confirm", async (event: any) => {
      const { error } = await elements.submit();
      if (error) {
        event.paymentFailed();
        return ended({ error });
      }
      ask("authorise", { wallet: event.expressPaymentType, billing: event.billingDetails, shipping: event.shippingAddress, rate: event.shippingRate?.id }, (answer) => {
        if (answer.confirm) pay(answer.confirm, own, event);
        else event.paymentFailed(answer.reply);
      });
    });
    element.on("cancel", () => say("ended", { closed: true }));
    element.mount(box);
  };
  const run: Record<string, () => unknown> = {
    load: () =>
      script(data.script).then(() => {
        stripe = made[JSON.stringify([data.public_key, data.options])] ??= (window as any).Stripe(data.public_key, data.options);
        say("ready");
      }, fail),
    express,
    card: () => draw("payment").element.mount(box),
    check: () => drawn[name]!.elements.submit().then((result: any) => say("checked", { error: result.error }), fail),
    submit: () => pay(data.confirm, drawn[name]!),
    confirm: () => stripe.handleNextAction({ clientSecret: data.secret }).then(ended, fail),
    answer: () => {
      asks[data.ask]?.(data);
      delete asks[data.ask];
    },
    remove,
  };
  try {
    run[data.do]!();
  } catch (error) {
    fail(error);
  }
}
