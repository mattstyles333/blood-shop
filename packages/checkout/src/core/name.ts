/**
 * One "name" field over the server's two. The last word is the last name; one word is a first
 * name alone, which the server refuses where a last name is needed.
 */
export function splitName(full: string): { first_name: string; last_name: string } {
  const words = full.trim().split(/\s+/);
  const last_name = words.length > 1 ? words.pop()! : "";
  return { first_name: words.join(" "), last_name };
}

/** What the field shows: the text as typed, while it still says what the server has. */
export function fullName(typed: string | undefined, first: string | null | undefined, last: string | null | undefined): string {
  if (typed !== undefined) {
    const split = splitName(typed);
    if (split.first_name === (first ?? "") && split.last_name === (last ?? "")) return typed;
  }
  return [first, last].filter(Boolean).join(" ");
}

/** `shipping_address.last_name` is the shopper's `shipping_address.name`. */
export const namePath = (path: string) => path.replace(/(^|\.)(first_name|last_name)$/, "$1name");
