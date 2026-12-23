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

/** A postal address. */
export interface Address {
  /** @example "Sam" */
  first_name: string;
  /** @example "Reed" */
  last_name: string;
  /**
   * The business at the address, when it differs from the person's name.
   * @example "Reed & Daughters Ltd"
   */
  company: string | null;
  /** @example "4 Mill Lane" */
  line1: string;
  /** @example "Unit 2" */
  line2: string | null;
  /** @example "Leeds" */
  city: string;
  /**
   * State, province or county where the country uses one.
   * @example "West Yorkshire"
   */
  region: string | null;
  /** @example "LS1 4AP" */
  postcode: string | null;
  /**
   * ISO-3166 alpha-2.
   * @example "GB"
   */
  country: string;
  /** @example "+44 20 7946 0000" */
  phone: string | null;
}

/** A postal address. */
export interface AddressInput {
  /** @example "Sam" */
  first_name: string;
  /** @example "Reed" */
  last_name: string;
  /**
   * The business at the address, when it differs from the person's name.
   * @example "Reed & Daughters Ltd"
   */
  company?: string | null;
  /** @example "4 Mill Lane" */
  line1: string;
  /** @example "Unit 2" */
  line2?: string | null;
  /** @example "Leeds" */
  city: string;
  /**
   * State, province or county where the country uses one.
   * @example "West Yorkshire"
   */
  region?: string | null;
  /** @example "LS1 4AP" */
  postcode?: string | null;
  /**
   * ISO-3166 alpha-2.
   * @example "GB"
   */
  country: string;
  /** @example "+44 20 7946 0000" */
  phone?: string | null;
}

/**
 * A business that asks for an account: the body of `POST /v1/companies`, and `company` of a
 * sign-up form.
 */
export interface CompanyApplication {
  /**
   * The business's name, 1 to 200 characters.
   * @example "Reed & Daughters Ltd"
   */
  name: string;
  /**
   * As the business writes it; not checked with any register.
   * @example "GB123456789"
   */
  vat_number?: string | null;
  /**
   * Company register number, not checked.
   * @example "01234567"
   */
  registration_number?: string | null;
  /** @example "https://example.com" */
  website?: string | null;
  /** Where the business is. */
  address?: AddressInput | null;
}

/** Where a company account stands. Only an approved one gives its members its prices and terms. */
export type CompanyStatus = "applied" | "approved" | "suspended" | "rejected";

/** What a member may do. Each one may do what those before it may. */
export type CompanyRole = "viewer" | "buyer" | "admin";

