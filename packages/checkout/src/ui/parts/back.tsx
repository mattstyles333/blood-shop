/** What of a cancelled order's money goes back, and where, as the order's answer says. */
import type { Order } from "../../core/types.ts";
import { useWords } from "../words.ts";

export function MoneyBack({ order }: { order: Order }) {
  const say = useWords();
  return (order.refunds ?? []).map((each, at) => {
    if (!each.amount?.amount) return null;
    const where = each.to_gift_card ? "ck.back.gift" : each.to === "store_credit" ? "ck.back.credit" : "ck.back";
    // Not "refunded" before the provider has answered.
    return <p key={at}>{say(each.status === "done" ? where : `${where}.waits`, { x: each.amount.display, n: each.to_gift_card ?? "" })}</p>;
  });
}
