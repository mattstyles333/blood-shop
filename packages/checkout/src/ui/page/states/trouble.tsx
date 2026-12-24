/** Offline, or a shop that does not answer: said on the page, with what was typed left in place. */
import { useCart, usePayment } from "../../../react/index.ts";
import { useParts } from "../../context.ts";
import { useWords } from "../../words.ts";

export function Trouble() {
  const say = useWords();
  const { Notice } = useParts();
  const { offline, refresh } = useCart();
  const { busy } = usePayment();
  if (!offline) return null;
  const gone = !navigator.onLine;
  // During a press the order may already be there: the shopper must not pay elsewhere.
  if (busy)
    return (
      <Notice tone="bad" role="alert" title={say(gone ? "sync.offline.h" : "ck.down")}>
        <p>{say("ck.lost.msg")}</p>
      </Notice>
    );
  return (
    <Notice tone="bad" role="alert" title={say(gone ? "sync.offline.h" : "ck.down")}>
      <p>{say(gone ? "ck.offline.msg" : "ck.down.msg")}</p>
      <button type="button" className="bsc-quiet" onClick={refresh}>
        {say("pay.again.plain")}
      </button>
    </Notice>
  );
}
