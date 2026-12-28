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
  LineAnswers,
  FileInfo,
  Money as Amount,
  Quote,
  Store,
  ReturnInput,
  Company,
} from "../../../../sdk/src/generated/types.ts";

export type { Address, AddressInput, Cart, Country, Customer, Line, Money, Order, PaymentCode, PaymentMethod, SavedAddress, ShippingOption, SignedIn, Totals, WithheldMethod, FileInfo, LineAnswers, Quote, Store, ReturnInput };

/**
 * What the shopper does next. `lines`: something in the basket must be changed or removed.
 * `prescription`: a line's lens (or other) form is not complete. `confirming`: money may be
 * moving, show no way to pay. `done`: there is an order to show (`useOrder`). `quote`: a line has
 * its price on request and the shop takes quotes: offer `requestQuote`.
 *
 * With one delivery option the server's choice stands: `delivery` is then never a step.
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
  | "quote"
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
  /** Empty while a line the page added without a `title` is on its way. */
  title: string;
  image: string | null;
  /** The price the page passed, until the server answers with its own. */
  price: string | null;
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
  /** Shown until the server answers; never sent. Without them the line keeps their room. */
  title?: string;
  image?: string;
  /** As your page shows it, e.g. `£25.00`. */
  price?: string;
  /**
   * Files that answer the configurator, by the answer they fill, e.g. `rx_photo`. Sent before the
   * line, their ids go into its answers. Kept in this page's memory only: a reload loses them.
   */
  files?: Record<string, NewFile>;
}

export interface NewFile {
  file: Blob;
  purpose: UploadFor["purpose"];
  /** Default `upload`: a file's own name may say whose it is. */
  filename?: string;
}

/**
 * How an `add` ended. `lineId` is the server's (`line.line.id`), which every call here takes; null
 * where the line could not be told from others. `count`: units in the basket as saved. `message` is
 * the server's sentence, or null for a code of the browser's own: `busy_paying`, `check_orders`,
 * `signed_out`, `removed`, `gone`, `file_unreadable`. `file` names the entry of `files` that was refused.
 */
export type Added = { ok: true; lineId: string | null; count: number } | { ok: false; code: string; message: string | null; file?: string };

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
  /** Both in one field, as typed. */
  name: string;
  shippingAddress: (Address & { name: string }) | null;
  billingAddress: (Address & { name: string }) | null;
  poNumber: string;
  note: string;
  marketingConsent: boolean;
}

/** An address as typed: `name`, or `first_name` and `last_name`. */
export type AddressFields = Omit<AddressInput, "first_name" | "last_name"> & { first_name?: string; last_name?: string; name?: string };

export type CheckoutFields = Partial<
  Omit<CheckoutValues, "shippingAddress" | "billingAddress"> & {
    /** Sent as `first_name` and `last_name`; a refusal of either comes back at `name`. */
    name: string;
    shippingAddress: AddressFields;
    billingAddress: AddressFields | null;
    market: string;
    currency: string;
  }
>;

/** An address lookup: the shop's own search, or a service the site brings. */
export interface AddressSearch {
  suggest(text: string, country: string, signal: AbortSignal): Promise<{ id: string; label: string }[]>;
  pick(id: string, signal: AbortSignal): Promise<Partial<AddressInput>>;
}

/** What somebody else (another tab, the shop) changed in the basket after it was shown here. */
export interface BasketChange {
  what: ("email" | "address" | "goods" | "delivery" | "total")[];
  /** What was to be paid before, where that changed. */
  was: string | null;
  /** When it was last noticed. */
  at: number;
}

export interface SignInState {
  /** Null for a guest, and until a kept session has been read. */
  customer: Customer | null;
  savedAddresses: SavedAddress[];
  /** The company the person acts for; null for themselves. */
  company: Company | null;
  /** Rises when the person has left this page: a form forgets what was typed too. */
  left: number;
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
  /** The money for this sum is already taken: there is nothing to type, and a press places the order. */
  taken: boolean;
  /** The provider draws its own Pay button: show none of yours. */
  ownButton: boolean;
  /** What a press pays now, the server's words. Null: show no amount. */
  amount: Money | null;
  /** Pay was pressed; the press cannot be repeated. */
  busy: boolean;
  /** The server's sentence about the last try. */
  message: string | null;
  declined: boolean;
  /** The card field refused what is typed: say so by the card, the order (if one stands) waits. */
  cardWrong: boolean;
  /** How the `test` provider's payment is to end; null with every real provider. */
  testOutcome: string | null;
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

/** What of a line can be changed besides how many there are. */
export interface LineChange {
  /** The buyer's own reference; empty text clears it. */
  reference?: string;
  /** The configurator's answers, all of them. */
  configuration?: Record<string, unknown>;
}

export type Failure = Extract<Result, { ok: false }>;
export type AnswersResult = { ok: true; answers: LineAnswers } | Failure;
export type UploadResult = { ok: true; file: FileInfo } | Failure;
/** `token` is sent as `Quote-Token` by whatever shows the quote. */
export type QuoteResult = { ok: true; quote: Quote; token: string } | Failure;

export interface UploadFor {
  /** What the file is for, usually the configurator step's id. */
  purpose: string;
  /** Default: the `File`'s own name. */
  filename?: string;
}

/**
 * What a shop may measure, behind its own consent: nothing here is sent anywhere. Never a name,
 * an address, an email, a reference or anything of a prescription.
 */
export type ShopEvent =
  | { type: "added" | "removed"; sku: string | null; variant: string | null; quantity: number; total: Amount | null }
  | { type: "checkout_begun"; count: number; total: Amount | null; codes: string[] }
  | { type: "delivery_chosen"; code: string; amount: Amount | null }
  | { type: "payment_tried"; method: PaymentCode; total: Amount | null }
  | { type: "declined"; method: PaymentCode | null }
  /** The order is placed and taken. `paymentStatus` is `on_account` for one put on account. */
  | { type: "paid"; number: string | null; total: Amount | null; codes: string[]; paymentStatus: string };
