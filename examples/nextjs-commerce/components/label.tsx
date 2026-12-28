import clsx from "clsx";
import Price from "./price";

const Label = ({
  title,
  amount,
  currencyCode,
  was,
  position = "bottom",
  from,
}: {
  title: string;
  amount: string;
  currencyCode: string;
  was?: string;
  from?: boolean;
  position?: "bottom" | "center";
}) => {
  return (
    <div
      className={clsx(
        "absolute bottom-0 left-0 flex w-full px-4 pb-4 @container/label",
        {
          "lg:px-20 lg:pb-[35%]": position === "center",
        },
      )}
    >
      <div className="flex items-center rounded-full border bg-white/70 p-1 text-xs font-semibold text-black backdrop-blur-md dark:border-neutral-800 dark:bg-black/70 dark:text-white">
        <h3 className="mr-4 line-clamp-2 grow pl-2 leading-none tracking-tight">
          {title}
        </h3>
        {was ? (
          <>
            <span className="sr-only">Was </span>
            <Price
              className="mr-2 flex-none font-normal line-through opacity-60"
              amount={was}
              currencyCode={currencyCode}
              currencyCodeClassName="hidden"
            />
          </>
        ) : null}
        <Price
          className="flex-none rounded-full bg-blue-600 p-2 text-white"
          amount={amount}
          from={from}
          currencyCode={currencyCode}
          currencyCodeClassName="hidden @[275px]/label:inline"
        />
      </div>
    </div>
  );
};

export default Label;
