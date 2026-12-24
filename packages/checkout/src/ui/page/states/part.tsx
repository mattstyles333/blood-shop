/** Paid in part or in full by a gift card or store credit: each amount the server's. */
import { useCart } from "../../../react/index.ts";
import { useParts } from "../../context.ts";
import { useWords } from "../../words.ts";

export function Covered() {
  const say = useWords();
  const { Notice } = useParts();
  const { cart, amountsCurrent } = useCart();
  if (!cart || !amountsCurrent || cart.total_is_partial) return null;
  const { total, due } = cart.totals;
  if (!total || !due || due.amount === total.amount) return null;
  const rows = [
    [say("total"), total.display],
    [say("credit"), cart.use_credit ? cart.credit?.applied?.display : undefined],
    ...(cart.gift_cards ?? []).map((each) => [say("gift.card", { n: each.last4 }), each.applied?.display] as const),
    [say("due"), due.display],
  ] as const;
  return (
    <Notice title={due.amount === 0 ? say("ck.covered") : undefined}>
      {due.amount === 0 && <p>{say("credit.nopay")}</p>}
      <dl className="bsc-sums">
        {rows.map(([label, shown]) =>
          shown ? (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{shown}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </Notice>
  );
}
