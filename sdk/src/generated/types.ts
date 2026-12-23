// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

/** Any JSON value: a free-form field. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
/** A moment in RFC 3339, UTC, for example `2026-01-31T12:00:00Z`. */
export type DateTime = string;
/** A calendar day, `2026-01-31`. */
export type IsoDate = string;

/** One refused input: an item of the `fields` list in an error reply. */
export interface ProblemField {
  /** Path of the input, for example `lines[0].answers.width`. */
  path: string;
  /** Stable machine code, for example `out_of_range`. */
  code: string;
  /** Plain sentence for a person. Never repeats a private answer. */
  message: string;
}

/** An amount with the text a shopper reads (contract section 2). */
export interface Money {
  /**
   * Minor units: 1999 is 19.99 in GBP, 1999 yen in JPY.
   * @example 1999
   */
  amount: number;
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * The amount written for a shopper; show it as it is.
   * @example "£19.99"
   */
  display: string;
}

/** The sums of a cart, order or quote (contract sections 7 and 15). */
export interface Totals {
  subtotal: Money | null;
  discount: Money | null;
  shipping: Money | null;
  tax: Money | null;
  /** What the goods cost. */
  total: Money | null;
  /** What is left to pay; on an order, what is owed now. */
  due: Money | null;
}

/** One line of a `price_changed` refusal: unit amounts (contract section 19). */
export interface LinePriceChange {
  line_id: string;
  /** What the shopper last saw. */
  was: Money | null;
  now: Money | null;
}

/** The `price` member of a `price_changed` problem (contract section 19). */
export interface PriceChange {
  /** What the caller sent. */
  expected_total: Money | null;
  expected_due: Money | null;
  totals: Totals;
  currency: string;
  lines: LinePriceChange[];
}

/** The one refusal object, `application/problem+json` (contract sections 2 and 19). */
export interface Problem {
  /** The HTTP status. */
  status: number;
  /** A stable machine-readable value from the kit's code table: switch on this. */
  code: string;
  /** A short name of the refusal. */
  title: string;
  /** What happened this time. */
  detail: string;
  /** What the caller can do about it. */
  fix: string;
  /** The refused fields; empty when the refusal is not about a field. */
  fields: ProblemField[];
  /** Quote it when asking for help; also the `X-Request-Id` header. */
  request_id: string;
  /** With `price_changed` only. */
  price: PriceChange | null;
}

/** How to reach the store (contract section 19, Store). */
export interface Contact {
  /**
   * Where shoppers write.
   * Format: email.
   */
  email: string | null;
  /** As it should be shown. */
  phone: string | null;
  /** When someone answers, as it should be shown. */
  hours: string | null;
  /** Postal address as one line. */
  address: string | null;
}

/** How to reach the store (contract section 19, Store). */
export interface ContactInput {
  /**
   * Where shoppers write.
   * Format: email.
   */
  email?: string | null;
  /** As it should be shown. */
  phone?: string | null;
  /** When someone answers, as it should be shown. */
  hours?: string | null;
  /** Postal address as one line. */
  address?: string | null;
}

/** Which policy (contract section 19, Store). */
export type PolicyCode = "returns" | "delivery" | "privacy" | "terms" | "other";

/** A link to one of the shop's policies (contract section 19, Store). */
export interface Policy {
  code: PolicyCode;
  title: string;
  url: string;
}

export type PriceAccess = "public" | "signed_in" | "approved_company";

export type MarketStatus = "active" | "disabled";

/** A market: a currency, its countries and how prices are shown there. */
export interface Market {
  /**
   * The store's own name for the market, for example `uk`.
   * @example "uk"
   */
  code: string;
  /**
   * The name a shopper sees.
   * @example "United Kingdom"
   */
  name: string;
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * BCP 47 locale for dates and numbers.
   * @example "en-GB"
   */
  locale: string;
  /**
   * ISO-3166 alpha-2 codes.
   * @example ["GB"]
   */
  countries: string[];
  /**
   * Whether shown prices include tax.
   * @example true
   */
  tax_inclusive: boolean;
  /** Who sees prices. */
  price_access: PriceAccess;
  /**
   * The market used when a request names none.
   * @example true
   */
  is_default: boolean;
  /** A disabled market is not offered. */
  status: MarketStatus;
}

