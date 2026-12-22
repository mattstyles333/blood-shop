// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

/** Any JSON value: a free-form field. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
/** A moment in RFC 3339, UTC, for example `2026-01-31T12:00:00Z`. */
export type DateTime = string;
/** A calendar day, `2026-01-31`. */
export type IsoDate = string;

/** One field that was refused. */
export interface FieldError {
  /**
   * Where, for example `lines[0].answers.sphere`.
   * @example "currency"
   */
  path: string;
  /**
   * A stable machine-readable value, for example `required`.
   * @example "invalid_input"
   */
  code: string;
  /**
   * Why, in words for a person.
   * @example "Use an ISO 4217 code."
   */
  message: string;
}

/** `application/problem+json`. */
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
  fields: FieldError[];
  /** Quote it when asking for help; also the `X-Request-Id` header. */
  request_id: string;
}

export interface Contact {
  /**
   * Where shoppers write.
   * Format: email.
   * @example "hello@example.com"
   */
  email: string | null;
  /**
   * As it should be shown.
   * @example "+44 20 7946 0000"
   */
  phone: string | null;
  /**
   * Postal address as one line.
   * @example "1 Example Street, London"
   */
  address: string | null;
}

export interface ContactInput {
  /**
   * Where shoppers write.
   * Format: email.
   * @example "hello@example.com"
   */
  email?: string | null;
  /**
   * As it should be shown.
   * @example "+44 20 7946 0000"
   */
  phone?: string | null;
  /**
   * Postal address as one line.
   * @example "1 Example Street, London"
   */
  address?: string | null;
}

