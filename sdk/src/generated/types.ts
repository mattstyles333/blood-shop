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

export type StorefrontKind = "retail" | "trade" | "both";

export interface StorefrontRef {
  /**
   * The storefront's code.
   * @example "main"
   */
  code: string;
  /** What it offers. */
  kind: StorefrontKind;
}

export interface Logo {
  /**
   * An `https` address, or a path of the storefront starting with `/`.
   * @example "https://shop.example.com/logo.svg"
   */
  url: string;
  /**
   * What a screen reader says.
   * @example "Example Shop"
   */
  alt: string;
  /**
   * Pixels.
   * @example 160
   */
  width: number;
  /**
   * Pixels.
   * @example 40
   */
  height: number;
}

/** A font the device has, or a WOFF2 of the storefront's own. */
export interface Font {
  /**
   * CSS family names.
   * @example "Inter, system-ui"
   */
  family: string;
  /**
   * A `.woff2` on one of the storefront's `urls`.
   * @example "https://shop.example.com/inter.woff2"
   */
  url: string | null;
}

/** A font the device has, or a WOFF2 of the storefront's own. */
export interface FontInput {
  /**
   * CSS family names.
   * @example "Inter, system-ui"
   */
  family: string;
  /**
   * A `.woff2` on one of the storefront's `urls`.
   * @example "https://shop.example.com/inter.woff2"
   */
  url?: string | null;
}

export type CaseHead = "none" | "uppercase";

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`.
 */
export interface Brand {
  logo: Logo | null;
  /**
   * Links and buttons.
   * @example "#0f5c63"
   */
  accent: string | null;
  /**
   * Text on the accent colour.
   * @example "#ffffff"
   */
  on_accent: string | null;
  /**
   * Text.
   * @example "#1c2430"
   */
  ink: string | null;
  /**
   * Quieter text.
   * @example "#535c6b"
   */
  muted: string | null;
  /**
   * The page.
   * @example "#ffffff"
   */
  paper: string | null;
  /**
   * Panels on the page.
   * @example "#f4f2ee"
   */
  wash: string | null;
  /**
   * Dividing lines.
   * @example "#d5d1c9"
   */
  line: string | null;
  /**
   * Edges of fields.
   * @example "#767d89"
   */
  edge: string | null;
  /**
   * The header.
   * @example "#ffffff"
   */
  head_bg: string | null;
  /**
   * Text of the header.
   * @example "#1c2430"
   */
  head_ink: string | null;
  /**
   * Corner radius.
   * @example 4
   */
  radius_px: number | null;
  font: Font | null;
  font_head: Font | null;
  /**
   * CSS weight of headings.
   * @example 700
   */
  weight_head: number | null;
  case_head: CaseHead | null;
}

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`.
 */
export interface BrandInput {
  logo?: Logo | null;
  /**
   * Links and buttons.
   * @example "#0f5c63"
   */
  accent?: string | null;
  /**
   * Text on the accent colour.
   * @example "#ffffff"
   */
  on_accent?: string | null;
  /**
   * Text.
   * @example "#1c2430"
   */
  ink?: string | null;
  /**
   * Quieter text.
   * @example "#535c6b"
   */
  muted?: string | null;
  /**
   * The page.
   * @example "#ffffff"
   */
  paper?: string | null;
  /**
   * Panels on the page.
   * @example "#f4f2ee"
   */
  wash?: string | null;
  /**
   * Dividing lines.
   * @example "#d5d1c9"
   */
  line?: string | null;
  /**
   * Edges of fields.
   * @example "#767d89"
   */
  edge?: string | null;
  /**
   * The header.
   * @example "#ffffff"
   */
  head_bg?: string | null;
  /**
   * Text of the header.
   * @example "#1c2430"
   */
  head_ink?: string | null;
  /**
   * Corner radius.
   * @example 4
   */
  radius_px?: number | null;
  font?: FontInput | null;
  font_head?: FontInput | null;
  /**
   * CSS weight of headings.
   * @example 700
   */
  weight_head?: number | null;
  case_head?: CaseHead | null;
}