/** What the storefront reads first. */
export interface Store {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /**
   * Free-form brand values.
   * @example {"accent":"#0a6c5b"}
   */
  brand: JsonValue;
  /**
   * How to reach the store.
   * @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"}
   */
  contact: Contact;
  /**
   * Terms, returns, privacy and the like.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
  policies: Policy[];
  /** The active markets. */
  markets: Market[];
  /**
   * Payment methods the checkout offers.
   * @example ["test"]
   */
  payment_methods: string[];
  /**
   * What this store can do.
   * @example ["configurators"]
   */
  capabilities: string[];
}

export interface PageInfo {
  /** Pass as `cursor` for the next page. */
  next_cursor: string | null;
  /** Whether there is a next page. */
  has_more: boolean;
  /** How many rows match in all; `null` where the list does not count them. */
  total: number | null;
}

export interface MarketList {
  data: Market[];
  page: PageInfo;
}

/**
 * The body of `PUT /v1/admin/markets/{code}`. The whole market: what is left out takes its
 * default.
 */
export interface MarketInput {
  /**
   * The name a shopper sees.
   * @example "United Kingdom"
   */
  name: string;
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * BCP 47 locale for dates and numbers.
   * @example "en-GB"
   */
  locale: string;
  /**
   * ISO-3166 alpha-2 codes.
   * @example ["GB"]
   */
  countries: string[];
  /**
   * Whether shown prices include tax.
   * @example true
   */
  tax_inclusive: boolean;
  /** Who sees prices. */
  price_access?: PriceAccess;
  /**
   * The market used when a request names none.
   * @example true
   */
  is_default?: boolean;
  /** A disabled market is not offered. */
  status?: MarketStatus;
}

/** What shoppers may upload in an hour. A megabyte is 1048576 bytes. */
export interface Uploads {
  /**
   * Files of one cart or order, 1 to 1000.
   * @example 20
   */
  files_per_cart_hour: number;
  /**
   * Megabytes of one cart or order, 1 to 10000.
   * @example 60
   */
  mb_per_cart_hour: number;
  /**
   * Megabytes of all uploads to the store, at least those of one cart, up to 1000000.
   * @example 2000
   */
  mb_per_store_hour: number;
  /**
   * Megabytes of files one cart or order holds at once; the quotes asked for from one cart
   * hold as much again.
   * @example 200
   */
  mb_per_cart: number;
}

/** What shoppers may upload in an hour. A megabyte is 1048576 bytes. */
export interface UploadsInput {
  /**
   * Files of one cart or order, 1 to 1000.
   * @example 20
   */
  files_per_cart_hour?: number;
  /**
   * Megabytes of one cart or order, 1 to 10000.
   * @example 60
   */
  mb_per_cart_hour?: number;
  /**
   * Megabytes of all uploads to the store, at least those of one cart, up to 1000000.
   * @example 2000
   */
  mb_per_store_hour?: number;
  /**
   * Megabytes of files one cart or order holds at once; the quotes asked for from one cart
   * hold as much again.
   * @example 200
   */
  mb_per_cart?: number;
}

/** A store's own settings, held in `store.settings`. */
export interface Settings {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /**
   * How to reach the store.
   * @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"}
   */
  contact: Contact;
  /**
   * Terms, returns, privacy and the like.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
  policies: Policy[];
  /**
   * Free-form brand values the storefront reads.
   * @example {"accent":"#0a6c5b"}
   */
  brand: JsonValue;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout: JsonValue;
  /** Limits on uploads by shoppers. */
  uploads: Uploads;
  /**
   * Days an order's private answers and files stay after it is completed or cancelled.
   * @example 730
   */
  private_retention_days: number;
  /**
   * What `me.delete` does with private answers and files on finished orders: `keep` or `erase`.
   * @example "keep"
   */
  private_on_delete: string;
}

