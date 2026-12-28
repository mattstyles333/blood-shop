/** `<BloodShop>`: the provider, the brand's colours and type, and the words, around any of the pages. */
import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { CheckoutProvider, useStore } from "../react/index.ts";
import type { CheckoutProviderProps } from "../react/types.ts";
import type { Store } from "../core/types.ts";
import { faces, variables } from "./brand.ts";
import { PartsContext, type Parts } from "./context.ts";
import { Choice } from "./parts/choice.tsx";
import { Field, Select } from "./parts/field.tsx";
import { LineExtra, Lines } from "./parts/lines.tsx";
import { Money } from "./parts/money.tsx";
import { Notice } from "./parts/notice.tsx";
import { PayBar } from "./parts/paybar.tsx";
import { Sheet } from "./parts/sheet.tsx";
import { Wallets } from "./parts/wallets.tsx";
import { readWords, saying, WordsContext, type Words, type WordsReply } from "./words.ts";

export interface BloodShopProps extends CheckoutProviderProps {
  /** Your own sentence for any key, over the shop's. */
  words?: Words;
  /** Your own part in place of any of ours. */
  components?: Partial<Parts>;
  /** Room kept at the bottom of a phone, for a bar of the site's own such as a cookie banner. */
  bottomInset?: number;
  /** For a page drawn on a server: what it read there, so that both sides paint the same. */
  initial?: { brand?: Store["brand"]; words?: WordsReply };
  /**
   * Wallet buttons in the basket drawer load the payment provider. `after_consent`: only once the
   * site has called `keepTags`' `keep`. The checkout page has them whatever this says.
   */
  drawerWallets?: "always" | "after_consent" | "never";
  /** False: no logo row of ours on the checkout, the order page and the drawer. */
  head?: boolean;
  /**
   * Your shop's address. Given, "Back to the shop" leads there from the thank-you page, the order
   * page and where a payment ends without an order; empty, those pages lead nowhere. Left out, they
   * are as without it, with "Continue shopping" to `continueUrl` where there is one. Its path (`/uk`)
   * also starts the links to the shop's own pages, such as the policies.
   */
  shopUrl?: string;
  /** The host's own page, inside the provider and outside our styles, beside e.g. a basket drawer. */
  around?: ReactNode;
}

export const ShellContext = createContext<{ bottomInset: number; head: boolean; drawerWallets: NonNullable<BloodShopProps["drawerWallets"]>; shopUrl?: string | undefined; pagesUrl?: string | undefined }>({ bottomInset: 0, head: true, drawerWallets: "always" });
export const useShell = () => useContext(ShellContext);

/** A page of the shop from its path (`/pages/returns`): under `shopUrl`'s own path, such as `/uk`. */
export function usePage(): (url: string) => string {
  const { shopUrl, pagesUrl = shopUrl } = useShell();
  const base = pagesUrl?.split(/[?#]/)[0]!.replace(/\/+$/, "") ?? "";
  return (url) => (url.startsWith("/") && !url.startsWith("//") ? base + url : url);
}

const PARTS: Parts = { Field, Select, Choice, Money, Lines, LineExtra, Notice, Sheet, PayBar, Wallets };

function Shell({ url, publishableKey, locale, words, components, initial, children }: BloodShopProps) {
  const store = useStore();
  const [read, setRead] = useState<WordsReply | null>(initial?.words ?? null);
  useEffect(() => {
    if (initial?.words) return;
    const stop = new AbortController();
    let wait = 1000;
    let timer: ReturnType<typeof setTimeout>;
    const get = () =>
      readWords(url, publishableKey, locale ?? document.documentElement.lang, stop.signal).then(setRead, () => {
        if (!stop.signal.aborted) timer = setTimeout(get, (wait *= 2));
      });
    void get();
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [url, publishableKey, locale, initial?.words]);
  const say = useMemo(() => saying({ ...read?.words, ...words }, read?.locale ?? locale ?? "en-GB", !!read), [read, words, locale]);
  const parts = useMemo(() => ({ ...PARTS, ...components }), [components]);
  const brand = store?.brand ?? initial?.brand;
  const fonts = brand ? faces(brand) : "";
  return (
    <div className="bsc" lang={say.locale} style={brand ? (variables(brand) as CSSProperties) : undefined}>
      {fonts && <style dangerouslySetInnerHTML={{ __html: fonts }} />}
      <WordsContext.Provider value={say}>
        <PartsContext.Provider value={parts}>{children}</PartsContext.Provider>
      </WordsContext.Provider>
    </div>
  );
}

export function BloodShop(props: BloodShopProps & { children: ReactNode }) {
  const { words: _words, components: _components, bottomInset = 0, head = true, drawerWallets = "always", initial: _initial, around, shopUrl, children, ...provider } = props;
  const shell = useMemo(() => ({ bottomInset, head, drawerWallets, shopUrl }), [bottomInset, head, drawerWallets, shopUrl]);
  return (
    <CheckoutProvider {...provider}>
      <ShellContext.Provider value={shell}>
        {around}
        <Shell {...props}>{children}</Shell>
      </ShellContext.Provider>
    </CheckoutProvider>
  );
}
