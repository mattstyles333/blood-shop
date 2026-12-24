import type { CSSProperties } from "react";

export interface MoneyProps {
  /** The server's words for the amount; null shows nothing. */
  value: string | null | undefined;
  /** False while a change is on its way: the old amount is dimmed, never worked out. */
  current?: boolean;
  big?: boolean;
}

export function Money({ value, current = true, big = false }: MoneyProps) {
  if (!value) return null;
  // The big one is sized by its length: it stays on one line, before the brand's face is read too.
  return (
    <span className={big ? "bsc-amount" : "bsc-money"} data-old={current ? undefined : ""} style={big ? ({ "--bsc-n": Math.max(7, value.length) } as CSSProperties) : undefined}>
      {value}
    </span>
  );
}
