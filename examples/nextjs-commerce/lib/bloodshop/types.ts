/** The shapes the template's pages and components read. */
export type Money = { amount: string; currencyCode: string };
export type Image = { url: string; altText: string; width: number; height: number };
export type SEO = { title: string; description: string };
export type Menu = { title: string; path: string };

export type ProductOption = { id: string; name: string; values: string[] };

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
  price: Money;
  compareAtPrice: Money | null;
  /** Where in `Product.images` the variant's own picture is. */
  imageIndex: number | null;
};

export type Product = {
  /** The handle: our API reads a product by handle. A variant's `id` goes into the basket. */
  id: string;
  handle: string;
  availableForSale: boolean;
  title: string;
  description: string;
  descriptionHtml: string;
  options: ProductOption[];
  priceRange: { maxVariantPrice: Money; minVariantPrice: Money };
  /** The price shown is the lowest of several, to be said as "From …". */
  priceFrom: boolean;
  compareAtPrice: Money | null;
  /** Empty on a card of a list: nothing there reads them. */
  variants: ProductVariant[];
  featuredImage: Image;
  images: Image[];
  seo: SEO;
  tags: string[];
  updatedAt: string;
  /** False where it takes choices first (a configurator), which this template does not draw. */
  buyable: boolean;
};

export type Collection = {
  handle: string;
  title: string;
  description: string;
  seo: SEO;
  path: string;
  updatedAt: string;
};

export type Page = {
  id: string;
  title: string;
  handle: string;
  body: string;
  bodySummary: string;
  seo?: SEO;
  createdAt: string;
  updatedAt: string;
};
