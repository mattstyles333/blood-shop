/**
 * The `test` provider in the page, as messages: one function `(data, tell, box)`. Its wallet
 * sheets and its step for a payment that waits are plain dialogs that take the same path as real
 * ones (contract section 17). Every control has a role and a name, so an agent drives them. What
 * to send and what an answer means are `packages/cart/wallet`.
 *
 * A dialog only says how the shopper ended it: `approved`, `declined`, `closed`, `other_amount`
 * (the order says what was taken) or `late` (approved 3 seconds after the dialog is gone).
 */
type Ending = "approved" | "declined" | "other_amount" | "late" | "closed";

const LATE_MS = 3000;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (text !== undefined) made.textContent = text;
  return made;
}

function button(text: string, press: () => void) {
  const made = el("button", text);
  made.type = "button";
  made.addEventListener("click", press);
  return made;
}

function field(label: string, value = "") {
  const wrap = el("label", `${label} `);
  wrap.style.display = "block";
  const input = el("input");
  input.value = value;
  wrap.append(input);
  return { wrap, input };
}

/**
 * A modal dialog with a name; `closed` is called when the shopper leaves it. It goes into `into`:
 * opened from a basket drawer, a dialog outside the drawer would close it.
 */
function dialog(name: string, closed: () => void, into: Element = document.body) {
  const box = el("dialog");
  box.setAttribute("aria-label", name);
  box.addEventListener("cancel", (event) => {
    event.preventDefault();
    closed();
  });
  into.append(box);
  box.showModal();
  return box;
}

/** The shop server: where this file came from. */
const SHOP = new URL(".", import.meta.url).href;

/** The provider's step for a payment that waits. */
function confirm(payment: string, shown: string, into?: Element): Promise<Ending> {
  return new Promise((done) => {
    // Opaque: the order says what happened.
    const tell = (outcome: string) =>
      fetch(`${SHOP}v1/test_payments/${encodeURIComponent(payment)}?outcome=${outcome}`, { method: "POST", mode: "no-cors" }).catch(() => {});
    const end = async (ending: Ending, outcome?: string) => {
      box.remove();
      if (outcome) await tell(outcome);
      done(ending);
    };
    const box = dialog("Test payment", () => void end("closed"), into);
    box.append(
      el("h2", "Test payment"),
      el("p", shown),
      button("Approve", () => void end("approved", "approve")),
      button("Decline", () => void end("declined", "decline")),
      button("Approve another amount", () => void end("other_amount", "other_amount")),
      button("Approve late", () => {
        setTimeout(() => void tell("approve"), LATE_MS);
        void end("late");
      }),
      button("Close", () => void end("closed")),
    );
  });
}

type Say = (is: string, more?: object) => void;
/** Asks the app something; the `answer` with the same number settles it. */
type Ask = (is: string, more: object) => Promise<any>;

const given = (fields: Record<string, string>) => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== ""));

/**
 * An express wallet's sheet: part of the address first, delivery and total from the quote, then
 * name, email and the rest.
 */
