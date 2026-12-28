import clsx from "clsx";

const Price = ({
  amount,
  className,
  currencyCode = "USD",
  currencyCodeClassName,
  from = false,
}: {
  amount: string;
  className?: string;
  currencyCode: string;
  currencyCodeClassName?: string;
  /** The lowest of several prices. */
  from?: boolean;
} & React.ComponentProps<"p">) =>
  amount === "" ? (
    <p className={className}>Price on request</p>
  ) : (
  <p suppressHydrationWarning={true} className={className}>
    {from ? "From " : null}
    {`${new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: "narrowSymbol",
    }).format(parseFloat(amount))}`}
    <span
      className={clsx("ml-1 inline", currencyCodeClassName)}
    >{`${currencyCode}`}</span>
  </p>
  );

export default Price;
