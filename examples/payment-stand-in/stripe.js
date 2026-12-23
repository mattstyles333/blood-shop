// A stand-in for Stripe.js, only what `sdk/src/pay/stripe.ts` calls, written from Stripe's
// documentation. The "sheet" and the extra step are buttons on the page. Payments are made at
// server.mjs: set `window.STRIPE_STAND_IN` to its address before loading this.
window.Stripe = (key) => {
  if (!key.startsWith("pk_test_")) throw new Error("a test key only");
  const stand = () => window.STRIPE_STAND_IN ?? "";
  const make = (html) => {
    const el = document.createElement("div");
    el.innerHTML = html;
    return el;
  };
  const press = (el, name, fn) => el.querySelector(`[data-s="${name}"]`)?.addEventListener("click", fn);
  const button = (name, text) => `<button type="button" data-s="${name}" style="min-height:44px;margin:4px">${text}</button>`;

  async function pay(secret, body) {
    const id = secret.split("_secret")[0];
    const reply = await fetch(`${stand()}/_/pay/${id}`, { method: "POST", body: JSON.stringify(body) });
    const got = await reply.json();
    if (!reply.ok) return { error: got.error };
    if (got.status === "succeeded") return { paymentIntent: got };
    return { error: { type: "card_error", code: "card_declined", message: "Your card was declined.", payment_intent: got } };
  }

  /** The extra step: a window the shopper passes or closes. */
  const step = () =>
    new Promise((done) => {
      const el = make(`<p>Confirm with your bank</p>${button("pass", "Confirm")}${button("shut", "Close")}`);
      el.setAttribute("role", "dialog");
      el.style.cssText = "position:fixed;inset:auto 8px 8px;background:#fff;border:2px solid;padding:12px";
      press(el, "pass", () => (el.remove(), done(true)));
      press(el, "shut", () => (el.remove(), done(false)));
      document.body.append(el);
    });

  async function confirm(secret, outcome) {
    if (outcome === "extra" && !(await step())) {
      return { error: { type: "invalid_request_error", payment_intent: { status: "requires_action" } } };
    }
    return pay(secret, outcome === "declined" ? { outcome: "declined", reason: "insufficient_funds" } : { outcome: "paid" });
  }

  function element(elements, type) {
    const on = {};
    let el;
    const emit = (name, event) => on[name]?.(event);
    /** An event the page must resolve or reject, like Stripe's. */
    const asks = (name, more) =>
      new Promise((done) => emit(name, { ...more, resolve: (reply) => done(reply ?? {}), reject: () => done(null) }));

    function sheet(options) {
      const box = make("");
      box.style.cssText = "border:2px solid;padding:8px";
      let rates = options.shippingRates ?? [];
      let rate = rates[0];
      let place = { line1: "1 Road", line2: "", city: "London", state: "", postal_code: "SW1A 1AA", country: "GB" };
      const draw = () => {
        box.innerHTML = `<p data-s="total">Total ${elements.options.amount} ${elements.options.currency}</p>
          <p data-s="rates">${rates.map((each) => `${each.displayName} ${each.amount}`).join(", ")}</p>
          ${button("address", "Change address")}${button("rate", "Other delivery")}${button("ok", "Pay")}${button("no", "Cancel")}`;
        press(box, "address", async () => {
          const next = { city: "Paris", state: "", postal_code: "75001", country: "FR" };
          const got = await asks("shippingaddresschange", { name: "Ada", address: next });
          if (got?.shippingRates) [rates, rate, place] = [got.shippingRates, got.shippingRates[0], { ...next, line1: "1 Rue", line2: "" }];
          draw();
        });
        press(box, "rate", async () => {
          const next = rates[(rates.indexOf(rate) + 1) % rates.length];
          const got = await asks("shippingratechange", { shippingRate: next });
          if (got?.shippingRates) [rates, rate] = [got.shippingRates, got.shippingRates[0]];
          draw();
        });
        press(box, "no", () => (box.remove(), emit("cancel", {})));
        press(box, "ok", () => {
          emit("confirm", {
            expressPaymentType: "apple_pay",
            billingDetails: { name: "Ada Lovelace", email: "ada@example.com", phone: "+441234567890", address: place },
            shippingAddress: { name: "Ada Lovelace", address: place },
            shippingRate: rate,
            paymentFailed: () => (box.querySelector('[data-s="total"]').textContent = "Payment failed"),
          });
          elements.sheet = box;
        });
      };
      draw();
      el.append(box);
    }

    return {
      on: (name, fn) => (on[name] = fn),
      destroy: () => el?.remove(),
      mount(target) {
        el = make("");
        if (type === "expressCheckout") {
          el.innerHTML = button("wallet", "Apple Pay (stand-in)");
          press(el, "wallet", () => emit("click", { resolve: (options) => sheet(options) }));
        } else {
          el.innerHTML = `<label>Card <select data-s="card"><option value="good">4242: paid</option><option value="declined">0002: declined</option><option value="extra">3155: extra step</option></select></label>`;
          elements.card = () => el.querySelector("select").value;
        }
        target.append(el);
        setTimeout(() => emit("ready", { availablePaymentMethods: { applePay: true } }));
      },
    };
  }

  return {
    elements(options) {
      const elements = {
        options,
        create: (type) => element(elements, type),
        submit: async () => ({}),
        update: (next) => Object.assign(elements.options, next),
      };
      return elements;
    },
    async confirmPayment({ elements, clientSecret }) {
      const secret = clientSecret ?? elements.options.clientSecret;
      const result = await confirm(secret, elements.card?.() ?? "good");
      if (result.paymentIntent) elements.sheet?.remove();
      return result;
    },
    async handleNextAction({ clientSecret }) {
      return confirm(clientSecret, "extra");
    },
  };
};
