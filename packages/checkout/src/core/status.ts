import type { Cart, Line } from "../../../../sdk/src/generated/types.ts";
import type { CheckoutStatus, CheckoutStep, Missing } from "./types.ts";

const ORDER: CheckoutStep[] = ["loading", "unavailable", "empty", "lines", "prescription", "sign_in", "approval", "email", "quote", "address", "delivery", "payment", "confirming", "done"];

const STEPS: Record<string, CheckoutStep> = {
  checkout_closed: "unavailable",
  market_closed: "unavailable",
  currency_closed: "unavailable",
  cart_empty: "empty",
  configuration_invalid: "prescription",
  sign_in_required: "sign_in",
  account_not_approved: "approval",
  company_not_approved: "approval",
  order_limit: "approval",
  email_missing: "email",
  shipping_address_missing: "address",
  shipping_address_invalid: "address",
  not_deliverable: "address",
  tax_rate_missing: "address",
  shipping_option_missing: "delivery",
  delivery_day_gone: "delivery",
};

function stepOf(code: string, field: string | null, lineId: string | null): CheckoutStep {
  const known = STEPS[code];
  if (known) return known;
  if (code.startsWith("approval")) return "approval";
  if (lineId) return field?.startsWith("answers") ? "prescription" : "lines";
  if (field?.startsWith("shipping_address") || field?.startsWith("billing_address")) return "address";
  return field === "email" ? "email" : "lines";
}

/** An order stands on this cart: the next press pays it or a change ends it, so it blocks nothing. */
const ABOUT_THE_ORDER = new Set(["express_order", "cart_completed"]);

export function statusOf(cart: Cart | null, more: { loading: boolean; confirming: boolean; done: boolean; unsaved: boolean; quotes: boolean }): CheckoutStatus {
  const missing: Missing[] = (cart?.blockers ?? [])
    .filter((each) => !ABOUT_THE_ORDER.has(each.code))
    .map((each) => ({ step: stepOf(each.code, each.field, each.line_id), code: each.code, message: each.message, field: each.field, lineId: each.line_id, markets: each.markets }))
    .sort((a, b) => ORDER.indexOf(a.step) - ORDER.indexOf(b.step));
  let step: CheckoutStep = missing[0]?.step ?? "payment";
  const onRequest = more.quotes && !!cart && !cart.prices_hidden && cart.status === "open" && cart.lines.some((line) => !line.total);
  // A quote needs no address or delivery first.
  if (onRequest && ORDER.indexOf(step) > ORDER.indexOf("quote")) step = "quote";
  if (more.confirming) step = "confirming";
  else if (more.done) step = "done";
  else if (more.loading) step = "loading";
  else if (!cart?.lines.length && !more.unsaved) step = "empty";
  return { step, missing, ready: step === "payment" && !missing.length && !!cart?.lines.length };
}

/** What a row shows of a line. */
export const titleOf = (line: Line) => (line.variant_title ? `${line.title}, ${line.variant_title}` : line.title);