/** How to reach the store. */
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
   * Opening hours, as text.
   * @example "Monday to Friday, 9 to 5"
   */
  hours: string | null;
  /**
   * Postal address as one line.
   * @example "1 Example Street, London"
   */
  address: string | null;
}

/** How to reach the store. */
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
   * Opening hours, as text.
   * @example "Monday to Friday, 9 to 5"
   */
  hours?: string | null;
  /**
   * Postal address as one line.
   * @example "1 Example Street, London"
   */
  address?: string | null;
}

export type PolicyCode = "returns" | "delivery" | "privacy" | "terms" | "other";

/** A link to one of the store's policy pages. */
export interface Policy {
  /** Which policy it is. */
  code: PolicyCode;
  /**
   * Text of the link.
   * @example "Returns"
   */
  title: string;
  /**
   * An `https` address, or a path of the storefront starting with `/`.
   * @example "/pages/returns"
   */
  url: string;
}

export type PriceAccess = "public" | "signed_in" | "approved_company";

/** A market as a shopper sees it. */
export interface StoreMarket {
  /**
   * The code to send as `market`.
   * @example "uk"
   */
  code: string;
  /**
   * The name a shopper sees.
   * @example "United Kingdom"
   */
  name: string;
  /**
   * The currency of the market's own prices.
   * @example "GBP"
   */
  currency: string;
  /**
   * Every currency a shopper may choose, the market's own first.
   * @example ["GBP","EUR"]
   */
  currencies: string[];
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
   * The market of a call that names none.
   * @example true
   */
  is_default: boolean;
}

export interface StoreLocale {
  /**
   * The tag to send as `locale`.
   * @example "fr"
   */
  locale: string;
  /**
   * The language's name in itself.
   * @example "Français"
   */
  name: string;
  /**
   * `ltr` or `rtl`.
   * @example "ltr"
   */
  direction: string;
}

export interface Suggested {
  /**
   * A market's code.
   * @example "fr"
   */
  market: string;
  /**
   * Its currency.
   * @example "EUR"
   */
  currency: string;
  /**
   * The language of this reply.
   * @example "fr"
   */
  locale: string;
}

export interface EngineRef {
  /**
   * Where to load it from.
   * @example "/engine/0a1b.wasm"
   */
  url: string;
  /**
   * Its content hash.
   * @example "0a1b"
   */
  hash: string;
}