export interface Policy {
  /**
   * For example `returns`.
   * @example "returns"
   */
  code: string;
  /**
   * Heading of the policy.
   * @example "Returns"
   */
  title: string;
  /**
   * The text, in Markdown.
   * @example "Return unused goods within 30 days."
   */
  body_markdown: string;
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
  /** How to reach the store. */
  contact: Contact;
  /** Terms, returns, privacy and the like. */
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

/** A store's own settings, held in `store.settings`. */
export interface Settings {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /** How to reach the store. */
  contact: Contact;
  /** Terms, returns, privacy and the like. */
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
}

/** The body of `PUT /v1/admin/settings`. */
export interface SettingsInput {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /** How to reach the store. */
  contact?: ContactInput;
  /** Terms, returns, privacy and the like. */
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

/** What a page is for. */
export type PageKind = "page" | "guide" | "faq" | "policy";

/** A page in a list, without its body. */
export interface PageCard {
  /**
   * The last part of its address.
   * @example "delivery"
   */
  handle: string;
  /** What the page is for. */
  kind: PageKind;
  /**
   * The heading.
   * @example "Delivery"
   */
  title: string;
  /**
   * A short lead.
   * @example "When your order arrives."
   */
  summary: string | null;
  /**
   * When it was published.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  published_at: string | null;
  /**
   * When it last changed.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  updated_at: DateTime;
}

export interface PageCardList {
  data: PageCard[];
  page: PageInfo;
}

/** What search engines are told. */
export interface PageSeo {
  /**
   * The title of the browser tab and the search result.
   * @example "Delivery times and costs"
   */
  title: string | null;
  /**
   * The text under the search result.
   * @example "When your order arrives."
   */
  description: string | null;
}

/** What search engines are told. */
export interface PageSeoInput {
  /**
   * The title of the browser tab and the search result.
   * @example "Delivery times and costs"
   */
  title?: string | null;
  /**
   * The text under the search result.
   * @example "When your order arrives."
   */
  description?: string | null;
}

/** A page as a storefront shows it. */
export interface ContentPage {
  /**
   * The last part of its address.
   * @example "delivery"
   */
  handle: string;
  /** What the page is for. */
  kind: PageKind;
  /**
   * The heading.
   * @example "Delivery"
   */
  title: string;
  /**
   * A short lead.
   * @example "When your order arrives."
   */
  summary: string | null;
  /**
   * Markdown, as stored.
   * @example "We post **every weekday**."
   */
  body_markdown: string;
  /**
   * The page's own blocks, as stored.
   * @example []
   */
  sections: JsonValue;
  /** What search engines are told. */
  seo: PageSeo;
  /**
   * When it was published.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  published_at: string | null;
  /**
   * When it last changed.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  updated_at: DateTime;
}

/** What a menu entry points at. */
export type LinkKind = "product" | "collection" | "page" | "path" | "external";

/** One entry of a menu as it is read. */
export interface MenuEntry {
  /**
   * The words of the link.
   * @example "Delivery"
   */
  label: string;
  /**
   * Where it goes.
   * @example "/pages/delivery"
   */
  url: string;
  /** What `url` points at. */
  kind: LinkKind;
  /**
   * The handle of that product, collection or page.
   * @example "delivery"
   */
  handle: string | null;
  /** Entries under this one. */
  items: MenuEntry[];
}

/** A menu as a storefront shows it. */
export interface Menu {
  /**
   * The menu's name in code.
   * @example "main"
   */
  handle: string;
  /** The top level, in order. */
  items: MenuEntry[];
}

/** Where the visitor goes. */
export interface RedirectTarget {
  /**
   * The address to send the visitor to, with the query.
   * @example "/pages/delivery?utm_source=mail"
   */
  to_path: string;
  /**
   * The status to answer with: 302 when any step is temporary.
   * @example 301
   */
  code: number;
}

/** The score of a product over its published reviews. */
export interface Rating {
  /**
   * How many published reviews.
   * @example 12
   */
  count: number;
  /**
   * Their average with two decimals; none without reviews.
   * @example "4.50"
   */
  average: string | null;
}

/** A review waits as `pending` until staff publish or hide it. */
export type ReviewStatus = "pending" | "published" | "hidden";

/** A customer's review. It carries no email and no surname. */
export interface Review {
  /**
   * The review.
   * @example "rev_0a1b"
   */
  id: string;
  /**
   * The name shown with it.
   * @example "Sam"
   */
  author: string;
  /**
   * 1 to 5.
   * @example 5
   */
  rating: number;
  /**
   * A heading.
   * @example "Very happy"
   */
  title: string | null;
  /**
   * The text.
   * @example "Arrived quickly and fits well."
   */
  body: string;
  /**
   * Whether an order shows that the reviewer bought the product.
   * @example true
   */
  verified: boolean;
  /** Where it is in moderation. */
  status: ReviewStatus;
  /**
   * When it was written.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  created_at: DateTime;
}

/** The list envelope with the product's score. */
export interface ReviewList {
  /** Count and average of all published reviews, not only this page. */
  rating: Rating;
  /** Newest first. */
  data: Review[];
  /** Where the next page starts. */
  page: PageInfo;
}

/** The body of `POST /v1/products/{handle}/reviews`. */
export interface ReviewInput {
  /**
   * 1 to 5.
   * @example 5
   */
  rating: number;
  /**
   * A heading.
   * @example "Very happy"
   */
  title?: string | null;
  /**
   * The text.
   * @example "Arrived quickly and fits well."
   */
  body?: string;
  /**
   * The name to show; left out, the customer's first name. No email address, no surname.
   * @example "Sam"
   */
  author?: string | null;
}

/** A draft is seen by staff only. */
export type PageStatus = "draft" | "published";

/** A page as stored. */
export interface AdminPage {
  /**
   * The last part of its address.
   * @example "delivery"
   */
  handle: string;
  /**
   * The storefront it belongs to; none for every storefront.
   * @example "main"
   */
  storefront: string | null;
  /** What the page is for. */
  kind: PageKind;
  /**
   * The heading.
   * @example "Delivery"
   */
  title: string;
  /**
   * A short lead.
   * @example "When your order arrives."
   */
  summary: string | null;
  /**
   * Markdown, as stored.
   * @example "We post **every weekday**."
   */
  body_markdown: string;
  /**
   * The page's own blocks, as stored.
   * @example []
   */
  sections: JsonValue;
  /** What search engines are told. */
  seo: PageSeo;
  /** Draft or published. */
  status: PageStatus;
  /**
   * When it was published.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  published_at: string | null;
  /**
   * When it last changed.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  updated_at: DateTime;
}

export interface AdminPageList {
  data: AdminPage[];
  page: PageInfo;
}

/** The whole page: what is left out takes its default. */
export interface PageInput {
  /** What the page is for. */
  kind?: PageKind;
  /**
   * The heading.
   * @example "Delivery"
   */
  title: string;
  /**
   * A short lead.
   * @example "When your order arrives."
   */
  summary?: string | null;
  /**
   * Markdown.
   * @example "We post **every weekday**."
   */
  body_markdown?: string;
  /**
   * A list of the page's own blocks, kept as written.
   * @example []
   */
  sections?: JsonValue;
  /** What search engines are told. */
  seo?: PageSeoInput;
  /** Draft or published. */
  status?: PageStatus;
  /**
   * When it was published; left out, the first publication's time is kept.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  published_at?: string | null;
}

/** A link to something that does not exist (yet). */
export interface LinkWarning {
  /**
   * Which entry.
   * @example "items[0].url"
   */
  path: string;
  /**
   * Its address.
   * @example "/pages/delivery"
   */
  url: string;
  /**
   * What is missing.
   * @example "No page has this handle."
   */
  message: string;
}

/** A menu as stored. */
export interface AdminMenu {
  /**
   * The menu's name in code.
   * @example "main"
   */
  handle: string;
  /**
   * The storefront it belongs to; none for every storefront.
   * @example "main"
   */
  storefront: string | null;
  /** The top level, in order. */
  items: MenuEntry[];
  /** Links that lead nowhere now. */
  warnings: LinkWarning[];
}

export interface AdminMenuList {
  data: AdminMenu[];
  page: PageInfo;
}

/** One entry of a menu as it is written. */
export interface MenuLink {
  /**
   * The words of the link.
   * @example "Delivery"
   */
  label: string;
  /**
   * A path of the shop, such as `/pages/delivery`, or an `https://` address.
   * @example "/pages/delivery"
   */
  url: string;
  /** Entries under this one, three levels at most. */
  items?: MenuLink[];
}

/** The body of `PUT /v1/admin/menus/{handle}`. */
export interface MenuInput {
  /** The top level, in order. */
  items: MenuLink[];
}

/** An old path and where it goes. */
export interface Redirect {
  /**
   * The old path, without query or trailing slash.
   * @example "/help/delivery"
   */
  from_path: string;
  /**
   * Where it goes.
   * @example "/pages/delivery"
   */
  to_path: string;
  /**
   * 301 (moved for good) or 302 (for now).
   * @example 301
   */
  code: number;
  /**
   * The storefront it belongs to; none for every storefront.
   * @example "main"
   */
  storefront: string | null;
}

export interface RedirectList {
  data: Redirect[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/redirects`. */
export interface RedirectInput {
  /**
   * The old path, matched exactly. Ending in `/*` it catches every path below it instead, not the
   * path itself.
   * @example "/help/delivery"
   */
  from_path: string;
  /**
   * A path of the shop or an `https://` address. Where `from_path` ends in `/*`, ending this in
   * `/*` puts the rest of the visitor's path there.
   * @example "/pages/delivery"
   */
  to_path: string;
  /**
   * 301 or 302.
   * @example 301
   */
  code?: number;
}

/** A review as staff see it. */
export interface AdminReview {
  /**
   * The review.
   * @example "rev_0a1b"
   */
  id: string;
  /**
   * The product's handle.
   * @example "aviator"
   */
  product: string;
  /**
   * Who wrote it.
   * @example "cus_0a1b"
   */
  customer_id: string | null;
  /**
   * The name shown with it.
   * @example "Sam"
   */
  author: string;
  /**
   * 1 to 5.
   * @example 5
   */
  rating: number;
  /**
   * A heading.
   * @example "Very happy"
   */
  title: string | null;
  /**
   * The text.
   * @example "Arrived quickly and fits well."
   */
  body: string;
  /**
   * Whether an order shows that the reviewer bought the product.
   * @example true
   */
  verified: boolean;
  /** Where it is in moderation. */
  status: ReviewStatus;
  /**
   * When it was written.
   * Format: date-time.
   * @example "2026-01-05T09:00:00Z"
   */
  created_at: DateTime;
}

export interface AdminReviewList {
  data: AdminReview[];
  page: PageInfo;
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
  /** 403 Storefront disabled. This site is closed. Use the key of an open storefront. */
  | "storefront_disabled"
  /** 404 Not found. Check the path and the ID. */
  | "not_found"
  /** 405 Method not allowed. See /openapi.json for the methods of this path. */
  | "method_not_allowed"
  /** 409 Conflict. Read the resource again, then retry. */
  | "conflict"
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
