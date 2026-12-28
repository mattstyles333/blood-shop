"use client";

import Price from "components/price";
import { Product } from "lib/bloodshop/types";
import { useSelectedVariant } from "./add-to-cart";

/**
 * The chosen variant's price; before a choice, "From" the cheapest where prices differ.
 * Price and "was" always come from the same variant.
 */
export function VariantPrice({ product }: { product: Product }) {
  const chosen = useSelectedVariant(product.variants);
  const lowest = product.priceRange.minVariantPrice;
  const variant =
    chosen ??
    product.variants.find((each) => each.price.amount === lowest.amount);
  const price = variant?.price ?? lowest;
  const was = variant?.compareAtPrice;
  return (
    <div className="flex items-center gap-3">
      <div className="mr-auto w-auto rounded-full bg-blue-600 p-2 text-sm text-white">
        <Price
          amount={price.amount}
          currencyCode={price.currencyCode}
          from={!chosen && product.priceFrom}
        />
      </div>
      {was ? (
        <div className="text-sm text-neutral-500 dark:text-neutral-400">
          <span className="sr-only">Was </span>
          <Price
            className="line-through"
            amount={was.amount}
            currencyCode={was.currencyCode}
            currencyCodeClassName="hidden"
          />
        </div>
      ) : null}
    </div>
  );
}
