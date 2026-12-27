import { readFile } from "node:fs/promises";

/** Read at run time, so one build serves any shop and a new key needs no rebuild. */
export async function shopEnv() {
  const url = process.env.SHOP_URL?.replace(/\/+$/, "");
  const file = process.env.SHOP_PUBLISHABLE_KEY_FILE;
  const key = file
    ? (await readFile(file, "utf8")).trim()
    : process.env.SHOP_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Set SHOP_URL and SHOP_PUBLISHABLE_KEY (see README.md).");
  }
  const publicUrl =
    process.env.SHOP_PUBLIC_URL?.replace(/\/+$/, "") || url;
  return { url, key, publicUrl };
}
