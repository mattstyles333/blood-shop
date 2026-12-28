/**
 * The provider and the hooks. One store lives in the provider; a hook draws again when the store
 * changes. Payment fields and wallet buttons go into elements of the page's own tree.
 */
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createStore, type Checkout, type Snapshot } from "../core/index.ts";
import type { AddressSearch, ExpressProduct, ExpressState } from "../core/types.ts";
import type { CheckoutProviderProps, UseCart, UseCheckout, UseExpress, UseOrder, UsePayment } from "./types.ts";

export type * from "./types.ts";
export type * from "../core/types.ts";

const Context = createContext<{ store: Checkout; search: AddressSearch | null } | null>(null);

export function CheckoutProvider(props: CheckoutProviderProps) {
  const latest = useRef(props);
  latest.current = props;
  const [store] = useState(() =>
    createStore({
      url: props.url,
      publishableKey: props.publishableKey,
      ...(props.market && { market: props.market }),
      ...(props.locale && { locale: props.locale }),
      ...(props.returnUrl && { returnUrl: props.returnUrl }),
      testOutcome: () => latest.current.testOutcome?.(),
      onEvent: (event) => latest.current.onEvent?.(event),
      keepTags: (keep, forget) => latest.current.keepTags?.(keep, forget),
      tagsNeedConsent: props.tagsNeedConsent ?? !!props.keepTags,
    }),
  );
  useEffect(() => store.start(), [store]);
  const value = useMemo(() => ({ store, search: props.searchAddress === undefined ? store.addressSearch : props.searchAddress }), [store, props.searchAddress]);
  return createElement(Context.Provider, { value }, props.children);
}

/** What a server-rendered page shows before the browser has read anything. */
let empty: Snapshot | undefined;
const nothing = (store: Checkout) => () => (empty ??= store.getSnapshot());

function useShopStore() {
  const context = useContext(Context);
  if (!context) throw new Error("Put this inside <CheckoutProvider>.");
  const { store } = context;
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, nothing(store));
  return { ...context, snapshot };
}

export function useStore(): import("../core/types.ts").Store | null {
  return useShopStore().snapshot.shop;
}

/** Where the shop's server is, for a part that loads one of its own files. */
export function useServer(): { url: string; publishableKey: string } {
  return useShopStore().store.options;
}

/** Whether the site's visitor has agreed, as `keepTags` was told. */
export function useConsent(): boolean {
  return useShopStore().snapshot.agreed;
}

export function useCart(): UseCart {
  const { store, snapshot } = useShopStore();
  const { cart, lines, count, totals, amountsCurrent, useCredit, saving, offline, notices, changed } = snapshot;
  const { add, setQuantity, remove, updateLine, keepPrice, openLine, lineSaved, lineAnswers, uploadFile, applyCode, removeCode, removeGiftCard, setUseCredit, use, dismiss } = store;
  return { cart, lines, count, totals, amountsCurrent, useCredit, saving, offline, notices, changed, add, setQuantity, remove, updateLine, keepPrice, openLine, lineSaved, lineAnswers, uploadFile, applyCode, removeCode, removeGiftCard, setUseCredit, use, dismiss, refresh: () => void store.refresh() };
}

export function useCheckout(): UseCheckout {
  const { store, snapshot, search } = useShopStore();
  const { set, chooseShipping, chooseDeliveryDay, requestCode, enterCode, signedIn, signOut, buyFor, requestApproval, withdrawApproval, declineApproval, requestQuote, owe } = store;
  const basket = snapshot.cart?.lines.length ? snapshot.cart.id : null;
  useEffect(() => store.begun(), [store, basket]);
  return {
    status: snapshot.status,
    values: snapshot.values,
    set,
    owe,
    countries: snapshot.countries,
    searchAddress: search && ((text, country, signal) => search.suggest(text, country, signal)),
    pickAddress: async (id, signal) => (search ? search.pick(id, signal) : {}),
    shippingOptions: snapshot.cart?.shipping_options ?? [],
    chooseShipping,
    chooseDeliveryDay,
    signIn: snapshot.signIn,
    requestCode,
    enterCode,
    signedIn,
    signOut,
    buyFor,
    requestApproval,
    withdrawApproval,
    declineApproval,
    requestQuote,
  };
}

/** The sign-in alone, for a page that is not the checkout: `useCheckout` also says the checkout was begun. */
export function useSignIn(): Pick<UseCheckout, "signIn" | "requestCode" | "enterCode" | "signOut"> {
  const { store, snapshot } = useShopStore();
  const { requestCode, enterCode, signOut } = store;
  return { signIn: snapshot.signIn, requestCode, enterCode, signOut };
}

/** How often somebody has signed out of this page; for our own order page. */
export function useSignOuts(): number {
  return useShopStore().snapshot.signIn.left;
}

export function useOrder(order?: { id: string; token?: string }): UseOrder {
  const { store, snapshot } = useShopStore();
  const id = order?.id;
  const token = order?.token;
  useEffect(() => void store.showOrder(id, token), [store, id, token]);
  return {
    order: snapshot.order,
    loading: snapshot.orderLoading,
    error: snapshot.orderError,
    refresh: () => void store.showOrder(id ?? snapshot.order?.id, token),
    answer: store.answer,
    requestReturn: store.requestReturn,
    lineAnswers: store.orderLineAnswers,
    uploadFile: store.uploadOrderFile,
    openDocument: store.openDocument,
    cancel: store.cancel,
    reorder: store.reorder,
    close: store.closeOrder,
  };
}

export function usePayment(order?: { id: string; token?: string }): UsePayment {
  const { store, snapshot } = useShopStore();
  const id = order?.id;
  const token = order?.token;
  // Asked again when a press of the basket's ends: an order page is not taken up during one.
  const busy = snapshot.payment.busy || snapshot.status.step === "confirming";
  useEffect(() => {
    if (!id) return;
    store.payFor({ id, ...(token && { token }) });
  }, [store, id, token, busy]);
  useEffect(() => () => void (id && store.payFor()), [store, id]);
  const fieldsRef = useCallback((element: HTMLElement | null) => store.mountFields(element), [store]);
  return { ...snapshot.payment, choose: store.choose, chooseTestOutcome: store.chooseTestOutcome, fieldsRef, pay: store.pay, change: () => void store.changeOrder() };
}

export function useExpress(product?: ExpressProduct): UseExpress {
  const { store, snapshot } = useShopStore();
  const [state, setState] = useState<ExpressState>({ state: "loading", busy: false, message: null });
  const [element, ref] = useState<HTMLElement | null>(null);
  const basket = snapshot.cart;
  // Drawn again for another product, another basket or another sum.
  const wanted = product ? JSON.stringify(product) : basket?.lines.length && basket.status === "open" ? `${basket.id}:${basket.totals.total?.display}:${basket.shipping_options.find((each) => each.selected)?.code ?? ""}` : "";
  useEffect(() => {
    if (!element) return;
    if (!wanted) {
      setState({ state: "none", busy: false, message: null });
      return;
    }
    return store.mountExpress(element, product ? (JSON.parse(wanted) as ExpressProduct) : undefined, (next) => setState({ ...next }));
  }, [store, element, wanted]);
  return { ...state, ref };
}
