"use client";

import { PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { Product, ProductVariant } from "lib/bloodshop/types";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { intent, useShop } from "./provider";

/** The variant the address's parameters name, or the only one there is. */
export function useSelectedVariant(
  variants: ProductVariant[],
): ProductVariant | undefined {
  const searchParams = useSearchParams();
  if (variants.length === 1) return variants[0];
  return variants.find((variant) =>
    variant.selectedOptions.every(
      (option) => option.value === searchParams.get(option.name.toLowerCase()),
    ),
  );
}

export function AddToCart({ product }: { product: Product }) {
  const { add, warm } = useShop();
  const variant = useSelectedVariant(product.variants);
  const unpriced =
    (variant?.price ?? product.priceRange.minVariantPrice).amount === "";
  const soldOut = variant
    ? !variant.availableForSale
    : !product.availableForSale && !unpriced;
  const disabled = soldOut || unpriced || !product.buyable || !variant;

  const press = async () => {
    if (!variant) return;
    const added = await add({
      variant: variant.id,
      title: product.title,
      image: variant.imageIndex === null
        ? product.featuredImage.url
        : product.images[variant.imageIndex]!.url,
    });
    if (!added.ok && added.message) toast.error(added.message);
  };

  return (
    <button
      type="button"
      onClick={press}
      {...intent(warm)}
      disabled={disabled}
      aria-label={!variant && !soldOut ? "Please select an option" : undefined}
      className={clsx(
        "relative flex w-full items-center justify-center rounded-full bg-blue-600 p-4 tracking-wide text-white",
        disabled ? "cursor-not-allowed opacity-60" : "hover:opacity-90",
      )}
    >
      {soldOut || unpriced || !product.buyable ? null : (
        <div className="absolute left-0 ml-4">
          <PlusIcon className="h-5" />
        </div>
      )}
      {!product.buyable
        ? "Chosen With The Shop's Form"
        : soldOut
          ? "Out Of Stock"
          : unpriced
            ? "Price on request"
            : "Add To Cart"}
    </button>
  );
}
