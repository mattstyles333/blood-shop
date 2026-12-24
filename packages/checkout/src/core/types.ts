/**
 * What a page reads and does. Every amount and every sentence about one comes from the server:
 * nothing here is added up, converted or formatted.
 */
import type {
  Address,
  AddressInput,
  Cart,
  Country,
  Customer,
  Line,
  Money,
  Order,
  PaymentCode,
  PaymentMethod, WithheldMethod,
  SavedAddress,
  ShippingOption,
  SignedIn,
  Totals,
} from "../../../../sdk/src/generated/types.ts";

export type { Address, AddressInput, Cart, Country, Customer, Line, Money, Order, PaymentCode, PaymentMethod, SavedAddress, ShippingOption, SignedIn, Totals, WithheldMethod };

/**
 * What the shopper does next. `lines`: something in the basket must be changed or removed.
 * `prescription`: a line's lens (or other) form is not complete. `confirming`: money may be
 * moving, show no way to pay. `done`: there is an order to show (`useOrder`).
 */
export type CheckoutStep =
  | "loading"
  | "unavailable"
  | "empty"
  | "lines"
  | "prescription"
  | "sign_in"
  | "approval"
  | "email"
  | "address"
  | "delivery"
  | "payment"
  | "confirming"
  | "done";

/** One of the server's blockers, placed at its step. */
export interface Missing {
  step: CheckoutStep;
  /** The server's code, e.g. `shipping_address_missing`. */
  code: string;
  /** The server's sentence, in the shopper's language. */
  message: string;
  /** The wire name of the field, e.g. `shipping_address.postcode`. */
  field: string | null;
  lineId: string | null;
  /** For an address this market does not serve: the markets that do, for `set({ market })`. */
  markets: string[];
}

export interface CheckoutStatus {
  /** The first step with something to do; `payment` when nothing is missing. */
  step: CheckoutStep;
  /** Everything that stops payment, in step order. */
  missing: Missing[];
  /** A press on Pay would be taken now. */
  ready: boolean;
}

/** A row of the basket, with what the shopper has done and the server has not yet answered. */
export interface BasketLine {
  /** Stable for the life of the row: use as the React key and for `setQuantity` and `remove`. */
  id: string;
  quantity: number;
  /** The server's line; null while it is being added. */
  line: Line | null;
  title: string;
  image: string | null;
  /** The server has not answered yet: its amounts are the old ones, or none. */
  pending: boolean;
}

export interface NewItem {
  variant?: string;
  sku?: string;
  quantity?: number;
  /** The configurator's answers. */
  configuration?: Record<string, unknown>;
  reference?: string;
  /** Shown until the server answers; never sent. */
  title?: string;
  image?: string;
}

/**
 * Something to tell the shopper. `message` is the server's sentence, or null for the few codes the
 * browser raises itself, which the page words: `confirm_remove`, `quantity_range`, `busy_paying`,
 * `total_changed`, `ask_again`, `not_saved`, `check_orders`, `order_placed`, `sign_in`.
 */
export interface Notice {
  place: "cart" | "line" | "item" | "code" | "field" | "pay";
  /** The line id, SKU or variant, code, or field name. */
  ref: string | null;
  code: string;
  message: string | null;
}

/** How a call of the page's own ended. `fields` puts a refusal at its fields. */
export type Result = { ok: true } | { ok: false; code: string; message: string; fields: Record<string, string> };

export interface CheckoutValues {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  shippingAddress: Address | null;
  billingAddress: Address | null;
  poNumber: string;
  note: string;
  marketingConsent: boolean;
}

export type CheckoutFields = Partial<
  Omit<CheckoutValues, "shippingAddress" | "billingAddress"> & {
    shippingAddress: AddressInput;
    billingAddress: AddressInput | null;
    market: string;
    currency: string;
  }
>;

/** A lookup service of the site's own. Without one the page shows the address fields at once. */
export interface AddressSearch {
  suggest(text: string, country: string, signal: AbortSignal): Promise<{ id: string; label: string }[]>;
  pick(id: string, signal: AbortSignal): Promise<Partial<AddressInput>>;
}

export interface SignInState {
  /** Null for a guest, and until a kept session has been read. */
  customer: Customer | null;
  savedAddresses: SavedAddress[];
  /** The address a code was mailed to and waits to be entered. */
  codeSentTo: string | null;
  busy: boolean;
}

export interface PaymentState {
  /** Ways to pay the current total, in the order to show. Wallets of `useExpress` are not in it. */
  methods: PaymentMethod[];
  /** Ways not offered, with why. One with `operation: "carts.request_approval"` is lifted by asking (`requestApproval`). */
  withheld: WithheldMethod[];
  method: PaymentCode | null;
  /** The provider's card fields, drawn where `fieldsRef` was put. */
  fieldsState: "none" | "loading" | "ready" | "failed";
  /** The provider draws its own Pay button: show none of yours. */
  ownButton: boolean;
  /** What a press pays now, the server's words. Null: show no amount. */
  amount: Money | null;
  /** Pay was pressed; the press cannot be repeated. */
  busy: boolean;
  /** The server's sentence about the last try. */
  message: string | null;
  declined: boolean;
}

export interface ExpressState {
  /** `none`: no wallet here, give the room back. */
  state: "loading" | "ready" | "none";
  busy: boolean;
  message: string | null;
}

/** A product bought from its page by wallet, the basket left alone. */
export interface ExpressProduct {
  variant?: string;
  sku?: string;
  quantity?: number;
  configuration?: Record<string, unknown>;
  /** The likely country, to quote delivery before the wallet says. */
  country?: string;
}
