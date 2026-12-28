/** The way out of a page with nothing more to do on it. */
import { useShell } from "../shop.tsx";
import { useWords } from "../words.ts";

/**
 * "Back to the shop" where the shop's address was given (`shopUrl`), nothing where it was given
 * empty, else "Continue shopping" to `continueUrl`, if the page has one.
 */
export function Leave({ continueUrl, className }: { continueUrl?: string; className?: string }) {
  const say = useWords();
  const { shopUrl } = useShell();
  const to = shopUrl ?? continueUrl;
  if (!to) return null;
  return (
    <a className={className} href={to}>
      {say(shopUrl ? "back.the.shop" : "empty.keep")}
    </a>
  );
}
