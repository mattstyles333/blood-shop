/**
 * The shop's own notes (`settings.notes`) for one place, in the shopper's language. Which of them
 * apply is the server's to say: it sends them with the basket and with the order.
 */
import { useCart } from "../react/index.ts";
import type { Order } from "../core/types.ts";

export interface ShopNotesProps {
  place: "basket" | "checkout" | "pay" | "order" | "returns";
  /** The order whose notes are drawn; left out, the basket's are. `order` and `returns` need it. */
  order?: Order;
}

export function ShopNotes({ place, order }: ShopNotesProps) {
  const { cart } = useCart();
  const all = (order ?? cart)?.notes ?? [];
  // The pay button's words stand on one page with the checkout's, later with the order's: said once.
  const beside = order ? "order" : "checkout";
  const twice = (note: (typeof all)[number]) => place === "pay" && all.some((each) => each.place === beside && each.text === note.text && each.title === note.title);
  const here = all.filter((each) => each.place === place && !twice(each));
  if (!here.length) return null;
  return (
    <div className="bsc-notes">
      {here.map((each) => (
        <div key={each.key} className="bsc-note" data-tone={each.tone}>
          {each.title && <strong>{each.title}</strong>}
          {/* The server's own markup of the shop's text: all of it escaped but paragraphs, lists and https links. */}
          <div dangerouslySetInnerHTML={{ __html: each.html }} />
        </div>
      ))}
    </div>
  );
}
