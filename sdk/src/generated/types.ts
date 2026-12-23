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

/** The shop's logo (contract section 19, Brand). */
export interface Logo {
  url: string;
  alt: string;
  /** Pixels. */
  width: number;
  /** Pixels. */
  height: number;
}

/** A WOFF2 of the shop's own, or a font the device has (contract section 19, Brand). */
export interface Font {
  family: string;
  url: string | null;
}

/** A WOFF2 of the shop's own, or a font the device has (contract section 19, Brand). */
export interface FontInput {
  family: string;
  url?: string | null;
}

/** How headings are cased (contract section 19, Brand). */
export type HeadCase = "none" | "uppercase";

/** How the pages look; the field names are the CSS variables (contract section 19, Brand). */
export interface Brand {
  logo: Logo | null;
  /** A CSS colour, as each colour here. */
  accent: string;
  on_accent: string;
  ink: string;
  muted: string;
  paper: string;
  wash: string;
  line: string;
  edge: string;
  head_bg: string;
  head_ink: string;
  radius_px: number;
  font: Font;
  font_head: Font;
  weight_head: number;
  case_head: HeadCase;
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
  /**
   * The look of the pages, every value filled in.
   * @example {"accent":"#0f5c63","on_accent":"#ffffff","ink":"#1c2430","muted":"#535c6b","paper":"#ffffff","wash":"#f4f2ee","line":"#d5d1c9","edge":"#767d89","head_bg":"#ffffff","head_ink":"#1c2430","radius_px":4,"font":{"family":"Inter, system-ui"},"font_head":{"family":"Inter, system-ui"},"weight_head":700,"case_head":"none"}
   */
  brand: Brand;
  /**
   * How to reach the store.
   * @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"}
   */
  contact: Contact;
  /**
   * Links to terms, returns, privacy and the like.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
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

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`.
 */
export interface BrandSettings {
  /** @example {"url":"https://shop.example.com/logo.svg","alt":"Example Shop","width":160,"height":40} */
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
  /** @example {"family":"Inter, system-ui","url":"https://shop.example.com/inter.woff2"} */
  font: Font | null;
  /** @example {"family":"Inter, system-ui","url":"https://shop.example.com/inter.woff2"} */
  font_head: Font | null;
  /**
   * CSS weight of headings.
   * @example 700
   */
  weight_head: number | null;
  case_head: HeadCase | null;
}

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`.
 */
export interface BrandSettingsInput {
  /** @example {"url":"https://shop.example.com/logo.svg","alt":"Example Shop","width":160,"height":40} */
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
  /** @example {"family":"Inter, system-ui","url":"https://shop.example.com/inter.woff2"} */
  font?: FontInput | null;
  /** @example {"family":"Inter, system-ui","url":"https://shop.example.com/inter.woff2"} */
  font_head?: FontInput | null;
  /**
   * CSS weight of headings.
   * @example 700
   */
  weight_head?: number | null;
  case_head?: HeadCase | null;
}

/** What a storefront says differently from the store's settings, field by field. */
export interface StorefrontSettings {
  /** @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"} */
  contact: Contact | null;
  /**
   * Replaces the store's links when not empty.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
  policies: Policy[];
  brand: BrandSettings | null;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout: JsonValue;
}

/** What a storefront says differently from the store's settings, field by field. */
export interface StorefrontSettingsInput {
  /** @example {"email":"hello@example.com","phone":"+44 20 7946 0000","hours":"Mon to Fri, 9 to 5","address":"1 Example Street, London"} */
  contact?: ContactInput | null;
  /**
   * Replaces the store's links when not empty.
   * @example [{"code":"returns","title":"Returns","url":"/pages/returns"}]
   */
  policies?: Policy[];
  brand?: BrandSettingsInput | null;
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
   * @example [{"path":"settings.brand.font","code":"font_fallback","message":"The pages use the device font of that family."}]
   */
  warnings: ProblemField[];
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
  /** The look as it was set; what is left out takes its default in `store.get`. */
  brand: BrandSettings;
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
  /** The look of the pages. */
  brand?: BrandSettingsInput | null;
  /**
   * Free-form checkout switches.
   * @example {"enabled":true}
   */
  checkout?: JsonValue;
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
  address?: Address | null;
}

/** Where a company account stands. Only an approved one gives its members its prices and terms. */
export type CompanyStatus = "applied" | "approved" | "suspended" | "rejected";

/** What a member may do. Each one may do what those before it may. */
export type CompanyRole = "viewer" | "buyer" | "admin";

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
  /** 409 Not offered. This is not available here; choose another way. */
  | "not_offered"
  /** 409 Last admin of a company. Make another member an admin first. */
  | "last_admin"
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