/** `{"amount":1999,"currency":"GBP","display":"£19.99"}`. `amount` is always minor units. */
export interface Money {
  /**
   * Minor units: pence or cents, so 1999 is 19.99. Whole yen for JPY.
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

/** A company as one of its members sees it, with that member's own role and limit. */
export interface Company {
  /** @example "comp_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Reed & Daughters Ltd" */
  name: string;
  status: CompanyStatus;
  /** This member's role. */
  role: CompanyRole;
  /**
   * The currency of its terms and limits, ISO 4217; null until the shop sets terms.
   * @example "GBP"
   */
  currency: string | null;
  /**
   * Days to pay an order on account; null when the company pays at once.
   * @example 30
   */
  terms_days: number | null;
  /** The most this member may order on account in one order; null without a limit. */
  order_limit: Money | null;
  /** The credit limit less what the company owes on account, never below 0; null without a limit. */
  credit_available: Money | null;
  /**
   * Whether the company is charged no tax.
   * @example false
   */
  tax_exempt: boolean;
}

/** A person in a company. */
export interface CompanyMember {
  /** @example "cus_06c3w8kqjz0000000000000000" */
  customer_id: string;
  /** @example "sam@example.com" */
  email: string;
  /** @example "Sam" */
  first_name: string | null;
  /** @example "Reed" */
  last_name: string | null;
  role: CompanyRole;
  order_limit: Money | null;
}

/** An invite as the company's admins and the shop see it. */
export interface CompanyInvite {
  /** @example "inv_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "buyer@example.com" */
  email: string;
  role: CompanyRole;
  order_limit: Money | null;
  /**
   * Format: date-time.
   * @example "2027-01-05T10:00:00Z"
   */
  expires_at: DateTime;
}

/** An invite that waits for the signed-in person. */
export interface CompanyInvitation {
  /**
   * Accept or decline it by this ID.
   * @example "inv_06c3w8kqjz0000000000000000"
   */
  id: string;
  /** @example "comp_06c3w8kqjz0000000000000000" */
  company_id: string;
  /** @example "Reed & Daughters Ltd" */
  company_name: string;
  /** The role it gives. */
  role: CompanyRole;
  /**
   * It cannot be accepted after this.
   * Format: date-time.
   * @example "2027-01-05T10:00:00Z"
   */
  expires_at: DateTime;
}

/** What `me.company` returns. */
export interface MyCompany {
  /** Null when the person belongs to no company. */
  company: Company | null;
  /** Empty unless the person administers this approved company. */
  members: CompanyMember[];
  /** The company's open invites, on the same terms as `members`. */
  invites: CompanyInvite[];
  /** Invites that wait for the person. */
  my_invites: CompanyInvitation[];
}

/** The body of `me.select_company`. */
export interface CompanySelection {
  /**
   * The company to act for; null or left out to act for yourself.
   * @example "comp_06c3w8kqjz0000000000000000"
   */
  company?: string | null;
  /**
   * The cart in hand; send its `Cart-Token` with it.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart?: string | null;
}

/** A cart to go on with. */
export interface CompanyCart {
  /** @example "cart_06c3w8kqjz0000000000000000" */
  id: string;
  /**
   * Its `Cart-Token`.
   * @example "ct_5f2c9a"
   */
  token: string;
}

/** What the session now acts for. */
export interface CompanySelected {
  /** Null when acting for yourself. */
  active_company: Company | null;
  /** The cart in hand when it moved, else your newest open cart here for the choice, else null. */
  cart: CompanyCart | null;
}

/** Who to invite, and as what. */
export interface InviteRequest {
  /**
   * Format: email.
   * @example "buyer@example.com"
   */
  email: string;
  role: CompanyRole;
  /**
   * The most they may order on account in one order, minor units of the company's currency;
   * left out, no limit.
   * @example 50000
   */
  order_limit?: number | null;
}

/** A member's whole role and limit. */
export interface MemberChange {
  role: CompanyRole;
  /**
   * The most they may order on account in one order, minor units of the company's currency;
   * left out or null, no limit.
   * @example 50000
   */
  order_limit?: number | null;
}

/** Another company with a number this one has. */
export interface SameTaxId {
  /** @example "comp_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Reed Ltd" */
  name: string;
  status: CompanyStatus;
}

/** A company as the shop sees it. */
export interface CompanyRecord {
  /** @example "comp_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Reed & Daughters Ltd" */
  name: string;
  status: CompanyStatus;
  /** @example "GB123456789" */
  vat_number: string | null;
  /** @example "01234567" */
  registration_number: string | null;
  /** @example "https://example.com" */
  website: string | null;
  /** @example "GBP" */
  currency: string | null;
  /** @example 30 */
  terms_days: number | null;
  credit_limit: Money | null;
  /** @example false */
  tax_exempt: boolean;
  /**
   * The shop's own note; members never see it.
   * @example "References checked"
   */
  note: string | null;
  /** What it owes on account now; negative when the shop owes it. Null without a currency. */
  owed: Money | null;
  members: CompanyMember[];
  /** Open invites. */
  invites: CompanyInvite[];
  /** Other companies of the store with the same VAT or company number. */
  same_tax_id: SameTaxId[];
  /**
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
}

export interface CompanyRecordList {
  data: CompanyRecord[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/companies/{id}/terms`: what is left out is removed. */
export interface CompanyTermsInput {
  /**
   * ISO 4217. Needed for terms, a credit limit and order limits.
   * @example "GBP"
   */
  currency?: string | null;
  /**
   * Days to pay an order on account, 0 to 365. Left out, the company pays at once.
   * @example 30
   */
  terms_days?: number | null;
  /**
   * The most it may owe on account, minor units. Left out, no limit.
   * @example 500000
   */
  credit_limit?: number | null;
  /** @example false */
  tax_exempt?: boolean;
  /** @example "References checked" */
  note?: string | null;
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

/**
 * What a new person fills in, sent in one go with the request for a code. It changes nothing until
 * the code or the link is used.
 */
export interface SignUp {
  /** @example "Sam" */
  first_name: string;
  /** @example "Reed" */
  last_name: string;
  /** @example "+44 20 7946 0000" */
  phone?: string | null;
  /** Whether they asked for news by email. Never assumed. */
  marketing_consent?: boolean;
  /**
   * Answers to the storefront's `profile_fields`, by field name.
   * @example {"trade":"optician"}
   */
  fields?: JsonValue;
  /** Applies for a company account at the same time. */
  company?: CompanyApplication | null;
}

/** The body of `POST /v1/auth/codes`. */
export interface CodeRequest {
  /**
   * Where the code goes.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string;
  sign_up?: SignUp | null;
  /**
   * The page of this storefront that the mailed link opens; its `/sign-in` when left out.
   * @example "https://shop.example.com/signin"
   */
  return_url?: string | null;
  /**
   * BCP 47, the language of the mail; the request's own when left out.
   * @example "en-GB"
   */
  locale?: string | null;
}

/** The reply to a request for a code. It is the same whether or not the address is known. */
export interface CodeSent {
  /**
   * Keep it in the browser that asked: a link signs in only together with it.
   * @example "sir_1f0c"
   */
  request_id: string;
  /**
   * The code itself, only on a demo server (`AUTH_ECHO_CODES=true`).
   * @example "123456"
   */
  code: string | null;
  /**
   * What the mailed link carries, only on a demo server.
   * @example "sil_9a2b"
   */
  link: string | null;
}

/** The body of `POST /v1/auth/sessions`: `email` with `code`, or `link`. */
export interface SignInInput {
  /**
   * Format: email.
   * @example "sam@example.com"
   */
  email?: string | null;
  /**
   * The six digits from the mail.
   * @example "123456"
   */
  code?: string | null;
  /**
   * The `signin` value of the mailed link.
   * @example "sil_9a2b"
   */
  link?: string | null;
  /**
   * The `request_id` this browser kept: needed with `link`, and with `code` for the sign-up form
   * to count.
   * @example "sir_1f0c"
   */
  request_id?: string | null;
  /**
   * The cart in hand; send its `Cart-Token` too.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart_id?: string | null;
}

/** A customer of one store. */
export interface Customer {
  /** @example "cus_06c3w8kqjz0000000000000000" */
  id: string;
  /**
   * Null once the person has been erased.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string | null;
  /** @example "Sam" */
  first_name: string | null;
  /** @example "Reed" */
  last_name: string | null;
  /** @example "+44 20 7946 0000" */
  phone: string | null;
  /** @example false */
  marketing_consent: boolean;
  /**
   * Answers to `profile_fields`, by field name.
   * @example {}
   */
  profile: JsonValue;
  /**
   * `active`, `disabled` or `deleted`.
   * @example "active"
   */
  status: string;
  /**
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
}

/** Something the person still has to do. */
export interface PersonNeed {
  /**
   * `profile_incomplete` or `choose_company`.
   * @example "profile_incomplete"
   */
  code: string;
  /** @example "Tell us your trade." */
  message: string;
  /**
   * The input to fill, for example `profile.trade`.
   * @example "profile.trade"
   */
  field: string | null;
  /**
   * The operation that settles it.
   * @example "me.update"
   */
  operation: string;
}

/** A cart and the token that opens it. */
export interface CartRef {
  /** @example "cart_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "ct_5e1a" */
  token: string;
}

/** What `auth.sign_in` returns. */
export interface SignedIn {
  /**
   * Send it as `Customer-Token`. Good for 60 days.
   * @example "cust_4d2e"
   */
  token: string;
  customer: Customer;
  /**
   * Whether the account was made now.
   * @example false
   */
  created: boolean;
  companies: Company[];
  /** The company this session acts for. */
  active_company: Company | null;
  /** Invites waiting for this address. */
  invites: CompanyInvitation[];
  needs: PersonNeed[];
  /** The cart to go on with. */
  cart: CartRef | null;
}

/** What `me.get` returns. */
export interface Me {
  customer: Customer;
  companies: Company[];
  active_company: Company | null;
  invites: CompanyInvitation[];
  needs: PersonNeed[];
}

/** The body of `PATCH /v1/me`. What is left out stays as it is; an empty `phone` removes it. */
export interface ProfileChange {
  /** @example "Sam" */
  first_name?: string | null;
  /** @example "Reed" */
  last_name?: string | null;
  /** @example "+44 20 7946 0000" */
  phone?: string | null;
  marketing_consent?: boolean | null;
  /**
   * Profile answers to set, by field name; a null removes one.
   * @example {"trade":"optician"}
   */
  profile?: JsonValue;
}

/** A finished order whose private data stayed after the person was erased. */
export interface KeptOrder {
  /**
   * The order.
   * @example "ord_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  order: string;
  /**
   * When the purge takes it.
   * Format: date-time.
   * @example "2028-12-22T10:00:00Z"
   */
  until: DateTime;
}

/** What an erasure gave up. */
export interface Erased {
  /** The store credit removed, per currency. */
  credit_given_up: StoreCreditBalance[];
  /** Orders whose private answers or files stay, and until when. Empty when nothing stays. */
  kept: KeptOrder[];
}

/** A file of a person's export. */
export interface ExportedFile {
  /** @example "file_01j9z3k4m5n6p7q8r9s0t1v2w3" */
  id: string;
  /** @example "prescription" */
  purpose: string;
  /** @example "prescription.pdf" */
  filename: string;
  /** @example "application/pdf" */
  content_type: string;
  size: number;
  purged: boolean;
  /**
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
  /** Where to download it: `me.file`, or `files.get` in a staff export; `null` once purged. */
  url: string | null;
}

/** Every file and private answer of one person. */
export interface CustomerData {
  /** Without their content. */
  files: ExportedFile[];
  /** Of cart and order lines. */
  answers: PrivateAnswer[];
}

/** Everything the shop holds about a person. */
export interface PersonalData {
  /**
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  generated_at: DateTime;
  /**
   * Rows by kind: `customer`, `addresses`, `carts`, `orders`, `quotes`, `messages` and so on.
   * @example {"customer":{}}
   */
  data: JsonValue;
  /** Private answers, and files without their content. */
  private_data: CustomerData;
}

/** A saved address. */
export interface SavedAddress {
  /** @example "addr_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Work" */
  label: string | null;
  address: Address;
  /** @example true */
  is_default_shipping: boolean;
  /** @example false */
  is_default_billing: boolean;
}

/** A saved address as it is written. */
export interface AddressBookEntry {
  /**
   * The person's own name for it.
   * @example "Work"
   */
  label?: string | null;
  address: AddressInput;
  is_default_shipping?: boolean;
  is_default_billing?: boolean;
}

/** One open cart of the signed-in person on this storefront. */
export interface MyCart {
  /** @example "cart_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "ct_5e1a" */
  token: string;
  /**
   * The company it belongs to.
   * @example "comp_06c3w8kqjz0000000000000000"
   */
  company_id: string | null;
  /** @example "GBP" */
  currency: string;
  /**
   * How many lines it has.
   * @example 2
   */
  lines: number;
  /**
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  updated_at: DateTime;
}

/** The body of `POST /v1/me/email`. */
export interface EmailChange {
  /**
   * The new address. A code goes to it.
   * Format: email.
   * @example "sam.reed@example.com"
   */
  email: string;
}

/** The body of `POST /v1/me/email/confirm`. */
export interface EmailConfirm {
  /** @example "123456" */
  code: string;
}

export interface CustomerList {
  data: Customer[];
  page: PageInfo;
}

/** The body of `PATCH /v1/admin/customers/{id}`. */
export interface CustomerChange {
  /**
   * `disabled` signs the person out and stops new sign-ins; `active` lets them in again.
   * @example "disabled"
   */
  status: string;
}

/** The body of `POST /v1/admin/customers/{id}/erase`. */
export interface Erasure {
  /** Erase although store credit is left; it is removed. */
  forfeit_credit?: boolean;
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
  /** 409 Over the credit limit. Pay now instead, or pay what the company owes first. */
  | "credit_limit"
  /** 409 Over your order limit. Pay now instead, or ask a company admin. */
  | "order_limit"
  /** 409 Not offered. This shop or account does not offer it. */
  | "not_offered"
  /** 409 Price changed. Show the new amount, then send again with it. */
  | "price_changed"
  /** 409 Last admin of a company. Make another member an admin first. */
  | "last_admin"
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
  | "internal"
  /** 422 Code refused. Ask for a new code. */
  | "code_refused"
  /** 409 Other device. Type the code, or open the link where it was asked for. */
  | "link_other_device"
  /** 401 Sign in again. Sign in again, then repeat the call. */
  | "sign_in_again"
  /** 409 Email in use. Use another address. */
  | "email_in_use"
  /** 409 Orders still open. Wait until every order is completed or cancelled. */
  | "open_orders"
  /** 409 Credit left. Spend the credit, or send forfeit_credit. */
  | "credit_left";
