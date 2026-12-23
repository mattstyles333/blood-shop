/** The `test` provider in the page: the plain dialogs of `../pay-test.ts` behind the five functions. */
import { confirm, express as sheet } from "../pay-test.ts";
import type { Ending, PayAdapter, PayPage, Payment } from "./adapter.ts";

/** A wallet button in the page's own tree, where the drawer's stylesheet does not reach. */
function wallet(label: string, press: () => void) {
  const made = document.createElement("button");
  made.type = "button";
  made.textContent = label;
  made.style.cssText = "flex:1;min-width:0;height:48px;border:0;border-radius:var(--sc-radius,6px);background:#000;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer";
  made.addEventListener("click", press);
  return made;
}

const dialog = async (page: PayPage, name: string, payment: Payment, into?: Element): Promise<Ending> => {
  const ending = await confirm(page.api, name, payment, page.shown, into);
  return ending === "late" ? "waiting" : ending === "other_amount" ? "approved" : ending;
};

export const adapter: PayAdapter = {
  async load() {},
  async express(box, methods, page, hooks) {
    // A device has one of the two wallets.
    const has = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "apple_pay" : "google_pay";
    const made = methods
      .filter((each) => each.express && each.provider === "test" && each.code === has)
      .map((each) => {
        const button = wallet(each.label, () => {
          hooks.opened();
          sheet({ into: box, api: page.api, name: each.label, method: each.code, quote: hooks.quote, authorise: hooks.authorise }).then(
            ({ ending, reply }) => hooks.ended(ending === "late" ? "waiting" : ending === "other_amount" ? "approved" : ending, reply),
            () => hooks.ended("closed"),
          );
        });
        button.dataset["wallet"] = each.code;
        box.append(button);
        return { code: each.code, button };
      });
    return { drawn: made.map((each) => each.code), remove: () => made.forEach((each) => each.button.remove()) };
  },
  async button(box, method, page, order, ended) {
    const button = wallet(method.label, async () => {
      button.disabled = true;
      try {
        ended(await dialog(page, method.label, await order(), box));
      } finally {
        button.disabled = false;
      }
    });
    box.append(button);
    return { remove: () => button.remove() };
  },
  confirm: (payment, page) => dialog(page, "Test payment", payment),
};

/** The card fields of one press to pay. What is typed is never sent: `submit` says how it ends. */
export function inline(data: any, tell: (told: any) => void, box: HTMLElement): void {
  const say = (is: string, more?: object) => tell({ is, ...more });
  if (data.do === "load") return say("ready");
  if (data.do === "remove") return box.replaceChildren();
  if (data.do === "check") return say("checked");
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
    // The adapter keeps its `tell` for the presses to come.
    speak = say;
    return;
  }
  const { payment, outcome } = data.confirm;
  const at = `/v1/test_payments/${encodeURIComponent(payment)}`;
  if (outcome === "redirect") return location.assign(at);
  // `timeout`: nothing is told, so nothing is known.
  if (outcome === "timeout") return speak("ended", { status: "waiting" });
  const status = outcome === "declined" ? "declined" : "approved";
  // The answer redirects to a page this one need not read.
  void fetch(`${at}?outcome=${status === "declined" ? "decline" : "approve"}`, { method: "POST", mode: "no-cors" })
    .catch(() => undefined)
    .then(() => speak("ended", { status }));
}
let speak: (is: string, more?: object) => void = () => {};
