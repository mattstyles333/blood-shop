/** What the hooks return. This is the surface the `ui` layer is built on. */
import type {
  Added,
  AddressSearch,
  AnswersResult,
  BasketChange,
  LineChange,
  ReturnInput,
  QuoteResult,
  ShopEvent,
  Store,
  UploadFor,
  UploadResult,
  BasketLine,
  Cart,
  CheckoutFields,
  CheckoutStatus,
  CheckoutValues,
  Country,
  ExpressProduct,
  ExpressState,
  NewItem,
  Notice,
  Order,
  PaymentCode,
  PaymentState,
  Result,
  ShippingOption,
  SignedIn,
  SignInState,
  Totals,
} from "../core/types.ts";

export interface CheckoutProviderProps {
  /** Where the shop server is. */
  url: string;
  /** The publishable key, `pk_…`. */
  publishableKey: string;
  market?: string;
  locale?: string;
  /** Where a bank's page or a wallet sends the shopper back. Default: the page's own address. */
  returnUrl?: string;
  /** A lookup of the site's own. Left out, the shop's search is used; null shows the address fields at once. */
  searchAddress?: AddressSearch | null;
  /** How the `test` provider's payment should end (`paid`, `declined`, …). Others ignore it. */
  testOutcome?: () => string | undefined;
  /** For the shop's own measuring, behind its own consent. */
  onEvent?: (event: ShopEvent) => void;
  /**
   * Called once with `keep` and `forget`. A site that gives it asks for consent: call `keep` when the
   * visitor has agreed (at once if they already had), and the `utm_` tags of the address go with a
   * new cart and are kept for 30 days. Before that a new cart takes only tags an earlier yes kept.
   * Without `keepTags` they go with a cart made on this page view and are not kept. Call `forget` when they take consent back: the kept tags and those of this page
   * are deleted and go with no new cart; a discount code stays. A later `keep` keeps this address's
   * tags again.
   */
  keepTags?: (keep: () => void, forget: () => void) => void;
  /** Read once. Unset: true when `keepTags` is given. */
  tagsNeedConsent?: boolean;
  children: import("react").ReactNode;
}

export interface UseCart {
  /** The cart as the server gave it last: discounts, gift cards, credit, taxes, delivery words. */
  cart: Cart | null;
  lines: BasketLine[];
  /** Units, with what is still on its way. */
  count: number;
  totals: Totals | null;
  /** False while a change is on its way: dim the amounts, never work one out. */
  amountsCurrent: boolean;
  /** Whether store credit is ticked, also before the server has answered. */
  useCredit: boolean;
  saving: boolean;
  offline: boolean;
  notices: Notice[];
  /**
   * What another tab or the shop changed after it was shown here. Say it: the press under way was
   * dropped, and the next one agrees to it. Null when there is nothing to say.
   */
  changed: BasketChange | null;
  /**
   * The one way to put goods into the basket: it makes the basket where there is none. Settles once
   * the shop has saved or refused the line, and never rejects. While an answer is lost it stays open
   * and `offline` is true: the line is sent again by itself, so do not call it twice.
   */
  add(item: NewItem): Promise<Added>;
  /** 0 removes nothing: it raises `confirm_remove`. */
  setQuantity(lineId: string, quantity: number): void;
  remove(lineId: string): void;
  /** The line's reference or answers. A gift card's recipient cannot be changed: remove and add. */
  updateLine(lineId: string, change: LineChange): Promise<Result>;
  /** Takes the new price of a line whose price moved; until then `line.was` stays set. */
  keepPrice(lineId: string): Promise<void>;
  /**
   * Call before `<shop-configurator line="…">` opens on a line: ends an unpaid order and saves what
   * is queued. The id for `line`, or null when it cannot be changed now (a notice says why).
   */
  openLine(lineId: string): Promise<string | null>;
  /** Call with that id at the form's `shop:added`: the basket is read again. */
  lineSaved(line: string): Promise<void>;
  /** What was entered on a line. */
  lineAnswers(lineId: string): Promise<AnswersResult>;
  /** A file for a line's answers, e.g. a prescription photo: put `file.id` into `configuration`. */
  uploadFile(file: Blob, to: UploadFor): Promise<UploadResult>;
  /** A `?discount=` in the page's address is applied by itself, as the basket drawer does. */
  applyCode(code: string): Promise<Result>;
  removeCode(code: string): void;
  removeGiftCard(id: string): void;
  setUseCredit(use: boolean): void;
  /** Takes over a basket the shop's own server made. */
  use(basket: { id: string; token: string }): void;
  dismiss(notice: Notice): void;
  refresh(): void;
}

