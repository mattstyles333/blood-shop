/**
 * What a site gets in its one file: the pages, the provider with its hooks, and the bare store.
 * `tools/site-package.sh` builds it. The two functions below are typed by hand: the types they
 * have inside the repository name the whole client, with every staff operation.
 */
import type { ReactElement } from "react";
import { createStore as makeStore, type Options, type Snapshot } from "../src/core/index.ts";
import { CheckoutProvider as Provider, type CheckoutProviderProps, type UseCart } from "../src/react/index.ts";

export * from "../src/ui/index.ts";
export {
  useCart,
  useCheckout,
  useExpress,
  useOrder,
  usePayment,
  useServer,
  useStore,
} from "../src/react/index.ts";
export type * from "../src/react/types.ts";
export type * from "../src/core/types.ts";
export type { Options, Snapshot };

/** The store without React: for a part of a page that only puts something into the basket. */
export interface Checkout extends Pick<UseCart, "add" | "setQuantity" | "remove" | "uploadFile" | "dismiss"> {
  /** Reads the basket and listens to the other tabs; what it returns stops that. */
  start(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): Snapshot;
}

export const createStore: (options: Options) => Checkout = makeStore;

export const CheckoutProvider: (props: CheckoutProviderProps) => ReactElement = Provider;
