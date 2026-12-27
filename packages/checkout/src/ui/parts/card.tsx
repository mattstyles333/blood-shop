import { useCallback, useEffect, useId, useRef } from "react";
import { useWords } from "../words.ts";
import { useParts } from "../context.ts";

/**
 * The card row and what is said when the provider's field refuses the card: a sentence by the row,
 * read out, with the focus on the row. The field inside is the provider's and marks itself red.
 */
export function useCardRow({ fieldsRef, cardWrong, busy }: { fieldsRef: (element: HTMLElement | null) => void; cardWrong: boolean; busy: boolean }) {
  const say = useWords();
  const { Notice } = useParts();
  const id = useId();
  const element = useRef<HTMLElement | null>(null);
  const ref = useCallback(
    (next: HTMLElement | null) => {
      element.current = next;
      fieldsRef(next);
    },
    [fieldsRef],
  );
  const wrong = cardWrong && !busy;
  useEffect(() => {
    if (!wrong) return;
    element.current?.focus({ preventScroll: true });
    element.current?.scrollIntoView({ block: "center" });
  }, [wrong]);
  return {
    row: { ref, ...(wrong && { tabIndex: -1, role: "group", "aria-label": say("ck.pay.card"), "aria-describedby": id }) },
    wrong: wrong && (
      <div id={id}>
        <Notice tone="bad" role="alert" title={say("ck.card.wrong")} />
      </div>
    ),
  };
}
