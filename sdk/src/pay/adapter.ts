/**
 * What every way of paying in the page looks like to the cart (contract sections 17 and 18): one
 * file per provider, `sdk/src/pay/<provider>.ts`, exporting `adapter: PayAdapter`. Each is built
 * on its own and loaded from the shop server as `<api>/pay-<provider>.js`, never part of
 * `cart.js`. The provider's own script (`payment_setup.script`) is the adapter's to load.
 *
 * An adapter draws and talks to its provider. It never calls the shop API: what it needs from the
 * shop comes through the hooks, so express attempts stay with `cart/express.ts`.
 */

/** `payment_setup[]`. */
export interface Setup {
  provider: string;
  mode: string;
  public_key?: string | null;
  script?: string | null;
}

/** `payment_methods[]`. */
export interface Method {
  code: string;
  provider?: string | null;
  kind: string;
  express: boolean;
  label: string;
}

/** `payment`, as `carts.checkout` and `orders.pay` answer it. */
export interface Payment {
  id: string;
  status: string;
  action?: { kind: string; url?: string | null; provider?: string | null; mode?: string | null; public_key?: string | null; token?: string | null } | null;
}

/**
 * How the shopper left the provider's step. It is not proof: the order is read to learn what was
 * paid. `declined` and `closed`: nothing was taken. `waiting`: read on, do not reopen.
 */
export type Ending = "approved" | "declined" | "closed" | "waiting";

/** What a wallet hands over once the shopper authorised. */
export interface Authorised {
  payment_method: string;
  email: string;
  phone?: string;
  shipping_address: Record<string, string>;
  billing_address?: Record<string, string>;
  shipping_option: string;
  /** The `due` and total of the last quote: what the sheet showed. */
  expected_total: number;
  expected_due: number;
  return_url?: string;
  test_outcome?: string;
}

/** What an express sheet asks of the shop. */
export interface ExpressHooks {
  /** `carts.express_quote` for this cart or these lines; `address` also carries `shipping_option`. */
  quote(address: Record<string, string>): Promise<any>;
  /**
   * The order and its payment. Throws the server's problem, and then no order was made or it is
   * being settled: the sheet closes as failed and the page says why.
   */
  authorise(answer: Authorised): Promise<{ payment?: Payment | null; [more: string]: any }>;
  /** The sheet is opening: the buttons are not pressed twice. */
  opened(): void;
  /** The sheet is gone. `reply` is what `authorise` answered. */
  ended(ending: Ending, reply?: any): void;
}

/** What paying an order that already exists needs to know. */
export interface PayPage {
  /** The shop server's address. */
  api: string;
  setup: Setup;
  locale: string;
  /** What is owed, as shown to the shopper. */
  shown: string;
  /** The same as a figure: some providers want it before their button exists. */
  due?: { amount: number; currency: string } | undefined;
  /** Where the provider sends the shopper back to: the order's page. */
  returnUrl: string;
  /** What the order already says, for the provider's own checks. */
  email?: string;
  name?: string;
  billing?: Record<string, string>;
  /** The `test` provider only: how the shopper chose that the payment ends. */
  outcome?: () => string;
}

export interface CardField {
  /** Pays with what is typed. A decline leaves everything typed and shows the reason. */
  submit(): Promise<Ending>;
  remove(): void;
}

export interface PayAdapter {
  /** Loads the provider's script. Rejects when it cannot; the caller gives it 5 seconds. */
  load(setup: Setup): Promise<void>;
  /**
   * Draws the express wallet buttons this browser can use into `box` (48px high, one row) and
   * answers their codes. None usable: `box` is left empty.
   */
  express(box: HTMLElement, methods: Method[], page: PayPage, hooks: ExpressHooks): Promise<{ drawn: string[]; remove(): void }>;
  /**
   * A button of the payment step that is not express (`revolut_pay`), for an order that exists.
   * `order` makes or answers the payment on the press.
   */
  button(box: HTMLElement, method: Method, page: PayPage, order: () => Promise<Payment>, ended: (ending: Ending) => void): Promise<{ remove(): void }>;
  /** Card fields in `box` for an order that exists (`kind` `fields`). */
  card(box: HTMLElement, payment: Payment, page: PayPage): Promise<CardField>;
  /** The provider's own window for a payment that waits (`action.kind` `widget`). */
  confirm(payment: Payment, page: PayPage): Promise<Ending>;
}
