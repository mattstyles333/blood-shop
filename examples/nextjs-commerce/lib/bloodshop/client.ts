import { connection } from "next/server";
import { createShop, ShopProblem } from "../../../../sdk/src/index";
import { shopEnv } from "./env";

/**
 * The shop as the server reads it, with the publishable key. Answers are kept for a minute under
 * `tag`, so a changed product shows within a minute, or at once through `/api/revalidate`.
 */
export async function shop(tag: string) {
  // Nothing is read while building: the shop and its key are known at run time only.
  await connection();
  const { url, key, publicUrl } = await shopEnv();
  const client = createShop({
    url,
    key,
    fetch: (input, init) =>
      fetch(input, { ...init, next: { revalidate: 60, tags: [tag] } }),
  });
  return { client, publicUrl };
}

/** `undefined` for what the shop does not have. */
export async function found<T>(reply: Promise<T>): Promise<T | undefined> {
  try {
    return await reply;
  } catch (error) {
    if (error instanceof ShopProblem && error.status === 404) return undefined;
    throw error;
  }
}
