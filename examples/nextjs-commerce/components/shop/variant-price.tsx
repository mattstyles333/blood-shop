"use client";

import Price from "components/price";
import { Product } from "lib/bloodshop/types";
import { useSelectedVariant } from "./add-to-cart";

/**
 * The chosen variant's price; before a choice, the dearest one's, as the template shows the highest.
 * Price and "was" always come from the same variant.
 */
export function VariantPrice({ product }: { product: Product }) {
  const chosen = useSelectedVariant(product.variants);
  const variant =
    chosen ??
    product.variants.find(
      (each) => each.price.amount === product.priceRange.maxVariantPrice.amount,
    );
  const price = variant?.price ?? product.priceRange.maxVariantPrice;
  const was = variant?.compareAtPrice;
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