/** The body of `PUT /v1/admin/settings`. */
export interface SettingsInput {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /**
   * How to reach the store.
   * @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"}
   */
  contact?: ContactInput;
  /**
   * Terms, returns, privacy and the like.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
  policies?: Policy[];
  /**
   * Free-form brand values the storefront reads.
   * @example {"accent":"#0a6c5b"}
   */
  brand?: JsonValue;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout?: JsonValue;
  /** Limits on uploads by shoppers. */
  uploads?: UploadsInput;
  /**
   * Days an order's private answers and files stay after it is completed or cancelled.
   * @example 730
   */
  private_retention_days?: number;
  /**
   * What `me.delete` does with private answers and files on finished orders: `keep` them until
   * `private_retention_days` runs out, or `erase` them at once.
   * @example "keep"
   */
  private_on_delete?: string;
}

/** A file, without its content. */
export interface FileInfo {
  /**
   * Give it as the answer of a file step.
   * @example "file_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  id: string;
  /**
   * As sent at upload.
   * @example "rx_photo"
   */
  purpose: string;
  /**
   * The safe name, with the extension of the content.
   * @example "prescription.pdf"
   */
  filename: string;
  /**
   * Found from the content.
   * @example "application/pdf"
   */
  content_type: string;
  /**
   * Bytes.
   * @example 48213
   */
  size: number;
  /**
   * Whether the content has been purged.
   * @example false
   */
  purged: boolean;
  /**
   * When it was uploaded.
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
}

/** One private answer of one order line. */
export interface PrivateAnswer {
  /**
   * The order line.
   * @example "line_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  line_id: string;
  /**
   * The step or field answered.
   * @example "rx"
   */
  field: string;
  /**
   * The answer; `null` once purged.
   * @example {"right_sphere":-125}
   */
  value: JsonValue;
  /**
   * Whether the answer has been purged.
   * @example false
   */
  purged: boolean;
}

/** What `orders.private_answers` shows. */
export interface OrderPrivateData {
  /**
   * The order.
   * @example "ord_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  order_id: string;
  /** By line and field. */
  answers: PrivateAnswer[];
  /** The order's files; download each with `files.get`. */
  files: FileInfo[];
}

/** What is left in one currency. */
export interface StoreCreditBalance {
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /** Never below 0. */
  balance: Money;
}

/** One movement of credit, as staff see it. Entries never change. */
export interface StoreCreditEntry {
  /**
   * The entry's ID.
   * @example "cent_0123456789abcdef"
   */
  id: string;
  /**
   * `issue`, `spend`, `return` or `remove`.
   * @example "issue"
   */
  kind: string;
  /** Always above 0; `kind` says which way. */
  amount: Money;
  /**
   * Who did it: `staff`, `system` (credit given up on leaving) or a customer's ID.
   * @example "staff"
   */
  actor: string;
  /**
   * Why.
   * @example "Goodwill for a late parcel"
   */
  reason: string | null;
  /**
   * The `store_credit` payment of a spend.
   * @example "pay_0123456789abcdef"
   */
  payment_id: string | null;
  /**
   * The refund of a return, or of credit issued instead of money.
   * @example "rfd_0123456789abcdef"
   */
  refund_id: string | null;
  /**
   * When.
   * Format: date-time.
   * @example "2026-12-22T10:00:00+00:00"
   */
  created_at: DateTime;
}

export interface StoreCreditEntryList {
  data: StoreCreditEntry[];
  page: PageInfo;
}

/** A customer's credit, for staff. */
export interface StoreCreditHistory {
  /** One per currency the customer ever had. */
  balances: StoreCreditBalance[];
  /** Newest first. */
  entries: StoreCreditEntryList;
}

/** The body of `POST /v1/admin/customers/{id}/credit`. */
export interface StoreCreditInput {
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * Minor units. Above 0 gives credit, below 0 removes it.
   * @example 500
   */
  amount: number;
  /**
   * Why, for staff. The customer does not see it.
   * @example "Goodwill for a late parcel"
   */
  reason: string;
}

/** What an admin change made. */
export interface StoreCreditChanged {
  /** The entry written. */
  entry: StoreCreditEntry;
  /** The balance in that currency now. */
  balance: Money;
}

/** One movement, as its customer sees it. */
export interface MyStoreCreditEntry {
  /**
   * The entry's ID.
   * @example "cent_0123456789abcdef"
   */
  id: string;
  /**
   * `issue`, `spend`, `return` or `remove`.
   * @example "spend"
   */
  kind: string;
  /** Always above 0; `kind` says which way. */
  amount: Money;
  /**
   * When.
   * Format: date-time.
   * @example "2026-12-22T10:00:00+00:00"
   */
  created_at: DateTime;
}

export interface MyStoreCreditEntryList {
  data: MyStoreCreditEntry[];
  page: PageInfo;
}

/** The signed-in customer's credit. */
export interface MyStoreCredit {
  /** One per currency the customer ever had. */
  balances: StoreCreditBalance[];
  /** Newest first. */
  entries: MyStoreCreditEntryList;
}

/** Something that happened. `data` holds IDs and statuses only. */
export interface Event {
  /**
   * The event's own number; a webhook body carries the same one.
   * @example 41
   */
  id: number;
  /**
   * Its place in the log. Page and resume by this.
   * @example 57
   */
  seq: number;
  /**
   * For example `market.updated`.
   * @example "market.updated"
   */
  kind: string;
  /**
   * What it is about.
   * @example "market"
   */
  subject_type: string;
  /**
   * The ID of what it is about.
   * @example "uk"
   */
  subject_id: string;
  /**
   * IDs and statuses.
   * @example {}
   */
  data: JsonValue;
  /**
   * When it was recorded.
   * Format: date-time.
   * @example "2026-01-31T09:30:00Z"
   */
  created_at: DateTime;
}

export interface EventList {
  data: Event[];
  page: PageInfo;
}

export type WebhookStatus = "active" | "disabled";

/** A webhook endpoint. */
export interface Webhook {
  /**
   * The endpoint's ID.
   * @example "whk_orders_sync"
   */
  id: string;
  /**
   * Where deliveries are sent.
   * @example "https://example.com/hooks/shop"
   */
  url: string;
  /**
   * The event types it receives; empty means all.
   * @example ["market.updated"]
   */
  types: string[];
  /** A disabled endpoint is sent nothing; what is waiting stays until it is enabled. */
  status: WebhookStatus;
}

export interface WebhookList {
  data: Webhook[];
  page: PageInfo;
}

/** A webhook endpoint and how it is doing. */
export interface WebhookDetail {
  /**
   * The endpoint's ID.
   * @example "whk_orders_sync"
   */
  id: string;
  /**
   * Where deliveries are sent.
   * @example "https://example.com/hooks/shop"
   */
  url: string;
  /**
   * The event types it receives; empty means all.
   * @example ["market.updated"]
   */
  types: string[];
  /** Whether it is sent anything. */
  status: WebhookStatus;
  /**
   * The first of the unanswered sends it is in now; `null` while it answers.
   * Format: date-time.
   * @example "2026-01-31T09:30:00Z"
   */
  failing_since: string | null;
  /**
   * The status it last answered with; `null` when nothing answered or nothing was sent.
   * @example 500
   */
  last_response_code: number | null;
  /**
   * Deliveries still to be sent.
   * @example 3
   */
  waiting: number;
  /**
   * Deliveries given up in the last 30 days.
   * @example 0
   */
  failed: number;
  /**
   * Of those, how many were given up because they waited three days, not after six attempts.
   * Catch up on them through `GET /v1/admin/events`.
   * @example 0
   */
  expired: number;
}

/** The body of `PUT /v1/admin/webhooks/{id}`. */
export interface WebhookInput {
  /**
   * An `https` address on a public host, port 443.
   * @example "https://example.com/hooks/shop"
   */
  url: string;
  /**
   * The event types to send; empty means all.
   * @example ["market.updated"]
   */
  types?: string[];
  /** Whether it is sent anything. */
  status?: WebhookStatus;
  /** Make a new signing secret; what waits is signed with it. */
  rotate_secret?: boolean;
}

/** The answer of `PUT`: the endpoint and the secret that signs its deliveries. */
export interface WebhookWithSecret {
  /**
   * The endpoint's ID.
   * @example "whk_orders_sync"
   */
  id: string;
  /**
   * Where deliveries are sent.
   * @example "https://example.com/hooks/shop"
   */
  url: string;
  /**
   * The event types it receives; empty means all.
   * @example ["market.updated"]
   */
  types: string[];
  /** Whether it is sent anything. */
  status: WebhookStatus;
  /**
   * Checks `Bloodshop-Signature`. Made when the endpoint is created; `rotate_secret` replaces it.
   * @example "whsec_0123456789abcdef"
   */
  secret: string;
}

/** Where a text stands. */
export type TextStatus = "missing" | "stale" | "translated";

/** One text of one resource in a listed language. */
export interface TranslationEntry {
  /**
   * The kind of resource, for example `product`.
   * @example "product"
   */
  resource: string;
  /**
   * The key to put it under.
   * @example "oak-chair"
   */
  key: string;
  /**
   * The storefront's code when the page or menu is its own.
   * @example "trade"
   */
  storefront: string | null;
  /**
   * Which text of the resource, for example `options.colour.label`.
   * @example "title"
   */
  path: string;
  /**
   * The text in the store's language.
   * @example "Oak chair"
   */
  source: string;
  /**
   * The translation; `null` when missing.
   * @example "Chaise en chêne"
   */
  text: string | null;
  status: TextStatus;
}

export interface TranslationEntryList {
  data: TranslationEntry[];
  page: PageInfo;
}

/** One translatable text of a resource. */
export interface TranslationText {
  /**
   * Which text, for example `seo.title`.
   * @example "title"
   */
  path: string;
  /**
   * The text in the store's language.
   * @example "Oak chair"
   */
  source: string;
  /**
   * The translation; `null` when missing.
   * @example "Chaise en chêne"
   */
  text: string | null;
  status: TextStatus;
}

/** A resource's texts in one language. */
export interface Translation {
  /** @example "product" */
  resource: string;
  /** @example "oak-chair" */
  key: string;
  /**
   * BCP 47, as stored.
   * @example "fr"
   */
  locale: string;
  /** Every translatable path of the resource, translated or not, by path. */
  texts: TranslationText[];
}

/** The body of `PUT /v1/admin/translations/{resource}/{key}/{locale}`. */
export interface TranslationInput {
  /**
   * Path to translated text, for example `title`.
   * @example {"title":"Chaise en chêne","options.colour.label":"Couleur"}
   */
  fields: Record<string, string>;
}

/** Every `code` a refusal of this server can carry. */
export type ProblemCode =
  /** 400 Bad request. Check the path, query and headers against /openapi.json. */
  | "bad_request"
  /** 401 Sign in required. Send a customer token. */
  | "sign_in_required"
  /** 401 Session ended. Forget the Customer-Token and repeat the call as a guest, or sign in again. */
  | "session_ended"
  /** 401 Invalid key. Send Authorization: Bearer with a key of this store. */
  | "invalid_key"
  /** 403 Forbidden. Use a key or account with the needed scope. */
  | "forbidden"
  /** 404 Not found. Check the path and the ID. */
  | "not_found"
  /** 405 Method not allowed. See /openapi.json for the methods of this path. */
  | "method_not_allowed"
  /** 409 Conflict. Read the resource again, then retry. */
  | "conflict"
  /** 409 Orders still open. Wait until every order is completed or cancelled. */
  | "open_orders"
  /** 409 Not offered. This is not available here; choose another way. */
  | "not_offered"
  /** 409 Price changed. Show the new amount, then send again with it. */
  | "price_changed"
  /** 409 Idempotency key reused. Use a new Idempotency-Key for a different request. */
  | "idempotency_mismatch"
  /** 409 Request in progress. Wait, then repeat the call with the same key. */
  | "idempotency_in_flight"
  /** 413 Payload too large. Send a smaller body. */
  | "payload_too_large"
  /** 422 Unknown field. Remove the field, or check its spelling in /openapi.json. */
  | "unknown_field"
  /** 422 Invalid input. Correct the listed fields and send again. */
  | "invalid_input"
  /** 429 Too many requests. Wait, then retry. */
  | "rate_limited"
  /** 503 Unavailable. Retry shortly. */
  | "unavailable"
  /** 500 Internal error. Retry. If it happens again, quote the request_id. */
  | "internal";
