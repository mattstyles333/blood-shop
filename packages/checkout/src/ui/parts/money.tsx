export interface MoneyProps {
  /** The server's words for the amount; null shows nothing. */
  value: string | null | undefined;
  /** False while a change is on its way: the old amount is dimmed, never worked out. */
  current?: boolean;
  big?: boolean;
}

export function Money({ value, current = true, big = false }: MoneyProps) {
  if (!value) return null;
  return <span className={big ? "bsc-amount" : "bsc-money"} data-old={current ? undefined : ""}>{value}</span>;
}
