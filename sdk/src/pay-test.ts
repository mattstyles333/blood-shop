/**
 * The test wallet (contract section 17): the sheets of the `test` provider as plain dialogs that
 * take the same path as real ones. Every control has a role and a name, so an agent drives them.
 *
 * A dialog only says how the shopper ended it. The order is read to learn what was paid, and an
 * attempt is settled by `cart/express.ts` (on a product) or `carts.reopen`:
 * - `approved`, `other_amount`: read the order; it says "confirming", paid or held.
 * - `declined`, `closed`: nothing was paid; `shop.express.settle()`, or `carts.reopen`.
 * - `late`: approved 3 seconds after the dialog is gone; keep reading the order, do not reopen.
 */

export type Ending = "approved" | "declined" | "other_amount" | "late" | "closed";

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

/**
 * The provider's step for a payment that waits (`payment.action.kind` `widget`). `api` is the
 * shop server's address.
 */
export function confirm(api: string, name: string, payment: { id: string }, shown = "", into?: Element): Promise<Ending> {
  return new Promise((done) => {
    // Opaque: the order says what happened.
    const tell = (outcome: string) =>
      fetch(`${api.replace(/\/+$/, "")}/v1/test_payments/${encodeURIComponent(payment.id)}?outcome=${outcome}`, { method: "POST", mode: "no-cors" }).catch(() => {});
    const end = async (ending: Ending, outcome?: string) => {
      box.remove();
      if (outcome) await tell(outcome);
      done(ending);
    };
    const box = dialog(name, () => void end("closed"), into);
    box.append(
      el("h2", name),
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

export interface Sheet {
  /** Where the dialog goes; the page's body when left out. */
  into?: Element;
  /** The shop server's address. */
  api: string;
  /** The dialog's name, such as the method's `label`. */
  name: string;
  /** The `payment_methods[].code` pressed: `apple_pay` or `google_pay`. */
  method: string;
  /** `carts.express_quote` for this cart or these lines, with the address given. */
  quote(address: Record<string, string>): Promise<any>;
  /**
   * Makes the order: `shop.express.buy` with the lines of a product, or `carts.checkout` with
   * `express` for a basket. Answers what the server answered, or throws its problem.
   */
  authorise(answer: {
    payment_method: string;
    email: string;
    shipping_address: Record<string, string>;
    shipping_option: string;
    expected_total: number;
    expected_due: number;
    test_outcome: "widget";
  }): Promise<any>;
}

/**
 * An express wallet's sheet: part of the address first, delivery and total from the quote, then
 * name, email and the rest. Rejects with the server's problem when no order could be made.
 */
export function express(sheet: Sheet): Promise<{ ending: Ending; reply?: any }> {
  return new Promise((done, failed) => {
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
    const ask = async () => {
      const turn = ++asked;
      quoted = undefined;
      pay.disabled = true;
      total.textContent = "Working out delivery";
      let got: any;
      try {
        got = await sheet.quote(given({ country: country.input.value, region: region.input.value, postcode: part.input.value, shipping_option: option }));
      } catch (problem: any) {
        got = { status: "refused", reason: problem?.code ?? "unreached" };
      }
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
          void ask();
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
      done({ ending: "closed" });
    };

    const pay = button("Authorise", async () => {
      const wanted = quoted;
      if (!wanted) return;
      pay.disabled = close.disabled = true;
      authorising = true;
      let reply: any;
      try {
        reply = await sheet.authorise({
          payment_method: sheet.method,
          email: email.input.value,
          shipping_address: given({
            first_name: first.input.value,
            last_name: last.input.value,
            line1: line1.input.value,
            city: city.input.value,
            region: region.input.value,
            postcode: full.input.value || part.input.value,
            country: country.input.value.toUpperCase(),
          }),
          shipping_option: wanted.shipping_option,
          expected_total: wanted.totals.total.amount,
          expected_due: wanted.due.amount,
          test_outcome: "widget",
        });
      } catch (problem) {
        box.remove();
        failed(problem);
        return;
      }
      box.remove();
      const waits = reply?.payment?.action?.kind === "widget";
      done({ ending: waits ? await confirm(sheet.api, sheet.name, reply.payment, `To pay ${wanted.due.display}`, sheet.into) : "approved", reply });
    });

    const close = button("Close", leave);
    const box = dialog(sheet.name, leave, sheet.into);
    for (const each of [country, region, part]) each.input.addEventListener("change", () => void ask());
    box.append(el("h2", sheet.name), country.wrap, region.wrap, part.wrap, delivery, total, first.wrap, last.wrap, email.wrap, line1.wrap, city.wrap, full.wrap, pay, close);
    void ask();
  });
}
