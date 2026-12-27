import { ReadonlyURLSearchParams } from "next/navigation";

export const siteName = process.env.SITE_NAME || "Blood Shop";

/** Where this storefront is served, for absolute addresses (sitemap, link previews). */
export const baseUrl = process.env.SITE_URL || "http://localhost:3000";

export const createUrl = (
  pathname: string,
  params: URLSearchParams | ReadonlyURLSearchParams,
) => {
  const paramsString = params.toString();
  const queryString = `${paramsString.length ? "?" : ""}${paramsString}`;

  return `${pathname}${queryString}`;
};

