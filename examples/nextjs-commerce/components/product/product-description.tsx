import { AddToCart } from "components/shop/add-to-cart";
import { VariantPrice } from "components/shop/variant-price";
import Prose from "components/prose";
import { Product } from "lib/bloodshop/types";
import { VariantSelector } from "./variant-selector";

export function ProductDescription({ product }: { product: Product }) {
  return (
    <>
      <div className="mb-6 flex flex-col border-b pb-6 dark:border-neutral-700">
        <h1 className="mb-2 text-5xl font-medium">{product.title}</h1>
        <VariantPrice product={product} />
      </div>
      <VariantSelector options={product.options}
        variants={product.variants} />
      {product.descriptionHtml ? (
        <Prose
          className="mb-6 text-sm leading-tight dark:text-white/[60%]"
          html={product.descriptionHtml}
        />
      ) : null}
      <AddToCart product={product} />
    </>
  );
}