/** What the storefront reads first: its own name, look and offer. */
export interface Store {
  /**
   * The storefront's name.
   * @example "Example Shop"
   */
  name: string;
  /** Which storefront the key is of. */
  storefront: StorefrontRef;
  /**
   * The time zone dates are shown in.
   * @example "Europe/London"
   */
  timezone: string;
  /** The look of the pages. */
  brand: Brand;
  /** How to reach the store. */
  contact: Contact;
  /** Links to terms, returns, privacy and the like. */
  policies: Policy[];
  /** The storefront's open markets, in its order. */
  markets: StoreMarket[];
  /** The languages it offers, its own first. */
  locales: StoreLocale[];
  /** What to offer this visitor; only when `country` was sent. */
  suggested: Suggested | null;
  /** The cart engine for the page; null while the server serves none. */
  engine: EngineRef | null;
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

export type StorefrontStatus = "active" | "disabled";

export type SignUp = "open" | "invite_only";

/** What a storefront says differently from the store's settings, field by field. */
export interface StorefrontSettings {
  contact: Contact | null;
  /** Replaces the store's links when not empty. */
  policies: Policy[];
  brand: Brand | null;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout: JsonValue;
}

/** What a storefront says differently from the store's settings, field by field. */
export interface StorefrontSettingsInput {
  contact?: ContactInput | null;
  /** Replaces the store's links when not empty. */
  policies?: Policy[];
  brand?: BrandInput | null;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout?: JsonValue;
}

/** One site or channel of the store. */
export interface Storefront {
  /**
   * The store's own name for it.
   * @example "trade"
   */
  code: string;
  /**
   * The name a shopper sees.
   * @example "Example Trade"
   */
  name: string;
  kind: StorefrontKind;
  /** A disabled one refuses its publishable keys. */
  status: StorefrontStatus;
  /**
   * The origins it is served from, the main one first.
   * @example ["https://trade.example.com"]
   */
  urls: string[];
  /**
   * BCP 47, its own language first.
   * @example ["en-GB","fr"]
   */
  locales: string[];
  /**
   * Market codes, in the order shown.
   * @example ["uk"]
   */
  markets: string[];
  /**
   * The market of a call that names none.
   * @example "uk"
   */
  default_market: string | null;
  /** Whether anybody may sign up. */
  sign_up: SignUp;
  settings: StorefrontSettings;
  /**
   * What the pages do otherwise than asked, such as a store-wide web font that is not on this
   * storefront's `urls`.
   */
  warnings: FieldError[];
}

export interface PageInfo {
  /** Pass as `cursor` for the next page. */
  next_cursor: string | null;
  /** Whether there is a next page. */
  has_more: boolean;
  /** How many rows match in all; `null` where the list does not count them. */
  total: number | null;
}

export interface StorefrontList {
  data: Storefront[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/storefronts/{code}`. The whole storefront. */
export interface StorefrontInput {
  /**
   * The name a shopper sees.
   * @example "Example Trade"
   */
  name: string;
  kind?: StorefrontKind;
  status: StorefrontStatus;
  /**
   * The origins it is served from, the main one first.
   * @example ["https://trade.example.com"]
   */
  urls?: string[];
  /**
   * BCP 47, its own language first.
   * @example ["en-GB","fr"]
   */
  locales?: string[];
  /**
   * Market codes, in the order shown.
   * @example ["uk"]
   */
  markets: string[];
  /**
   * One of `markets`; the first of them when left out.
   * @example "uk"
   */
  default_market?: string | null;
  sign_up: SignUp;
  settings?: StorefrontSettingsInput;
}

export type MarketStatus = "active" | "disabled";

/** A further currency of a market, converted from the market's own prices. */
export interface MarketCurrency {
  /**
   * ISO 4217.
   * @example "EUR"
   */
  currency: string;
  /**
   * Units of this currency for one of the market's, up to ten decimals.
   * @example "1.17"
   */
  rate: string;
  /**
   * Converted prices go to the nearest multiple of this many minor units...
   * @example 100
   */
  round_to: number;
  /**
   * ...less this many.
   * @example 1
   */
  ending: number;
  status: MarketStatus;
}

/** A further currency of a market, converted from the market's own prices. */
export interface MarketCurrencyInput {
  /**
   * ISO 4217.
   * @example "EUR"
   */
  currency: string;
  /**
   * Units of this currency for one of the market's, up to ten decimals.
   * @example "1.17"
   */
  rate: string;
  /**
   * Converted prices go to the nearest multiple of this many minor units...
   * @example 100
   */
  round_to?: number;
  /**
   * ...less this many.
   * @example 1
   */
  ending?: number;
  status?: MarketStatus;
}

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
  /** Further currencies. */
  currencies: MarketCurrency[];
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
  /** Further currencies; one left out is removed. */
  currencies?: MarketCurrencyInput[];
}

/** A store's own settings, held in `store.settings`. */
export interface Settings {
  /**
   * The store's name.
   * @example "Example Shop"
   */
  name: string;
  /**
   * The time zone dates are shown in, an IANA name.
   * @example "Europe/London"
   */
  timezone: string;
  /** How to reach the store. */
  contact: Contact;
  /** Links to terms, returns, privacy and the like. */
  policies: Policy[];
  /** The look of the pages. */
  brand: Brand;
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
  /**
   * An IANA time zone name; left out, it stays as it is.
   * @example "Europe/London"
   */
  timezone?: string | null;
  /** How to reach the store. */
  contact?: ContactInput;
  /** Links to terms, returns, privacy and the like. */
  policies?: Policy[];
  /** The look of the pages. */
  brand?: BrandInput | null;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout?: JsonValue;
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
