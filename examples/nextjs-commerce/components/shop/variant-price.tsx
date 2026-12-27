"use client";

import Price from "components/price";
import { Product } from "lib/bloodshop/types";
import { useSelectedVariant } from "./add-to-cart";

/** The chosen variant's price; before a choice, the highest, as the template shows it. */
export function VariantPrice({ product }: { product: Product }) {
  const variant = useSelectedVariant(product.variants);
  const price = variant?.price ?? product.priceRange.maxVariantPrice;
  const was = variant ? variant.compareAtPrice : product.compareAtPrice;
  return (
    <div className="flex items-center gap-3">
      <div className="mr-auto w-auto rounded-full bg-blue-600 p-2 text-sm text-white">
        <Price amount={price.amount} currencyCode={price.currencyCode} />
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
