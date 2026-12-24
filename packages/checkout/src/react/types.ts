/** What the hooks return. This is the surface the `ui` layer is built on. */
import type {
  AddressSearch,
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
  searchAddress?: AddressSearch;
  /** How the `test` provider's payment should end (`paid`, `declined`, …). Others ignore it. */
  testOutcome?: () => string | undefined;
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
  add(item: NewItem): void;
  /** 0 removes nothing: it raises `confirm_remove`. */
  setQuantity(lineId: string, quantity: number): void;
  remove(lineId: string): void;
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
  /** The countries of this shop with the address fields of each, in the order to show. */
  countries: Country[];
  searchAddress: AddressSearch | null;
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
  /** Asks the company's approver, when `status.step` is `approval`. */
  requestApproval(note?: string): Promise<Result>;
}

export interface UseOrder {
  /** The order just placed or come back to, or the one asked for. */
  order: Order | null;
  loading: boolean;
  error: Result | null;
  refresh(): void;
  /** Answers what the order still needs (`order.needs`), e.g. a prescription. */
  answer(body: { line_id?: string; answers?: Record<string, unknown> }): Promise<Result>;
  cancel(): Promise<Result>;
  /** Puts its items into the basket again. */
  reorder(): Promise<Result>;
  /** Leaves the order shown: back to an empty or new basket. */
  close(): void;
}

export interface UsePayment extends PaymentState {
  choose(code: PaymentCode): void;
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
export type UsePaymentHook = () => UsePayment;
export type UseExpressHook = (product?: ExpressProduct) => UseExpress;
