import { marked } from "marked";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import type { MenuEntry, Shop } from "../../../../sdk/src/index";
import { BEST_SELLING, TAGS } from "../constants";
import { found, shop } from "./client";
import {
  reshapeCard,
  reshapeCollection,
  reshapeProduct,
  seoTexts,
} from "./reshape";
import type { Collection, Menu, Page, Product } from "./types";

type ProductQuery = NonNullable<Parameters<Shop["products"]["list"]>[0]>;

/** Homepage collections only fill the tiles: they are not offered as a filter. */
const HIDDEN_COLLECTION = /^(homepage|hidden)-/;

function sort(sortKey?: string, reverse?: boolean): ProductQuery["sort"] {
  if (sortKey === "PRICE") return reverse ? "price_desc" : "price_asc";
  if (sortKey === "CREATED_AT") return "newest";
  if (sortKey === "BEST_SELLING" && BEST_SELLING) {
    return "best_selling" as ProductQuery["sort"];
  }
  return undefined;
}

/** Every product a query gives, page after page. */
async function list(query: ProductQuery): Promise<Product[]> {
  const { client, publicUrl } = await shop(TAGS.products);
  const products: Product[] = [];
  let cursor: string | undefined;
  do {
    const reply = await client.products.list({
      ...query,
      limit: 100,
      ...(cursor && { cursor }),
    });
    products.push(
      ...reply.data.map((card) => reshapeCard(card, publicUrl)),
    );
    cursor = reply.page.next_cursor ?? undefined;
  } while (cursor);
  return products;
}

export async function getProducts({
  query,
  reverse,
  sortKey,
}: {
  query?: string;
  reverse?: boolean;
  sortKey?: string;
}): Promise<Product[]> {
  const order = sort(sortKey, reverse);
  return list({ ...(query && { q: query }), ...(order && { sort: order }) });
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  const { client, publicUrl } = await shop(TAGS.products);
  const product = await found(client.products.get(handle));
  return product && reshapeProduct(product, publicUrl);
}

/** The products the shop linked to this one, else others of its collection. */
export async function getProductRecommendations(
  handle: string,
): Promise<Product[]> {
  const { client, publicUrl } = await shop(TAGS.products);
  const product = await found(client.products.get(handle));
  if (!product) return [];
  const linked = product.links
    .filter((link) => link.kind !== "replaces")
    .map((link) => reshapeCard(link.product, publicUrl));
  if (linked.length) return linked;
  const near = product.collections.find(
    (collection) => !HIDDEN_COLLECTION.test(collection.handle),
  );
  const others = near ? await list({ collection: near.handle }) : [];
  return others.filter((other) => other.handle !== handle).slice(0, 10);
}

export async function getCollection(
  handle: string,
): Promise<Collection | undefined> {
  const { client } = await shop(TAGS.collections);
  const collection = await found(client.collections.get(handle));
  return collection && reshapeCollection(collection);
}

export async function getCollectionProducts({
  collection,
  reverse,
  sortKey,
}: {
  collection: string;
  reverse?: boolean;
  sortKey?: string;
}): Promise<Product[]> {
  const order = sort(sortKey, reverse);
  // A collection the shop does not have holds nothing, as the template expects.
  return (await found(list({ collection, ...(order && { sort: order }) }))) ?? [];
}

export async function getCollections(): Promise<Collection[]> {
  const { client } = await shop(TAGS.collections);
  const { data } = await client.collections.list();
  const all: Collection = {
    handle: "",
    title: "All",
    description: "All products",
    seo: { title: "All", description: "All products" },
    path: "/search",
    updatedAt: new Date().toISOString(),
  };
  const shown = data
    .filter((collection) => !HIDDEN_COLLECTION.test(collection.handle))
    .sort((a, b) => a.position - b.position)
    .map(reshapeCollection);
  return [all, ...shown];
}

function menuPath({ kind, handle, url }: MenuEntry): string {
  if (handle && kind === "collection") return `/search/${handle}`;
  if (handle && kind === "product") return `/product/${handle}`;
  if (handle && kind === "page") return `/${handle}`;
  return url.replace("/collections/", "/search/").replace("/pages/", "/");
}

/** The shop's menu of that name; without one, its collections (header) or its pages (footer). */
export async function getMenu(handle: string): Promise<Menu[]> {
  const { client } = await shop(TAGS.collections);
  const menu = await found(client.menus.get(handle));
  if (menu) {
    return menu.items.map((item) => ({
      title: item.label,
      path: menuPath(item),
    }));
  }
  if (handle === "footer") {
    const pages = await getPages();
    return [
      { title: "Home", path: "/" },
      ...pages.map((page) => ({ title: page.title, path: `/${page.handle}` })),
    ];
  }
  // "All" is the logo's neighbour and the search page's first filter already.
  const [, ...collections] = await getCollections();
  return collections.map(({ title, path }) => ({ title, path }));
}

export async function getPage(handle: string): Promise<Page | undefined> {
  const { client } = await shop(TAGS.pages);
  const page = await found(client.pages.get(handle));
  if (!page) return undefined;
  return {
    id: page.handle,
    handle: page.handle,
    title: page.title,
    body: await marked.parse(page.body_markdown),
    bodySummary: page.summary ?? "",
    seo: {
      title: seoTexts(page.seo).title || page.title,
      description: seoTexts(page.seo).description || page.summary || "",
    },
    createdAt: page.published_at ?? page.updated_at,
    updatedAt: page.updated_at,
  };
}

/** The pages without their bodies: for the footer and the sitemap. */
export async function getPages(): Promise<Page[]> {
  const { client } = await shop(TAGS.pages);
  const { data } = await client.pages.list({ limit: 100 });
  return data.map((page) => ({
    id: page.handle,
    handle: page.handle,
    title: page.title,
    body: "",
    bodySummary: page.summary ?? "",
    createdAt: page.published_at ?? page.updated_at,
    updatedAt: page.updated_at,
  }));
}

/** A webhook of the shop (`product.updated`, …) sent to `/api/revalidate?secret=…`. */
export async function revalidate(req: NextRequest): Promise<NextResponse> {
  const secret = req.nextUrl.searchParams.get("secret");
  if (!secret || secret !== process.env.REVALIDATION_SECRET) {
    return NextResponse.json({ status: 401 }, { status: 401 });
  }
  const event = (await req.json().catch(() => null)) as { type?: string } | null;
  const kind = event?.type?.split(".")[0];
  const tag =
    kind === "product"
      ? TAGS.products
      : kind === "collection"
        ? TAGS.collections
        : kind === "page"
          ? TAGS.pages
          : null;
  if (tag) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ status: 200, revalidated: !!tag });
}