function express(name: string, wallet: string, say: Say, ask: Ask, into?: Element) {
    const country = field("Country code", "GB");
    const region = field("Region");
    const part = field("Postcode, first part");
    const first = field("First name", "Test");
    const last = field("Last name", "Shopper");
    const email = field("Email", "test@example.com");
    const line1 = field("Address", "1 Test Street");
    const city = field("Town", "Testford");
    const full = field("Full postcode");
    const delivery = el("fieldset");
    const total = el("p");
    total.setAttribute("role", "status");

    let quoted: any;
    let option = "";
    let asked = 0;

    const given = (fields: Record<string, string>) => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== ""));

    // The sheet's total is set again before the shopper can authorise.
    const again = async () => {
      const turn = ++asked;
      quoted = undefined;
      pay.disabled = true;
      total.textContent = "Working out delivery";
      let got: any;
      const address = given({ country: country.input.value, state: region.input.value, postal_code: part.input.value });
      got = (await ask("quote", { address, rate: option })).reply ?? { status: "refused", reason: "unreached" };
      if (turn !== asked) return;
      delivery.replaceChildren(el("legend", "Delivery"));
      for (const each of got.shipping_options ?? []) {
        const label = el("label", `${each.name} ${each.amount?.display ?? ""} `);
        label.style.display = "block";
        const radio = el("input");
        radio.type = "radio";
        radio.name = "delivery";
        radio.checked = each.code === got.shipping_option;
        radio.disabled = !each.amount;
        radio.addEventListener("change", () => {
          option = each.code;
          void again();
        });
        label.prepend(radio);
        delivery.append(label);
      }
      if (got.status !== "ok" || !got.due || !got.totals?.total) {
        total.textContent = `Cannot pay here: ${got.reason ?? got.status}`;
        return;
      }
      quoted = got;
      total.textContent = `To pay ${got.due.display}`;
      pay.disabled = false;
    };

    // Once authorised, the order is being made: the sheet cannot be closed until it is answered.
    let authorising = false;
    const leave = () => {
      if (authorising) return;
      asked++;
      box.remove();
      say("ended", { closed: true });
    };

    const pay = button("Authorise", async () => {
      const wanted = quoted;
      if (!wanted) return;
      pay.disabled = close.disabled = true;
      authorising = true;
      const answer = await ask("authorise", {
        wallet,
        billing: { email: email.input.value },
        shipping: {
          name: `${first.input.value} ${last.input.value}`,
          lines: [line1.input.value],
          address: given({ city: city.input.value, state: region.input.value, postal_code: full.input.value || part.input.value, country: country.input.value }),
        },
        rate: wanted.shipping_option,
      });
      box.remove();
      // Refused, or nothing came back: the page says why.
      if (!answer.confirm && !answer.placed) return say("ended", { closed: true });
      say("ended", { status: answer.confirm ? await confirm(answer.confirm.payment, `To pay ${wanted.due.display}`, into) : "approved" });
    });

    const close = button("Close", leave);
    const box = dialog(name, leave, into);
    for (const each of [country, region, part]) each.input.addEventListener("change", () => void again());
    box.append(el("h2", name), country.wrap, region.wrap, part.wrap, delivery, total, first.wrap, last.wrap, email.wrap, line1.wrap, city.wrap, full.wrap, pay, close);
    void again();
}

/** A wallet button in the page's own tree, where the drawer's stylesheet does not reach. */
function pressable(label: string, press: () => void) {
  const made = button(label, press);
  made.style.cssText = "flex:1;min-width:0;height:48px;border:0;border-radius:var(--sc-radius,6px);background:#000;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer";
  return made;
}

const asks: Record<number, (answer: any) => void> = {};
let asked = 0;
/** The card fields' way back to the app: it is kept for the presses to come. */
let speak: Say = () => {};

export function inline(data: any, tell: (told: any) => void, box: HTMLElement): void {
  const say: Say = (is, more) => tell({ is, box: data.box, ...more });
  if (data.do === "load") return say("ready");
  if (data.do === "remove") return box.replaceChildren();
  if (data.do === "check") return say("checked");
  if (data.do === "answer") {
    asks[data.ask]?.(data);
    delete asks[data.ask];
    return;
  }
  if (data.do === "express") {
    // A device has one of the two wallets.
    const has = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "apple_pay" : "google_pay";
    const made = data.wallets.filter((each: any) => each.code === has);
    for (const { code, label } of made) {
      const ask: Ask = (is, more) =>
        new Promise((answer) => {
          asks[++asked] = answer;
          say(is, { ask: asked, ...more });
        });
      const it = pressable(label, () => {
        say("opened");
        express(label, code, say, ask, box);
      });
      it.dataset["wallet"] = code;
      box.append(it);
    }
    return say("ready", { available: made.length || undefined });
  }
  if (data.do === "card") {
    const fields = document.createElement("div");
    fields.className = "grid";
    fields.innerHTML = [
      ["", "Card number", "4242 4242 4242 4242"],
      [" half", "Expiry (MM/YY)", "12/34"],
      [" half", "Security code", "123"],
    ]
      .map(([width, label, shown], at) => `<div class="f${width}"><label for="test-card-${at}">${label}</label><input id="test-card-${at}" inputmode="numeric" autocomplete="off" placeholder="${shown}"></div>`)
      .join("");
    box.replaceChildren(fields);
    say("ready");
    speak = say;
    return;
  }
  const { payment, outcome } = data.confirm;
  const at = `${SHOP}v1/test_payments/${encodeURIComponent(payment)}`;
  if (outcome === "redirect") return location.assign(at);
  // `timeout`: nothing is told, so nothing is known.
  if (outcome === "timeout") return speak("ended", { status: "waiting" });
  const status = outcome === "declined" ? "declined" : "approved";
  // The answer redirects to a page this one need not read.
  void fetch(`${at}?outcome=${status === "declined" ? "decline" : "approve"}`, { method: "POST", mode: "no-cors" })
    .catch(() => undefined)
    .then(() => speak("ended", { status }));
}
