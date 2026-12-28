import { marked } from "marked";
import type {
  Collection as ShopCollection,
  Money as ShopMoney,
  Price,
  Product as ShopProduct,
  ProductCard,
} from "../../../../sdk/src/index";
import { siteName } from "../utils";
import type { Collection, Image, Money, Product } from "./types";

const NO_IMAGE: Image = { url: "", altText: "", width: 0, height: 0 };
const GONE = ["out_of_stock", "unavailable"];
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

/**
 * The template formats money itself, from major units. No price is an empty `amount`, never 0.
 */
export function money(value: ShopMoney | null, currency = "GBP"): Money {
  const code = value?.currency ?? currency;
  const digits = new Intl.NumberFormat("en", {
    style: "currency",
    currency: code,
  }).resolvedOptions().maximumFractionDigits!;
  return {
    amount: value ? (value.amount / 10 ** digits).toFixed(digits) : "",
    currencyCode: code,
  };
}

/** The `seo` object of a product or collection, as far as its texts were written. */
export const seoTexts = (seo: unknown) => {
  const texts = (seo ?? {}) as { title?: string; description?: string };
  // The layout puts the site's name after every title: one already written there is dropped.
  const suffix = ` | ${siteName}`;
  return texts.title?.endsWith(suffix)
    ? { ...texts, title: texts.title.slice(0, -suffix.length) }
    : texts;
};

const compareAt = (price: Price) =>
  price.compare_at ? money(price.compare_at) : null;

/** A picture's address for the browser. `#w=`, never sent, tells the image loader its width. */
function image(
  media: { url: string; alt: string; width: number | null; height: number | null },
  publicUrl: string,
  title: string,
): Image {
  const url = new URL(media.url, `${publicUrl}/`);
  if (media.width) url.hash = `w=${media.width}`;
  return {
    url: url.href,
    altText: media.alt || title,
    width: media.width ?? 1200,
    height: media.height ?? 1200,
  };
}

export function reshapeCard(card: ProductCard, publicUrl: string): Product {
  const unit = money(card.price.unit);
  const picture = card.image
    ? image(card.image, publicUrl, card.title)
    : NO_IMAGE;
  return {
    id: card.handle,
    handle: card.handle,
    title: card.title,
    availableForSale:
      !!card.price.unit && !GONE.includes(card.availability.status),
    description: card.subtitle ?? "",
    descriptionHtml: "",
    options: [],
    priceRange: { maxVariantPrice: unit, minVariantPrice: unit },
    priceFrom: card.price.status === "from",
    compareAtPrice: compareAt(card.price),
    variants: [],
    featuredImage: picture,
    images: [picture],
    seo: { title: card.title, description: card.subtitle ?? "" },
    tags: [],
    updatedAt: "",
    buyable: !card.requires_configuration,
  };
}

export function reshapeProduct(
  product: ShopProduct,
  publicUrl: string,
): Product {
  const media = product.media.filter((each) => each.kind === "image");
  // One picture may be given to several variants (each size of a colour): it is shown once.
  const pictures = [...new Map(media.map((each) => [each.url, each])).values()];
  const images = pictures.map((each) => image(each, publicUrl, product.title));
  const variants = product.variants.map((variant) => {
    // Its own picture, else one of a variant with the same first option (the same colour).
    const first = product.options[0]?.code;
    const alike = product.variants.filter(
      (other) =>
        first && other.options[first] === variant.options[first],
    );
    const shot =
      media.find((each) => each.variant_id === variant.id) ??
      media.find((each) => alike.some((other) => other.id === each.variant_id));
    const own = pictures.findIndex((each) => each.url === shot?.url);
    return {
      id: variant.id,
      title: variant.title,
      availableForSale:
        !!variant.price.unit && !GONE.includes(variant.availability.status),
      selectedOptions: product.options.flatMap((option) => {
        const value = option.values.find(
          (each) => each.code === variant.options[option.code],
        );
        return value ? [{ name: option.label, value: value.label }] : [];
      }),
      price: money(variant.price.unit),
      compareAtPrice: compareAt(variant.price),
      imageIndex: own < 0 ? null : own,
    };
  });
  const prices = variants
    .map((variant) => variant.price)
    .filter((price) => price.amount !== "")
    .sort((a, b) => Number(a.amount) - Number(b.amount));
  const unit = money(product.price.unit);
  // Markdown or HTML, whichever the shop holds.
  const descriptionHtml = marked.parse(product.description, { async: false });
  // Plain text for `<meta>` and JSON-LD: without tags, and with `marked`'s entities read back.
  const description = descriptionHtml
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, name: keyof typeof ENTITIES) => ENTITIES[name],
    )
    .replace(/\s+/g, " ")
    .trim();
  return {
    id: product.handle,
    handle: product.handle,
    title: product.title,
    availableForSale: variants.some((variant) => variant.availableForSale),
    description,
    descriptionHtml,
    options: product.options.map((option) => ({
      id: option.code,
      name: option.label,
      values: option.values.map((value) => value.label),
    })),
    priceRange: {
      minVariantPrice: prices[0] ?? unit,
      maxVariantPrice: prices[prices.length - 1] ?? unit,
    },
    priceFrom:
      product.price.status === "from" ||
      new Set(prices.map((price) => price.amount)).size > 1,
    compareAtPrice: compareAt(product.price),
    variants,
    featuredImage: images[0] ?? NO_IMAGE,
    images,
    seo: {
      title: seoTexts(product.seo).title || product.title,
      description: seoTexts(product.seo).description || description,
    },
    tags: [],
    updatedAt: "",
    buyable: !product.requires_configuration,
  };
}

export const reshapeCollection = (collection: ShopCollection): Collection => ({
  handle: collection.handle,
  title: collection.title,
  description: collection.description,
  seo: {
    title: seoTexts(collection.seo).title || collection.title,
    description: seoTexts(collection.seo).description || collection.description,
  },
  path: `/search/${collection.handle}`,
  updatedAt: new Date().toISOString(),
});
