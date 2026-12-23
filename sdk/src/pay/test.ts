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
    const made = methods
      .filter((each) => each.express && each.provider === "test")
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
  async card() {
    throw new Error("no card fields");
  },
  confirm: (payment, page) => dialog(page, "Test payment", payment),
};