export interface UseCheckout {
  status: CheckoutStatus;
  /** As the server has them, with what was just typed and is on its way. */
  values: CheckoutValues;
  /** Saves fields. A refusal's sentences come back by field and nothing typed is lost. */
  set(fields: CheckoutFields): Promise<Result>;
  /**
   * Say true while the form shows something else than was saved (an address being typed, or with a
   * field emptied), false once it is saved. Until then no button pays, a provider's own neither.
   */
  owe(is: boolean): void;
  /** The countries of this shop with the address fields of each, in the order to show. */
  countries: Country[];
  /** Lines that match what is typed; an empty list means show the address fields. Null: there is no search. */
  searchAddress: AddressSearch["suggest"] | null;
  /** The address of a line of `searchAddress`; without a `line1` it could not be had. */
  pickAddress: AddressSearch["pick"];
  shippingOptions: ShippingOption[];
  chooseShipping(code: string): void;
  chooseDeliveryDay(day: string): void;
  signIn: SignInState;
  requestCode(email: string): Promise<Result>;
  enterCode(code: string): Promise<Result>;
  /** For a site with a sign-in of its own: the reply of `POST /v1/auth/sessions`. */
  signedIn(reply: SignedIn): void;
  /** Forgets the person and everything kept of them, at once. */
  signOut(): void;
  /** When `status.missing` has `cart_not_for_company`: the basket goes to `signIn.company`, or with false the person buys for themselves. */
  buyFor(company: boolean): Promise<Result>;
  /** Asks the company's approver, when `status.step` is `approval`. */
  requestApproval(note?: string): Promise<Result>;
  /** Takes the asking back. */
  withdrawApproval(): Promise<Result>;
  /** The approver says no. */
  declineApproval(message?: string): Promise<Result>;
  /** When `status.step` is `quote`. The basket stays full afterwards: say so. */
  requestQuote(note?: string): Promise<QuoteResult>;
}

export interface UseOrder {
  /** The order just placed or come back to, or the one asked for. */
  order: Order | null;
  loading: boolean;
  error: Result | null;
  refresh(): void;
  /** Answers what the order still needs (`order.needs`), e.g. a prescription. */
  answer(body: { line_id?: string; answers?: Record<string, unknown> }): Promise<Result>;
  /** What was entered on a line of the order. */
  lineAnswers(lineId: string): Promise<AnswersResult>;
  /** A file for `answer`, e.g. a prescription sent after ordering. */
  uploadFile(file: Blob, to: UploadFor): Promise<UploadResult>;
  /** Opens an invoice or other document of `order.documents`. Call from the press itself. */
  openDocument(id: string): Promise<Result>;
  /** Asks to send items back; the request shows in `order.returns`. */
  requestReturn(body: ReturnInput): Promise<Result>;
  cancel(): Promise<Result>;
  /** Puts its items into the basket again. */
  reorder(): Promise<Result>;
  /** Leaves the order shown: back to an empty or new basket. */
  close(): void;
}

export interface UsePayment extends PaymentState {
  choose(code: PaymentCode): void;
  /** `paid`, `declined`, `redirect` or `timeout`: offer them only while `testOutcome` is not null. */
  chooseTestOutcome(outcome: string): void;
  /** Put on an empty element of the page's own tree (not in a shadow root): card fields go there. */
  fieldsRef(element: HTMLElement | null): void;
  /** Call from the press itself. The outcome shows in `status` and in this state. */
  pay(): void;
  /** Ends an unpaid order so the basket can be changed again. */
  change(): void;
}

export interface UseExpress extends ExpressState {
  /** Put on an empty element of the page's own tree: the wallet buttons go there. */
  ref(element: HTMLElement | null): void;
}

export type UseCartHook = () => UseCart;
export type UseCheckoutHook = () => UseCheckout;
export type UseOrderHook = (order?: { id: string; token?: string }) => UseOrder;
/** With an order, pays that unpaid order (an order page); without, the basket. One per page. */
export type UsePaymentHook = (order?: { id: string; token?: string }) => UsePayment;
/** `GET /v1/store`: brand, contact, policies, locales, payment methods. Null until read. */
export type UseStoreHook = () => Store | null;
export type UseExpressHook = (product?: ExpressProduct) => UseExpress;
