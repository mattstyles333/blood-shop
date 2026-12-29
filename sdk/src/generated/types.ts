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
  /** The goods before discount. Null when no line has a price yet, never 0. */
  subtotal: Money | null;
  discount: Money | null;
  shipping: Money | null;
  tax: Money | null;
  /**
   * What the goods cost. Null when no line has a price yet; with only some priced, the sum of
   * what is known (`total_is_partial`). A line given for nothing is a price.
   */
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

/** The colours of a dark page: the names of `Brand`, every value filled in. */
export interface BrandColours {
  /** A CSS colour, as each colour here. */
  accent: string;
  on_accent: string;
  ink: string;
  muted: string;
  paper: string;
  wash: string;
  picture_bg: string;
  line: string;
  edge: string;
  head_bg: string;
  head_ink: string;
  /** Error text, readable on this paper. */
  bad_text: string;
  /** Good news, such as a discount. */
  ok_text: string;
  /** Text of a warning. */
  warn_text: string;
}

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
  /** Behind product pictures; empty for the wash. */
  picture_bg?: string;
  line: string;
  edge: string;
  head_bg: string;
  head_ink: string;
  radius_px: number;
  font: Font;
  font_head: Font;
  weight_head: number;
  case_head: HeadCase;
  /** Error text where the paper is not white; empty for the pages' own. */
  bad_text?: string;
  /** Good news, as `bad_text`. */
  ok_text?: string;
  /** A warning, as `bad_text`. */
  warn_text?: string;
  /** For a visitor who asks for dark pages; left out when the shop gave no dark colours. */
  dark?: BrandColours;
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

/**
 * What delivery costs in a market's own currency, before there is an address. Null in a market
 * whose prices a visitor may not see.
 */
export interface MarketDelivery {
  /** The cheapest rate to any of the market's countries. */
  from: Money;
  /**
   * Days in transit of that cheapest rate, after dispatch; null when the shop gave none. Say no
   * time for a product made to order or one sent in first.
   */
  min_days: number | null;
  max_days: number | null;
  /** The lowest basket at which a rate becomes free. Null: none does. */
  free_from: Money | null;
}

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
  /** Whether to show `price.price_label` beside a `compare_at`, as the law there asks. */
  show_lowest_price: boolean;
  /**
   * The market of a call that names none.
   * @example true
   */
  is_default: boolean;
  /** Null: no priced delivery rate. */
  delivery: MarketDelivery | null;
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

/** The apps behind `cart.js` and `configure.js`, both from one build of the server. */
export interface Engines {
  /** The drop-in cart itself, which `cart.js` loads. */
  drawer: EngineRef;
  /** The drop-in configurator, which `configure.js` loads. */
  form: EngineRef;
}

/** A way of paying (contract section 18); `NoPayment` is `none`: there is nothing to pay now. */
export type PaymentCode = "apple_pay" | "google_pay" | "revolut_pay" | "link" | "card" | "page" | "invoice" | "none";

/** How a way of paying is drawn (contract section 18). */
export type PaymentKind = "wallet" | "button" | "fields" | "page" | "none";

/** One entry of `payment_methods[]` (contract section 18). Its label comes from `cart.words`. */
export interface PaymentMethod {
  code: PaymentCode;
  /** Null where none takes part (`invoice`, `none`). */
  provider: string | null;
  kind: PaymentKind;
  express: boolean;
  /** The provider's smallest charge. */
  smallest: Money | null;
  /** What the shopper reads, in the language of the cart or the request. */
  label: string;
}

/** Where a shop's note is drawn. */
export type NotePlace = "product" | "basket" | "checkout" | "pay" | "order" | "order_mail" | "shipped_mail" | "returns";

/** When a note applies. */
export type NoteWhen = "always" | "posts_in" | "configured" | "on_terms" | "needs_open" | "on_request";

export type NoteTone = "plain" | "important";

/** One note of a storefront: `settings.notes[]`. */
export interface NoteSetting {
  /**
   * Yours, unique among the storefront's notes; translations are filed under it.
   * @example "post_in"
   */
  key: string;
  place: NotePlace;
  when: NoteWhen;
  /** @example "How to send your frame" */
  title: string | null;
  /**
   * Up to 600 characters: paragraphs, lines starting `- `, and `[words](https://…)` links.
   * @example "Pack it in a hard box.\n- Keep the proof of postage."
   */
  text: string;
  tone: NoteTone;
}

/** One note of a storefront: `settings.notes[]`. */
export interface NoteSettingInput {
  /**
   * Yours, unique among the storefront's notes; translations are filed under it.
   * @example "post_in"
   */
  key: string;
  place: NotePlace;
  when?: NoteWhen;
  /** @example "How to send your frame" */
  title?: string | null;
  /**
   * Up to 600 characters: paragraphs, lines starting `- `, and `[words](https://…)` links.
   * @example "Pack it in a hard box.\n- Keep the proof of postage."
   */
  text: string;
  tone?: NoteTone;
}

/** Which pages the server's own checkout address serves. */
export type CheckoutUi = "classic" | "react";

/** What the storefront reads first: its own name, look and offer. */
export interface Store {
  /**
   * The store's handle, as in its feed and sitemap addresses.
   * @example "example"
   */
  handle: string;
  /**
   * The storefront's name.
   * @example "Example Shop"
   */
  name: string;
  /** Which storefront the key is of. */
  storefront: StorefrontRef;
  /** False while this storefront's checkout is closed: say so before the shopper tries. */
  checkout_open: boolean;
  /**
   * Why it is closed, in the reply's language; null while open.
   * @example "Checkout is closed at the moment."
   */
  checkout_message: string | null;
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
  /** The engine files for the page; null while the server serves none. */
  engine: Engines | null;
  /**
   * The ways of paying this storefront offers, in the order to show. A cart says which apply to it.
   * @example [{"code":"card","provider":"test","kind":"page","express":false,"smallest":null,"label":"Test payment"}]
   */
  payment_methods: PaymentMethod[];
  /**
   * What this store can do.
   * @example ["configurators"]
   */
  capabilities: string[];
  /**
   * The storefront's notes as written, in this language. Carts and orders say which apply.
   * @example [{"key":"post_in","place":"basket","when":"posts_in","text":"Pack it well.","tone":"plain"}]
   */
  notes: NoteSetting[];
  /**
   * Whether the server sends mail. When false no receipt, sign-in code or other mail reaches
   * anybody, so a page should not say one was sent or offer to send one.
   */
  sends_mail: boolean;
  /**
   * The countries `addresses.list` searches today, ISO 3166 alpha-2; empty where the shop has no
   * address search, so a page draws the address fields.
   * @example ["GB","IE"]
   */
  address_search: string[];
  /**
   * Which pages the server's own checkout serves.
   * @example "classic"
   */
  checkout_ui: CheckoutUi;
}

export type StorefrontStatus = "active" | "disabled";

export type SignUp = "open" | "invite_only";

/** The colours of dark pages, for a visitor who asks for them. What is left out is worked out. */
export interface BrandDarkSettings {
  /**
   * Links and buttons; left out, the light accent, lightened until it reads.
   * @example "#5cc4cc"
   */
  accent: string | null;
  /**
   * Text on the accent colour.
   * @example "#0b1418"
   */
  on_accent: string | null;
  /**
   * Text.
   * @example "#eef0f3"
   */
  ink: string | null;
  /**
   * Quieter text.
   * @example "#a9b0bb"
   */
  muted: string | null;
  /**
   * The page.
   * @example "#15181c"
   */
  paper: string | null;
  /**
   * Panels on the page.
   * @example "#1f2328"
   */
  wash: string | null;
  /**
   * Behind product pictures.
   * @example "#ffffff"
   */
  picture_bg: string | null;
  /**
   * Dividing lines.
   * @example "#383d45"
   */
  line: string | null;
  /**
   * Edges of fields.
   * @example "#8b93a0"
   */
  edge: string | null;
  /**
   * The header.
   * @example "#15181c"
   */
  head_bg: string | null;
  /**
   * Text of the header.
   * @example "#eef0f3"
   */
  head_ink: string | null;
}

/** The colours of dark pages, for a visitor who asks for them. What is left out is worked out. */
export interface BrandDarkSettingsInput {
  /**
   * Links and buttons; left out, the light accent, lightened until it reads.
   * @example "#5cc4cc"
   */
  accent?: string | null;
  /**
   * Text on the accent colour.
   * @example "#0b1418"
   */
  on_accent?: string | null;
  /**
   * Text.
   * @example "#eef0f3"
   */
  ink?: string | null;
  /**
   * Quieter text.
   * @example "#a9b0bb"
   */
  muted?: string | null;
  /**
   * The page.
   * @example "#15181c"
   */
  paper?: string | null;
  /**
   * Panels on the page.
   * @example "#1f2328"
   */
  wash?: string | null;
  /**
   * Behind product pictures.
   * @example "#ffffff"
   */
  picture_bg?: string | null;
  /**
   * Dividing lines.
   * @example "#383d45"
   */
  line?: string | null;
  /**
   * Edges of fields.
   * @example "#8b93a0"
   */
  edge?: string | null;
  /**
   * The header.
   * @example "#15181c"
   */
  head_bg?: string | null;
  /**
   * Text of the header.
   * @example "#eef0f3"
   */
  head_ink?: string | null;
}

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`. A colour too weak to read is not refused: the pages use
 * the nearest shade that reads, and the reply's `warnings` say which.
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
   * Behind product pictures, which are often photographed on white; the wash when not said.
   * @example "#ffffff"
   */
  picture_bg: string | null;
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
  /**
   * Dark colours. The hosted pages, drawer and lens form then follow the visitor's
   * `prefers-color-scheme`; mails stay light.
   */
  dark: BrandDarkSettings | null;
}

/**
 * The look of the pages. The names are the CSS variables; what is left out takes the page's
 * default. Colours are `#rgb` or `#rrggbb`. A colour too weak to read is not refused: the pages use
 * the nearest shade that reads, and the reply's `warnings` say which.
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
   * Behind product pictures, which are often photographed on white; the wash when not said.
   * @example "#ffffff"
   */
  picture_bg?: string | null;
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
  /**
   * Dark colours. The hosted pages, drawer and lens form then follow the visitor's
   * `prefers-color-scheme`; mails stay light.
   */
  dark?: BrandDarkSettingsInput | null;
}

/** Whose order page a shopper is sent to after paying. */
export type OrderPage = "hosted" | "own";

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
   * Switches of the checkout. `enabled`: false closes it (default true). `own`: true sends
   * shoppers to the storefront's own `/checkout` and order pages, not the server's (default
   * false). A storefront's `settings.checkout` overrides these.
   * @example {"enabled":true}
   */
  checkout: JsonValue;
  /**
   * Your own words at fixed places: how to send an item in, a warning at the pay button. At
   * most 20.
   */
  notes: NoteSetting[];
  /**
   * `hosted` when not said: the hosted checkout shows its own order page.
   * @example "own"
   */
  order_page: OrderPage | null;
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
   * Switches of the checkout. `enabled`: false closes it (default true). `own`: true sends
   * shoppers to the storefront's own `/checkout` and order pages, not the server's (default
   * false). A storefront's `settings.checkout` overrides these.
   * @example {"enabled":true}
   */
  checkout?: JsonValue;
  /**
   * Your own words at fixed places: how to send an item in, a warning at the pay button. At
   * most 20.
   */
  notes?: NoteSettingInput[];
  /**
   * `hosted` when not said: the hosted checkout shows its own order page.
   * @example "own"
   */
  order_page?: OrderPage | null;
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
   * The origins it is served from, the main one first. Only the shop's own pages belong here:
   * sign-in links may lead to each of them.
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
   * What the pages do otherwise than asked, such as a store-wide web font on another
   * storefront's own address.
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
   * The origins it is served from, the main one first. Only the shop's own pages belong here:
   * sign-in links may lead to each of them.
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
   * Whether a storefront must show `price_label`, the lowest price of the 30 days before a
   * reduction.
   * @example true
   */
  show_lowest_price: boolean;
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
   * Whether a storefront must show the lowest price of the 30 days before a reduction. Left
   * out: yes when `countries` has a country of the EU.
   */
  show_lowest_price?: boolean | null;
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

/** The store's working week, from which arrival dates are promised. Days are 1 (Monday) to 7. */
export interface DispatchSettings {
  /**
   * Local `HH:MM`: from this time on, today's parcels have left.
   * @example "15:00"
   */
  cutoff: string;
  /**
   * The days parcels leave.
   * @example [1,2,3,4,5]
   */
  days: number[];
  /**
   * The days carriers deliver.
   * @example [1,2,3,4,5]
   */
  delivery_days: number[];
  /**
   * Dates with neither dispatch nor delivery.
   * @example ["2027-12-25"]
   */
  closed: string[];
}

/** The store's working week, from which arrival dates are promised. Days are 1 (Monday) to 7. */
export interface DispatchSettingsInput {
  /**
   * Local `HH:MM`: from this time on, today's parcels have left.
   * @example "15:00"
   */
  cutoff: string;
  /**
   * The days parcels leave.
   * @example [1,2,3,4,5]
   */
  days: number[];
  /**
   * The days carriers deliver.
   * @example [1,2,3,4,5]
   */
  delivery_days: number[];
  /**
   * Dates with neither dispatch nor delivery.
   * @example ["2027-12-25"]
   */
  closed?: string[];
}

/** Words of one language that mean the same to shoppers. */
export interface SameWords {
  /**
   * The language, such as `fr`; a shopper reading `fr-CA` gets it too.
   * @example "fr"
   */
  locale: string;
  /**
   * Lists of words or short phrases for the same thing.
   * @example [["progressif","varifocal"]]
   */
  same_words: string[][];
}

/** Words of one language that mean the same to shoppers. */
export interface SameWordsInput {
  /**
   * The language, such as `fr`; a shopper reading `fr-CA` gets it too.
   * @example "fr"
   */
  locale: string;
  /**
   * Lists of words or short phrases for the same thing.
   * @example [["progressif","varifocal"]]
   */
  same_words?: string[][];
}

/** How the store's products are searched. */
export interface SearchSettings {
  /**
   * Lists of words or short phrases for the same thing, in the store's language: a search for
   * one finds the others. At most 10 to a list, and 200 lists in all.
   * @example [["varifocal","progressive"]]
   */
  same_words: string[][];
  /** The same for other languages. */
  other_languages: SameWords[];
}

/** How the store's products are searched. */
export interface SearchSettingsInput {
  /**
   * Lists of words or short phrases for the same thing, in the store's language: a search for
   * one finds the others. At most 10 to a list, and 200 lists in all.
   * @example [["varifocal","progressive"]]
   */
  same_words?: string[][];
  /** The same for other languages. */
  other_languages?: SameWordsInput[];
}

/** Who sells, as every document says it. */
export interface Seller {
  /**
   * The legal name of the business.
   * @example "Example Shop Ltd"
   */
  name: string;
  /**
   * The registered or business address, a line each.
   * @example "1 Example Street\nLondon\nEC1A 1AA\nUnited Kingdom"
   */
  address: string;
  /**
   * The VAT number, when the business is registered for VAT.
   * @example "GB123456789"
   */
  vat_number: string;
  /**
   * The company registration number.
   * @example "01234567"
   */
  registration_number: string;
}

/** Who sells, as every document says it. */
export interface SellerInput {
  /**
   * The legal name of the business.
   * @example "Example Shop Ltd"
   */
  name?: string;
  /**
   * The registered or business address, a line each.
   * @example "1 Example Street\nLondon\nEC1A 1AA\nUnited Kingdom"
   */
  address?: string;
  /**
   * The VAT number, when the business is registered for VAT.
   * @example "GB123456789"
   */
  vat_number?: string;
  /**
   * The company registration number.
   * @example "01234567"
   */
  registration_number?: string;
}

/** Invoices and credit notes. Off unless `enabled`. */
export interface InvoiceSettings {
  /** Issue invoices and credit notes. What was confirmed before gets none by itself. */
  enabled: boolean;
  /**
   * When an invoice is issued: `confirmed`, one for the order, or `shipped`, one for each parcel.
   * @example "confirmed"
   */
  issue: string;
  /**
   * Written before an invoice's number.
   * @example "INV-"
   */
  prefix: string;
  /**
   * Written before a credit note's number.
   * @example "CN-"
   */
  credit_prefix: string;
  /** Needed to turn invoices on. */
  seller: Seller;
  /**
   * A sentence printed on every document.
   * @example "Thank you for your order."
   */
  note: string;
  /**
   * Payment terms printed on an invoice.
   * @example "Payment due within 30 days."
   */
  terms: string;
}

/** Invoices and credit notes. Off unless `enabled`. */
export interface InvoiceSettingsInput {
  /** Issue invoices and credit notes. What was confirmed before gets none by itself. */
  enabled?: boolean;
  /**
   * When an invoice is issued: `confirmed`, one for the order, or `shipped`, one for each parcel.
   * @example "confirmed"
   */
  issue?: string;
  /**
   * Written before an invoice's number.
   * @example "INV-"
   */
  prefix?: string;
  /**
   * Written before a credit note's number.
   * @example "CN-"
   */
  credit_prefix?: string;
  /** Needed to turn invoices on. */
  seller?: SellerInput;
  /**
   * A sentence printed on every document.
   * @example "Thank you for your order."
   */
  note?: string;
  /**
   * Payment terms printed on an invoice.
   * @example "Payment due within 30 days."
   */
  terms?: string;
}

/** A mail about a basket left behind, to shoppers who agreed to marketing. */
export interface CartReminder {
  enabled: boolean;
  /** Hours the basket has been left, 1 to 720. */
  after_hours: number;
}

/** A mail about a basket left behind, to shoppers who agreed to marketing. */
export interface CartReminderInput {
  enabled?: boolean;
  /** Hours the basket has been left, 1 to 720. */
  after_hours?: number;
}

/** A mail asking for a review after delivery. */
export interface ReviewRequest {
  enabled: boolean;
  /** Days after delivery, 0 to 90. */
  after_days: number;
}

/** A mail asking for a review after delivery. */
export interface ReviewRequestInput {
  enabled?: boolean;
  /** Days after delivery, 0 to 90. */
  after_days?: number;
}

/** A mail to shoppers who asked to hear when a variant can be bought again. */
export interface BackInStock {
  enabled: boolean;
}

/** A mail to shoppers who asked to hear when a variant can be bought again. */
export interface BackInStockInput {
  enabled?: boolean;
}

/** The mails a shop may turn on. Each is off until it is. */
export interface MailSettings {
  cart_reminder: CartReminder;
  review_request: ReviewRequest;
  back_in_stock: BackInStock;
}

/** The mails a shop may turn on. Each is off until it is. */
export interface MailSettingsInput {
  cart_reminder?: CartReminderInput;
  review_request?: ReviewRequestInput;
  back_in_stock?: BackInStockInput;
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
   * Switches of the checkout. `enabled`: false closes it (default true). `own`: true sends
   * shoppers to the storefront's own `/checkout` and order pages, not the server's (default
   * false). A storefront's `settings.checkout` overrides these.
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
  /** The working week; null when no arrival dates are promised. */
  dispatch: DispatchSettings | null;
  /** How products are searched. */
  search: SearchSettings;
  /** Invoices and credit notes. */
  invoices: InvoiceSettings;
  /** The mails that are off until the shop turns them on. */
  mail: MailSettings;
  /**
   * Which pages the server's own checkout serves.
   * @example "classic"
   */
  checkout_ui: CheckoutUi;
  /**
   * Colours of `brand` the pages shade until they read.
   * @example [{"path":"brand.accent","code":"contrast","message":"accent #ffee00 on paper #ffffff has a contrast of 1.2:1 and needs 4.5:1: the pages use #7a7100."}]
   */
  warnings: ProblemField[];
  /** True when the server has not deleted old personal data for two days; it should every hour. */
  old_data_late: boolean;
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
   * Switches of the checkout. `enabled`: false closes it (default true). `own`: true sends
   * shoppers to the storefront's own `/checkout` and order pages, not the server's (default
   * false). A storefront's `settings.checkout` overrides these.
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
  /** The working week; leave out to promise no arrival dates. */
  dispatch?: DispatchSettingsInput | null;
  /** How products are searched. */
  search?: SearchSettingsInput;
  /** Invoices and credit notes; left out, they stay as they are. */
  invoices?: InvoiceSettingsInput | null;
  /** Left out, what was set stays. */
  mail?: MailSettingsInput | null;
  /**
   * Which pages the server's own checkout serves; left out, it stays as it is.
   * @example "react"
   */
  checkout_ui?: CheckoutUi | null;
}

export type ProductKind = "goods" | "made_to_order" | "service" | "gift_card";

export type MediaKind = "image" | "video" | "model";

export interface ShownMedia {
  /** @example "med_01mag26dny5s4db55f0v9cmmkd" */
  id: string;
  /** @example "https://cdn.example.com/aviator.jpg" */
  url: string;
  /** @example "Aviator frame in black" */
  alt: string;
  kind: MediaKind;
  /** @example "packshot" */
  role: string | null;
  width: number | null;
  height: number | null;
  /**
   * The variant it shows; `null` for the whole product.
   * @example "var_01mag26dnhas5wt37rgh3wd9qv"
   */
  variant_id: string | null;
  /**
   * Option code to value code: it shows every variant that has all of these; `null` for none.
   * @example {"colour":"black"}
   */
  options: Record<string, string> | null;
  /** Ready for the `srcset` attribute, for an uploaded picture; `null` for an outside one. */
  srcset: string | null;
}

/** Whether there is an amount, and if not why. */
export type PriceStatus = "priced" | "from" | "sign_in" | "on_request" | "unpriced";

/** Whether the amounts of this market already hold tax. */
export type PriceTax = "included" | "excluded";

/** The price per unit of measure, which the law asks to be shown beside the price. */
export interface PerUnit {
  price: Money;
  /**
   * The amount of `unit` this is the price of.
   * @example 100
   */
  per: number;
  /** @example "ml" */
  unit: string;
  /**
   * Ready to show: `£5.33 / 100 ml`.
   * @example "£5.33 / 100 ml"
   */
  display: string;
}

/** A quantity at which the price changes. */
export interface PriceStep {
  /**
   * First quantity, in units, this price applies to.
   * @example 10
   */
  min_quantity: number;
  status: PriceStatus;
  /** Price of one unit from that quantity; `null` unless `status` is `priced`. */
  unit: Money | null;
  /** `unit` per unit of measure; `null` for a variant without a measure. */
  per_unit: PerUnit | null;
}

/** The price of a product or variant, for this caller, market and currency. */
export interface Price {
  status: PriceStatus;
  /** Price of one unit; `null` unless `status` is `priced` or `from`. */
  unit: Money | null;
  /** Former or recommended price of one unit, to show struck through. */
  compare_at: Money | null;
  tax: PriceTax;
  /**
   * Smallest quantity, in units, that has a price.
   * @example 1
   */
  min_quantity: number;
  /** Where the price changes with quantity, smallest first; empty on a product's `from`. */
  breaks: PriceStep[];
  /** `unit` per unit of measure; show it beside the price. `null` for a variant without a measure. */
  per_unit: PerUnit | null;
  /**
   * Only beside a `compare_at`: the lowest price of the 30 days before the reduction began.
   * `null` when that is not known, and always for a company.
   */
  lowest_30_days: Money | null;
  /**
   * `lowest_30_days` as a sentence in the shopper's language. Show it where the market's
   * `show_lowest_price` is true.
   */
  price_label: string | null;
}

/** Working days; say them so, and weeks only by fives. */
export interface LeadDays {
  min: number;
  max: number;
}

export interface Availability {
  /**
   * `in_stock`, `low_stock`, `made_to_order`, `backorder`, `out_of_stock` or `unavailable`.
   * @example "in_stock"
   */
  status: string;
  /** Only when stock is low. */
  quantity: number | null;
  lead_days: LeadDays | null;
}

export interface ShownOptionValue {
  /** @example "black" */
  code: string;
  /** @example "Black" */
  label: string;
  /** @example "#000000" */
  swatch: string | null;
}

export interface ShownOption {
  /** @example "colour" */
  code: string;
  /** @example "Colour" */
  label: string;
  values: ShownOptionValue[];
}

/** One attribute of a product or variant, ready to show. */
export interface ShownAttribute {
  /** @example "frame_width" */
  code: string;
  /** @example "Frame width" */
  label: string;
  /** @example "mm" */
  unit: string | null;
  /**
   * For `choice`, `{"value","label"}`; for `multi_choice`, a list of those; else the plain
   * value: a string, a number, or `true`/`false` for a yes/no attribute. Show `label`, filter by `value`.
   * @example {"value":"round","label":"Round"}
   */
  value: JsonValue;
}

/** A product in a list. */
export interface ProductCard {
  /** @example "prod_01mag26dmj0kj7w0xgj98w935x" */
  id: string;
  /** @example "aviator" */
  handle: string;
  /** @example "Aviator" */
  title: string;
  /** @example "Classic metal frame" */
  subtitle: string | null;
  /** @example "Acme" */
  brand: string | null;
  kind: ProductKind;
  image: ShownMedia | null;
  price: Price;
  availability: Availability;
  options: ShownOption[];
  configurable: boolean;
  requires_configuration: boolean;
  /** Only with `include=attributes`. */
  attributes: ShownAttribute[];
}

export interface FacetValue {
  /**
   * Pass as `filter[code]=value`.
   * @example "black"
   */
  value: string;
  /** @example "Black" */
  label: string;
  /** Products you would get by choosing it, whatever is chosen under this code now. */
  count: number;
}

export interface Facet {
  /** @example "colour" */
  code: string;
  /** @example "Colour" */
  label: string;
  values: FacetValue[];
}

/** Why one result of a search stands where it does. */
export interface SearchExplained {
  /** @example "prod_01" */
  product_id: string;
  /**
   * Its place among the pinned products, from 1; else `null`. The place counts only when the
   * results are sorted by relevance.
   */
  pinned: number | null;
  /**
   * The words of the search it holds, in its own text or a label.
   * @example ["goggles"]
   */
  matched: string[];
}

export interface ProductList {
  data: ProductCard[];
  page: PageInfo;
  /** `null` unless `facets=true`. */
  facets: Facet[] | null;
  /**
   * What was searched instead of `q`, when a word of it found nothing as typed; else `null`.
   * @example "swimming goggles"
   */
  searched_for: string | null;
  /** `null` unless a member of staff asked with `explain=true`. */
  explain: SearchExplained[] | null;
}

/** One lightweight product hit returned by `products.suggest`. */
export interface SuggestedProduct {
  /** @example "prod_01mag26dmj0kj7w0xgj98w935x" */
  id: string;
  /** @example "aviator" */
  handle: string;
  /** @example "Aviator" */
  title: string;
  /** @example "Acme" */
  brand: string | null;
  /**
   * First image URL of the product when present; `null` otherwise.
   * @example "https://cdn.example.com/aviator.jpg"
   */
  image_url: string | null;
}

/** Autocomplete suggestions returned by `GET /v1/products/suggest`. */
export interface SuggestResponse {
  /** Matching active products visible on this storefront, exact prefix first then relevance. */
  products: SuggestedProduct[];
  /**
   * Matching deduplicated autocomplete phrases from active collections and search vocabulary.
   * @example ["sunglasses","aviator"]
   */
  terms: string[];
}

/** The two dates between which goods arrive, or are ready to collect. */
export interface Arrives {
  /**
   * A date.
   * @example "2026-12-29"
   */
  from: string;
  /**
   * A date.
   * @example "2026-12-31"
   */
  to: string;
}

/** The dates of `shipping_options[].arrives` for one unit ordered now. */
export interface Delivery {
  /** @example {"from":"2026-12-29","to":"2026-12-31"} */
  arrives: Arrives;
  /**
   * The shop's local date and time until which ordering gives these dates.
   * @example "2026-12-23T15:00"
   */
  order_by: string;
}

export interface ShownVariant {
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * Put this in a cart line.
   * @example "var_01mag26dnhas5wt37rgh3wd9qv"
   */
  id: string;
  /** @example "AV-100-BLK" */
  sku: string;
  /** @example "5012345678900" */
  gtin: string | null;
  /** @example "Aviator" */
  title: string;
  /**
   * Option code to value code.
   * @example {"colour":"black"}
   */
  options: Record<string, string>;
  attributes: ShownAttribute[];
  weight_g: number | null;
  price: Price;
  availability: Availability;
  /**
   * When one would arrive by the market's cheapest delivery, as the cart says it. On
   * `products.get` only; absent where nothing can be promised or the product must be
   * configured first: then `products.configure` says it, as `delivery_estimate`.
   */
  delivery: Delivery | null;
  /**
   * The entry of `media` that shows this variant: show it when the variant is chosen. `null`
   * when none does.
   * @example "med_01mag26dny5s4db55f0v9cmmkd"
   */
  image_id: string | null;
}

export interface CollectionLink {
  /** @example "sunglasses" */
  handle: string;
  /** @example "Sunglasses" */
  title: string;
}

/** The amounts a shopper may choose for a gift card in one currency, both ends included. */
export interface GiftAmount {
  /** @example "GBP" */
  currency: string;
  /** Minor units. */
  min: number;
  /** Minor units. */
  max: number;
}

/** The shop's own words for the present cart or order. */
export interface ShopNote {
  key: string;
  place: NotePlace;
  title: string | null;
  text: string;
  /** `text` as markup, escaped; draw it under `title`. */
  html: string;
  tone: NoteTone;
}

/** How a product goes with another. */
export type ProductLinkKind = "related" | "goes_with" | "replaces";

/** A linked product as a shopper sees it. */
export interface ProductLink {
  kind: ProductLinkKind;
  product: ProductCard;
}

/** One product, with all a product page shows. */
export interface Product {
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /** @example "prod_01mag26dmj0kj7w0xgj98w935x" */
  id: string;
  /**
   * Its key in URLs, the same in every language.
   * @example "aviator"
   */
  handle: string;
  /** @example "Aviator" */
  title: string;
  /** @example "Classic metal frame" */
  subtitle: string | null;
  /**
   * Markdown.
   * @example "A light metal frame."
   */
  description: string;
  /** @example "Acme" */
  brand: string | null;
  kind: ProductKind;
  attributes: ShownAttribute[];
  /** @example {"care":"Wipe with a soft cloth."} */
  content: JsonValue;
  /** @example {"title":"Aviator frames"} */
  seo: JsonValue;
  options: ShownOption[];
  variants: ShownVariant[];
  media: ShownMedia[];
  price: Price;
  availability: Availability;
  collections: CollectionLink[];
  /** Has choices to ask with `products.configurator`. */
  configurable: boolean;
  /** Cannot be bought without those choices. */
  requires_configuration: boolean;
  intake_required: boolean;
  /** Of a gift card: the amounts that may be chosen. */
  gift_amounts?: GiftAmount[];
  /**
   * The shop's notes for `product` (`products.get` only).
   * @example [{"key":"post_in","place":"product","title":null,"text":"Pack it well.","html":"<p>Pack it well.</p>","tone":"plain"}]
   */
  notes: ShopNote[];
  /** Linked products this storefront sells (`products.get` only). */
  links: ProductLink[];
}

export interface CollectionMedia {
  /** @example "https://cdn.example.com/aviator.jpg" */
  url: string;
  /** @example "Aviator frame in black" */
  alt: string;
  kind: MediaKind;
  /** @example "packshot" */
  role: string | null;
  width: number | null;
  height: number | null;
  position: number | null;
  /** Ready for the `srcset` attribute, for an uploaded picture; `null` for an outside one. */
  srcset: string | null;
}

export interface CollectionMediaInput {
  /** @example "https://cdn.example.com/aviator.jpg" */
  url: string;
  /** @example "Aviator frame in black" */
  alt?: string;
  kind?: MediaKind;
  /** @example "packshot" */
  role?: string | null;
  width?: number | null;
  height?: number | null;
  position?: number | null;
  /** Ready for the `srcset` attribute, for an uploaded picture; `null` for an outside one. */
  srcset?: string | null;
}

/** A collection as a shopper sees it. Its products: `products.list?collection=<handle>`. */
export interface Collection {
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /** @example "col_01mag26dtcachw5r6q1hj00zn5" */
  id: string;
  /** @example "sunglasses" */
  handle: string;
  /** @example "Sunglasses" */
  title: string;
  /** @example "A light metal frame." */
  description: string;
  /** @example {"care":"Wipe with a soft cloth."} */
  content: JsonValue;
  /** @example {"title":"Aviator frames"} */
  seo: JsonValue;
  media: CollectionMedia[];
  /**
   * The handle of the collection above it; build the tree from this.
   * @example "eyewear"
   */
  parent: string | null;
  position: number;
  /** How many products it holds here. */
  product_count: number;
}

export interface CollectionList {
  data: Collection[];
  page: PageInfo;
}

/** The values an attribute can hold. */
export type AttributeType = "text" | "number" | "boolean" | "choice" | "multi_choice";

export interface Attribute {
  /** @example "attr_01mag26djtdd6qfp3377dsep47" */
  id: string;
  /**
   * The key under `attributes` of products and variants, and in `filter[code]=`.
   * @example "frame_shape"
   */
  code: string;
  /** @example "Frame shape" */
  label: string;
  type: AttributeType;
  /** @example "mm" */
  unit: string | null;
  is_facet: boolean;
  position: number;
}

export interface AttributeList {
  data: Attribute[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/attributes/{code}`. The whole attribute. */
export interface AttributeInput {
  /**
   * The name a shopper sees.
   * @example "Lens width"
   */
  label: string;
  type: AttributeType;
  /** @example "mm" */
  unit?: string | null;
  /** Whether `products.list?facets=true` counts its values. */
  is_facet?: boolean;
  /** Attributes and facets are shown in this order. */
  position?: number;
}

export type ProductStatus = "draft" | "active" | "archived";

export interface AdminOptionValue {
  /** @example "black" */
  code: string;
  /** @example "Black" */
  label: string;
  /** @example "#000000" */
  swatch: string | null;
  position: number;
}

export interface AdminOption {
  /** @example "colour" */
  code: string;
  /** @example "Colour" */
  label: string;
  position: number;
  values: AdminOptionValue[];
}

export type StockPolicy = "tracked" | "untracked" | "backorder";

export interface AdminVariant {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "var_01mag26dnhas5wt37rgh3wd9qv" */
  id: string;
  /** @example "AV-100-BLK" */
  sku: string;
  /** @example "5012345678900" */
  gtin: string | null;
  /** @example "Aviator" */
  title: string;
  /** @example {"colour":"black"} */
  options: Record<string, string>;
  /** @example {"frame_shape":"round","lens_width":52} */
  attributes: JsonValue;
  weight_g: number | null;
  measure_amount: number | null;
  measure_unit: string | null;
  measure_per: number | null;
  stock_policy: StockPolicy;
  status: ProductStatus;
  position: number;
}

export interface AdminMedia {
  /** @example "med_01mag26dny5s4db55f0v9cmmkd" */
  id: string;
  /** @example "https://cdn.example.com/aviator.jpg" */
  url: string;
  /** @example "Aviator frame in black" */
  alt: string;
  kind: MediaKind;
  /** @example "packshot" */
  role: string | null;
  /** @example "AV-100-BLK" */
  variant: string | null;
  /**
   * Option code to value code of the variants it shows; `null` for none.
   * @example {"colour":"black"}
   */
  options: Record<string, string> | null;
  width: number | null;
  height: number | null;
  position: number;
  /** Ready for the `srcset` attribute, for an uploaded picture; `null` for an outside one. */
  srcset: string | null;
}

/** A link from a product to another one. */
export interface ProductLinkInput {
  /**
   * The other product's handle.
   * @example "cleaning-cloth"
   */
  product: string;
  kind: ProductLinkKind;
}

/** A product as staff see it: the body of its `PUT`, with its IDs. */
export interface AdminProduct {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "prod_01mag26dmj0kj7w0xgj98w935x" */
  id: string;
  /** @example "aviator" */
  handle: string;
  /** @example "Aviator" */
  title: string;
  /** @example "Classic metal frame" */
  subtitle: string | null;
  /** @example "A light metal frame." */
  description: string;
  /** @example "Acme" */
  brand: string | null;
  kind: ProductKind;
  status: ProductStatus;
  /** @example "standard" */
  tax_class: string;
  /** @example {"frame_shape":"round","lens_width":52} */
  attributes: JsonValue;
  /** @example {"care":"Wipe with a soft cloth."} */
  content: JsonValue;
  /** @example {"title":"Aviator frames"} */
  seo: JsonValue;
  /** @example "lenses" */
  configurator: string | null;
  configurator_limits: JsonValue;
  requires_configuration: boolean;
  /** Fewest working days before it can be sent; a week is 5. */
  lead_min_days: number | null;
  /** Most working days before it can be sent. */
  lead_max_days: number | null;
  intake_required: boolean;
  gift_amounts: GiftAmount[];
  rank: number;
  /** @example ["main"] */
  storefronts: string[] | null;
  options: AdminOption[];
  variants: AdminVariant[];
  media: AdminMedia[];
  /** Other products this one goes with, in the order shown. The whole list. */
  links: ProductLinkInput[];
}

export interface AdminProductList {
  data: AdminProduct[];
  page: PageInfo;
}

export interface OptionValueInput {
  /**
   * What variants and `filter[code]=` use. No commas: they separate filter values.
   * @example "black"
   */
  code: string;
  /** @example "Black" */
  label: string;
  /**
   * A colour (`#000000`) or an image URL.
   * @example "#000000"
   */
  swatch?: string | null;
  /** Left out: the order in the list. */
  position?: number | null;
}

export interface OptionInput {
  /** @example "colour" */
  code: string;
  /** @example "Colour" */
  label: string;
  /** Left out: the order in the list. */
  position?: number | null;
  values?: OptionValueInput[];
}

/** One thing that can be bought. Variants are matched by `sku`, and keep their IDs. */
export interface VariantInput {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * Unique in the store.
   * @example "AV-100-BLK"
   */
  sku: string;
  /** @example "5012345678900" */
  gtin?: string | null;
  /** @example "Black" */
  title: string;
  /**
   * Option code to value code, one for each option of the product.
   * @example {"colour":"black"}
   */
  options: Record<string, string>;
  /**
   * Attribute code to value; these lie over the product's.
   * @example {"frame_shape":"round","lens_width":52}
   */
  attributes?: JsonValue;
  weight_g?: number | null;
  /**
   * How much it holds, for the price per unit the law asks for: 75 with `measure_unit` `ml`.
   * @example 75
   */
  measure_amount?: number | null;
  /**
   * `ml`, `l`, `g`, `kg`, `cm`, `m`, `m2` or `piece`. Given with `measure_amount`.
   * @example "ml"
   */
  measure_unit?: string | null;
  /**
   * The amount the price is shown per. Left out: 100 for `ml`, `g` and `cm`, else 1.
   * @example 100
   */
  measure_per?: number | null;
  stock_policy?: StockPolicy;
  status?: ProductStatus;
  /** Left out: the order in the list. */
  position?: number | null;
}

export interface MediaInput {
  /**
   * Format: uri.
   * @example "https://cdn.example.com/aviator.jpg"
   */
  url: string;
  /** @example "Aviator frame in black" */
  alt?: string;
  kind?: MediaKind;
  /** @example "packshot" */
  role?: string | null;
  /**
   * The SKU of the variant this shows; left out, it shows the product.
   * @example "AV-100-BLK"
   */
  variant?: string | null;
  /**
   * Option code to value code: the picture of every variant that has all of these, such as
   * each size of one colour. A variant shows its own `variant` picture first, then one whose
   * `options` fit it (more pairs first), then one of the product. Not together with `variant`.
   * @example {"colour":"black"}
   */
  options?: Record<string, string> | null;
  width?: number | null;
  height?: number | null;
  /** Left out: the order in the list. */
  position?: number | null;
}

/**
 * The body of `PUT /v1/admin/products/{handle}`: the whole product with its options, variants and
 * media. What is left out takes its default, and a variant or image not listed is removed.
 */
export interface ProductInput {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "Aviator" */
  title: string;
  /** @example "Classic metal frame" */
  subtitle?: string | null;
  /**
   * Markdown.
   * @example "A light metal frame."
   */
  description?: string;
  /** @example "Acme" */
  brand?: string | null;
  kind?: ProductKind;
  status?: ProductStatus;
  /** @example "standard" */
  tax_class?: string;
  /**
   * Attribute code to value: a string for `text` and `choice`, a list of strings for
   * `multi_choice`, a number or a boolean for the others.
   * @example {"frame_shape":"round","lens_width":52}
   */
  attributes?: JsonValue;
  /**
   * The shop's own texts and data, returned as they are.
   * @example {"care":"Wipe with a soft cloth."}
   */
  content?: JsonValue;
  /**
   * `title` and `description` for search engines.
   * @example {"title":"Aviator frames"}
   */
  seo?: JsonValue;
  /**
   * The code of a configurator.
   * @example "lenses"
   */
  configurator?: string | null;
  /** What this product narrows in its configurator. */
  configurator_limits?: JsonValue;
  requires_configuration?: boolean;
  /** Fewest working days before it can be sent; a week is 5. */
  lead_min_days?: number | null;
  /** Most working days before it can be sent. */
  lead_max_days?: number | null;
  /** The shopper sends their own item in; needs `content.intake_instructions` to be active. */
  intake_required?: boolean;
  /**
   * For a `gift_card`: the amounts a shopper may choose, one per currency. Empty: only the
   * variants' prices. A variant, priced in a price list, is needed all the same.
   */
  gift_amounts?: GiftAmount[];
  /** Lists sort by this, lowest first. */
  rank?: number;
  /**
   * Storefront codes that sell it; left out, every storefront does.
   * @example ["main"]
   */
  storefronts?: string[] | null;
  options?: OptionInput[];
  /** At most 2000. */
  variants?: VariantInput[];
  media?: MediaInput[];
  /** Other products this one goes with, in the order shown. The whole list. */
  links?: ProductLinkInput[];
}

/** One term of a collection rule. Give exactly one of `brand`, `kind`, `attribute` or `option`. */
export interface RuleTerm {
  /** @example ["Acme"] */
  brand: string[] | null;
  /** @example ["goods"] */
  kind: string[] | null;
  /** @example "frame_shape" */
  attribute: string | null;
  /** @example "colour" */
  option: string | null;
  /**
   * Any of these values, with `attribute` or `option`.
   * @example ["round"]
   */
  in: string[] | null;
  /** At least this number, with `attribute`. */
  gte: number | null;
  /** At most this number, with `attribute`. */
  lte: number | null;
}

/** One term of a collection rule. Give exactly one of `brand`, `kind`, `attribute` or `option`. */
export interface RuleTermInput {
  /** @example ["Acme"] */
  brand?: string[] | null;
  /** @example ["goods"] */
  kind?: string[] | null;
  /** @example "frame_shape" */
  attribute?: string | null;
  /** @example "colour" */
  option?: string | null;
  /**
   * Any of these values, with `attribute` or `option`.
   * @example ["round"]
   */
  in?: string[] | null;
  /** At least this number, with `attribute`. */
  gte?: number | null;
  /** At most this number, with `attribute`. */
  lte?: number | null;
}

/**
 * Which products a collection holds besides those picked by hand: every term of `all` and, when
 * there are any, at least one of `any`.
 */
export interface Rule {
  all: RuleTerm[];
  any: RuleTerm[];
}

/**
 * Which products a collection holds besides those picked by hand: every term of `all` and, when
 * there are any, at least one of `any`.
 */
export interface RuleInput {
  all?: RuleTermInput[];
  any?: RuleTermInput[];
}

export interface AdminCollection {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "col_01mag26dtcachw5r6q1hj00zn5" */
  id: string;
  /** @example "sunglasses" */
  handle: string;
  /** @example "Sunglasses" */
  title: string;
  /** @example "A light metal frame." */
  description: string;
  /** @example {"care":"Wipe with a soft cloth."} */
  content: JsonValue;
  /** @example {"title":"Aviator frames"} */
  seo: JsonValue;
  media: CollectionMedia[];
  /** @example "eyewear" */
  parent: string | null;
  rule: Rule | null;
  position: number;
  status: ProductStatus;
  /** @example ["aviator"] */
  products: string[];
  /** @example ["main"] */
  storefronts: string[] | null;
}

export interface AdminCollectionList {
  data: AdminCollection[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/collections/{handle}`. The whole collection. */
export interface CollectionInput {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "Sunglasses" */
  title: string;
  /** @example "A light metal frame." */
  description?: string;
  /** @example {"care":"Wipe with a soft cloth."} */
  content?: JsonValue;
  /** @example {"title":"Aviator frames"} */
  seo?: JsonValue;
  media?: CollectionMediaInput[];
  /**
   * The handle of the collection above it.
   * @example "eyewear"
   */
  parent?: string | null;
  rule?: RuleInput | null;
  position?: number;
  status?: ProductStatus;
  /**
   * Handles of products picked by hand, in the order to show them; they come before the rule's.
   * @example ["aviator"]
   */
  products?: string[];
  /**
   * Storefront codes that show it; left out, every storefront does.
   * @example ["main"]
   */
  storefronts?: string[] | null;
}

/** One part of a bundle. */
export interface BundlePart {
  /**
   * The variants this part can be; more than one is the shopper's choice.
   * @example ["AV-100-BLK"]
   */
  skus: string[];
  /**
   * Units in one bundle.
   * @example 1
   */
  quantity: number;
}

/** One part of a bundle. */
export interface BundlePartInput {
  /**
   * The variants this part can be; more than one is the shopper's choice.
   * @example ["AV-100-BLK"]
   */
  skus: string[];
  /**
   * Units in one bundle.
   * @example 1
   */
  quantity?: number;
}

/** What one bundle costs in a currency. */
export interface BundlePrice {
  /** @example "GBP" */
  currency: string;
  /**
   * Minor units, with tax where the market shows prices with it.
   * @example 9900
   */
  amount: number;
}

/** A bundle. */
export interface Bundle {
  /** @example "frame-and-case" */
  key: string;
  /** @example "Frame with case" */
  title: string;
  parts: BundlePart[];
  prices: BundlePrice[];
  percent_off_bp: number | null;
  /**
   * `active` or `archived`.
   * @example "active"
   */
  status: string;
}

export interface BundleList {
  data: Bundle[];
  page: PageInfo;
}

/** A bundle as the request says it. */
export interface BundleInput {
  /** @example "Frame with case" */
  title: string;
  parts: BundlePartInput[];
  /** What the whole costs, one for each currency; or give `percent_off_bp`. */
  prices?: BundlePrice[];
  /**
   * Basis points off the sum of the parts: 1000 is 10 percent. Instead of `prices`.
   * @example 1000
   */
  percent_off_bp?: number | null;
}

/** A bundle and whether it can be had. */
export interface ShownBundle {
  bundle: Bundle;
  /** False when some part has no variant that can be had. */
  available: boolean;
}

/** Who may use a list. */
export type Audience = "everyone" | "companies";

/** Only an active list prices anything. */
export type PriceListStatus = "draft" | "active" | "archived";

/** A price list without its rows. */
export interface PriceListSummary {
  /** @example "trade" */
  code: string;
  /** @example "Trade" */
  name: string;
  /** @example "uk" */
  market: string;
  /** @example 10 */
  priority: number;
  audience: Audience;
  /**
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  starts_at: string | null;
  /**
   * Format: date-time.
   * @example "2027-02-01T00:00:00Z"
   */
  ends_at: string | null;
  status: PriceListStatus;
}

export interface PriceListSummaryList {
  data: PriceListSummary[];
  page: PageInfo;
}

/** How far the server is with working prices out. */
export interface PriceStatusNow {
  /** Products still to be worked out, at most. Their lists show the price from before. */
  waiting: number;
}

/** A product whose `from` price could not be worked out. */
export interface PriceProblem {
  /** @example "prod_01j9z8x7w6v5u4t3s2r1q0p9n8" */
  product_id: string;
  /** @example "A price in EUR cannot be worked out: check its amounts and the rate." */
  cause: string;
  /**
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  failed_at: DateTime;
}

export interface PriceProblemList {
  data: PriceProblem[];
  page: PageInfo;
}

/** One price of a variant. */
export interface VariantPrice {
  /**
   * The variant's SKU.
   * @example "MUG-BLUE"
   */
  sku: string;
  /**
   * ISO 4217; left out, the market's own currency.
   * @example "GBP"
   */
  currency: string | null;
  /**
   * From this many units.
   * @example 1
   */
  min_quantity: number;
  /**
   * Price of one unit in minor units; left out only with `on_request`.
   * @example 1250
   */
  amount: number | null;
  /**
   * Former or recommended price of one unit, in minor units.
   * @example 1500
   */
  compare_at: number | null;
  /** Priced by a quote or a confirmed order. */
  on_request: boolean;
}

/** One price of a variant. */
export interface VariantPriceInput {
  /**
   * The variant's SKU.
   * @example "MUG-BLUE"
   */
  sku: string;
  /**
   * ISO 4217; left out, the market's own currency.
   * @example "GBP"
   */
  currency?: string | null;
  /**
   * From this many units.
   * @example 1
   */
  min_quantity?: number;
  /**
   * Price of one unit in minor units; left out only with `on_request`.
   * @example 1250
   */
  amount?: number | null;
  /**
   * Former or recommended price of one unit, in minor units.
   * @example 1500
   */
  compare_at?: number | null;
  /** Priced by a quote or a confirmed order. */
  on_request?: boolean;
}

/** One price of a configurator key. */
export interface ConfiguratorPrice {
  /**
   * The configurator's code.
   * @example "lenses"
   */
  configurator: string;
  /**
   * `step.option`, `step`, `step.option.<id>`, `fees.<id>` or `tables.<id>.<a>.<b>`.
   * @example "coating.premium"
   */
  key: string;
  /**
   * ISO 4217; left out, the market's own currency.
   * @example "GBP"
   */
  currency: string | null;
  /**
   * Price in minor units; left out only with `on_request`.
   * @example 500
   */
  amount: number | null;
  on_request: boolean;
}

/** One price of a configurator key. */
export interface ConfiguratorPriceInput {
  /**
   * The configurator's code.
   * @example "lenses"
   */
  configurator: string;
  /**
   * `step.option`, `step`, `step.option.<id>`, `fees.<id>` or `tables.<id>.<a>.<b>`.
   * @example "coating.premium"
   */
  key: string;
  /**
   * ISO 4217; left out, the market's own currency.
   * @example "GBP"
   */
  currency?: string | null;
  /**
   * Price in minor units; left out only with `on_request`.
   * @example 500
   */
  amount?: number | null;
  on_request?: boolean;
}

/** A row of a price list that is kept but never used. */
export interface PriceWarning {
  /** @example "configurator_prices[0].key" */
  path: string;
  /** @example "unknown_key" */
  code: string;
  /** @example "The configurator `lenses` has no key `coating.premum`, so this price is never used." */
  message: string;
}

/** A price list as stored. */
export interface PriceListDetail {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "trade" */
  code: string;
  /** @example "Trade" */
  name: string;
  /** @example "uk" */
  market: string;
  /** @example 10 */
  priority: number;
  audience: Audience;
  /**
   * Company IDs.
   * @example []
   */
  companies: string[];
  /**
   * Codes of customer groups.
   * @example ["opticians"]
   */
  groups: string[];
  /**
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  starts_at: string | null;
  /**
   * Format: date-time.
   * @example "2027-02-01T00:00:00Z"
   */
  ends_at: string | null;
  status: PriceListStatus;
  prices: VariantPrice[];
  configurator_prices: ConfiguratorPrice[];
  /** Only in the reply of `PUT`, and only when there are some: rows that are kept but never used. */
  warnings?: PriceWarning[];
  /**
   * Only in the reply of `PUT`, and only when not everything is worked out yet: how many
   * products, at most, still list their price from before.
   */
  waiting?: number;
}

/**
 * The body of `PUT /v1/admin/price_lists/{code}`. The whole list: what is left out takes its
 * default.
 */
export interface PriceListInput {
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * The store's own name for the list.
   * @example "Trade"
   */
  name: string;
  /**
   * The market's code.
   * @example "uk"
   */
  market: string;
  /**
   * The higher wins.
   * @example 10
   */
  priority?: number;
  audience?: Audience;
  /**
   * Company IDs, for `companies`.
   * @example []
   */
  companies?: string[];
  /**
   * Codes of customer groups, for `companies`: every company and customer in them uses the list.
   * @example ["opticians"]
   */
  groups?: string[];
  /**
   * First moment the list applies, RFC 3339.
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  starts_at?: string | null;
  /**
   * The list no longer applies from this moment, RFC 3339.
   * Format: date-time.
   * @example "2027-02-01T00:00:00Z"
   */
  ends_at?: string | null;
  status?: PriceListStatus;
  prices?: VariantPriceInput[];
  configurator_prices?: ConfiguratorPriceInput[];
}

/** A quantity rule. */
export interface QuantityRule {
  /** @example "case-of-five" */
  key: string;
  sku: string | null;
  product: string | null;
  price_list: string | null;
  min: number | null;
  max: number | null;
  step: number;
}

export interface QuantityRuleList {
  data: QuantityRule[];
  page: PageInfo;
}

/** A rule as the request says it: `sku` or `product`, and at least one of `min`, `max`, `step`. */
export interface QuantityRuleInput {
  /**
   * A variant's SKU; or give `product`.
   * @example "FRAME-52-BLK"
   */
  sku?: string | null;
  /** A product's handle; or give `sku`. */
  product?: string | null;
  /** A price list's code: the rule then counts only for buyers that list is for. */
  price_list?: string | null;
  /** @example 5 */
  min?: number | null;
  max?: number | null;
  /** @example 5 */
  step?: number | null;
}

/** A saved prescription without what it holds. */
export interface SavedPrescription {
  /**
   * Give it as `prescription_id` of a basket line.
   * @example "rx_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  id: string;
  /** @example "Reading glasses, May" */
  name: string;
  /**
   * `values` or `file`.
   * @example "values"
   */
  holds: string;
  /** @example "2026-05-14" */
  tested_on: string | null;
  /** @example "2028-05-14" */
  expires_on: string | null;
  /**
   * False when the shop refuses one this old.
   * @example true
   */
  usable: boolean;
  /**
   * Words to show beside it, if any.
   * @example "This eye test is more than 2 years old."
   */
  notice: string | null;
  /**
   * Format: date-time.
   * @example "2026-12-24T10:00:00Z"
   */
  created_at: DateTime;
}

export interface SavedPrescriptions {
  items: SavedPrescription[];
  /**
   * The shop's rule in words, for the form.
   * @example "Your eye test should be no more than 2 years old."
   */
  rule_words: string | null;
}

export interface PrescriptionEntry {
  /**
   * The person's own name for it.
   * @example "Reading glasses, May"
   */
  name: string;
  /**
   * The day of the eye test.
   * @example "2026-05-14"
   */
  tested_on?: string | null;
  /** @example "2028-05-14" */
  expires_on?: string | null;
  /**
   * The members of the lens form, as they are sent in a line's answers.
   * @example {"right_sphere":-1.25,"left_sphere":-1,"pd":63}
   */
  values?: JsonValue;
  /** With `line_id`: take what is on this basket line. */
  cart_id?: string | null;
  /** With `line_id`: take what is on this order line. */
  order_id?: string | null;
  line_id?: string | null;
}

export interface PrescriptionWithValues {
  prescription: SavedPrescription;
  /**
   * `null` when it is a file.
   * @example {"right_sphere":-1.25}
   */
  values: JsonValue;
  /** Where to download the file; `null` when it is typed values. */
  file_url: string | null;
}

export interface PrescriptionChange {
  /** @example "Reading glasses, May" */
  name?: string | null;
  tested_on?: string | null;
  expires_on?: string | null;
}

export interface PrescriptionRule {
  /** @example 24 */
  max_age_months: number | null;
  /** @example false */
  refuse: boolean;
  /** @example "Your eye test should be no more than 2 years old." */
  words: string | null;
}

export interface PrescriptionRuleSet {
  /**
   * 1 to 240; left out for no rule.
   * @example 24
   */
  max_age_months?: number | null;
  refuse?: boolean;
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
  /**
   * The most this member may order on account in one order, compared with the order's total
   * including tax; null without a limit.
   */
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

/** A saved address. */
export interface SavedAddress {
  /** @example "addr_06c3w8kqjz0000000000000000" */
  id: string;
  /**
   * The company whose address it is; null for a person's own.
   * @example "comp_06c3w8kqjz0000000000000000"
   */
  company_id: string | null;
  /** @example "Work" */
  label: string | null;
  address: Address;
  /** @example true */
  is_default_shipping: boolean;
  /** @example false */
  is_default_billing: boolean;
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
  /**
   * The company's addresses when it is the one acted for, the default ones first; else empty.
   * `me.addresses` lists these too, with the same IDs: show one of the two.
   */
  addresses: SavedAddress[];
}

/** The body of `me.select_company`. */
export interface CompanySelection {
  /**
   * The company to act for; null or left out to act for yourself.
   * @example "comp_06c3w8kqjz0000000000000000"
   */
  company_id?: string | null;
  /**
   * The cart in hand; send its `Cart-Token` with it.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart_id?: string | null;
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
  /**
   * The cart that moved to the company (the one in hand, or without `cart_id` your own), else
   * your newest open cart here for the choice, else null.
   */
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
   * The most they may order on account in one order, compared with the total including tax; minor
   * units of the company's currency;
   * left out, no limit.
   * @example 50000
   */
  order_limit?: number | null;
}

/** A member's whole role and limit. */
export interface MemberChange {
  role: CompanyRole;
  /**
   * The most they may order on account in one order, compared with the total including tax; minor
   * units of the company's currency;
   * left out or null, no limit.
   * @example 50000
   */
  order_limit?: number | null;
}

/** What a register said about a tax ID. */
export type TaxIdResult = "valid" | "invalid" | "unknown";

/** The last check of a tax ID. */
export interface TaxIdCheck {
  result: TaxIdResult;
  /**
   * When it was last tried; null while the first try waits.
   * Format: date-time.
   * @example "2026-12-24T10:00:00+00:00"
   */
  checked_at: string | null;
  /**
   * The name the register holds, when it gives one.
   * @example "Reed & Daughters Ltd"
   */
  name: string | null;
  /** @example "4 Mill Lane, LS1 4AP, GB" */
  address: string | null;
  /**
   * `hmrc` or `vies`; null when no register was to be asked.
   * @example "vies"
   */
  source: string | null;
  /**
   * The register's proof of the check, given when the shop's own tax ID (invoice settings) is
   * one it knows.
   * @example "WAPIAAAAX0000000"
   */
  reference: string | null;
  /**
   * Why it is not `valid`, in words.
   * @example "VIES does not know this number."
   */
  reason: string | null;
}

/** Another company with a number this one has. */
export interface SameTaxId {
  /** @example "comp_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Reed Ltd" */
  name: string;
  status: CompanyStatus;
}

/** Something the shop still has to do for a company. */
export interface CompanyNeed {
  /**
   * Stable machine code, for example `no_admin`.
   * @example "no_admin"
   */
  code: string;
  /**
   * Plain sentence for a person.
   * @example "Nobody administers this company."
   */
  message: string;
  /**
   * The operation that clears it.
   * @example "companies.invite"
   */
  operation: string;
}

/** A company as the shop sees it. */
export interface CompanyRecord {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /** @example "comp_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Reed & Daughters Ltd" */
  name: string;
  status: CompanyStatus;
  /** @example "GB123456789" */
  vat_number: string | null;
  /** What HMRC or VIES said about `vat_number`; null without one. */
  tax_id_check: TaxIdCheck | null;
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
  /** The company's addresses, the default ones first. */
  addresses: SavedAddress[];
  /** What the shop still has to do: `no_admin` when no active member administers it. */
  needs: CompanyNeed[];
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

/** The body of `POST /v1/admin/companies`: the same, and staff may send labels with it. */
export interface CompanyNew {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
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

/** The body of `PATCH /v1/admin/companies/{id}`: what is left out stays as it is. */
export interface CompanyChange {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * The business's name, 1 to 200 characters.
   * @example "Reed & Daughters Ltd"
   */
  name?: string | null;
  /**
   * Empty removes it.
   * @example "GB123456789"
   */
  vat_number?: string | null;
  /**
   * Empty removes it.
   * @example "01234567"
   */
  registration_number?: string | null;
  /**
   * Empty removes it.
   * @example "https://example.com"
   */
  website?: string | null;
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

/** Who is in a group through its tag, beside those it names. */
export interface TaggedMembers {
  /**
   * How many customers and companies have the tag.
   * @example 0
   */
  count: number;
  /**
   * The first 1000 company IDs, by ID. They count while the company is approved.
   * @example []
   */
  companies: string[];
  /**
   * The first 1000 customer IDs, by ID.
   * @example []
   */
  customers: string[];
}

/** A customer group as stored. */
export interface CustomerGroup {
  /**
   * The ID events carry. Price lists, ranges and discounts take its `code`.
   * @example "cgrp_4f1a"
   */
  id: string;
  /** @example "opticians" */
  code: string;
  /** @example "Opticians" */
  name: string;
  /** @example [] */
  companies: string[];
  /**
   * Those named one by one, as `companies`.
   * @example []
   */
  customers: string[];
  /**
   * The tag that puts a customer or a company in it; null for none.
   * @example "trade"
   */
  tag: string | null;
  /** Who is in it through `tag`. */
  by_tag: TaggedMembers;
}

export interface CustomerGroupList {
  data: CustomerGroup[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/customer_groups/{code}`: the whole group; what is left out is empty. */
export interface CustomerGroupInput {
  /** @example "Opticians" */
  name: string;
  /**
   * Company IDs. They count while the company is approved.
   * @example []
   */
  companies?: string[];
  /**
   * Customer IDs, for people acting for themselves.
   * @example []
   */
  customers?: string[];
  /**
   * Every customer and every company with this tag is in it too, from the moment the tag is set
   * until it is removed. Left out: only those named above.
   * @example "trade"
   */
  tag?: string | null;
}

/** An own range as stored. */
export interface OwnRange {
  /** @example "trade-only" */
  code: string;
  /** @example "Trade only" */
  name: string;
  /**
   * Handles as they are now: a renamed product stays in the range, a deleted one leaves it.
   * @example ["trade-lamp"]
   */
  products: string[];
  /**
   * Handles as they are now, as `products`.
   * @example ["trade"]
   */
  collections: string[];
  /**
   * Company IDs.
   * @example []
   */
  companies: string[];
  /**
   * Codes of customer groups.
   * @example ["opticians"]
   */
  groups: string[];
}

export interface OwnRangeList {
  data: OwnRange[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/own_ranges/{code}`: the whole range; what is left out is empty. */
export interface OwnRangeInput {
  /** @example "Trade only" */
  name: string;
  /**
   * Handles of products.
   * @example ["trade-lamp"]
   */
  products?: string[];
  /**
   * Handles of collections: the collection and every product in it.
   * @example ["trade"]
   */
  collections?: string[];
  /**
   * Company IDs that may see and buy the range while approved.
   * @example []
   */
  companies?: string[];
  /**
   * Codes of the customer groups that may see and buy the range.
   * @example ["opticians"]
   */
  groups?: string[];
}

/** A branch. */
export interface Location {
  /** @example "cloc_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Harrogate practice" */
  name: string;
  shipping_address: Address;
  invoice_address: Address | null;
  terms_days: number | null;
  vat_number: string | null;
  /** What HMRC or VIES said about the branch's own `vat_number`; null without one. Staff only. */
  tax_id_check: TaxIdCheck | null;
  /**
   * `active` or `archived`.
   * @example "active"
   */
  status: string;
  /**
   * Customer IDs of the members tied to it.
   * @example ["cus_06c3w8kqjz0000000000000000"]
   */
  buyers: string[];
}

export interface LocationList {
  data: Location[];
  page: PageInfo;
}

/** A branch as the request says it. */
export interface LocationInput {
  /** @example "Harrogate practice" */
  name: string;
  /** Where its goods go. */
  shipping_address: AddressInput;
  /** Where its invoices go; left out, to the company. */
  invoice_address?: AddressInput | null;
  /**
   * Days to pay on account; left out, the company's. The company needs a currency.
   * @example 30
   */
  terms_days?: number | null;
  /** Printed on its invoices; left out, the company's. */
  vat_number?: string | null;
  /**
   * The members who buy for this branch. A member named on any branch buys for those only; a
   * member named on none, for any.
   */
  buyers?: string[];
}

/** A place stock is held. */
export interface StockLocation {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * The store's own name for it.
   * @example "main"
   */
  code: string;
  /**
   * Its name for staff.
   * @example "Main"
   */
  name: string;
  /**
   * Order of reserving, lowest first; equal ones go by code.
   * @example 0
   */
  position: number;
  /**
   * The countries it serves first (ISO 3166 alpha-2); empty means every country.
   * @example ["DE"]
   */
  countries: string[];
  /** Whether it also sends to countries it does not serve, when those that do have too little. */
  also_elsewhere: boolean;
  /**
   * `active` or `disabled`.
   * @example "active"
   */
  status: string;
  /**
   * Changes that name no location land here. Always an active one.
   * @example true
   */
  is_default: boolean;
}

export interface StockLocationList {
  data: StockLocation[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/locations/{code}`. */
export interface StockLocationInput {
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * Its name for staff.
   * @example "Main"
   */
  name: string;
  /**
   * Order of reserving, lowest first.
   * @example 0
   */
  position?: number;
  /**
   * The countries this place serves first, as two-letter ISO 3166 codes such as `GB` or `DE`.
   * Left empty, it serves every country.
   * @example ["DE"]
   */
  countries?: string[];
  /**
   * Send to other countries too, when the places that serve them have too little. Without it,
   * this place sends only to its `countries`. Changes nothing while `countries` is empty.
   */
  also_elsewhere?: boolean;
  /**
   * `active` or `disabled`.
   * @example "active"
   */
  status?: string;
}

/** The stock of one SKU at one location. */
export interface StockLevel {
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Location code.
   * @example "main"
   */
  location: string;
  /**
   * On the shelf.
   * @example 50
   */
  on_hand: number;
  /**
   * Held for orders.
   * @example 2
   */
  reserved: number;
  /**
   * What can still be sold, never below 0; 0 at a disabled location.
   * @example 48
   */
  available: number;
  /**
   * Reserved but not on the shelf.
   * @example 0
   */
  shortfall: number;
  /**
   * Sent to this location by transfers and not yet arrived. Counted in no location's
   * `on_hand` or `available`.
   * @example 0
   */
  on_the_way: number;
}

export interface StockLevelList {
  data: StockLevel[];
  page: PageInfo;
}

/** The body of `POST /v1/admin/stock`: exactly one of `on_hand` and `change`. */
export interface StockChange {
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Location code; the default location when left out.
   * @example "main"
   */
  location?: string | null;
  /**
   * The new count on the shelf.
   * @example 50
   */
  on_hand?: number | null;
  /** Units added (or removed, below 0), instead of `on_hand`. */
  change?: number | null;
  /**
   * Why, in words. Needed without `reason_code`.
   * @example "Shelf count"
   */
  reason?: string;
  /**
   * Marks a correction: `count`, `damaged`, `lost` (both take units away), `found` (adds
   * units) or `other`.
   * @example "count"
   */
  reason_code?: string | null;
}

/** One entry of the stock history. */
export interface StockMovement {
  /**
   * Its ID.
   * @example "smov_01hzy3v7q8x9"
   */
  id: string;
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Location code.
   * @example "main"
   */
  location: string;
  /**
   * `receive`, `adjust`, `reserve`, `release`, `ship`, `return`, `unship`, `transfer_out`,
   * `transfer_in` or `write_off` (units of a transfer that never reached the shelf; changes no
   * count).
   * @example "receive"
   */
  kind: string;
  /**
   * Units; below 0 only for `adjust`.
   * @example 5
   */
  quantity: number;
  /**
   * Why, for a change by staff.
   * @example "Delivery from supplier"
   */
  reason: string | null;
  /**
   * The order it belongs to.
   * @example "ord_01hzy3v7q8x9"
   */
  order_id: string | null;
  /**
   * `count`, `damaged`, `lost`, `found` or `other`, for a correction.
   * @example "count"
   */
  reason_code: string | null;
  /**
   * The kind of document it belongs to, such as `order` or `transfer`.
   * @example "transfer"
   */
  document_type: string | null;
  /**
   * That document's ID.
   * @example "trf_01hzy3v7q8x9"
   */
  document_id: string | null;
  /**
   * The member of staff or key that did it; none for what a shopper or the server did.
   * @example "key_01hzy3v7q8x9"
   */
  actor_id: string | null;
  /**
   * Their name then.
   * @example "Warehouse"
   */
  actor_name: string | null;
  /**
   * When.
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
}

export interface StockMovementList {
  data: StockMovement[];
  page: PageInfo;
}

/** One SKU of a transfer. */
export interface TransferLine {
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Units to move.
   * @example 10
   */
  quantity: number;
  /**
   * Units that arrived and are in stock.
   * @example 8
   */
  arrived: number;
  /**
   * Units written off as damaged.
   * @example 1
   */
  damaged: number;
  /**
   * Units written off as missing.
   * @example 0
   */
  missing: number;
  /**
   * Units still on the way; 0 before sending and after cancelling.
   * @example 1
   */
  on_the_way: number;
}

/** A move of goods between two locations. */
export interface Transfer {
  /**
   * Its ID.
   * @example "trf_01hzy3v7q8x9"
   */
  id: string;
  /**
   * Location code the goods leave.
   * @example "main"
   */
  from: string;
  /**
   * Location code the goods go to.
   * @example "shop"
   */
  to: string;
  /**
   * `draft`, `on_the_way`, `part_arrived`, `arrived` or `cancelled`.
   * @example "on_the_way"
   */
  status: string;
  /**
   * Your own reference.
   * @example "VAN-12"
   */
  reference: string;
  /**
   * Notes for staff.
   * @example "Second shelf"
   */
  notes: string;
  /** The goods. */
  lines: TransferLine[];
  /**
   * When it was planned.
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
  /**
   * When it last changed.
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  updated_at: DateTime;
  /**
   * When the goods left.
   * Format: date-time.
   * @example "2026-12-22T11:00:00Z"
   */
  sent_at: string | null;
  /**
   * When the last of them was accounted for.
   * Format: date-time.
   * @example "2026-12-23T09:00:00Z"
   */
  arrived_at: string | null;
}

export interface TransferList {
  data: Transfer[];
  page: PageInfo;
}

/** One SKU to move. */
export interface TransferLineInput {
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Units, 1 or more.
   * @example 10
   */
  quantity: number;
}

/** A planned transfer. */
export interface TransferInput {
  /**
   * Location code the goods leave.
   * @example "main"
   */
  from: string;
  /**
   * Location code the goods go to; an active one.
   * @example "shop"
   */
  to: string;
  /** The goods, each SKU once. */
  lines: TransferLineInput[];
  /**
   * Your own reference.
   * @example "VAN-12"
   */
  reference?: string;
  /**
   * Notes for staff.
   * @example "Second shelf"
   */
  notes?: string;
}

/** What became of one SKU's units. Together at most what is still on the way. */
export interface TransferArrivalLine {
  /**
   * The variant's SKU.
   * @example "FRAME-52-BLK"
   */
  sku: string;
  /**
   * Units that arrived and are good.
   * @example 8
   */
  arrived?: number;
  /**
   * Units that arrived damaged.
   * @example 1
   */
  damaged?: number;
  /**
   * Units that will not come.
   * @example 0
   */
  missing?: number;
}

/** What came. */
export interface TransferArrival {
  /** One entry per SKU that has news. */
  lines: TransferArrivalLine[];
}

/** What a banner shows for a code. */
export interface RuleCodeState {
  /**
   * The code asked for.
   * @example "SAVE10"
   */
  code: string;
  /**
   * The discount's name; null when there is none.
   * @example "10% off"
   */
  title: string | null;
  /**
   * `available`, `not_active`, `used_up`, `not_found`, or `not_for_you`: it is for customer groups
   * the caller is not in, or not signed in to.
   * @example "available"
   */
  status: string;
  /**
   * Least value of goods, in the shopper's currency; null when there is none or they see no
   * prices.
   */
  min_subtotal: Money | null;
  /**
   * When it stops.
   * Format: date-time.
   * @example "2027-01-31T00:00:00Z"
   */
  ends_at: string | null;
}

/** A rate's price for some products. */
export interface RuleItemRate {
  /**
   * Product handles.
   * @example ["lens"]
   */
  products: string[];
  /**
   * Collection handles.
   * @example ["small-parcels"]
   */
  collections: string[];
  /**
   * Price in minor units.
   * @example 195
   */
  amount: number;
}

/** A rate's price for some products. */
export interface RuleItemRateInput {
  /**
   * Product handles.
   * @example ["lens"]
   */
  products?: string[];
  /**
   * Collection handles.
   * @example ["small-parcels"]
   */
  collections?: string[];
  /**
   * Price in minor units.
   * @example 195
   */
  amount: number;
}

/** The postal address of a place to collect from. */
export interface PlaceAddress {
  /** @example "1 Example Street" */
  line1: string;
  line2: string | null;
  /** @example "Hoylake" */
  city: string;
  region: string | null;
  postcode: string | null;
  /**
   * ISO 3166 alpha-2. Tax on a collected order is worked out here.
   * @example "GB"
   */
  country: string;
}

/** The postal address of a place to collect from. */
export interface PlaceAddressInput {
  /** @example "1 Example Street" */
  line1: string;
  line2?: string | null;
  /** @example "Hoylake" */
  city: string;
  region?: string | null;
  postcode?: string | null;
  /**
   * ISO 3166 alpha-2. Tax on a collected order is worked out here.
   * @example "GB"
   */
  country: string;
}

/** Where the shopper collects. */
export interface Place {
  /** @example "Our shop" */
  name: string;
  address: PlaceAddress;
  /** Opening hours, as the shop writes them. */
  hours: string | null;
  /** What to bring and where to go. */
  instructions: string | null;
}

/** Where the shopper collects. */
export interface PlaceInput {
  /** @example "Our shop" */
  name: string;
  address: PlaceAddressInput;
  /** Opening hours, as the shop writes them. */
  hours?: string | null;
  /** What to bring and where to go. */
  instructions?: string | null;
}

/** Working days until an order can be collected. */
export interface RuleReadyDays {
  /**
   * Fewest.
   * @example 1
   */
  min: number;
  /**
   * Most.
   * @example 2
   */
  max: number;
}

/** How many days a shopper may choose from. */
export interface RuleChooseDay {
  /**
   * 1 to 60.
   * @example 10
   */
  days: number;
}

/** One way of delivering within a zone. */
export interface RuleZoneRate {
  /**
   * What a cart's `shipping_option` names; one row per currency.
   * @example "standard"
   */
  code: string;
  /**
   * The name a shopper sees.
   * @example "Tracked delivery"
   */
  name: string;
  /**
   * A line under the name.
   * @example "Royal Mail Tracked 48"
   */
  description: string;
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * Price in minor units, as the market shows prices; null, and only null, with `on_request`.
   * @example 495
   */
  amount: number | null;
  /**
   * Staff price it after the order: unknown to the shopper, never free. Takes no `amount` and
   * no `free_from`.
   * @example false
   */
  on_request: boolean;
  /**
   * Discounted goods from which it is free.
   * @example 5000
   */
  free_from: number | null;
  /**
   * Lightest parcel it takes, in grams.
   * @example 0
   */
  min_weight_g: number | null;
  /**
   * Heaviest parcel it takes, in grams.
   * @example 2000
   */
  max_weight_g: number | null;
  /**
   * Least goods, after discounts, that it is offered for.
   * @example 0
   */
  min_value: number | null;
  /**
   * Most goods, after discounts, that it is offered for.
   * @example 10000
   */
  max_value: number | null;
  /**
   * Prices for some products or collections in place of `amount`, which the other lines pay. A
   * line takes the first that names it; the zone's `add_up` says how different prices meet.
   */
  for_items: RuleItemRate[];
  /**
   * Working days before it is sent, added to `min_days` and `max_days` (or `ready_days`).
   * @example 1
   */
  handling_days: number | null;
  /**
   * Fewest delivery days.
   * @example 2
   */
  min_days: number | null;
  /**
   * Most delivery days.
   * @example 4
   */
  max_days: number | null;
  /**
   * Order among the zone's rates, lowest first.
   * @example 0
   */
  position: number;
  /**
   * `ship`, or `collect` for one the shopper collects themself: offered to every basket of its
   * currency whatever the address, in any zone, and needs `place`.
   * @example "ship"
   */
  kind: string;
  /** For `collect` only: where. Tax on a collected order is worked out at this address. */
  place: Place | null;
  /**
   * For `collect` only: working days from the order until it can be collected, in place of
   * `min_days` and `max_days`.
   */
  ready_days: RuleReadyDays | null;
  /**
   * Lets the shopper choose a day: `days` of them are offered, soonest first. Needs
   * `settings.dispatch`, and `max_days` (or `ready_days`).
   */
  choose_day: RuleChooseDay | null;
}

/** One way of delivering within a zone. */
export interface RuleZoneRateInput {
  /**
   * What a cart's `shipping_option` names; one row per currency.
   * @example "standard"
   */
  code: string;
  /**
   * The name a shopper sees.
   * @example "Tracked delivery"
   */
  name: string;
  /**
   * A line under the name.
   * @example "Royal Mail Tracked 48"
   */
  description?: string;
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * Price in minor units, as the market shows prices; null, and only null, with `on_request`.
   * @example 495
   */
  amount?: number | null;
  /**
   * Staff price it after the order: unknown to the shopper, never free. Takes no `amount` and
   * no `free_from`.
   * @example false
   */
  on_request?: boolean;
  /**
   * Discounted goods from which it is free.
   * @example 5000
   */
  free_from?: number | null;
  /**
   * Lightest parcel it takes, in grams.
   * @example 0
   */
  min_weight_g?: number | null;
  /**
   * Heaviest parcel it takes, in grams.
   * @example 2000
   */
  max_weight_g?: number | null;
  /**
   * Least goods, after discounts, that it is offered for.
   * @example 0
   */
  min_value?: number | null;
  /**
   * Most goods, after discounts, that it is offered for.
   * @example 10000
   */
  max_value?: number | null;
  /**
   * Prices for some products or collections in place of `amount`, which the other lines pay. A
   * line takes the first that names it; the zone's `add_up` says how different prices meet.
   */
  for_items?: RuleItemRateInput[];
  /**
   * Working days before it is sent, added to `min_days` and `max_days` (or `ready_days`).
   * @example 1
   */
  handling_days?: number | null;
  /**
   * Fewest delivery days.
   * @example 2
   */
  min_days?: number | null;
  /**
   * Most delivery days.
   * @example 4
   */
  max_days?: number | null;
  /**
   * Order among the zone's rates, lowest first.
   * @example 0
   */
  position?: number;
  /**
   * `ship`, or `collect` for one the shopper collects themself: offered to every basket of its
   * currency whatever the address, in any zone, and needs `place`.
   * @example "ship"
   */
  kind?: string;
  /** For `collect` only: where. Tax on a collected order is worked out at this address. */
  place?: PlaceInput | null;
  /**
   * For `collect` only: working days from the order until it can be collected, in place of
   * `min_days` and `max_days`.
   */
  ready_days?: RuleReadyDays | null;
  /**
   * Lets the shopper choose a day: `days` of them are offered, soonest first. Needs
   * `settings.dispatch`, and `max_days` (or `ready_days`).
   */
  choose_day?: RuleChooseDay | null;
}

/** A group of destinations and the rates that serve it. */
export interface RuleZone {
  /**
   * Unique in the store.
   * @example "Mainland"
   */
  name: string;
  /**
   * ISO-3166 alpha-2 codes.
   * @example ["GB"]
   */
  countries: string[];
  /**
   * Postcode prefixes served; empty means every postcode.
   * @example ["IV"]
   */
  postcode_include: string[];
  /**
   * Postcode prefixes never served by this zone.
   * @example ["JE"]
   */
  postcode_exclude: string[];
  /**
   * Order among equally specific zones, lowest first.
   * @example 0
   */
  position: number;
  /**
   * Import charges fall on the receiver.
   * @example false
   */
  duties_unpaid: boolean;
  /**
   * Lines that take different `for_items` prices pay their sum, not the dearest.
   * @example false
   */
  add_up: boolean;
  /** The zone's rates. */
  rates: RuleZoneRate[];
}

export interface RuleZoneList {
  data: RuleZone[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/shipping_zones/{name}`. */
export interface RuleZoneInput {
  /**
   * ISO-3166 alpha-2 codes.
   * @example ["GB"]
   */
  countries: string[];
  /**
   * Postcode prefixes served; empty means every postcode.
   * @example ["IV"]
   */
  postcode_include?: string[];
  /**
   * Postcode prefixes never served by this zone.
   * @example ["JE"]
   */
  postcode_exclude?: string[];
  /**
   * Order among equally specific zones, lowest first.
   * @example 0
   */
  position?: number;
  /**
   * Import charges fall on the receiver.
   * @example false
   */
  duties_unpaid?: boolean;
  /**
   * Lines that take different `for_items` prices pay their sum, not the dearest.
   * @example false
   */
  add_up?: boolean;
  /** The zone's rates. */
  rates?: RuleZoneRateInput[];
}

/** One name inside one rate, such as GST beside PST. */
export interface TaxComponent {
  /**
   * What it is called on the invoice.
   * @example "GST"
   */
  name: string;
  /**
   * Its share of the rate, parts per million; the names of a rate add up to it.
   * @example 50000
   */
  rate_ppm: number;
}

/** The tax rate of one country or region for one tax class. */
export interface RuleTaxRate {
  /**
   * ISO-3166 alpha-2.
   * @example "GB"
   */
  country: string;
  /**
   * Region inside the country; null for the whole country.
   * @example "CA"
   */
  region: string | null;
  /**
   * The products' tax class.
   * @example "standard"
   */
  tax_class: string;
  /**
   * Parts per million: 200000 is 20%.
   * @example 200000
   */
  rate_ppm: number;
  /**
   * What the shopper reads.
   * @example "VAT"
   */
  name: string;
  /**
   * The share of the price that is taxed, 1 to 1000000 parts per million: 400000 is 40%.
   * @example 1000000
   */
  taxable_ppm: number;
  /**
   * `paid`: a share of what the customer pays, tax included. `net`: of the price before tax.
   * @example "paid"
   */
  taxable_of: string;
  /**
   * What the untaxed share is, or the whole at a rate of 0: `exempt`, `zero_rated` or
   * `outside_scope`.
   * @example "exempt"
   */
  untaxed_as: string;
  /** Names inside the rate, such as GST and PST; their rates add up to `rate_ppm`. */
  components: TaxComponent[];
}

/** The tax rate of one country or region for one tax class. */
export interface RuleTaxRateInput {
  /**
   * ISO-3166 alpha-2.
   * @example "GB"
   */
  country: string;
  /**
   * Region inside the country; null for the whole country.
   * @example "CA"
   */
  region?: string | null;
  /**
   * The products' tax class.
   * @example "standard"
   */
  tax_class: string;
  /**
   * Parts per million: 200000 is 20%.
   * @example 200000
   */
  rate_ppm: number;
  /**
   * What the shopper reads.
   * @example "VAT"
   */
  name: string;
  /**
   * The share of the price that is taxed, 1 to 1000000 parts per million: 400000 is 40%.
   * @example 1000000
   */
  taxable_ppm?: number;
  /**
   * `paid`: a share of what the customer pays, tax included. `net`: of the price before tax.
   * @example "paid"
   */
  taxable_of?: string;
  /**
   * What the untaxed share is, or the whole at a rate of 0: `exempt`, `zero_rated` or
   * `outside_scope`.
   * @example "exempt"
   */
  untaxed_as?: string;
  /** Names inside the rate, such as GST and PST; their rates add up to `rate_ppm`. */
  components?: TaxComponent[];
}

export interface RuleTaxRateList {
  data: RuleTaxRate[];
  page: PageInfo;
}

/** What a discount is limited to. All empty means the whole order. */
export interface RuleTargets {
  /**
   * Product handles.
   * @example ["round-frame"]
   */
  products: string[];
  /**
   * SKUs.
   * @example ["FRAME-52-BLK"]
   */
  variants: string[];
  /**
   * Collection handles.
   * @example ["sale"]
   */
  collections: string[];
  /**
   * `groups` of custom cart lines.
   * @example ["service"]
   */
  groups: string[];
}

/** What a discount is limited to. All empty means the whole order. */
export interface RuleTargetsInput {
  /**
   * Product handles.
   * @example ["round-frame"]
   */
  products?: string[];
  /**
   * SKUs.
   * @example ["FRAME-52-BLK"]
   */
  variants?: string[];
  /**
   * Collection handles.
   * @example ["sale"]
   */
  collections?: string[];
  /**
   * `groups` of custom cart lines.
   * @example ["service"]
   */
  groups?: string[];
}

/** One step of a tiered discount. */
export interface RuleTier {
  /**
   * Units from which it holds.
   * @example 2
   */
  quantity: number;
  /**
   * Basis points or minor units, by the discount's kind.
   * @example 1000
   */
  value: number;
}

/** A discount. */
export interface RuleDiscount {
  /**
   * Its name in the admin API.
   * @example "spring"
   */
  key: string;
  /**
   * The only storefront it is for; null for all.
   * @example "main"
   */
  storefront: string | null;
  /**
   * The name a shopper sees.
   * @example "10% off"
   */
  title: string;
  /**
   * `percent`, `amount`, `free_shipping`, `quantity_free`, `tier_percent`, `tier_amount` or
   * `gift`.
   * @example "percent"
   */
  kind: string;
  /**
   * Basis points, minor units, free units or gift units, by `kind`; 0 for a tiered one.
   * @example 1000
   */
  value: number;
  /**
   * Currency of the amounts.
   * @example "GBP"
   */
  currency: string | null;
  /** What it is limited to. */
  applies_to: RuleTargets;
  /**
   * Least value of the covered goods.
   * @example 5000
   */
  min_subtotal: number | null;
  /**
   * Least units; the group size for `quantity_free`.
   * @example 3
   */
  min_quantity: number | null;
  /**
   * From when.
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  starts_at: string | null;
  /**
   * Until when.
   * Format: date-time.
   * @example "2027-01-31T00:00:00Z"
   */
  ends_at: string | null;
  /**
   * Times it may be used in all.
   * @example 100
   */
  usage_limit: number | null;
  /**
   * Times one email address may use it.
   * @example 1
   */
  per_customer_limit: number | null;
  /**
   * Times it has been used.
   * @example 0
   */
  used: number;
  /**
   * May be added to others that also combine.
   * @example false
   */
  combines: boolean;
  /** The steps of a tiered discount. */
  tiers: RuleTier[];
  /**
   * `quantity_free`: what comes off each reward unit, in basis points.
   * @example 10000
   */
  off: number;
  /** `quantity_free`: what the reward is, when it is not among what is bought. */
  gets: RuleTargets;
  /**
   * `gift`: the SKU given.
   * @example "CASE-BLK"
   */
  gift: string | null;
  /**
   * `active` or `disabled`.
   * @example "active"
   */
  status: string;
  /**
   * Applies by itself, with no code.
   * @example false
   */
  automatic: boolean;
  /**
   * The codes of the customer groups it is for; empty for everyone.
   * @example ["trade"]
   */
  groups: string[];
  /**
   * How many codes it has, switched off ones included.
   * @example 1
   */
  code_count: number;
}

export interface RuleDiscountList {
  data: RuleDiscount[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/discounts/{key}`. */
export interface RuleDiscountInput {
  /**
   * Applies by itself, with no code. A discount with codes cannot.
   * @example false
   */
  automatic?: boolean;
  /**
   * The only storefront it is for; left out for all.
   * @example "main"
   */
  storefront?: string | null;
  /**
   * The name a shopper sees.
   * @example "10% off"
   */
  title: string;
  /**
   * `percent`, `amount`, `free_shipping`, `quantity_free`, `tier_percent`, `tier_amount` or
   * `gift`.
   * @example "percent"
   */
  kind: string;
  /**
   * Basis points, minor units, free units or gift units, by `kind`; 0 for a tiered one.
   * @example 1000
   */
  value?: number;
  /**
   * Needed with any amount of money.
   * @example "GBP"
   */
  currency?: string | null;
  /** What it is limited to. */
  applies_to?: RuleTargetsInput;
  /**
   * Least value of the covered goods.
   * @example 5000
   */
  min_subtotal?: number | null;
  /**
   * Least units; the group size for `quantity_free`.
   * @example 3
   */
  min_quantity?: number | null;
  /**
   * From when, RFC 3339.
   * Format: date-time.
   * @example "2027-01-01T00:00:00Z"
   */
  starts_at?: string | null;
  /**
   * Until when, RFC 3339.
   * Format: date-time.
   * @example "2027-01-31T00:00:00Z"
   */
  ends_at?: string | null;
  /**
   * Times it may be used in all.
   * @example 100
   */
  usage_limit?: number | null;
  /**
   * Times one email address may use it.
   * @example 1
   */
  per_customer_limit?: number | null;
  /**
   * May be added to others that also combine. A gift is left out when a discount that does
   * not combine applies, or when it does not combine itself and any other applies.
   * @example false
   */
  combines?: boolean;
  /** `tier_percent`, `tier_amount`: the steps, fewest units first; the highest reached applies. */
  tiers?: RuleTier[];
  /**
   * `quantity_free`: what comes off each reward unit, in basis points; 10000 is free, 5000 is
   * half price.
   * @example 10000
   */
  off?: number;
  /**
   * `quantity_free`: left empty, `value` units of each `min_quantity` bought are the reward,
   * cheapest first (2 for 1 is `value` 1, `min_quantity` 2). Given, each `min_quantity` units
   * of `applies_to` earn `value` units of these.
   */
  gets?: RuleTargetsInput;
  /** `gift`: the SKU added free while `min_quantity` or `min_subtotal` of `applies_to` holds. */
  gift?: string | null;
  /**
   * `active` or `disabled`.
   * @example "active"
   */
  status?: string;
  /**
   * The codes of the customer groups it is for; left out or empty for everyone. A company or a
   * customer in one of them gets it once signed in. For anyone else its code is refused as
   * `not_for_you`, and one that applies by itself does not. (`applies_to.groups` is about goods.)
   * @example ["trade"]
   */
  groups?: string[];
  /**
   * Named codes to add; ones it already has stay as they are.
   * @example ["SPRING10"]
   */
  codes?: string[];
}

/** One code of a discount. */
export interface RuleCode {
  /**
   * What a shopper types; case does not matter.
   * @example "SPRING10"
   */
  code: string;
  /**
   * Times it may be used; null for any number.
   * @example 1
   */
  usage_limit: number | null;
  /**
   * Times it has been used.
   * @example 0
   */
  used: number;
  /**
   * `active` or `disabled`.
   * @example "active"
   */
  status: string;
}

export interface RuleCodeList {
  data: RuleCode[];
  page: PageInfo;
}

/** The body of `POST /v1/admin/discounts/{key}/codes`. */
export interface RuleCodeBatch {
  /**
   * How many, 1 to 10000.
   * @example 100
   */
  count: number;
  /**
   * Put before each code's 10 random characters.
   * @example "SPRING-"
   */
  prefix?: string;
  /**
   * Uses of each code.
   * @example 1
   */
  usage_limit?: number;
}

/** The codes one call made. */
export interface RuleCodesMade {
  /**
   * The new codes.
   * @example ["SPRING-7KQ2MZP4XH"]
   */
  data: string[];
}

/** The body of `POST /v1/gift_cards/balance`. */
export interface GiftCardCode {
  /**
   * As printed; spaces, dashes and small letters are fine.
   * @example "ABCD-EFGH-2345-6789"
   */
  code: string;
}

export interface GiftCardBalance {
  /**
   * The end of the code.
   * @example "6789"
   */
  last4: string;
  balance: Money;
  /**
   * `active`, `blocked` or `expired`.
   * @example "active"
   */
  status: string;
  /**
   * Format: date-time.
   * @example "2027-12-23T00:00:00+00:00"
   */
  expires_at: string | null;
}

/** A gift card as staff see it. Its code is never here. */
export interface GiftCard {
  /** @example "cred_0123456789abcdef" */
  id: string;
  /**
   * The end of the code; empty until the card's mail with the code has gone.
   * @example "6789"
   */
  last4: string;
  /**
   * `active` or `blocked`.
   * @example "active"
   */
  status: string;
  /** Past `expires_at`. */
  expired: boolean;
  /** What is left. */
  balance: Money;
  /** What it was made with. */
  issued: Money;
  /**
   * Format: date-time.
   * @example "2027-12-23T00:00:00+00:00"
   */
  expires_at: string | null;
  /**
   * The order that sold it; none for one staff made.
   * @example "ord_0123456789abcdef"
   */
  order_id: string | null;
  /** @example "1042" */
  order_number: string | null;
  /**
   * Who it is mailed to.
   * @example "sam@example.com"
   */
  to_email: string | null;
  /** @example "Sam" */
  to_name: string | null;
  /**
   * The buyer's words to them.
   * @example "Happy birthday."
   */
  message: string | null;
  /**
   * The day chosen for the mail.
   * @example "2027-01-15"
   */
  send_on: string | null;
  /**
   * Why staff made it.
   * @example "Prize draw"
   */
  reason: string | null;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  created_at: DateTime;
}

export interface GiftCardList {
  data: GiftCard[];
  page: PageInfo;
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

export interface GiftCardDetail {
  card: GiftCard;
  /** Newest first, at most 100. */
  entries: StoreCreditEntry[];
}

/** The body of `POST /v1/admin/gift_cards`. */
export interface GiftCardInput {
  /**
   * ISO 4217.
   * @example "GBP"
   */
  currency: string;
  /**
   * Minor units, above 0.
   * @example 5000
   */
  amount: number;
  /**
   * Why, for staff.
   * @example "Prize draw"
   */
  reason: string;
  /**
   * Mails the code to this address.
   * @example "sam@example.com"
   */
  to_email?: string | null;
  /** @example "Sam" */
  to_name?: string | null;
  /**
   * The language of the mail; the shop's own when left out.
   * @example "en"
   */
  locale?: string | null;
  /**
   * Words for the mail, at most 500 characters.
   * @example "Enjoy."
   */
  message?: string | null;
  /**
   * It pays for nothing from this moment; left out, it never expires.
   * Format: date-time.
   * @example "2027-12-23T00:00:00+00:00"
   */
  expires_at?: string | null;
}

export interface GiftCardMade {
  card: GiftCard;
  /**
   * Shown this once. Null on a repeat after the card got a new code.
   * @example "ABCD-EFGH-2345-6789"
   */
  code: string | null;
}

/** The body of `PATCH /v1/admin/gift_cards/{id}`: what is left out stays. */
export interface GiftCardPatch {
  /**
   * `active` or `blocked`.
   * @example "blocked"
   */
  status?: string | null;
  /**
   * A time, or "" for a card that never expires.
   * @example "2027-12-23T00:00:00+00:00"
   */
  expires_at?: string | null;
}

export interface GiftCardResend {
  /**
   * Another address for it; left out, the one it has.
   * @example "sam@example.com"
   */
  to_email?: string | null;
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

/** One event queued for one endpoint. */
export interface WebhookDelivery {
  /**
   * The event's `id`, as in the body the receiver gets.
   * @example 41
   */
  event_id: number;
  /**
   * The event's type.
   * @example "order.paid"
   */
  kind: string;
  /**
   * What the event is about.
   * @example "order"
   */
  subject_type: string;
  /**
   * The ID of what it is about.
   * @example "ord_2f9c1a"
   */
  subject_id: string;
  /**
   * `pending`, `delivered` or `failed`.
   * @example "delivered"
   */
  status: string;
  /**
   * Sends made so far.
   * @example 1
   */
  tries: number;
  /**
   * The status the receiver last answered with; `null` when nothing answered or nothing was
   * sent.
   * @example 200
   */
  response_code: number | null;
  /**
   * When the event was recorded.
   * Format: date-time.
   * @example "2026-01-31T09:30:00Z"
   */
  created_at: DateTime;
  /**
   * When the delivery last changed.
   * Format: date-time.
   * @example "2026-01-31T09:30:01Z"
   */
  updated_at: DateTime;
  /**
   * When it is sent next; `null` unless `pending`.
   * Format: date-time.
   * @example "2026-01-31T09:35:00Z"
   */
  next_at: string | null;
}

export interface WebhookDeliveryList {
  data: WebhookDelivery[];
  page: PageInfo;
}

export interface FieldDefinition {
  /** @example "product" */
  record_kind: string;
  /** @example "frame_width" */
  name: string;
  /**
   * `text`, `number`, `date`, `boolean`, `json` or `reference`.
   * @example "number"
   */
  kind: string;
  /** @example "Frame width" */
  label: string;
  /** A storefront reads it. */
  storefront: boolean;
}

export interface FieldDefinitionList {
  data: FieldDefinition[];
  page: PageInfo;
}

export interface FieldInput {
  /**
   * `text`, `number`, `date`, `boolean`, `json` or `reference`.
   * @example "number"
   */
  kind: string;
  /** @example "Frame width" */
  label: string;
  storefront?: boolean;
}

export interface TagUse {
  /** @example "customer" */
  record_kind: string;
  /** @example "vip" */
  tag: string;
  records: number;
}

export interface TagUseList {
  data: TagUse[];
  page: PageInfo;
}

export interface TagChange {
  /** @example "customer" */
  record_kind: string;
  /**
   * IDs, or handles, SKUs, emails, numbers or codes.
   * @example ["cus_06c3w8kqjz0000000000000000"]
   */
  records: string[];
  /** @example ["vip"] */
  add?: string[];
  /** @example ["lapsed"] */
  remove?: string[];
}

export interface TagsChanged {
  /** Records the call named. */
  records: number;
}

export interface RecordLabels {
  /** @example ["vip"] */
  tags: string[];
  /** Name to value. */
  fields: JsonValue;
  /** System to ID. */
  external_ids: JsonValue;
}

export interface LabelChange {
  /** @example ["vip"] */
  tags?: string[] | null;
  /** Name to value, for fields the shop defined. */
  fields?: JsonValue;
  /** System to ID. */
  external_ids?: JsonValue;
}

/** Which step says how many sides the job has; without it a job has two. */
export interface ResolvedSides {
  /** The choice step. */
  step: string;
  /** Its options that include the left side. */
  left: string[];
  /** Its options that include the right side. */
  right: string[];
}

/** What a step asks for. */
export type StepKind = "choice" | "multi_choice" | "text" | "form" | "file";

/** Whether a price can be shown. */
export type PriceState = "priced" | "on_request" | "sign_in" | "unpriced" | "needs_confirmation";

/** How often a configured price is charged. */
export type Charge = "line" | "unit" | "side";

/** The price of one option, step, fee or table row. */
export interface ResolvedPrice {
  /** Whether `amount` can be shown. */
  status: PriceState;
  /** One charge in minor units; `null` unless `status` is `priced`. */
  amount: {
  amount: number;
  currency: string;
} | null;
  /** `amount` written in the reply's language; show it as it is. `null` without an `amount`. */
  display?: string;
  /** How often it is charged: once per line, per unit, or per side of each unit. */
  charge: Charge;
}

/** A price an option has under a condition. */
export interface ResolvedPriceWhen {
  /** Condition for this price. */
  when: JsonValue;
  /** The price; `null` when free. */
  price: ResolvedPrice | null;
}

/** How long something takes to be ready, as a range of the shop's working days. */
export interface LeadRange {
  /** Fewest working days. */
  min: number;
  /** Most working days, never less than `min`. */
  max: number;
}

/** One option of a choice step. */
export interface ResolvedOption {
  /** Value to answer with. */
  id: string;
  /** Name to show. */
  label: string;
  /** Longer explanation, may be empty. */
  help: string;
  /** Picture or video as written in the document, or `null`. */
  media: JsonValue;
  /** Condition for showing the option, or `null` for always. */
  when: JsonValue;
  /** Condition under which the option costs nothing, or `null`. */
  included_when: JsonValue;
  /** Price when not included; `null` when the option is free. */
  price: ResolvedPrice | null;
  /** False when this product or caller cannot choose it. */
  available: boolean;
  /** `step_unavailable`, `removed_for_product`, `unavailable` or `unpriced` when not available. */
  unavailable_reason: string | null;
  /**
   * What to tell the shopper when it is not available or `when` rules it out; `null` leaves the
   * wording to the storefront.
   */
  unavailable_message: string | null;
  /** Other prices of this option, tried in order; `price` applies when none holds. */
  price_when: ResolvedPriceWhen[];
  /** `true` or a condition: preselect it, the first that holds in a choice step. `null` if not. */
  default: JsonValue;
  /** Extra days this choice needs. */
  lead_days: LeadRange | null;
}

/** What a form field holds. */
export type FieldKind = "number" | "choice" | "text";

/** One value a choice field accepts. */
export interface FieldOption {
  /** Value to answer with. */
  id: string;
  /** Name to show. */
  label: string;
}

/** The side of the job a field belongs to. */
export type Side = "left" | "right";

/** Another step already asks this: ask it only when `step` has one of `options` chosen. */
export interface AskedBy {
  /** The choice step that asks. */
  step: string;
  /** Its options that call for it. */
  options: string[];
}

/** One input of a form. Numbers are exact decimals. */
export interface ResolvedField {
  /** Key to answer with. */
  id: string;
  /** Name to show. */
  label: string;
  /** Longer explanation, may be empty. */
  help: string;
  /** What the field holds. */
  kind: FieldKind;
  /** True when the form is incomplete without it. */
  required: boolean;
  /** Lowest number this product allows. */
  min: JsonValue;
  /** Highest number this product allows. */
  max: JsonValue;
  /** Allowed increment, counted from `step_from`. */
  step: JsonValue;
  /** Where the increments start. */
  step_from: JsonValue;
  /** Choices of a choice field. */
  options: FieldOption[];
  /** Longest text, in characters. */
  max_length: number;
  /** The field applies only when this side is in the job. */
  side: Side | null;
  /** True when conditions read a blank as 0; else a blank is unknown to them. */
  blank_zero: boolean;
  /** Few answers have it: keep it out of the way until it holds a value or an error. */
  folded?: boolean;
  /** Set when a choice step asks this already: ask it only while that step says so. */
  asked_by?: AskedBy;
}

/** A check across answers, for the browser to run as the server will. */
export interface ResolvedRule {
  /** Rule id. */
  id: string;
  /** When the rule applies, or `null` for always. */
  when: JsonValue;
  /** What must hold. */
  require: JsonValue;
  /** What to tell the shopper. */
  message: string;
  /** A warning does not stop the purchase. */
  warning: boolean;
}

/** The range each eye's sphere plus cylinder must be within, as exact decimals or `null`. */
export interface ResolvedRange {
  min: JsonValue;
  max: JsonValue;
}

/** One step. */
export interface ResolvedStep {
  /** Key to answer with. */
  id: string;
  /** Name to show. */
  label: string;
  /** Longer explanation, may be empty. */
  help: string;
  /** What the step asks for. */
  kind: StepKind;
  /** True when an answer is needed. */
  required: boolean;
  /** The answer is not repeated back. */
  private: boolean;
  /** The answer may be `{"defer":true}` and given after ordering. */
  may_defer: boolean;
  /** The file step whose upload may stand in for typing this form; `null` when none. */
  read_from: string | null;
  /** False when this product does not offer the step, or it has no price in this currency. */
  available: boolean;
  /** The product's reason, or `unpriced`. */
  unavailable_reason: string | null;
  /** Condition for showing the step, or `null` for always. */
  when: JsonValue;
  /** Price of answering a text, form or file step; `null` when free. */
  price: ResolvedPrice | null;
  /** Choices of a choice step. */
  options: ResolvedOption[];
  /** Fewest options of a multi choice. */
  min: number;
  /** Most options of a multi choice. */
  max: number;
  /** Longest text, in characters. */
  max_length: number;
  /** Inputs of a form. */
  fields: ResolvedField[];
  /** Checks of a form. */
  rules: ResolvedRule[];
  /** Content types a file step takes. */
  accept: string[];
  /**
   * Largest file a file step takes, in bytes. The engine leaves it null; the server fills it
   * from its upload limit (`kit.sent_step`).
   */
  max_bytes: number | null;
  /** Extra days answering needs. */
  lead_days: LeadRange | null;
  /** Combined range of an `optical_rx` form, a blank CYL counting as 0; `null` when unchecked. */
  sph_cyl: ResolvedRange | null;
  /**
   * A form whose "send it after ordering" a choice step offers: that step, which the form
   * follows instead of offering it again.
   */
  later_asked_by?: AskedBy;
}

/** One combination of a price table. */
export interface ResolvedRow {
  /** Option id for each key step. */
  at: string[];
  /** Its price. */
  price: ResolvedPrice;
  /**
   * Rows of one combination are tried in order and the first that holds counts; `null` always
   * holds.
   */
  when: JsonValue;
}

/** A price looked up by several choices. */
export interface ResolvedTable {
  /** Table id. */
  id: string;
  /** Name of the price line, if the table has one. */
  label: string | null;
  /** Choice steps that pick the row. */
  keys: string[];
  /** A combination without a row: `needs_confirmation` when true, else unavailable. */
  needs_confirmation: boolean;
  /** The listed combinations. */
  rows: ResolvedRow[];
}

/** A charge added without being chosen. */
export interface ResolvedFee {
  /** Fee id. */
  id: string;
  /** Name to show. */
  label: string;
  /** Condition for charging it, or `null` for always. */
  when: JsonValue;
  /** Its price; `null` when free. */
  price: ResolvedPrice | null;
  /** Tested and charged for each eye, `side.field` in `when` naming that eye's field. */
  per_side: boolean;
}

/** A configurator ready to render. */
export interface ResolvedDoc {
  /** Market code the prices are for. */
  market: string;
  /** ISO 4217 code of every amount. */
  currency: string;
  /**
   * `included` or `excluded`: whether every amount holds tax. The server says it, and nothing
   * where no tax applies.
   */
  tax: string;
  /** Product attributes, which `product` conditions read. */
  attributes: Record<string, string[]>;
  /** Sides of the job, or `null`. */
  sides: ResolvedSides | null;
  /** The steps, in order. */
  steps: ResolvedStep[];
  /** Price tables. */
  price_tables: ResolvedTable[];
  /** Fees. */
  fees: ResolvedFee[];
}

/** One set of answers to check. */
export interface ConfigureInput {
  /**
   * The market's code; left out, the storefront's default.
   * @example "uk"
   */
  market?: string | null;
  /**
   * One of the market's currencies; left out, its first.
   * @example "GBP"
   */
  currency?: string | null;
  /**
   * The variant's ID or SKU; left out, the first one.
   * @example "FRAME-1"
   */
  variant?: string | null;
  /**
   * Units, 1 or more; 1 when left out.
   * @example 1
   */
  quantity?: number | null;
  /**
   * Step ID to value: an option ID, a list of them, text, an object of field values, a file ID,
   * or `{"defer":true}`.
   * @example {"lens_use":"distance"}
   */
  answers?: JsonValue;
}

/** Whether a configuration can be priced and bought. */
export type ConfigurationStatus = "priced" | "on_request" | "needs_confirmation" | "unavailable" | "sign_in";

/**
 * Something that still has to happen, and the operation that does it.
 * Used for configuration problems, cart blockers and order needs.
 */
export interface Next {
  /** Stable machine code, for example `shipping_address_missing`. */
  code: string;
  /** Plain sentence for a person. Never repeats a private answer. */
  message: string;
  /** Path of the input to fix, for example `answers.engraving`, if there is one. */
  field: string | null;
  /** Id of the cart or order line concerned, if there is one. */
  line_id: string | null;
  /** Operation that fixes it, for example `carts.update`. */
  operation: string;
  /**
   * On `not_deliverable`: the codes of this storefront's other markets that deliver to the
   * address's country, best first. Send `carts.update` with one as `market`.
   */
  markets: string[];
}

/** One answered step, as shown back to a shopper or staff. */
export interface SummaryRow {
  /** Step id in the configurator document. */
  step: string;
  /** Step name to show. */
  label: string;
  /** The answer as display text. Always empty (`null`) when `private` is true. */
  value: string | null;
  /** True when the answer is private and must not be repeated. */
  private: boolean;
  /** True when the shopper will give the answer after ordering. */
  deferred: boolean;
}

/** One priced part of a configuration (contract section 6, `Configuration`). */
export interface PriceLine {
  id: string;
  label: string;
  /** Per line, unit or side. */
  charge: Charge;
  /** Null when on request or hidden. */
  amount: Money | null;
  included: boolean;
}

/**
 * What says whether an amount holds tax, in the reply's language: beside `lines[].unit` and
 * `total` and `totals.subtotal`, and beside `totals.total` (contract section 25).
 */
export interface TaxWords {
  lines: string;
  total: string;
}

/**
 * When something made or worked on to order is ready, in one sentence in the shopper's language
 * that every page and mail shows as it is.
 */
export interface DeliveryEstimate {
  /** The longest lead time of what was chosen, in the shop's working days. */
  lead_days: LeadRange;
  /**
   * What the shop waits for before the days count: `item`, `prescription` or `details`; null
   * when they count from the order.
   */
  after: string | null;
  /** The arrival dates, when they can be promised. */
  arrives: Arrives | null;
  text: string;
}

/** Why something has no price yet. */
export interface PriceReason {
  /** A sentence for the shopper, in the reply's language. */
  reason: string;
}

/** The answers on a line and their price; never holds a private answer (contract section 6). */
export interface Configuration {
  /** `products.configure` only: the market's code the answers were priced for. */
  market?: string;
  /** `products.configure` only: ISO 4217, the currency of every amount. */
  currency?: string;
  /**
   * `products.configure` only: `included` or `excluded`, whether every amount holds tax, as a
   * product's `price.tax` says.
   */
  tax?: string;
  complete: boolean;
  valid: boolean;
  status: ConfigurationStatus;
  visible_steps: string[];
  /** Form fields not to show now, as `step.field`. */
  hidden_fields: string[];
  /**
   * Options of a shown step that these answers rule out, as `step.option`: choosing one is
   * refused. Options a product never offers are `available: false` in its configurator.
   */
  hidden_options: string[];
  /** Forms whose blank PD is asked for after ordering. */
  confirm_pd: string[];
  problems: Next[];
  summary: SummaryRow[];
  price_lines: PriceLine[];
  unit: Money | null;
  line_charge: Money | null;
  line_total: Money | null;
  /** In the reply of `products.configure`: whether these amounts hold tax. */
  tax_words?: TaxWords;
  /** Days. */
  lead_days: LeadRange | null;
  /**
   * With `products.configure`: when it is ready, with arrival dates if the cheapest delivery
   * allows them.
   */
  delivery_estimate?: DeliveryEstimate;
  /**
   * With `products.configure`: the sent answers without those of steps and fields that are not
   * shown. Send these to the cart.
   */
  answers?: JsonValue;
  /** Only while `status` is `on_request`: why there is no price. */
  price?: PriceReason;
}

/** Products that take a prescription. */
export interface Alternatives {
  /**
   * As `products.list` shows them, except `price`: it is what one unit costs with the answers
   * sent, and its `unit` is null (with `status` `from`) while that cannot be known, as for
   * answers not yet complete. `handle` links to each.
   */
  data: ProductCard[];
}

/** A configurator in a list. */
export interface ConfiguratorSummary {
  /** @example "single-vision" */
  code: string;
  /** @example "Single vision lenses" */
  name: string;
  /**
   * The live version, from 1.
   * @example 3
   */
  version: number;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00Z"
   */
  updated_at: DateTime;
}

export interface ConfiguratorSummaryList {
  data: ConfiguratorSummary[];
  page: PageInfo;
}

/** Something in a published document that works, but perhaps not as meant. */
export interface ConfiguratorWarning {
  /** @example "doc.fees[0].when" */
  path: string;
  /** @example "waits_for_deferred" */
  code: string;
  /** @example "Waits until the answer that may be sent later arrives." */
  message: string;
}

/** One configurator. */
export interface Configurator {
  /** @example "single-vision" */
  code: string;
  /** @example "Single vision lenses" */
  name: string;
  /** @example 3 */
  version: number;
  /** The live document. */
  doc: JsonValue;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00Z"
   */
  updated_at: DateTime;
  /** Filled by `PUT`; empty elsewhere. */
  warnings: ConfiguratorWarning[];
}

/** Whole minor units per currency code, as `{"GBP":1500,"EUR":1800}`. A currency left out is not priced there. */
export type LensPrice = Record<string, number>;

/** Making time this adds. */
export interface LensLeadDays {
  /** Fewest working days. */
  min?: number;
  /** Most. */
  max?: number;
}

/** A number, a number field as `step.field`, a sum of up to 10 fields, or the size of the difference of two. */
export type LensOperand = number | string | {
  sum: string[];
} | {
  abs_diff: string[];
};

/** An object with exactly one key. It names only steps written before the one it is on. `{"is":["use","reading"]}`: that choice step has this option. `{"in":["use",["reading","distance"]]}`: any of these. `answered` (also true of an answer to be sent later), `present` (`step` or `step.field` has a value), `gte`/`lte`/`gt`/`lt`/`eq` compare two numbers, `product` is `[attribute, value]` of the product, and `not`, `all`, `any` join conditions. */
export type LensCondition = {
  is: [string, string];
} | {
  in: [string, string[]];
} | {
  answered: string;
} | {
  present: string;
} | {
  gte: LensOperand[];
} | {
  lte: LensOperand[];
} | {
  gt: LensOperand[];
} | {
  lt: LensOperand[];
} | {
  eq: LensOperand[];
} | {
  product: [string, JsonValue];
} | {
  not: LensCondition;
} | {
  all: LensCondition[];
} | {
  any: LensCondition[];
};

export interface LensPriceWhen {
  /** Names the price list key `step.option.id`. */
  id: string;
  when: LensCondition;
  price?: LensPrice;
  /** Instead of `price`: staff price it (`on_request`) or approve it first. */
  status?: "on_request" | "needs_confirmation";
}

export interface LensOption {
  /** Letters, digits, `_`, `-`, `.`; up to 64. */
  id: string;
  /** Shown to shoppers. */
  label: string;
  help?: string;
  /** Passed to the page as written. */
  media?: JsonValue;
  when?: LensCondition;
  price?: LensPrice;
  /** Instead of `price`: staff price it (`on_request`) or approve it first. */
  status?: "on_request" | "needs_confirmation";
  /** Charged once a `line` (the default), per `unit`, or per `side` (eye). */
  charge?: "line" | "unit" | "side";
  included_when?: LensCondition;
  /** The first that holds replaces `price`, which must then be given. */
  price_when?: LensPriceWhen[];
  /** Shown but not choosable, for this reason. */
  unavailable?: string;
  /** Why, when `when` rules it out. */
  unavailable_message?: string;
  /** `true` or a condition: ticked at first. */
  default?: true | LensCondition;
  lead_days?: LensLeadDays;
}

export interface LensField {
  /** Lower case letters, digits and `_`. */
  id: string;
  label: string;
  help?: string;
  kind: "number" | "choice" | "text";
  /** Must be filled. */
  required?: boolean;
  min?: number;
  max?: number;
  /** Allowed increment. */
  step?: number;
  /** For `choice`. */
  options?: {
  id: string;
  label: string;
}[];
  /** For `text`. */
  max_length?: number;
  /** Asked only when this eye is in the job. */
  side?: "left" | "right";
  /** A number not required that conditions compare: read blank as 0. */
  blank?: "zero";
}

export interface LensRule {
  id: string;
  when?: LensCondition;
  require: LensCondition;
  /** Shown when `require` does not hold. */
  message: string;
  /** A `warning` does not stop the sale. */
  severity?: "error" | "warning";
}

export interface LensStep {
  /** Lower case letters, digits and `_`; answers are keyed by it. */
  id: string;
  /** The question. */
  label: string;
  help?: string;
  /** `choice` one option, `multi_choice` several, `text`, `form` fields, `file` an upload. */
  kind: "choice" | "multi_choice" | "text" | "form" | "file";
  /** The line cannot be bought without it. */
  required?: boolean;
  when?: LensCondition;
  lead_days?: LensLeadDays;
  /** `choice` and `multi_choice`. */
  options?: LensOption[];
  /** `multi_choice`: fewest. */
  min?: number;
  /** `multi_choice`: most. */
  max?: number;
  /** `text`. */
  max_length?: number;
  price?: LensPrice;
  /** Instead of `price`: staff price it (`on_request`) or approve it first. */
  status?: "on_request" | "needs_confirmation";
  /** Charged once a `line` (the default), per `unit`, or per `side` (eye). */
  charge?: "line" | "unit" | "side";
  /** `form`; beside a preset, further fields. */
  fields?: LensField[];
  /** `form`: checks across the answers. */
  rules?: LensRule[];
  /** `form`: writes the fields and rules of a spectacle prescription (per eye `right_`/`left_` `sphere`, `cylinder`, `axis`, `add`, `prism`, `base`; `pd`, `right_pd`, `left_pd`). Write none of them yourself. */
  preset?: "optical_rx";
  /** Preset: what each eye's sphere plus cylinder must be within. */
  sph_cyl?: {
  min?: number;
  max?: number;
};
  /** Preset: whether the PD is asked; `required` when left out. */
  pd?: "required" | "optional" | "none";
  /** Preset, with `pd` `optional`: a blank PD is asked for after ordering. */
  pd_blank?: "confirm";
  /** `false` leaves the fields out; a condition asks them only while it holds. */
  add?: boolean | LensCondition;
  /** `false` leaves the fields out; a condition asks them only while it holds. */
  prism?: boolean | LensCondition;
  /** Only with `preset`: the shop's own words on the preset's fields, by field ID (`pd`, `right_sphere`, `left_add`, ...). An ID the preset does not make here is refused, and the refusal lists those it does. For example `{"pd":{"help":"Not sure? We can measure it."}}`. */
  field_words?: Record<string, {
  label?: string;
  /** Empty takes the preset's hint away. */
  help?: string;
}>;
  /** Preset: two prisms per eye. */
  second_prism?: boolean;
  /** `form`, `file`: may be sent after ordering. Such a step has no price. */
  may_defer?: boolean;
  /** `form`, `text`, `file`: health or other private answers. */
  private?: boolean;
  /** `file`, required: content types, as `image/jpeg`, `application/pdf`. */
  accept?: string[];
  /** `form` with `may_defer`: the file step it can be read from. */
  read_from?: string;
}

export interface LensRow {
  /** One option ID for each of `keys`. */
  at: string[];
  price?: LensPrice;
  status?: "on_request";
  when?: LensCondition;
}

export interface LensPriceTable {
  id: string;
  /** The price line's name. */
  label?: string;
  /** 1 to 3 choice steps; with several, each `required` and without `when`. */
  keys: string[];
  /** Charged once a `line` (the default), per `unit`, or per `side` (eye). */
  charge?: "line" | "unit" | "side";
  /** Each has `price` or `status`. */
  rows: LensRow[];
  /** A combination with no row; `unavailable` when left out. */
  missing?: "unavailable" | "needs_confirmation";
}

/** Added without being chosen; it has a `price` or a `status`. */
export interface LensFee {
  id: string;
  label: string;
  price?: LensPrice;
  /** Instead of `price`: staff price it (`on_request`) or approve it first. */
  status?: "on_request" | "needs_confirmation";
  /** Charged once a `line` (the default), per `unit`, or per `side` (eye). */
  charge?: "line" | "unit" | "side";
  when?: LensCondition;
  lead_days?: LensLeadDays;
}

/** A configurator: what a shopper is asked about a product and what it costs. A product names it by code. `examples` are a small one and an optical one; both are accepted as they stand. */
export interface LensDoc {
  /** The questions, in order. */
  steps: LensStep[];
  /** Prices that depend on several choices. */
  price_tables?: LensPriceTable[];
  fees?: LensFee[];
  sides?: {
  /** A choice step saying which eyes, before any per-eye form. */
  step: string;
  left: string[];
  right: string[];
};
  /** By field ID: the numbers a `from` price is worked out with. */
  typical?: Record<string, number>;
}

/** A configurator as written. */
export interface ConfiguratorInput {
  /**
   * The name staff see.
   * @example "Single vision lenses"
   */
  name: string;
  /**
   * The document: steps, price tables, fees and sides. At most 100,000 bytes.
   * @example {"steps":[{"id":"coating","label":"Coating","kind":"choice","required":true,"options":[{"id":"none","label":"None","default":true},{"id":"antireflective","label":"Anti-reflective","price":{"GBP":1500}}]}]}
   */
  doc: LensDoc;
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
   * The address to send the visitor to, with the query; `null` when nothing redirects from the
   * path: show your own 404 page.
   * @example "/pages/delivery?utm_source=mail"
   */
  to_path: string | null;
  /**
   * The status to answer with: 302 when any step is temporary. `null` with a `null` `to_path`.
   * @example 301
   */
  code: number | null;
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

/** The shop's reply to a review. */
export interface ReviewReply {
  /**
   * What the shop says.
   * @example "Thank you, enjoy them."
   */
  text: string;
  /**
   * The name it is signed with.
   * @example "Alex at the shop"
   */
  by: string;
  /**
   * When it was last written.
   * Format: date-time.
   * @example "2026-01-06T09:00:00Z"
   */
  at: DateTime;
}

/** A photo of a review. */
export interface ReviewPhoto {
  /** @example "rvp_01j9z3k4m5n6p7q8r9s0t1v2w3" */
  id: string;
  /**
   * To shoppers an address that needs no key and opens while the review is published; to staff
   * the path of `reviews.photo`, which needs theirs.
   * @example "https://shop.example.com/media/store_1/rvp_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  url: string;
  /**
   * Pixels, upright.
   * @example 1920
   */
  width: number;
  /**
   * Pixels, upright.
   * @example 1440
   */
  height: number;
}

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
  /**
   * Where an imported review comes from.
   * @example "trustpilot"
   */
  source: string | null;
  /** The shop's reply. */
  reply: ReviewReply | null;
  /** Up to three, oldest first. */
  photos: ReviewPhoto[];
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

/** What becomes of the visitor's query. */
export type RedirectQuery = "keep" | "drop";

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
  /** Whether the visitor's query goes on to the target. */
  query: RedirectQuery;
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
  /** `keep` adds the visitor's query to the target; `drop` leaves it behind. */
  query?: RedirectQuery;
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
  /**
   * Where an imported review comes from.
   * @example "trustpilot"
   */
  source: string | null;
  /**
   * Its ID where it comes from.
   * @example "100004512"
   */
  source_id: string | null;
  /** The shop's reply. */
  reply: ReviewReply | null;
  /** Up to three, oldest first. */
  photos: ReviewPhoto[];
}

export interface AdminReviewList {
  data: AdminReview[];
  page: PageInfo;
}

/** A reply as staff write it. */
export interface ReviewReplyInput {
  /**
   * 1 to 2000 characters.
   * @example "Thank you, enjoy them."
   */
  text: string;
  /**
   * The name it is signed with, 1 to 60 characters; the shopper sees it.
   * @example "Alex at the shop"
   */
  by: string;
}

/** A review from another system, without the two words that name it. */
export interface ReviewRecord {
  /**
   * The product's handle.
   * @example "aviator"
   */
  product: string;
  /**
   * The name shown with it, 1 to 60 characters.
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
  title?: string | null;
  /**
   * The text.
   * @example "Arrived quickly and fits well."
   */
  body?: string;
  /**
   * Whether the other system saw a purchase.
   * @example true
   */
  verified?: boolean;
  /**
   * When it was written there.
   * Format: date-time.
   * @example "2025-03-01T10:00:00Z"
   */
  written_at: DateTime;
}

/** One review of an import. */
export interface ImportedReview {
  /**
   * Where it comes from, shown with it: 1 to 60 characters, no `/`.
   * @example "trustpilot"
   */
  source: string;
  /**
   * Its ID there, 1 to 200 characters.
   * @example "100004512"
   */
  source_id: string;
  /** The review. */
  review: ReviewRecord;
}

/** Up to 500 reviews from another system. */
export interface ReviewImport {
  /** The reviews. */
  reviews: ImportedReview[];
}

/** What an import of reviews came to. */
export interface ReviewImported {
  /**
   * Reviews made.
   * @example 2
   */
  written: number;
  /**
   * Reviews the store already held.
   * @example 0
   */
  unchanged: number;
}

/** One thing the browser can say. */
export interface CartDrawerText {
  /**
   * A code of the cart's state, such as `not_saved`, or `offline`, `saving`, `sending`,
   * `on_request`, `hosted`.
   * @example "not_saved"
   */
  code: string;
  /**
   * The sentence.
   * @example "Your last change was not saved."
   */
  text: string;
}

/** A font file of the store's brand. */
export interface CartDrawerFont {
  /**
   * The family, or the list it heads, as CSS writes it.
   * @example "\"Inter\", system-ui"
   */
  family: string;
  /** @example "https://shop.example/inter.woff2" */
  url: string;
}

/** What the drop-in cart draws before the server has drawn a cart. */
export interface CartDrawer {
  /**
   * The language of every text here.
   * @example "en-GB"
   */
  locale: string;
  /**
   * The basket button and the empty drawer, as HTML.
   * @example "<button type=button class=quiet popovertarget=cart data-basket>Your basket</button>"
   */
  drawer: string;
  /**
   * The row of a line being added, as HTML: `data-title` and `data-qty` are filled in by the
   * browser.
   * @example "<li class=line data-adding></li>"
   */
  adding: string;
  /**
   * The stylesheet of the drawer, with the store's brand.
   * @example ":host{--accent:#0f5c63}"
   */
  css: string;
  /** What only the browser can say, by the code of the cart's state. */
  texts: CartDrawerText[];
  /**
   * The brand's font files, for the page to load: the stylesheet only names them.
   * @example []
   */
  fonts: CartDrawerFont[];
}

/** The words of the React checkout. */
export interface CheckoutWords {
  /**
   * The language of every text here.
   * @example "en-GB"
   */
  locale: string;
  /** Each sentence by its key, such as `pay.go`. */
  texts: CartDrawerText[];
}

export type ProviderMode = "test" | "live";

/** A provider as the store uses it. */
export interface ProviderAccount {
  /** @example "stripe" */
  provider: string;
  /**
   * `store`: its own keys. `installation`: the server's. `none`: not offered.
   * @example "store"
   */
  source: string;
  /** @example "pk_test_51Nxyz" */
  public_key: string;
  /**
   * The last four characters; empty when not set here.
   * @example "4f9a"
   */
  secret_key_last4: string;
  /** @example "c01d" */
  webhook_secret_last4: string;
  mode: ProviderMode;
  /** @example "automatic" */
  capture: string;
  capture_when_sent: boolean;
  /** Whether `capture: later` can be set. */
  can_hold: boolean;
  /**
   * Empty offers all.
   * @example ["card","page"]
   */
  methods: string[];
  /**
   * Revolut only: `widget` or `field`.
   * @example "widget"
   */
  card_form: string | null;
  /** When the store's own keys were set. */
  set_at: string | null;
}

export interface ProviderAccounts {
  data: ProviderAccount[];
}

/** What a store gives of its own account at a provider. Secrets are written and never read back. */
export interface ProviderInput {
  /**
   * The key given to the browser. Without it only the provider's own page is offered.
   * @example "pk_test_51Nxyz"
   */
  public_key?: string | null;
  /** The secret key. Left out, the one set before is kept. */
  secret_key?: string | null;
  /** The secret of the webhook that points at `/v1/webhooks/{provider}` of this server. */
  webhook_secret?: string | null;
  /** Left out: as before, or `test`. */
  mode?: ProviderMode | null;
  /**
   * `automatic`: the money is taken as the order is placed. `later`: it is held and captured
   * later, only where `can_hold`. Left out: as before. Sent with only `capture_when_sent`
   * beside it, or alone, it needs no keys and leaves them as they are.
   * @example "automatic"
   */
  capture?: string | null;
  /**
   * Which payment methods are offered; empty or left out offers all the provider has.
   * @example ["card","page"]
   */
  methods?: string[] | null;
  /**
   * With `later`: a parcel marked sent captures its share. Stripe and Revolut take one capture
   * for a hold, so there the last parcel captures for all. Left out: as before, at first true.
   */
  capture_when_sent?: boolean | null;
  /**
   * Revolut only: `widget`, its embedded checkout, or `field`, its card field under the
   * shop's own Pay button. Left out: as before, or as the server is set.
   * @example "widget"
   */
  card_form?: string | null;
}

/** What the provider said to a harmless question. */
export interface ProviderCheck {
  ok: boolean;
  /** @example "The provider accepts the secret key." */
  detail: string;
}

/** A host the Apple Pay button is shown on. */
export interface WalletDomain {
  /** @example "shop.example.com" */
  host: string;
  /**
   * `active`, `inactive`, or `unknown` when the provider does not say.
   * @example "active"
   */
  state: string;
  /** @example "2026-01-05T09:00:00Z" */
  created_at: string;
}

export interface WalletDomains {
  data: WalletDomain[];
}

export interface WalletDomainInput {
  /** @example "shop.example.com" */
  host: string;
}

/** What is in use now. */
export interface Sending {
  /**
   * `store`: the store's own receiver. `installation`: the server's mail. `none`: nothing is sent.
   * @example "store"
   */
  mail: string;
  /** @example "orders@shop.example.com" */
  from: string;
  /**
   * Empty: the shop's contact address.
   * @example "help@shop.example.com"
   */
  reply_to: string;
  /** @example "https://mail.example.com/in" */
  webhook_url: string;
  webhook_secret_set: boolean;
  codes_an_hour: number;
  /** Whether events are sent to the store's webhook endpoints. */
  webhooks: boolean;
}

export interface SendingInput {
  /**
   * The address this store's mail comes from. Empty goes back to the server's.
   * @example "orders@shop.example.com"
   */
  from?: string | null;
  /**
   * Where replies go. Empty goes back to the shop's contact address.
   * @example "help@shop.example.com"
   */
  reply_to?: string | null;
  /**
   * Your own mail receiver: each message is posted to it, signed. Empty goes back to the server's.
   * @example "https://mail.example.com/in"
   */
  webhook_url?: string | null;
  /**
   * The secret the posted messages are signed with: needed with a new `webhook_url`. Written and
   * never read back.
   * @example "a-long-random-text-of-your-own-0123"
   */
  webhook_secret?: string | null;
  /** Sign-in codes one address may be sent in an hour, 1 to 60; 0 goes back to the server's. */
  codes_an_hour?: number | null;
  /** Whether this store's webhook endpoints are called. A server with webhooks off calls none. */
  webhooks?: boolean | null;
}

export interface TestInput {
  /** @example "you@example.com" */
  to: string;
}

export interface TestResult {
  ok: boolean;
  /** @example "Handed over." */
  detail: string;
}

/** One line of the list under the address box. */
export interface AddressSuggestion {
  /**
   * What `addresses.get` takes.
   * @example "test_gb_1"
   */
  id: string;
  /**
   * Show it as it is.
   * @example "Flat 2, 14 Sample Crescent, Exampleton, ZZ1 1AA"
   */
  label: string;
}

/**
 * A picked address in the fields of `countries.list`. Every field is null where there is nothing
 * to fill in: show the fields and let the shopper type.
 */
export interface AddressFound {
  /** @example "Flat 2" */
  line1: string | null;
  /** @example "14 Sample Crescent" */
  line2: string | null;
  /** @example "Exampleton" */
  city: string | null;
  /** @example "Sampleshire" */
  region: string | null;
  /** @example "ZZ1 1AA" */
  postcode: string | null;
  /**
   * ISO 3166 alpha-2.
   * @example "GB"
   */
  country: string | null;
  /** @example "Sample Trading Ltd" */
  company: string | null;
}

/** The store's address search as set. */
export interface AddressProvider {
  /** @example "test" */
  provider: string;
  /**
   * The last four characters; empty when no key is set.
   * @example "4f9a"
   */
  key_last4: string;
  /** @example 500 */
  daily_cap: number;
  /**
   * Where the search is offered.
   * @example ["GB"]
   */
  countries: string[];
  /**
   * Addresses picked today (UTC).
   * @example 12
   */
  picked_today: number;
  set_at: string | null;
}

/** What a store sets for its address search. What is left out is kept. */
export interface AddressProviderInput {
  /**
   * `ideal_postcodes`, `test` (invented addresses, for trying) or `none`.
   * @example "test"
   */
  provider: string;
  /** The provider's API key. Written and never read back. */
  key?: string | null;
  /**
   * Addresses that may be picked in one day (UTC). 500 at first.
   * @example 500
   */
  daily_cap?: number | null;
  /**
   * Where the search is offered, ISO 3166 alpha-2. Empty: `GB` for `ideal_postcodes`, all of
   * `GB`, `IE`, `DE` and `FR` for `test`.
   * @example ["GB","IE"]
   */
  countries?: string[] | null;
}

/** What the provider said to a harmless question. */
export interface AddressProviderCheck {
  ok: boolean;
  /** @example "The provider accepts the key." */
  detail: string;
}

/**
 * What a new person fills in, sent in one go with the request for a code. It changes nothing until
 * the code or the link is used.
 */
export interface SignUpForm {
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
  sign_up?: SignUpForm | null;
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
  /** The `signin` value of the mailed link, such as `sil_9a2b`: instead of `email` and `code`. */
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
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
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
   * `profile_incomplete`, `choose_company` or `accept_invite`.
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
  order_id: string;
  /**
   * When the purge takes it.
   * Format: date-time.
   * @example "2028-12-22T10:00:00Z"
   */
  until: DateTime;
  /**
   * An answer on it stayed whole, free text and all, because its configurator version or step
   * could not be read: a person should look.
   */
  unread: boolean;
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

/** A saved prescription in a person's export. */
export interface ExportedPrescription {
  prescription: SavedPrescription;
  /**
   * `null` when it is a file.
   * @example {"right_sphere":-1.25}
   */
  values: JsonValue;
  /** Where to download the file: `me.prescription_file`, or `prescriptions.file` in a staff export. */
  file_url: string | null;
}

/** Every file and private answer of one person. */
export interface CustomerData {
  /** Without their content. */
  files: ExportedFile[];
  /** Of cart and order lines. */
  answers: PrivateAnswer[];
  /** The saved ones. */
  prescriptions: ExportedPrescription[];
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

/** What the shopper chose about marketing, and when. */
export interface ConsentGiven {
  given: boolean;
  /**
   * Format: date-time.
   * @example "2025-03-01T10:00:00Z"
   */
  at: DateTime;
  /**
   * Where it was chosen. Staff must say; an import may.
   * @example "trade show 2025"
   */
  source?: string | null;
}

/** The body of `POST /v1/admin/customers`. */
export interface CustomerNew {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * Format: email.
   * @example "new.person@example.com"
   */
  email: string;
  /** @example "Sam" */
  first_name?: string | null;
  /** @example "Reed" */
  last_name?: string | null;
  /** @example "+44 20 7946 0000" */
  phone?: string | null;
  /** @example "en-GB" */
  locale?: string | null;
  marketing_consent?: ConsentGiven | null;
}

/** A company and what the customer may do for it. */
export interface CompanyPlace {
  /** @example "Reed Opticians" */
  name: string;
  /**
   * `admin`, `buyer` or `viewer`.
   * @example "buyer"
   */
  role: string;
}

/** One line of a past order. */
export interface PastLine {
  /**
   * With it the line can be ordered again.
   * @example "TEE-M"
   */
  sku: string | null;
  /** @example "Cotton tee, medium" */
  title: string;
  /** @example 1 */
  quantity: number;
  /**
   * What the line cost, in minor units.
   * @example 1500
   */
  total: number | null;
}

/** One line of a past order. */
export interface PastLineInput {
  /**
   * With it the line can be ordered again.
   * @example "TEE-M"
   */
  sku?: string | null;
  /** @example "Cotton tee, medium" */
  title: string;
  /** @example 1 */
  quantity?: number;
  /**
   * What the line cost, in minor units.
   * @example 1500
   */
  total?: number | null;
}

/** An order from the shop's earlier system. */
export interface PastOrder {
  /** @example "past_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "magento" */
  source: string;
  /** @example "100004512" */
  number: string;
  /** @example "sam@example.com" */
  email: string;
  /**
   * Format: date-time.
   * @example "2025-03-01T10:00:00+00:00"
   */
  placed_at: DateTime;
  /** @example "GBP" */
  currency: string;
  total: number;
  /** @example "completed" */
  status: string;
  lines: PastLine[];
}

/** A customer with what hangs on them. */
export interface CustomerRecord {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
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
  marketing_consent: boolean;
  /**
   * When that was last chosen.
   * Format: date-time.
   * @example "2025-03-01T10:00:00+00:00"
   */
  consented_at: string | null;
  /**
   * Where it was chosen, as staff or an import said; null for the person's own choice.
   * @example "trade show 2025"
   */
  consent_source: string | null;
  /**
   * BCP 47.
   * @example "en-GB"
   */
  locale: string | null;
  /**
   * Customers merged into this one: their IDs answer with this record.
   * @example ["cus_06c3w8kqjz0000000000000000"]
   */
  merged_ids: string[];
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
  addresses: SavedAddress[];
  companies: CompanyPlace[];
  /** Orders from the shop's earlier system, newest first, the last 100. */
  past_orders: PastOrder[];
}

export interface CustomerPut {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * This and the next two fill what is empty; what the customer has is left.
   * @example "Ada"
   */
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  /**
   * BCP 47; fills an empty one.
   * @example "en-GB"
   */
  locale?: string | null;
  /** Added when the customer does not have them; none is removed, and no default they have moves. */
  addresses?: AddressBookEntry[];
  /** Left alone when the shopper has chosen since `at`. */
  marketing_consent?: ConsentGiven | null;
  /**
   * The approved company of this name, made when no company has the name; one that is not
   * approved refuses the line. A membership already there is left as it is.
   */
  company?: CompanyPlace | null;
}

export interface PastOrderPut {
  /**
   * Whose it is.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string;
  /**
   * Format: date-time.
   * @example "2025-03-01T10:00:00Z"
   */
  placed_at: DateTime;
  /** @example "GBP" */
  currency: string;
  /**
   * In minor units.
   * @example 1500
   */
  total: number;
  /**
   * The earlier system's word; `cancelled` and `refunded` are shown as cancelled.
   * @example "completed"
   */
  status?: string;
  lines: PastLineInput[];
}

/** The body of `PATCH /v1/admin/customers/{id}`. */
export interface CustomerChange {
  /** @example ["vip"] */
  tags?: string[];
  /** The shop's own fields, name to value. */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  /**
   * `disabled` signs the person out and stops new sign-ins; `active` lets them in again.
   * @example "active"
   */
  status?: string | null;
  /** @example "Sam" */
  first_name?: string | null;
  /** @example "Reed" */
  last_name?: string | null;
  /**
   * An empty one removes it.
   * @example "+44 20 7946 0000"
   */
  phone?: string | null;
  /**
   * BCP 47; an empty one removes it.
   * @example "en-GB"
   */
  locale?: string | null;
  /**
   * The new address, taken without a code: 409 when another customer has it. It ends the
   * person's sessions.
   * Format: email.
   * @example "sam.reed@example.com"
   */
  email?: string | null;
  marketing_consent?: ConsentGiven | null;
}

/** How many sessions ended. */
export interface SessionsEnded {
  /** @example 2 */
  ended: number;
}

/** The body of `POST /v1/admin/customers/{id}/merge`. */
export interface CustomerMerge {
  /**
   * The customer who goes, by ID. Everything of theirs moves to the one in the path.
   * @example "cus_06c3w8kqjz0000000000000000"
   */
  from_id: string;
  /** Only says what would move. Send false to do it: it cannot be undone. */
  dry_run?: boolean;
}

/** What moved, or would move. */
export interface MergedCounts {
  /** @example 3 */
  orders: number;
  /** @example 0 */
  quotes: number;
  /** @example 1 */
  carts: number;
  /** @example 1 */
  addresses: number;
  /** @example 0 */
  companies: number;
  /** @example 0 */
  reviews: number;
  /** @example 0 */
  past_orders: number;
  /** @example 1 */
  sessions_ended: number;
}

/** Store credit that moves. */
export interface MergedCredit {
  /** @example "GBP" */
  currency: string;
  /**
   * In minor units.
   * @example 500
   */
  amount: number;
}

/** What `customers.merge` returns. */
export interface CustomerMerged {
  /** @example "cus_06c3w8kqjz0000000000000001" */
  customer_id: string;
  /** @example "cus_06c3w8kqjz0000000000000000" */
  from_id: string;
  dry_run: boolean;
  moved: MergedCounts;
  credit: MergedCredit[];
}

/** The body of `POST /v1/admin/customers/{id}/erase`. */
export interface Erasure {
  /**
   * Erase although store credit is left; it is removed.
   * @example false
   */
  forfeit_credit?: boolean;
}

/** One value of an address field's list (contract section 19, Addresses). */
export interface CountryChoice {
  value: string;
  label: string;
}

/** One field of a country's address form (contract section 19, Addresses). */
export interface CountryField {
  /** The `Address` field it fills. */
  name: string;
  label: string;
  required: boolean;
  autocomplete: string;
  inputmode: string | null;
  options: CountryChoice[] | null;
}

/** What a postcode looks like in a country (contract section 19, Addresses). */
export interface Postcode {
  /** A regular expression. */
  pattern: string;
  example: string;
}

/** One country of `countries.list` (contract section 19, Addresses). */
export interface Country {
  /** ISO 3166 alpha-2. */
  code: string;
  name: string;
  /** In the order to show. */
  fields: CountryField[];
  postcode: Postcode | null;
}

/**
 * What a gift card line asks for. Left out, the card costs the variant's price and is mailed to
 * the buyer once the order is paid.
 */
export interface CartGift {
  /** Minor units, within the product's `gift_amounts` for the cart's currency. */
  amount?: number | null;
  /**
   * Who the card is mailed to instead of the buyer.
   * @example "sam@example.com"
   */
  to_email?: string | null;
  /** @example "Sam" */
  to_name?: string | null;
  /**
   * At most 500 characters.
   * @example "Happy birthday."
   */
  message?: string | null;
  /**
   * The day it is mailed, at 08:00 UTC; at most a year ahead.
   * @example "2027-01-15"
   */
  send_on?: string | null;
}

/** One line to add. */
export interface CartLineInput {
  /**
   * The SKU to buy; or give `variant_id`.
   * @example "TEE-M"
   */
  sku?: string | null;
  /** A variant ID. */
  variant_id?: string | null;
  /**
   * 1 to 9999.
   * @example 1
   */
  quantity?: number;
  /** A configured product's answers, by step. */
  answers?: JsonValue;
  /** The shopper's own note on the line. */
  reference?: string | null;
  /** Only for a gift card product. */
  gift?: CartGift | null;
  /** A saved prescription of the signed-in customer, for the lens form of this product. */
  prescription_id?: string | null;
}

export interface ExpressQuoteInput {
  /**
   * The cart to price, with its `Cart-Token`; or give `lines`.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart_id?: string | null;
  /** What is bought on its own, as on a product page. */
  lines?: CartLineInput[];
  discount_codes?: string[] | null;
  link_code?: string | null;
  /**
   * ISO 3166 alpha-2.
   * Empty: the market's first.
   * @example "GB"
   */
  country?: string;
  region?: string | null;
  city?: string | null;
  /** The part the wallet gives is enough. */
  postcode?: string | null;
  /** A `shipping_options[].code`; the first priced one when left out or no longer offered. */
  shipping_option?: string | null;
  /** For `lines` only, as in `carts.create`. */
  market?: string | null;
  currency?: string | null;
  locale?: string | null;
}

/** Where an express quote landed (contract section 18). */
export type QuoteStatus = "ok" | "refused";

/** Whether a delivery option has a price (contract section 7). */
export type ShippingStatus = "priced" | "on_request";

/** Whether a way of delivery sends the goods or has the shopper collect them (contract section 29). */
export type ShippingKind = "ship" | "collect";

/** A way of delivery (contract sections 7 and 19). */
export interface ShippingOption {
  code: string;
  name: string;
  description: string | null;
  status: ShippingStatus;
  /** Null when on request or hidden. */
  amount: Money | null;
  min_days: number | null;
  max_days: number | null;
  /** Only where the shop set dispatch days. */
  arrives: Arrives | null;
  selected: boolean;
  kind: ShippingKind;
  /** For `collect`: where. */
  place?: Place;
  /**
   * For `collect`: the two dates between which it can be collected. Only where the shop set
   * dispatch days.
   */
  ready?: Arrives;
  /**
   * The days the shopper may choose, `YYYY-MM-DD`, soonest first (`carts.update`
   * `delivery_day`); only where the rate offers a choice.
   */
  days?: string[];
  /**
   * Why a rate that offers a choice of day lists none: `no_dispatch` (the shop keeps no
   * working week) or `time_unknown` (something is still needed from the buyer, or the time to
   * make or send it is not known).
   */
  no_days?: string;
}

/** What a provider's script needs in the browser (contract section 18, `payment_setup[]`). */
export interface PaymentSetup {
  provider: string;
  /** `sandbox` or `live`; `test` for the test provider. */
  mode: string;
  public_key: string | null;
  /** Address of the provider's script. */
  script: string | null;
  /**
   * How card is drawn: `widget`, the provider's own form and button, or `field`, a card field
   * under the shop's Pay button, which needs a payment session. None where it does not apply.
   */
  card_form: string | null;
  /** `later`: the money is held and taken later, which Stripe's fields must be told. None: at once. */
  capture: string | null;
}

/** The reply of `carts.express_quote`, which stores nothing (contract section 18). */
export interface ExpressQuote {
  status: QuoteStatus;
  /** For example `postcode_incomplete`. */
  reason: string | null;
  shipping_options: ShippingOption[];
  /** Code of the one `totals` counts. */
  shipping_option: string | null;
  totals: Totals;
  /**
   * The market shows amounts only to someone signed in or approved and this caller is not:
   * every amount is null. When false, a null amount is on request or not known yet.
   */
  prices_hidden: boolean;
  /** The only figure a wallet sheet shows. */
  due: Money | null;
  currency: string;
  /** What the page draws its buttons from, also before there is a cart (`lines`). */
  payment_methods: PaymentMethod[];
  payment_setup: PaymentSetup[];
}

export interface CartCreate {
  /** Market code; the storefront's default when left out. */
  market?: string | null;
  currency?: string | null;
  locale?: string | null;
  lines?: CartLineInput[];
  discount_codes?: string[] | null;
  /** A code from a link: applied when it fits, never an error. */
  link_code?: string | null;
  /** Where the shopper came from, as the shop wants it kept. */
  attribution?: JsonValue;
  /** A cart of its own for one product bought with a wallet. */
  express?: boolean;
  /**
   * Where this shopper's pages are, for a storefront with addresses per market or language:
   * up to three parts of `a-z0-9-`, e.g. `/eu/fr`. Links to the cart and order pages start with it.
   * @example "/eu/fr"
   */
  page_base?: string | null;
}

/** Where a cart is (contract section 4). */
export type CartStatus = "open" | "quoted" | "completed" | "expired";

/** Who a cart belongs to (contract section 7, `customer {id}?`). */
export interface CustomerRef {
  id: string;
}

/** The product a line is of (contract section 7). */
export interface ProductRef {
  handle: string;
  title: string;
}

/** One chosen option of a variant, as text (contract section 7). */
export interface LineOption {
  label: string;
  value: string;
}

/** A picture, video or model (contract section 2). */
export interface Media {
  url: string;
  alt: string;
  /** Pixels. */
  width: number | null;
  /** Pixels. */
  height: number | null;
  kind: MediaKind;
  role: string | null;
  /** Ready for the `srcset` attribute, for an uploaded picture. */
  srcset: string | null;
}

/** One part of the tax of an amount: what is taxed at a rate, or what is not and why. */
export interface TaxPart {
  /**
   * Tax class of the goods or delivery it is of.
   * @example "optical"
   */
  tax_class: string;
  /**
   * The tax's name; empty when no rate row says one.
   * @example "VAT"
   */
  name: string;
  /**
   * Parts per million; 0 for a part that bears no tax.
   * @example 200000
   */
  rate_ppm: number;
  /**
   * `taxed`, `exempt`, `zero_rated`, `outside_scope` or `reverse_charge`.
   * @example "taxed"
   */
  treatment: string;
  /**
   * Without tax, minor units.
   * @example 3333
   */
  net: number;
  /**
   * Tax, minor units.
   * @example 667
   */
  tax: number;
  /**
   * The rate row's share; 1000000 for a part that bears no tax.
   * @example 400000
   */
  taxable_ppm: number;
  /**
   * The rate row's `paid` or `net`.
   * @example "paid"
   */
  taxable_of: string;
  /** The names inside the rate. */
  components: TaxComponent[];
}

/** What a line cost before its price moved (contract section 19). */
export interface Was {
  unit: Money | null;
  subtotal: Money | null;
}

/** Whether a thing can be had (contract section 2). */
export type AvailabilityStatus = "in_stock" | "low_stock" | "made_to_order" | "backorder" | "out_of_stock" | "unavailable";

/** Another variant of a product sent, to ask for in exchange. */
export interface Swap {
  variant_id: string;
  title: string;
}

/** What a gift card line asks for: what the card is worth and who it is mailed to. */
export interface LineGift {
  amount: Money | null;
  /** Null: the card goes to the buyer. */
  to_email: string | null;
  to_name: string | null;
  message: string | null;
  /** The day it is mailed, `2027-01-15`. */
  send_on: string | null;
}

/** One part of a custom line's price, of one unit. */
export interface LinePart {
  label: string;
  /** Null when prices are hidden. */
  amount: Money | null;
}

/**
 * A line of a cart, order or quote (contract sections 7 and 19).
 * One shape for all three, so one part draws them.
 */
export interface Line {
  id: string;
  /** Null for a custom line (contract section 17). */
  sku: string | null;
  /** Variant id; null for a custom line. */
  variant_id: string | null;
  /** Null for a custom line. */
  product: ProductRef | null;
  title: string;
  variant_title: string | null;
  options: LineOption[];
  image: Media | null;
  quantity: number;
  /** One unit. */
  unit: Money | null;
  /**
   * Unit times quantity plus the line charge, before discount, in the basis of `unit`:
   * the lines add up to `totals.subtotal`.
   */
  total: Money | null;
  /** The tax on this line, after discount. */
  tax: Money | null;
  /**
   * The line in parts, minor units of its currency: what is taxed at which rate and what is
   * not. Empty when it has no price.
   */
  tax_parts: TaxPart[];
  /** Goods before discount, and before tax in an exclusive market. */
  subtotal: Money | null;
  discount: Money | null;
  compare_at: Money | null;
  /** Set when the price moved since the shopper last saw it. */
  was: Was | null;
  configuration: Configuration | null;
  availability: {
  status: AvailabilityStatus;
  quantity: number | null;
  lead_days: LeadRange | null;
} | null;
  /** The shopper's own note. */
  reference: string | null;
  /** A cart line's answers by step, private ones left out (`carts.line_answers` has all). */
  answers: JsonValue;
  /** Steps of a repeated line to ask about again: "still the same?". Set on a cart only. */
  check: string[];
  /** The lead time the line was sold with. Set on an order only, while some is still to be sent. */
  lead_days?: LeadRange;
  /**
   * Made to order with no lead time and still to be sent: show no arrival date. Set on an
   * order only.
   */
  untimed: boolean;
  /** A service: its `availability` says nothing about a shelf, so show no stock word. */
  service: boolean;
  /** What stock, the product or a custom line allows; `+` stops there. Set on a cart only. */
  max_quantity: number | null;
  /** A custom line's page. */
  url: string | null;
  /** What blocks this line; always empty on an order. */
  problems: Next[];
  /** Units sent; set on an order only. */
  shipped: number | null;
  /** Units returned; set on an order only. */
  returned: number | null;
  /** What could be asked for in exchange; set on a sent line of an order only. */
  swaps: Swap[];
  /** Of a gift card line. */
  gift?: LineGift;
  /** How a custom line's `unit` is made up, as the shop said. */
  parts?: LinePart[];
  /** The shop's identifier of a custom line, on an order read by staff or a secret key only. */
  item?: string;
  /** The shop's own facts of a custom line, on an order read by staff or a secret key only. */
  data?: JsonValue;
  /** An offer added this line free. It follows the offer: it cannot be changed or removed. */
  free_gift: boolean;
}

/** Why a way of paying is not offered (contract section 25). */
export type WithheldReason = "credit_limit" | "order_limit" | "no_terms" | "not_approved" | "other_currency" | "on_request" | "below_smallest" | "sign_in";

/** A way of paying the shop has and this shopper could expect, and why it is not offered. */
export interface WithheldMethod {
  code: PaymentCode;
  reason: WithheldReason;
  /** A sentence for the shopper, in the reply's language. */
  message: string;
  /** What to call about it, when there is something. */
  operation?: string;
}

/** One tax rate's share (contract section 19, `taxes[]`). */
export interface Tax {
  /** @example "VAT" */
  name: string;
  /** Parts per million: 200000 is 20%. */
  rate_ppm: number;
  /** The tax; 0 for a row that bears none. */
  amount: Money | null;
  /**
   * `taxed`, `exempt`, `zero_rated`, `outside_scope` or `reverse_charge`.
   * @example "taxed"
   */
  treatment: string;
  /** What the row's tax is on, without tax. Null on an order made before rows said it. */
  net: Money | null;
}

/** Store credit on a cart (contract section 15). */
export interface CartCredit {
  available: Money | null;
  applied: Money | null;
  /** Why none can be used, for example `wrong_currency`. */
  reason: string | null;
}

/** A gift card held by a basket, or one that paid towards its order. */
export interface CartGiftCard {
  /** Send it back in `gift_cards` to keep the card in the basket. */
  id: string;
  /** The end of its code. */
  last4: string;
  /** What is left on it. */
  available: Money | null;
  /** What it pays of this basket or order. */
  applied: Money | null;
  /** Why it pays nothing: `blocked`, `expired`, `wrong_currency`, `empty` or `not_needed`. */
  reason: string | null;
}

/** How a code got onto the cart (contract section 19). */
export type DiscountSource = "typed" | "link" | "automatic";

/** Why a discount did nothing (contract section 19). Words: `code.r.<value>`. */
export type DiscountReason = "not_found" | "not_active" | "used_up" | "wrong_currency" | "no_matching_lines" | "below_minimum" | "not_combinable" | "would_cost_more" | "no_saving" | "email_needed" | "not_for_you";

/** The discount used in place of one that was not (contract section 19). */
export interface Kept {
  code: string | null;
  title: string;
  /** How much more it lowers the total; null with `would_cost_more`. */
  more: Money | null;
}

/** One code entered, or an automatic discount (contract section 19, `discounts[]`). */
export interface Discount {
  code: string | null;
  title: string;
  source: DiscountSource;
  applied: boolean;
  /** What it takes off. */
  amount: Money | null;
  /** Lines it applies to. */
  line_ids: string[];
  reason: DiscountReason | null;
  /** `reason` as a sentence in the cart's language, naming the code; show it as it is. */
  message?: string;
  min_subtotal: Money | null;
  /** Still needed, with `below_minimum`. */
  missing: Money | null;
  /** What an offer of units gives or still asks for, in the cart's language. */
  note?: string;
  kept: Kept | null;
}

/** The cheapest delivery while there is no address; never in a total (contract section 19). */
export interface DeliveryFrom {
  amount: Money | null;
  /** ISO 3166 alpha-2. */
  country: string;
  /**
   * Days in transit of that rate, after dispatch. Null when the shop gave none, and while the
   * basket holds something made to order or sent in first: then promise no time.
   */
  min_days: number | null;
  max_days: number | null;
}

/** One of the two ways the goods reach the shopper, and whether it is open to this basket. */
export interface Fulfilment {
  kind: ShippingKind;
  /**
   * False when no rate of this kind takes the basket, for its weight or its value. Whether an
   * address is served is a blocker (`not_deliverable`), not said here.
   */
  available: boolean;
  /**
   * Why it is not available, to show the shopper.
   * @example "This basket cannot be collected."
   */
  message: string | null;
}

/** The unpaid order a cart is waiting on; the cart then shows its lines and sums (contract section 19). */
export interface OpenOrder {
  id: string;
  due: Money | null;
  /** RFC 3339 with the shop's offset. */
  payment_due_at: string | null;
  /** True when only "Change" may be offered. */
  express: boolean;
  /** For the holder of the cart, who can pay it with this and nothing else (`orders.pay`). */
  order_token?: string;
}

/** Where goods are going. */
export interface Destination {
  /** ISO 3166 alpha-2 country. */
  country: string;
  /** Region inside the country, as the tax table writes it. */
  region: string | null;
  /** Postcode as typed; matching compares `postcode_normal`. */
  postcode: string | null;
}

/** One row of a store's tax table. */
export interface TaxRule {
  /** ISO 3166 alpha-2 country. */
  country: string;
  /** Region inside the country, `None` for the whole country. */
  region: string | null;
  /** Tax class the rate is for. */
  tax_class: string;
  /** Rate in parts per million: 200000 is 20%. */
  rate_ppm: number;
  /** What the shopper reads, such as VAT. */
  name: string;
  /** The share of the price that is taxed, 1 to 1,000,000: 400000 is 40%. */
  taxable_ppm: number;
  /** `paid`: a share of what the customer pays, tax included. `net`: of the price before tax. */
  taxable_of: string;
  /**
   * What the untaxed share is, or the whole at a rate of 0: `exempt`, `zero_rated` or
   * `outside_scope`.
   */
  untaxed_as: string;
  /** The names inside the rate; empty when it has one. */
  components: TaxComponent[];
}

/** One step of a line's quantity ladder. */
export interface PricingTier {
  /** The least quantity this price is for. */
  min_quantity: number;
  /** One unit of this line, as configured; null when on request or hidden. */
  unit_amount: number | null;
}

/** What of a line's unit price and once-only charge is of one tax class. */
export interface ClassPrice {
  /**
   * A tax class of the shop.
   * @example "optical"
   */
  tax_class: string;
  /**
   * Of one unit, minor units.
   * @example 6000
   */
  unit: number;
  /**
   * Of the once-only charge of the line, minor units.
   * @example 0
   */
  charge: number;
}

/** A line as `engine.CartItem` takes it, with its ladder. */
export interface PricingLine {
  id: string;
  /** Product, variant and collection ids a discount can be limited to. */
  groups: string[];
  tax_class: string;
  /** Price of one unit at this quantity. */
  unit_amount: number | null;
  /** Charged once for the line. */
  line_charge: number | null;
  quantity: number;
  /** Weight of one unit. */
  weight_g: number;
  ships: boolean;
  ladder: PricingTier[];
  /** The gift discount that added it. */
  gift_of?: string;
  /** `unit_amount` and `line_charge` by tax class, when the line has more than one. */
  split?: ClassPrice[];
}

/** What a discount does. */
export type DiscountKind = "percent" | "amount" | "free_shipping" | "quantity_free" | "tier_percent" | "tier_amount" | "gift";

/** One step of a tiered discount. */
export interface Tier {
  /** Units of the covered lines from which this step holds. */
  quantity: number;
  /** Basis points or minor units, by the discount's kind. */
  value: number;
}

/**
 * A discount the cart already has or gets by itself. Its limits and use counts stay on the
 * server, which says in `usable` whether it may be used.
 */
export interface PricingDiscount {
  id: string;
  code: string | null;
  title: string;
  kind: DiscountKind;
  /** As `engine.Discount.value`. */
  value: number;
  currency: string | null;
  applies_to: string[];
  min_subtotal: number | null;
  min_quantity: number | null;
  /** Unix seconds. */
  starts_at: number | null;
  /** Unix seconds, itself excluded. */
  ends_at: number | null;
  combines: boolean;
  usable: boolean;
  /** As `engine.Discount.tiers`, `off_bp` and `gets`. */
  tiers: Tier[];
  off_bp: number;
  gets: string[];
}

/** A rate's price for some products or collections. */
export interface ItemRate {
  /** Product, variant or collection ids. */
  ids: string[];
  /** Price in minor units, as `DeliveryRate.amount`. */
  amount: number;
}

/** One way of delivering within a zone. */
export interface DeliveryRate {
  /** Code the shopper selects, unique in its zone. */
  code: string;
  /** ISO 4217 currency of `amount` and `free_from`. */
  currency: string;
  /**
   * Price in minor units, as the market shows prices (with or without tax). `None` when staff
   * price it after the order ("on request"): it is unknown, never free.
   */
  amount: number | null;
  /** Discounted goods from which this rate costs nothing, in minor units. The edge is free. */
  free_from: number | null;
  /** Lightest parcel the rate takes, in grams, itself included. */
  min_weight_g: number | null;
  /** Heaviest parcel the rate takes, in grams, itself included. */
  max_weight_g: number | null;
  /**
   * Set on a rate the shopper collects themself: where, which is where its tax is worked out.
   * Offered whatever the destination, and chosen only by asking for it.
   */
  collect?: Destination;
  /** Least goods, after discounts, that the rate is offered for, itself included. */
  min_value?: number;
  /** Most goods, after discounts, that the rate is offered for, itself included. */
  max_value?: number;
  /** Prices for some products in place of `amount`; a line takes the first that names it. */
  for_items?: ItemRate[];
  /** What is charged when lines take different prices: the sum of them, not the dearest. */
  add_up: boolean;
}

/** Everything the engine needs besides the cart's `currency` and `prices_hidden`. */
export interface Pricing {
  tax_inclusive: boolean;
  tax_exempt: boolean;
  /** The market's first country, for tax until there is an address. */
  country: string;
  destination: Destination | null;
  /** The tax rows of the country. */
  tax_rules: TaxRule[];
  delivery_tax_class: string;
  lines: PricingLine[];
  discounts: PricingDiscount[];
  /** Codes the shopper entered. */
  codes: string[];
  /** The server's time, in Unix seconds. */
  now: number;
  /** Every rate of the zone of the address, in the cart's currency, not only those that serve it. */
  delivery_rates: DeliveryRate[];
  /** Code of the chosen rate. */
  selected_rate: string | null;
}

/** The order a completed cart became, for whoever holds the cart (contract section 7). */
export interface CartPlaced {
  order_id: string;
  number: string | null;
  order_token: string;
}

/** A company cart sent to an admin. */
export interface CartApproval {
  /** `requested`, `placed`, `declined` or `withdrawn`. */
  status: string;
  note: string | null;
  /** What the admin said when declining. */
  message: string | null;
  /** Who asked: their name, null when they gave none. */
  requested_by: string | null;
  requested_by_email: string;
  /** The cart changed since it was asked. */
  changed: boolean;
}

/** Where a quote is (contract section 4). */
export type QuoteState = "requested" | "offered" | "accepted" | "declined" | "expired";

/** The last quote asked from the cart (contract section 20). */
export interface CartQuote {
  id: string;
  status: QuoteState;
}

/** Something the shopper should be told: `credit_limit` or `address_dropped`. */
export interface CartNotice {
  code: string;
  message: string;
}

/** A product that goes with something in the cart. */
export interface Suggestion {
  handle: string;
  title: string;
  /** Its first picture. */
  image: string | null;
  /** Price of one, or the lowest one when `from`; `null` when it may not be seen or is on request. */
  price: Money | null;
  from: boolean;
  /** Set when one press can put it in the basket: nothing to choose, and it can be bought. */
  sku: string | null;
}

/** The cart view (contract section 7, added to by sections 15, 17 and 19). */
export interface Cart {
  id: string;
  status: CartStatus;
  /** Every write may name it. */
  version: number;
  /** Market code. */
  market: string;
  /** ISO 4217. */
  currency: string;
  /** BCP 47. */
  locale: string;
  /** Storefront code. */
  storefront: string;
  customer: CustomerRef | null;
  company: Company | null;
  /** The branch of the company it is bought for, where the company has branches. */
  company_location_id: string | null;
  email: string | null;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  shipping_address: Address | null;
  billing_address: Address | null;
  po_number: string | null;
  note: string | null;
  marketing_consent: boolean;
  lines: Line[];
  totals: Totals;
  tax_included: boolean;
  tax_words: TaxWords;
  /** Ways of paying that are not offered, each with its reason. */
  withheld_methods: WithheldMethod[];
  /**
   * The market shows amounts only to someone signed in or approved and this caller is not:
   * every amount is null. When false, a null amount is on request or not known yet.
   */
  prices_hidden: boolean;
  taxes: Tax[];
  /** No address yet: the market's first country was used. */
  tax_estimated: boolean;
  tax_exempt: boolean;
  /** Some amount is not known and is left out. */
  total_is_partial: boolean;
  /** Staff confirm before anything is paid. */
  needs_confirmation: boolean;
  /** Import charges may be due on arrival. */
  duties_unpaid: boolean;
  use_credit: boolean;
  credit: CartCredit | null;
  /** The gift cards put in, in the order they pay. */
  gift_cards?: CartGiftCard[];
  discounts: Discount[];
  /** The chosen one has `selected`. */
  shipping_options: ShippingOption[];
  delivery_from: DeliveryFrom | null;
  /**
   * The ways this market gets goods to the shopper, `ship` before `collect`, known without an
   * address: with both, offer the choice from the start. Empty where nothing is to be sent and
   * while prices are hidden.
   */
  fulfilment?: Fulfilment[];
  /** When what is made or worked on to order is ready; null for what leaves at once. */
  delivery_estimate?: DeliveryEstimate;
  open_order: OpenOrder | null;
  /** In the order to show. */
  payment_methods: PaymentMethod[];
  payment_setup: PaymentSetup[];
  /** What must happen before checkout. */
  blockers: Next[];
  ready: boolean;
  /** When the cart is forgotten: RFC 3339 with the shop's offset. */
  expires_at: string;
  /** What the browser's engine prices from; only with `include=pricing`. */
  pricing: Pricing | null;
  /** Set on a completed cart. */
  placed: CartPlaced | null;
  /** The last request to have an admin order it. */
  approval: CartApproval | null;
  quote: CartQuote | null;
  notices: CartNotice[];
  /** The shop's notes that apply to this cart, for `basket`, `checkout` and `pay`. */
  notes: ShopNote[];
  /**
   * The cart's drawer as HTML, in the cart's language; only with `include=drawer`. `cart.js`
   * puts it in its shadow root.
   */
  drawer: string | null;
  /** Products that go with what is in the cart; only with `include=goes_with`. */
  goes_with: Suggestion[];
  /** The day the shopper chose, `YYYY-MM-DD`, while it can still be kept. */
  delivery_day?: string;
  /** The last day the parcel may leave to keep `delivery_day`. */
  dispatch_by?: string;
}

/** The reply of `carts.create`. */
export interface CartCreated {
  cart: Cart;
  /** The `Cart-Token`, given this once. */
  token: string;
}

/** Every field left out stays as it is; empty text clears a text field. */
export interface CartPatch {
  /** The version the cart was read at. */
  version?: number | null;
  /** @example "buyer@example.com" */
  email?: string | null;
  phone?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  shipping_address?: AddressInput | null;
  billing_address?: AddressInput | null;
  /** A `shipping_options[].code`. */
  shipping_option?: string | null;
  /**
   * One of the chosen option's `days[]`, `YYYY-MM-DD`; `""` for no particular day. Changing
   * `shipping_option` forgets it.
   */
  delivery_day?: string | null;
  /**
   * Which branch of the company acted for this is for: sets the delivery address to the
   * branch's, and the invoice address to the branch's own or the company's.
   */
  company_location_id?: string | null;
  /** Replaces the typed codes. */
  discount_codes?: string[] | null;
  /**
   * Replaces the gift cards, at most 3: each a code, or the `id` of one already in the basket.
   * A gift card code sent in `discount_codes` is added here by itself.
   */
  gift_cards?: string[] | null;
  /** Replaces the code from a link; `null` takes it off. */
  link_code?: JsonValue;
  use_credit?: boolean | null;
  market?: string | null;
  currency?: string | null;
  locale?: string | null;
  /** As in `carts.create`. */
  page_base?: string | null;
  po_number?: string | null;
  note?: string | null;
  marketing_consent?: boolean | null;
}

export interface CartAdd {
  lines: CartLineInput[];
  /** The version the cart was read at. */
  version?: number | null;
}

export interface CartLinePatch {
  /** @example 2 */
  quantity?: number | null;
  answers?: JsonValue;
  /**
   * A saved prescription of the signed-in customer: fills the line's lens form, over what
   * `answers` or the line held for it.
   */
  prescription_id?: string | null;
  /** Empty text clears it. */
  reference?: string | null;
  /** The version the cart was read at. */
  version?: number | null;
}

/** The file behind a row of kind `file`. */
export interface AnswerFile {
  /** @example "rx.jpg" */
  name: string;
  /**
   * Where the signed-in customer downloads it; `null` for a guest.
   * @example "/v1/me/files/file_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  url: string | null;
}

/** One entered value, ready to draw, in the reply's language. Show it as it is. */
export interface AnswerRow {
  /**
   * Step id.
   * @example "rx"
   */
  step: string;
  /** @example "SPH" */
  label: string;
  /**
   * `text`, `choice`, `pair` (`right` and `left`), `file` or `later` (to be sent later).
   * @example "pair"
   */
  kind: string;
  value: string | null;
  /** @example "−1.25" */
  right: string | null;
  /** @example "−1.00" */
  left: string | null;
  file: AnswerFile | null;
}

/**
 * Everything entered for one line, private values included (`carts.line_answers`,
 * `orders.line_answers`).
 */
export interface LineAnswers {
  /** @example "line_01j9z3k4m5n6p7q8r9s0t1v2w3" */
  line_id: string;
  /**
   * By step.
   * @example {"rx":{"right":{"sphere":-125}}}
   */
  answers: Record<string, string | string[] | Record<string, JsonValue>>;
  /**
   * Steps whose private answer has been purged.
   * @example ["rx"]
   */
  purged: string[];
  /** What was entered, ready to draw, in the document's order. */
  rows: AnswerRow[];
}

/** What `carts.request_approval` takes. */
export interface ApprovalRequest {
  /**
   * A sentence for the admin.
   * @example "Needed by Friday"
   */
  note?: string | null;
}

/** What `carts.decline_approval` takes. */
export interface ApprovalDecline {
  /**
   * A sentence for the person who asked.
   * @example "Over this month's budget"
   */
  message?: string | null;
}

/** A request in `me.approvals`. */
export interface ApprovalSummary {
  /** @example "apr_06c3w8kqjz0000000000000000" */
  id: string;
  /**
   * Open it with `carts.get` while acting for the company.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart_id: string;
  /**
   * `requested`, `placed`, `declined` or `withdrawn`.
   * @example "requested"
   */
  status: string;
  /**
   * Who asked: their name, null when they gave none.
   * @example "Sam Buyer"
   */
  requested_by: string | null;
  /** @example "buyer@example.com" */
  requested_by_email: string;
  note: string | null;
  /** What the admin said when declining. */
  message: string | null;
  /** Whether the cart changed since it was asked. */
  changed: boolean;
  /** Units in the cart when asked. */
  items: number;
  /** The cart's total when asked, tax included. */
  total: Money;
  /** @example "GBP" */
  currency: string;
  order_id: string | null;
  /** @example "2027-01-15T09:30:00+00:00" */
  created_at: string;
  decided_at: string | null;
}

export interface ApprovalSummaryList {
  data: ApprovalSummary[];
  page: PageInfo;
}

export interface SavedListSummary {
  /** @example "olst_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Weekly restock" */
  name: string;
  shared: boolean;
  lines_count: number;
  /** @example "2026-12-24T10:00:00+00:00" */
  created_at: string;
  /** @example "2026-12-24T10:00:00+00:00" */
  updated_at: string;
}

/** A line of a list. The names are empty when its product is no longer on sale. */
export interface SavedListLine {
  /** @example "var_06c3w8kqjz0000000000000000" */
  variant_id: string;
  sku: string | null;
  title: string | null;
  quantity: number;
  reference: string | null;
}

export interface SavedList {
  /** @example "olst_06c3w8kqjz0000000000000000" */
  id: string;
  /** @example "Weekly restock" */
  name: string;
  shared: boolean;
  lines: SavedListLine[];
  /** @example "2026-12-24T10:00:00+00:00" */
  created_at: string;
  /** @example "2026-12-24T10:00:00+00:00" */
  updated_at: string;
}

export interface SavedListLineInput {
  /**
   * The SKU; or give `variant_id`.
   * @example "TEE-M"
   */
  sku?: string | null;
  variant_id?: string | null;
  /**
   * 1 to 9999.
   * @example 1
   */
  quantity?: number;
  /** The buyer's own note on the line. */
  reference?: string | null;
}

/** A list's name and lines, as sent. */
export interface SavedListInput {
  /** @example "Weekly restock" */
  name: string;
  /** Everyone in the company acted for sees it; its buyers and admins change it. */
  shared?: boolean;
  lines?: SavedListLineInput[];
}

export interface SavedListCartInput {
  /**
   * The basket to add to, with its `Cart-Token`; left out, a new one is made.
   * @example "cart_06c3w8kqjz0000000000000000"
   */
  cart_id?: string | null;
  /** For a new basket: the market's code. */
  market?: string | null;
  /** For a new basket. */
  locale?: string | null;
}

/** A line that did not go in. */
export interface SavedListSkipped {
  /** @example "var_06c3w8kqjz0000000000000000" */
  variant_id: string | null;
  title: string | null;
  quantity: number;
  /** @example "out_of_stock" */
  code: string;
  /** @example "Not enough in stock." */
  message: string;
}

export interface SavedListCart {
  cart: Cart;
  /**
   * The `Cart-Token`.
   * @example "ct_0123"
   */
  token: string;
  unavailable: SavedListSkipped[];
}

export interface SavedListFromOrderInput {
  /** @example "Weekly restock" */
  name: string;
  shared?: boolean;
}

/** The new list, and the lines of the order it cannot hold. */
export interface SavedListFromOrder {
  list: SavedList;
  unavailable: SavedListSkipped[];
}

export interface SavedListSummaryList {
  data: SavedListSummary[];
  page: PageInfo;
}

/** What the shopper chose for one part. */
export interface BundleChoice {
  /**
   * The part, counted from 0.
   * @example 0
   */
  part: number;
  /** One of the part's SKUs; not needed where it has one. */
  sku?: string | null;
  /** A configured part's answers, by step. */
  answers?: JsonValue;
}

export interface CartBundleAdd {
  /**
   * The bundle's key.
   * @example "frame-and-case"
   */
  bundle: string;
  /** @example 1 */
  quantity?: number;
  /**
   * What the shopper chose, by part: needed for a part with several `skus` or a lens document.
   * The bundle's `skus` are what a part offers; a basket takes `choices`, not `skus`.
   * @example [{"part":0,"sku":"TEE-M"}]
   */
  choices?: BundleChoice[];
  /** The version the cart was read at. */
  version?: number | null;
}

export interface CartBundlePatch {
  /** @example 2 */
  quantity: number;
  version?: number | null;
}

/** Where an order is (contract section 4). */
export type OrderStatus = "pending_payment" | "awaiting_confirmation" | "confirmed" | "completed" | "cancelled";

/** Why an order was cancelled (contract section 19). */
export type CancelReason = "expired" | "shopper" | "staff" | "reopened";

/** What has been paid on an order (contract section 4). */
export type OrderPaymentStatus = "unpaid" | "paid" | "on_account" | "part_refunded" | "refunded";

/** How much of an order was sent (contract section 4). */
export type FulfilmentStatus = "unfulfilled" | "in_progress" | "part_shipped" | "shipped" | "delivered" | "returned";

/** A company as orders and quotes name it (contract section 19). */
export interface CompanyRef {
  id: string;
  name: string;
}

/** The delivery an order was placed with (contract section 19). */
export interface ChosenShipping {
  code: string;
  name: string;
  /**
   * `min_days`, `max_days` and `arrives` are left out of an order that is cancelled, delivered
   * or returned.
   */
  min_days: number | null;
  max_days: number | null;
  arrives: Arrives | null;
  /** Whether it is sent or collected. */
  kind: ShippingKind;
  /** Where it is collected. */
  place?: Place;
  /**
   * For `collect`: the two dates between which it can be collected, as said when it was ordered.
   * Left out with `arrives`, and once a day was chosen (`delivery_day`).
   */
  ready?: Arrives;
}

/** Store credit on an order or quote, for its owner only (contract section 19). */
export interface OrderCredit {
  available: Money | null;
  applied: Money | null;
  /** What `expected_due` must be with `use_credit`. */
  due_with_credit: Money | null;
}

export interface DeliveryRefund {
  amount: Money;
  included: boolean;
}

/** Where a refund goes (contract section 19, `refunds[]`). */
export type RefundTarget = "original" | "store_credit";

/** Whether a refund has arrived; a failed one is not shown. */
export type RefundStatus = "pending" | "done";

/** One refund of an order (contract section 19, `refunds[]`). */
export interface Refund {
  amount: Money | null;
  to: RefundTarget;
  status: RefundStatus;
  /** RFC 3339 with the shop's offset. */
  created_at: string;
  /** It went back to the gift card with this end of code. */
  to_gift_card?: string;
}

/** Units of one line in a shipment or return (contract section 19). */
export interface Quantity {
  line_id: string;
  quantity: number;
}

/** What a carrier said about a parcel. */
export interface TrackingEvent {
  /** `in_transit`, `out_for_delivery`, `delivered`, `failed` or `returned`. */
  state: string;
  words: string | null;
  place: string | null;
  /** RFC 3339 with the shop's offset. */
  at: string;
}

/** One parcel (contract section 19). */
export interface Shipment {
  /** What `orders.ready` and `orders.deliver` name it by. */
  id: string;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  /** RFC 3339 with the shop's offset. */
  shipped_at: string;
  /** When it was said to be ready to collect (`orders.ready`); only for a collected order. */
  ready_at?: string;
  lines: Quantity[];
  /** What was heard of it, oldest first. */
  events?: TrackingEvent[];
}

/** Where a return is (contract section 4). */
export type ReturnStatus = "requested" | "approved" | "received" | "closed" | "rejected";

/** What goes out instead of what comes back. */
export interface Replacement {
  title: string;
  quantity: number;
  /** Of a wish only. */
  variant_id?: string;
  /**
   * Of an exchange whose new line kept the returned line's options: which, as the buyer sees
   * them. Private values are not said.
   */
  kept?: string;
}

/** How an exchange is priced: at the price paid, or at today's. */
export type SwapPrice = "paid" | "today";

/** What an exchange came to, worked out once. */
export interface Exchange {
  /** What the items coming back count for. */
  back: Money;
  /** What the replacement costs. */
  value: Money;
  /** Left to pay for it, or nothing. */
  to_pay?: Money;
  /** On terms: what the replacement adds to the company's account, or nothing. */
  on_account?: Money;
  /** Paid back once the items are received, or nothing. */
  to_refund?: Money;
  /** For staff: the pricing chosen, and what the replacement costs under each. */
  price?: SwapPrice;
  value_paid?: Money;
  value_today?: Money;
}

/** A return of goods (contract section 19). */
export interface Return {
  id: string;
  status: ReturnStatus;
  lines: Quantity[];
  /** What the shop wrote for the buyer when it answered. */
  message: string | null;
  /** What was paid back for it. */
  refunded?: Money;
  /** What its units are worth of what was charged; for the shop only. */
  worth?: Money;
  /** The delivery charge `orders.refund {return_id, delivery: true}` would add; for the shop only. */
  delivery?: Money;
  /** An exchange: what the shopper asked for instead, and once approved what goes out. */
  replace_with: Replacement[];
  /** The sums of an approved exchange. */
  exchange?: Exchange;
}

/** Something said to have arrived damaged, wrong or faulty, or not at all. */
export interface Claim {
  id: string;
  /** `open` or `answered`. */
  status: string;
  /** The reason's code. */
  reason: string;
  /** The shop's words for the reason. */
  reason_words: string;
  /** What the claimant wrote. */
  words: string | null;
  lines: Quantity[];
  files: string[];
  /** `replacement`, `refund`, `return` or `refused`. */
  answer: string | null;
  /** What the shop wrote for the buyer. */
  message: string | null;
  replacement_order_id: string | null;
  return_id: string | null;
}

/** A reason a claim can give. */
export interface ClaimChoice {
  code: string;
  words: string;
}

/** An invoice or credit note of an order (contract section 23b). */
export interface OrderDocument {
  id: string;
  /** `invoice` or `credit_note`. */
  kind: string;
  /** The number as printed. */
  number: string;
  issued_at: string;
  /** Null where the caller may not see prices. */
  gross: Money | null;
  /** Where to fetch it, with the same headers as the order. */
  url: string;
}

/** Where the customer's own item is (contract section 4). */
export type IntakeStatus = "awaiting_item" | "on_its_way" | "received" | "in_work" | "ready" | "returned";

/** The customer's own item sent in for work (contract section 19). */
export interface Intake {
  line_id: string;
  status: IntakeStatus;
  /** Markdown. */
  instructions: string;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  label_url: string | null;
  /** RFC 3339 with the shop's offset. */
  received_at: string | null;
}

/** Whose move a need is (contract section 19). */
export type NeedStatus = "open" | "with_us" | "answered";

/**
 * Something still wanted after the order: a `Next` with its step (contract section 19).
 * `input` is the step as it was sold, in the shape `products.configurator` gives.
 */
export interface Need {
  code: string;
  message: string;
  field: string | null;
  /** Null for the phone number. */
  line_id: string | null;
  operation: string;
  status: NeedStatus;
  /**
   * The parts of an answer already given that are still wanted: `["pd"]`. Send only those to
   * `orders.answer`, as `{"<field>":{"pd":63}}`; the rest is kept.
   */
  missing: string[];
  input: ResolvedStep | null;
  /**
   * The second way to answer this same need: a photo or PDF in place of typing. While it is
   * open, send `answers.<or_input.id>` as a file; either way settles the need.
   */
  or_input: ResolvedStep | null;
  /** When the shopper's answer came. Null while the need is wanted, and when staff waived it. */
  answered_at: string | null;
}

/** Where one payment is (contract section 4). */
export type PaymentStatus = "created" | "requires_action" | "authorised" | "paid" | "failed" | "cancelled";

/** Why a payment failed, in our words (contract section 19). */
export type PaymentError = "declined" | "insufficient_funds" | "authentication_failed" | "card_expired" | "cancelled_by_shopper" | "timed_out" | "provider_error";

/** What the browser must do next (contract sections 7 and 18). */
export type ActionKind = "none" | "redirect" | "poll" | "widget" | "submit";

/** `payment.action`, one flat object (contract section 18). */
export interface PaymentAction {
  kind: ActionKind;
  /** With `redirect`. */
  url: string | null;
  /** With `widget`, as the three below. */
  provider: string | null;
  mode: string | null;
  public_key: string | null;
  /** Opens the widget for this one payment. */
  token: string | null;
}

/** What the shopper's page should do about a payment. */
export type PaymentNext = "pay_again" | "wait" | "done";

/** A payment as a shopper sees it (contract section 19). */
export interface Payment {
  id: string;
  status: PaymentStatus;
  /** As the provider reports it. */
  method: PaymentCode | null;
  error_code: PaymentError | null;
  /**
   * A sentence to show the shopper as it is, in the order's language: why it failed, or what
   * happens now.
   */
  message?: string;
  action: PaymentAction | null;
  /** What the page should do now. */
  next?: PaymentNext;
  /**
   * While the payment is not settled: read it, or its order, again after this many
   * milliseconds. Null: nothing to wait for.
   */
  poll_after_ms: number | null;
}

/** What one gift card paid of an order. */
export interface OrderGiftCard {
  last4: string;
  applied: Money | null;
}

/** What a step of `next_steps` is about. */
export type StepCode = "placed" | "approval" | "pay" | "details" | "send_item" | "make" | "dispatch" | "on_way" | "delivered" | "ready_to_collect" | "collected" | "return" | "exchange" | "refund" | "cancelled";

export type StepState = "done" | "now" | "later";

/** One step of an order. */
export interface NextStep {
  code: StepCode;
  title: string;
  detail: string;
  state: StepState;
  /** `YYYY-MM-DD`; else `date_from` and `date_to`, where the server knows them. */
  date?: string;
  date_from?: string;
  date_to?: string;
  /** The date or dates as the page says them. */
  display?: string;
  /** The shopper has to do it. */
  yours: boolean;
  /** The lines it is about; empty when it is the whole order. */
  line_ids: string[];
  tracking_url?: string;
}

/** The order view (contract section 19). */
export interface Order {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  id: string;
  /** Null until the order is placed. */
  number: string | null;
  status: OrderStatus;
  cancel_reason: CancelReason | null;
  /** `cancel_reason` as a sentence for the shopper. */
  cancel_message?: string;
  payment_status: OrderPaymentStatus;
  fulfilment_status: FulfilmentStatus;
  being_checked: boolean;
  /** RFC 3339 with the shop's offset, as every time here. */
  created_at: string;
  placed_at: string | null;
  payment_due_at: string | null;
  terms_due_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  market: string;
  currency: string;
  locale: string;
  email: string;
  phone: string | null;
  company: CompanyRef | null;
  /** On an order that was approved, who asked for it: their name, null when they gave none. */
  requested_by: string | null;
  requested_by_email: string | null;
  /** On a company's order, who placed it: their name, null when they gave none. */
  placed_by: string | null;
  placed_by_email: string | null;
  /** The branch of the company it was bought for. */
  company_location_id: string | null;
  po_number: string | null;
  note: string | null;
  shipping_address: Address | null;
  billing_address: Address | null;
  shipping_option: ChosenShipping | null;
  /**
   * When what is made or worked on to order is ready; null once it is sent, and for what leaves
   * at once, and left out of a cancelled, delivered or returned order. `after` names what
   * the shop still waits for, a photo it has not typed in included; no date is given then.
   */
  delivery_estimate?: DeliveryEstimate;
  lines: Line[];
  totals: Totals;
  tax_included: boolean;
  tax_words: TaxWords;
  /** Ways of paying that are not offered, each with its reason. */
  withheld_methods: WithheldMethod[];
  /**
   * The market shows amounts only to someone signed in or approved and this caller is not:
   * every amount is null. When false, a null amount is on request or not known yet.
   */
  prices_hidden: boolean;
  taxes: Tax[];
  tax_estimated: boolean;
  tax_exempt: boolean;
  total_is_partial: boolean;
  duties_unpaid: boolean;
  discounts: Discount[];
  credit: OrderCredit | null;
  refunded: Money | null;
  /** After a refund: what the order still costs, which is what the shop holds once all due is sent. */
  kept?: Money;
  /** Of a wholly returned order: the delivery charge and whether the refunds hold it. */
  delivery_refund?: DeliveryRefund;
  refunds: Refund[];
  shipments: Shipment[];
  returns: Return[];
  claims?: Claim[];
  /** What a claim may give as its reason, while something sent can be claimed. */
  claim_reasons?: ClaimChoice[];
  /** Of a replacement at no charge: the order it replaces. */
  replaces_order_id?: string;
  /** Invoices and credit notes, oldest first. */
  documents: OrderDocument[];
  intakes: Intake[];
  needs: Need[];
  /** The newest one with a provider. */
  payment: Payment | null;
  payment_methods: PaymentMethod[];
  payment_setup: PaymentSetup[];
  /**
   * The date it should leave the shop; absent while something is awaited, and on a cancelled,
   * delivered or returned order.
   */
  expected_dispatch?: string;
  /** What the shopper was shown at `pay`, as it was, then the shop's notes for `order`. */
  notes: ShopNote[];
  /** What gift cards paid; `credit` is the customer's own store credit only. */
  gift_cards?: OrderGiftCard[];
  /**
   * The day the shopper chose for delivery or collection, `YYYY-MM-DD`; say it in place of a
   * span of dates. Left out of a cancelled, delivered or returned order.
   */
  delivery_day?: string;
  /**
   * What happens next, in the order it happens, in the order's language; at most one step per
   * code. Said to the shopper; empty in staff reads.
   */
  next_steps?: NextStep[];
  /** One short sentence a page can lead with. */
  headline?: string;
  /** The most urgent thing the shopper has to do, or null. */
  needs_you: NextStep | null;
  /**
   * A mail about this order has gone to `email`, or is about to: only then say so. False on a
   * server that sends no mail, and always false in staff reads.
   */
  emailed: boolean;
  /**
   * This caller may still cancel it: nothing of it is being made or was sent, none of it was
   * paid by hand, and nothing was spent of a gift card it sold. While false, `orders.cancel` refuses.
   * Always false in staff reads.
   */
  can_cancel: boolean;
}

export interface OrderList {
  data: Order[];
  page: PageInfo;
}

export interface PaymentSessionInput {
  /**
   * Only `card`.
   * @example "card"
   */
  payment_method: string;
  /** Pay with store credit first; left out, the cart's `use_credit`. */
  use_credit?: boolean | null;
}

/** What a card field is drawn with. */
export interface PaymentSession {
  /**
   * Sent to `carts.checkout` as `payment_session`.
   * @example "pss_0123456789abcdef"
   */
  id: string;
  /** @example "revolut" */
  provider: string;
  /**
   * `open`: draw the field with `token`. `paid`: the money for this sum is already taken; draw
   * nothing, and `carts.checkout` with this `id` makes the order.
   * @example "open"
   */
  state: string;
  /**
   * Opens the provider's field for this sum. None when `paid`.
   * @example "a1b2c3d4"
   */
  token: string | null;
  /** What will be taken, in minor units. */
  amount: number;
  /** @example "GBP" */
  currency: string;
  /**
   * As `payment_setup[].mode`.
   * @example "sandbox"
   */
  mode: string;
  /**
   * After this a new one is needed. RFC 3339, UTC.
   * @example "2026-01-05T11:00:00Z"
   */
  expires_at: string;
}

/** What a wallet hands over once the shopper authorised (contract section 18, path 1). */
export interface ExpressAnswer {
  /** @example "ada@example.com" */
  email: string;
  /** Never required from a wallet. */
  phone?: string | null;
  /** Not read while the cart has a way to collect chosen: the sheet asks for none. */
  shipping_address?: AddressInput | null;
  /** Kept as it came. */
  billing_address?: AddressInput | null;
  /** A `shipping_options[].code` of the quote the sheet showed; left out where it showed none. */
  shipping_option?: string;
}

/** What `carts.checkout` sends (contract sections 7 and 15). */
export interface CheckoutInput {
  /** The cart `version` the shopper saw. */
  version: number;
  /** Left out: the first online method offered. */
  payment_method?: PaymentCode | null;
  /**
   * The total the button showed, in minor units. Needed, except while `totals.total` is null
   * (no line has a price yet), when it is not compared.
   */
  expected_total?: number | null;
  /** Pay with store credit first. */
  use_credit?: boolean | null;
  /** What the button showed as left to pay; needed with `use_credit`. */
  expected_due?: number | null;
  /**
   * Where the provider sends the shopper back to, with `order_id` and `payment_id` added to its
   * query (no token). A page of this storefront; while payments are not live, a loopback
   * address too.
   */
  return_url?: string | null;
  /** `test` only: `paid`, `redirect`, `declined` or `timeout`. */
  test_outcome?: string | null;
  /**
   * The `id` of `payment_sessions.create`, when its card field is what pays.
   * @example "pss_0123456789abcdef"
   */
  payment_session?: string | null;
  /** An express wallet's answer; needs a `payment_method` with `express: true`. */
  express?: ExpressAnswer | null;
}

/** The reply of `carts.checkout` and `quotes.accept` (contract section 7). */
export interface OrderReply {
  order: Order;
  order_token: string;
  /** Null when nothing is paid now. */
  payment: Payment | null;
}

/** What `orders.pay` sends. */
export interface PayInput {
  /** Left out: the first online method. */
  payment_method?: PaymentCode | null;
  /**
   * Where the provider sends the shopper back to, with `order_id` and `payment_id` added to its
   * query (no token). A page of this storefront; while payments are not live, a loopback
   * address too.
   */
  return_url?: string | null;
  /**
   * Pay with store credit first.
   * @example false
   */
  use_credit?: boolean;
  /** What the button showed as left to pay. */
  expected_due?: number | null;
  /** `test` only: `paid`, `redirect`, `declined` or `timeout`. */
  test_outcome?: string | null;
}

/** What `orders.cancel` sends. */
export interface CancelInput {
  /**
   * `full`, also when left out: all the money taken goes back. `none` is refused with
   * `invalid_input` once money was taken: only staff may keep it (`orders.admin_cancel`).
   * @example "full"
   */
  refund?: string | null;
}

/** What `carts.reopen` sends. */
export interface ReopenInput {
  /**
   * The cart's current order. Leave it, or the whole body, out to end whatever order is open.
   * @example "ord_06c3w8kqjz0000000000000000"
   */
  order_id?: string | null;
}

/** What `carts.reopen` found (contract section 18). */
export type ReopenStatus = "open" | "paid" | "pending";

/** The reply of `carts.reopen` (contract section 18). */
export interface Reopened {
  status: ReopenStatus;
  /** With `open`. */
  cart: Cart | null;
  /** With `paid`. */
  order: Order | null;
}

export interface CheckoutLinkInput {
  /**
   * The page the shopper is on: a page of this storefront, or, while payments are not live, one
   * on `http://localhost`, `http://127.0.0.1` or `http://[::1]`.
   * @example "https://shop.example.com/checkout/return"
   */
  return_url?: string | null;
}

export interface CheckoutLink {
  /** @example "https://shop.example.com/checkout?cart=cart_06c3w8kqjz0000000000000000" */
  url: string;
}

/** A label and what was chosen or entered, such as "Lenses" and "Thin and light". */
export interface CustomOption {
  /** @example "Lenses" */
  label: string;
  /** @example "Thin and light" */
  value: string;
}

/** Days until it can be sent. */
export interface CustomLead {
  /** @example 5 */
  min: number;
  /** @example 7 */
  max: number;
}

/** One part of a custom line's price, for display only. */
export interface CustomPart {
  /** @example "Frame" */
  label: string;
  /**
   * Minor units, of one unit of the line.
   * @example 2500
   */
  unit_amount: number;
}

/**
 * A line the shop's own server priced. Sending an `item` again replaces its title, price, texts
 * and limits; `quantity: 0` removes it.
 */
export interface AdminCartLine {
  /**
   * The shop's own identifier, unique in the cart.
   * @example "build-8412"
   */
  item: string;
  /**
   * Needed unless `quantity` is 0.
   * @example "Harbour frame, made up to order"
   */
  title?: string;
  /**
   * Of one unit, in the cart's currency, with tax where the market shows prices with it.
   * @example 8900
   */
  unit_amount?: number;
  compare_at?: number | null;
  /**
   * 0 to 9999.
   * @example 1
   */
  quantity?: number;
  /** What the shopper may raise the quantity to; `quantity` when left out. */
  max_quantity?: number | null;
  /** @example "standard" */
  tax_class?: string;
  /** Whether it sends a parcel. */
  ships?: boolean;
  /**
   * The shopper posts their own item in after ordering, such as a frame to be glazed. Dates
   * count from its arrival.
   */
  sent_in?: boolean;
  /**
   * With `sent_in`, and only then: what to post and where to, in Markdown, as a product's
   * `intake_instructions`. Shown on the order page and in the order mail; lines that say the
   * same share one block.
   * @example "Post your frame to 1 Example Street, London SW1A 1AA."
   */
  intake_instructions?: string | null;
  /** `prescription`: asked for after the order, on the order page. */
  needs?: string | null;
  weight_g?: number;
  /** An `https://` address or a path of the shop's own pages. */
  image?: string | null;
  /** The line's page on the shop's site. */
  url?: string | null;
  /** What was chosen. Public: on the cart, the order, the pages and the mails. */
  options?: CustomOption[];
  /**
   * Entered values only the holder of the cart or order and staff may read
   * (`carts.line_answers`, `orders.line_answers`); erased with the customer.
   */
  private_options?: CustomOption[];
  /** IDs of files already uploaded to this cart (`files.upload`). */
  files?: string[];
  /** What discounts see of it, as `custom:<group>`. */
  groups?: string[];
  /**
   * After this time the line blocks checkout until the shop sends it again.
   * Format: date-time.
   * @example "2026-12-31T00:00:00Z"
   */
  valid_until?: string | null;
  /** The shop's own facts, shown to staff and secret keys only. */
  data?: JsonValue;
  /**
   * `goods` (default), `made_to_order` or `service`.
   * @example "made_to_order"
   */
  kind?: string | null;
  lead_days?: CustomLead | null;
  /** How `unit_amount` is made up; the parts add up to it. */
  parts?: CustomPart[];
}

/** The body of `carts.admin_create`. */
export interface AdminCartCreate {
  /**
   * Take over this cart, such as the one the shopper's browser already has, instead of making
   * one. A `Cart-Token` sent with it must be that cart's.
   */
  cart_id?: string | null;
  /** Storefront code; `main` when left out. */
  storefront?: string | null;
  market?: string | null;
  /** The currency the amounts are in; on a cart taken over it must be the cart's. */
  currency?: string | null;
  locale?: string | null;
  /** @example "sam@example.com" */
  email?: string | null;
  /** A customer's ID. */
  customer?: string | null;
  /** A company the customer buys for. */
  company?: string | null;
  lines?: AdminCartLine[];
  discount_codes?: string[] | null;
}

export interface AdminCartMade {
  cart: Cart;
  /**
   * The cart's `Cart-Token`: give it to the shopper's browser.
   * @example "ct_8yQ2…"
   */
  token: string;
  /** Where the shopper checks out; null when the storefront has no address set. */
  checkout_url: string | null;
}

/** The body of `carts.admin_lines`. */
export interface AdminCartLines {
  lines: AdminCartLine[];
  /** The currency the amounts are in: refused when it is not the cart's. */
  currency?: string | null;
  /** The version the cart was read at. */
  version?: number | null;
}

export interface QuoteRequest {
  /**
   * The shopper's words to the shop.
   * @example "Delivery before the end of the month, please."
   */
  note?: string | null;
  /** The version the cart was read at. */
  version?: number | null;
}

/** The quote view (contract section 19). It has no discounts. */
export interface Quote {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  id: string;
  number: string;
  status: QuoteState;
  /** RFC 3339 with the shop's offset. */
  created_at: string;
  expires_at: string | null;
  ended_at: string | null;
  email: string;
  company: CompanyRef | null;
  po_number: string | null;
  market: string;
  currency: string;
  locale: string;
  /** With the offered price, and `was` when it was priced before. */
  lines: Line[];
  totals: Totals;
  tax_included: boolean;
  tax_words: TaxWords;
  /** Ways of paying that are not offered, each with its reason. */
  withheld_methods: WithheldMethod[];
  /**
   * The market shows amounts only to someone signed in or approved and this caller is not:
   * every amount is null. When false, a null amount is on request or not known yet.
   */
  prices_hidden: boolean;
  taxes: Tax[];
  tax_estimated: boolean;
  tax_exempt: boolean;
  total_is_partial: boolean;
  duties_unpaid: boolean;
  credit: OrderCredit | null;
  shipping_address: Address | null;
  shipping_options: ShippingOption[];
  /** Code of the chosen one. */
  shipping_option: string | null;
  note: string | null;
  /** From staff. */
  message: string | null;
  blockers: Next[];
  ready: boolean;
  payment_methods: PaymentMethod[];
  payment_setup: PaymentSetup[];
  order_id: string | null;
}

/** The reply of `carts.request_quote`. */
export interface QuoteCreated {
  quote: Quote;
  /** Send it as `Quote-Token`; it alone opens the quote to a guest. */
  quote_token: string;
}

/** Every field left out stays as it is. */
export interface QuotePatch {
  shipping_address?: AddressInput | null;
  /** A `shipping_options[].code`. */
  shipping_option?: string | null;
  /**
   * Empty text clears it.
   * @example "PO-1041"
   */
  po_number?: string | null;
}

export interface QuoteAcceptance {
  /** Left out: the first online method offered. */
  payment_method?: PaymentCode | null;
  /** The total the shopper's button showed, in minor units. */
  expected_total: number;
  use_credit?: boolean | null;
  /** What the button showed as left to pay; needed with `use_credit`. */
  expected_due?: number | null;
  /** For the `test` provider: `paid`, `redirect`, `declined` or `timeout`. */
  test_outcome?: string | null;
}

/** A quote in the staff list. */
export interface QuoteSummary {
  /** @example "quo_06c3w8kqjz0000000000000000" */
  id: string;
  number: number;
  /**
   * `requested`, `offered`, `accepted`, `declined` or `expired`.
   * @example "requested"
   */
  status: string;
  /** @example "buyer@example.com" */
  email: string;
  company_id: string | null;
  company_name: string | null;
  /** @example "GBP" */
  currency: string;
  /** Goods as offered; null until offered. */
  offered_total: Money | null;
  /**
   * UTC.
   * @example "2026-01-31T09:00:00"
   */
  created_at: string;
}

export interface QuoteSummaryList {
  data: QuoteSummary[];
  page: PageInfo;
}

export interface OfferLine {
  /** A `lines[].id` of the quote. */
  id: string;
  /** One unit, minor units, as the market states prices (with tax or without). Left out, the price stays. */
  unit_amount?: number | null;
  /** A charge once per line, minor units. Left out, the charge stays; 0 removes it. */
  line_charge_amount?: number | null;
  note?: string | null;
}

export interface QuoteOffer {
  lines?: OfferLine[];
  /**
   * What staff write to the shopper.
   * @example "Here is your price."
   */
  message?: string | null;
  /** How long the offer stands: 1 to 365 days. */
  valid_days?: number;
}

/** The shopper's parcel to the shop. */
export interface ParcelInput {
  /**
   * Who carries it: up to 64 letters, digits, spaces and hyphens.
   * @example "Royal Mail"
   */
  carrier?: string | null;
  /**
   * Its tracking number: up to 64 letters, digits, spaces and hyphens, never a link.
   * @example "AB123456789GB"
   */
  tracking_number: string;
}

/** What an order was asked for. Send `answers`, `tracking`, or both. */
export interface OrderAnswerInput {
  /**
   * The line answered for, from `needs[].line_id`. Left out only for the phone number.
   * @example "oln_01"
   */
  line_id?: string | null;
  /**
   * Step ID (`needs[].field`) to answer, as `products.configure` takes them; without `line_id`,
   * only `phone`.
   * @example {"engraving":"Ada"}
   */
  answers?: JsonValue;
  /** The parcel with the shopper's own item, for a line with an intake still `awaiting_item`. */
  tracking?: ParcelInput | null;
}

/** Units of one line. */
export interface LineUnits {
  /** @example "oln_01" */
  line_id: string;
  /** @example 1 */
  quantity: number;
}

/** Another size or colour the shopper would like. */
export interface SwapWish {
  /**
   * Its SKU; or give `variant_id`, not both.
   * @example "TEE-M"
   */
  sku?: string | null;
  /** Its variant ID. */
  variant_id?: string | null;
  /** @example 1 */
  quantity: number;
}

/** What the shopper sends back. */
export interface ReturnInput {
  lines: LineUnits[];
  /** @example "Does not fit." */
  reason: string;
  /** To exchange: other variants of the products coming back. A wish; staff decide. */
  replace_with?: SwapWish[] | null;
}

/** What to claim: which units, why, and what shows it. */
export interface ClaimInput {
  lines: LineUnits[];
  /**
   * A code of `claim_reasons`: `damaged`, `faulty`, `missing`, `wrong`, or the shop's own.
   * @example "damaged"
   */
  reason: string;
  /** @example "The left hinge arrived snapped." */
  words?: string | null;
  /**
   * Photos: files uploaded for this order (`files.create`).
   * @example ["file_01"]
   */
  files?: string[];
}

/** A line of the order that is not in the new cart. */
export interface SkippedLine {
  /** @example "oln_01" */
  line_id: string;
  /** @example "Engraved tray" */
  title: string;
  /** @example "unknown" */
  code: string;
  /** @example "Nothing with this can be bought here." */
  message: string;
  /** To buy it anew: its variant and the choices it had, private ones left out. */
  variant_id: string | null;
  answers: JsonValue;
}

/** The new cart and what did not go into it. */
export interface Reordered {
  cart: Cart;
  /**
   * The `Cart-Token`.
   * @example "ct_0123"
   */
  token: string;
  skipped: SkippedLine[];
}

/** One parcel. */
export interface ShipInput {
  /** What is in it; left out, everything still to send. */
  lines?: LineUnits[];
  /** @example "Royal Mail" */
  carrier?: string | null;
  /** @example "AB123456789GB" */
  tracking_number?: string | null;
  /** @example "https://track.example.com/AB123456789GB" */
  tracking_url?: string | null;
}

/** What to put right on a parcel. Left out, a field stays. */
export interface ShipmentEdit {
  /** What is in it now, in place of what was; units taken out are to be sent again. */
  lines?: LineUnits[] | null;
  /**
   * A carrier's code or name (`/v1/admin/carriers`), or any words.
   * @example "royal_mail"
   */
  carrier?: string | null;
  /** @example "AB123456789GB" */
  tracking_number?: string | null;
  /**
   * Left out after the carrier or number changed, the carrier's own link is made.
   * @example "https://track.example.com/AB123456789GB"
   */
  tracking_url?: string | null;
}

/** What was heard of a parcel. */
export interface TrackingInput {
  /**
   * `in_transit`, `out_for_delivery`, `delivered`, `failed` or `returned`.
   * @example "out_for_delivery"
   */
  state: string;
  /**
   * The sender's own ID for this event: sent again, nothing is added.
   * @example "rm-9912-3"
   */
  external_id?: string | null;
  /**
   * When it happened, RFC 3339; left out, now.
   * @example "2026-01-05T09:00:00Z"
   */
  at?: string | null;
  /**
   * Shown to the shopper.
   * @example "Out with the driver"
   */
  words?: string | null;
  /** @example "Leeds depot" */
  place?: string | null;
}

/** A step of a service job. */
export interface IntakeInput {
  /** @example "oln_01" */
  line_id: string;
  /**
   * `received`, `in_work`, `ready` or `returned`.
   * @example "received"
   */
  status: string;
  /**
   * For staff only.
   * @example "Left hinge loose."
   */
  note?: string | null;
  /** @example "Royal Mail" */
  carrier?: string | null;
  /** @example "AB123456789GB" */
  tracking_number?: string | null;
  /** @example "https://track.example.com/AB123456789GB" */
  tracking_url?: string | null;
  /**
   * A label for the shopper to send the item with.
   * @example "https://labels.example.com/1.pdf"
   */
  label_url?: string | null;
}

/** The answer to one question. */
export interface NeedAnswerInput {
  /** @example "oln_01" */
  line_id: string;
  /**
   * As `products.configure` takes this step.
   * @example "Ada"
   */
  answer: JsonValue;
}

/** The new answer of a question that has one. */
export interface ReplaceAnswerInput {
  /** @example "oln_01" */
  line_id: string;
  /**
   * As `products.configure` takes this step: values, or the ID of a file of this order.
   * @example "file_01j9z3k4m5n6p7q8r9s0t1v2w3"
   */
  answer: JsonValue;
  /**
   * Why, for staff only: 1 to 300 characters.
   * @example "Customer sent a newer prescription by email."
   */
  note: string;
}

/** Which question is waived. */
export interface NeedWaiveInput {
  /** @example "oln_01" */
  line_id: string;
}

/** One return as staff list it. */
export interface ReturnSummary {
  /** @example "ret_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string;
  order_number: string | null;
  /**
   * `requested`, `approved`, `received`, `closed` or `rejected`.
   * @example "requested"
   */
  status: string;
  /** @example "Does not fit." */
  reason: string;
  note: string | null;
  /**
   * UTC.
   * @example "2026-01-31T12:00:00Z"
   */
  created_at: string;
  /** What its units are worth of what was charged. */
  worth: Money;
  /** What was paid back for it. */
  refunded: Money;
  /**
   * The delivery charge `orders.refund {return_id, delivery: true}` would add: on the received
   * return that brought back the last of everything sent, while the charge is not refunded.
   */
  delivery: Money | null;
}

export interface ReturnSummaryList {
  data: ReturnSummary[];
  page: PageInfo;
}

/** One line that goes out in an exchange. */
export interface ReplacementInput {
  /**
   * The SKU to send; or give `variant_id`.
   * @example "TEE-M"
   */
  sku?: string | null;
  /** A variant ID. */
  variant_id?: string | null;
  /**
   * 1 to 9999. Units beyond those coming back get the same options.
   * @example 1
   */
  quantity?: number;
  /**
   * A configured product's answers, by step. Left out, the options of the line it replaces are
   * kept; `{}` sends none. Options the new product does not offer are refused.
   */
  answers?: JsonValue;
  /** The note on the line. */
  reference?: string | null;
  /** Not taken on an exchange: send `answers`. */
  prescription_id?: string | null;
  /**
   * Only without `answers`: the returned line whose options to keep, needed when several could
   * be meant and they differ.
   * @example "oln_0123456789abcdef"
   */
  like_line?: string | null;
}

/** Agreeing to a return. */
export interface ReturnApproveInput {
  /**
   * For staff only: the buyer never sees it.
   * @example "Agreed by phone."
   */
  note?: string | null;
  /**
   * For the buyer: on their order page and in the mail. Plain text, at most 600 characters.
   * @example "Use the label in the parcel."
   */
  message?: string | null;
  /**
   * An exchange: what goes out instead. Each names `sku` or `variant_id`, not both. Without
   * `answers` it keeps the options of the returned line whose product has the same configurator,
   * prescription and files among them; `answers: {}` asks for none.
   */
  replace_with?: ReplacementInput[] | null;
  /**
   * How an exchange is priced; `paid` when not named. `paid`: of the same product the shopper
   * pays what they paid, plus the difference at today's price between what goes out and what
   * comes back; another product is at today's price. Both take the returned line's percentage
   * discount off and never exceed today's list price. `today`: today's price, nothing off.
   */
  price?: SwapPrice | null;
  /** Credit all the return is worth now, without waiting for the item. */
  refund_now?: boolean;
  /** Answer with what would happen and change nothing. */
  dry_run?: boolean;
}

/** The answer to a return. */
export interface ReturnAnswerInput {
  /**
   * For staff only: the buyer never sees it.
   * @example "Agreed by phone."
   */
  note?: string | null;
  /**
   * For the buyer: on their order page and in the mail. Plain text, at most 600 characters.
   * @example "Use the label in the parcel."
   */
  message?: string | null;
}

/** The state a returned line came back in. */
export interface LineCondition {
  /** @example "oln_01" */
  line_id: string;
  /**
   * `resellable`, `damaged` or `missing`.
   * @example "resellable"
   */
  condition: string;
}

/** What came back. */
export interface ReturnReceiveInput {
  /**
   * The line IDs to put back in stock.
   * @example ["oln_01"]
   */
  restock?: string[];
  /**
   * The state each line came back in. A `resellable` line goes into stock without being named
   * in `restock`; a `damaged` or `missing` one does not.
   */
  conditions?: LineCondition[];
  /** @example "Box opened." */
  note?: string | null;
}

/** A note for staff. */
export interface ReturnNoteInput {
  /**
   * For staff only: the buyer never sees it.
   * @example "Agreed by phone."
   */
  note?: string | null;
}

/** A carrier parcels go with. */
export interface Carrier {
  /**
   * What `carrier` of a shipment may say.
   * @example "royal_mail"
   */
  code: string;
  /**
   * What the shopper reads.
   * @example "Royal Mail"
   */
  name: string;
  /**
   * The tracking page, with `{tracking_number}` where the number goes.
   * @example "https://track.example.com/{tracking_number}"
   */
  url_pattern: string | null;
  /** True when it comes with the release and the shop has not changed it. */
  built_in: boolean;
}

export interface CarrierList {
  data: Carrier[];
  page: PageInfo;
}

export interface CarrierInput {
  /** @example "Royal Mail" */
  name: string;
  /**
   * An `https` address with `{tracking_number}`; left out, parcels get no link of their own.
   * @example "https://track.example.com/{tracking_number}"
   */
  url_pattern?: string | null;
}

/** One row of the claim queue. */
export interface ClaimSummary {
  /** @example "clm_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string;
  /** @example "1001" */
  order_number: string | null;
  /**
   * `open` or `answered`.
   * @example "open"
   */
  status: string;
  /** @example "damaged" */
  reason: string;
  /** @example "replacement" */
  answer: string | null;
  /** @example "2026-01-05T09:00:00Z" */
  created_at: string;
}

export interface ClaimSummaryList {
  data: ClaimSummary[];
  page: PageInfo;
}

/** The order view (contract section 19). */
export interface ClaimOpened {
  /** The new claim, for `claims.answer`. */
  claim_id: string;
  id: string;
  /** Null until the order is placed. */
  number: string | null;
  status: OrderStatus;
  cancel_reason: CancelReason | null;
  /** `cancel_reason` as a sentence for the shopper. */
  cancel_message?: string;
  payment_status: OrderPaymentStatus;
  fulfilment_status: FulfilmentStatus;
  being_checked: boolean;
  /** RFC 3339 with the shop's offset, as every time here. */
  created_at: string;
  placed_at: string | null;
  payment_due_at: string | null;
  terms_due_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  market: string;
  currency: string;
  locale: string;
  email: string;
  phone: string | null;
  company: CompanyRef | null;
  /** On an order that was approved, who asked for it: their name, null when they gave none. */
  requested_by: string | null;
  requested_by_email: string | null;
  /** On a company's order, who placed it: their name, null when they gave none. */
  placed_by: string | null;
  placed_by_email: string | null;
  /** The branch of the company it was bought for. */
  company_location_id: string | null;
  po_number: string | null;
  note: string | null;
  shipping_address: Address | null;
  billing_address: Address | null;
  shipping_option: ChosenShipping | null;
  /**
   * When what is made or worked on to order is ready; null once it is sent, and for what leaves
   * at once, and left out of a cancelled, delivered or returned order. `after` names what
   * the shop still waits for, a photo it has not typed in included; no date is given then.
   */
  delivery_estimate?: DeliveryEstimate;
  lines: Line[];
  totals: Totals;
  tax_included: boolean;
  tax_words: TaxWords;
  /** Ways of paying that are not offered, each with its reason. */
  withheld_methods: WithheldMethod[];
  /**
   * The market shows amounts only to someone signed in or approved and this caller is not:
   * every amount is null. When false, a null amount is on request or not known yet.
   */
  prices_hidden: boolean;
  taxes: Tax[];
  tax_estimated: boolean;
  tax_exempt: boolean;
  total_is_partial: boolean;
  duties_unpaid: boolean;
  discounts: Discount[];
  credit: OrderCredit | null;
  refunded: Money | null;
  /** After a refund: what the order still costs, which is what the shop holds once all due is sent. */
  kept?: Money;
  /** Of a wholly returned order: the delivery charge and whether the refunds hold it. */
  delivery_refund?: DeliveryRefund;
  refunds: Refund[];
  shipments: Shipment[];
  returns: Return[];
  claims?: Claim[];
  /** What a claim may give as its reason, while something sent can be claimed. */
  claim_reasons?: ClaimChoice[];
  /** Of a replacement at no charge: the order it replaces. */
  replaces_order_id?: string;
  /** Invoices and credit notes, oldest first. */
  documents: OrderDocument[];
  intakes: Intake[];
  needs: Need[];
  /** The newest one with a provider. */
  payment: Payment | null;
  payment_methods: PaymentMethod[];
  payment_setup: PaymentSetup[];
  /**
   * The date it should leave the shop; absent while something is awaited, and on a cancelled,
   * delivered or returned order.
   */
  expected_dispatch?: string;
  /** What the shopper was shown at `pay`, as it was, then the shop's notes for `order`. */
  notes: ShopNote[];
  /** What gift cards paid; `credit` is the customer's own store credit only. */
  gift_cards?: OrderGiftCard[];
  /**
   * The day the shopper chose for delivery or collection, `YYYY-MM-DD`; say it in place of a
   * span of dates. Left out of a cancelled, delivered or returned order.
   */
  delivery_day?: string;
  /**
   * What happens next, in the order it happens, in the order's language; at most one step per
   * code. Said to the shopper; empty in staff reads.
   */
  next_steps?: NextStep[];
  /** One short sentence a page can lead with. */
  headline?: string;
  /** The most urgent thing the shopper has to do, or null. */
  needs_you: NextStep | null;
  /**
   * A mail about this order has gone to `email`, or is about to: only then say so. False on a
   * server that sends no mail, and always false in staff reads.
   */
  emailed: boolean;
  /**
   * This caller may still cancel it: nothing of it is being made or was sent, none of it was
   * paid by hand, and nothing was spent of a gift card it sold. While false, `orders.cancel` refuses.
   * Always false in staff reads.
   */
  can_cancel: boolean;
}

/** The answer to a claim. */
export interface ClaimAnswerInput {
  /**
   * `replacement` (a new order at no charge), `refund`, `return` (asked back and approved) or
   * `refused`.
   * @example "replacement"
   */
  answer: string;
  /**
   * For the buyer, on their order page. A refusal needs it.
   * @example "A new pair leaves tomorrow."
   */
  message?: string | null;
  /** With `refund`, minor units; left out, what the claimed units were charged. */
  amount?: number | null;
}

/** A reason a claim can give. */
export interface ClaimReason {
  /** @example "damaged" */
  code: string;
  /** @example "Arrived broken" */
  words: string;
  /** True when it comes with the release and the shop has not reworded it. */
  built_in: boolean;
}

export interface ClaimReasonList {
  data: ClaimReason[];
  page: PageInfo;
}

export interface ClaimReasonInput {
  /** @example "Arrived broken" */
  words: string;
}

/** One row of staff's order list. */
export interface StaffOrderRow {
  /** The last capture of held money was refused. */
  capture_failed: boolean;
  /** @example "ord_0123456789abcdef" */
  id: string;
  number: string | null;
  /** @example "sam@example.test" */
  email: string;
  /** @example "paid" */
  status: string;
  /** @example "paid" */
  payment_status: string;
  /** @example "unfulfilled" */
  fulfilment_status: string;
  hold: string | null;
  /** @example "GBP" */
  currency: string;
  /** Minor units. Null when no line of the order has a price yet, never 0. */
  total: number | null;
  /** @example "2026-01-05T10:00:00+00:00" */
  created_at: string;
  /**
   * The day the buyer chose, `YYYY-MM-DD`.
   * @example "2026-01-09"
   */
  delivery_day: string | null;
  /**
   * The day it should leave to keep what was promised, `YYYY-MM-DD`.
   * @example "2026-01-07"
   */
  dispatch_by: string | null;
  /**
   * Where the goods go; empty when the order has no delivery or billing address.
   * @example "GB"
   */
  country: string;
  /** The order's tax rows, each with `net`, tax and `treatment`; `currency` says their money. */
  taxes: Tax[];
}

export interface StaffOrderRowList {
  data: StaffOrderRow[];
  page: PageInfo;
}

/** Units of one line taken off the order. */
export interface StaffLine {
  /** @example "oln_0123456789abcdef" */
  line_id: string;
  quantity: number;
  shipped: number;
  cancelled: number;
}

/** One provider or manual payment, or spent store credit. */
export interface StaffPayment {
  /** @example "pay_0123456789abcdef" */
  id: string;
  /** @example "test" */
  provider: string;
  /** @example "paid" */
  status: string;
  amount: number;
  captured: number | null;
  /** @example "GBP" */
  currency: string;
  /** Arrived when the order no longer waited for it. */
  late: boolean;
  /**
   * A dispute (chargeback) on this payment as the provider has it: `needs_response`,
   * `under_review`, `won` or `lost`. Nothing is written in the money records for it.
   */
  dispute: string | null;
}

/** One refund, failed ones included. */
export interface StaffRefund {
  /** @example "rfnd_0123456789abcdef" */
  id: string;
  /** @example "pay_0123456789abcdef" */
  payment_id: string;
  amount: number;
  /** What of it was written as a credit note. */
  note: number;
  /** @example "paid" */
  status: string;
  by_hand: boolean;
}

/** A refund the provider paid twice, paid although it failed here, or took back. */
export interface StaffReversed {
  /** @example "rfd_01" */
  refund_id: string;
  amount: number;
  /**
   * `paid_twice`, `paid_although_failed` or `taken_back`.
   * @example "taken_back"
   */
  direction: string;
}

export interface StaffNote {
  /**
   * What `orders.edit_note` and `orders.delete_note` name it by.
   * @example "onte_01"
   */
  id: string;
  /** @example "Called the shopper" */
  note: string;
  /** @example "2026-01-05T10:00:00+00:00" */
  created_at: string;
  /**
   * When it was last rewritten; who did it is in the audit.
   * @example "2026-01-05T09:00:00+00:00"
   */
  edited_at: string | null;
}

/** Something of a line staff can type or add a file for, on a line nothing of which was sent. */
export interface StaffAnswerable {
  /** @example "oln_01" */
  line_id: string;
  /**
   * The step, with what it takes: `input.id` is the `need` of `orders.answer_need` and the
   * `field` of `orders.replace_answer`.
   */
  input: ResolvedStep;
  /**
   * True when an answer is there, or staff waived the question: use `orders.replace_answer`.
   * False while nothing was answered at this step and the question is open: use
   * `orders.answer_need`.
   * @example false
   */
  replaces: boolean;
}

/** One order as staff see it. Sums are minor units in the order's currency. */
export interface StaffOrder {
  /** @example ["vip"] */
  tags?: string[];
  /**
   * The shop's own fields, name to value.
   * @example {"frame_width":54}
   */
  fields?: Record<string, JsonValue>;
  /**
   * System to ID.
   * @example {"erp":"A-100"}
   */
  external_ids?: Record<string, string>;
  order: Order;
  /** Send it as `expected_version` to `orders.change`. */
  version: number;
  hold: string | null;
  /** All money received before refunds, store credit included: what `release_hold` takes. */
  captured: number;
  /** Below 0: the shop owes this. */
  owed: number;
  /** What `orders.refund {amount, for: payment}` would settle now; 0 when nothing is due. */
  refund_due: number;
  /** Credit notes less the price of units taken off: money already given back by amount. */
  given_off: number;
  lines: StaffLine[];
  payments: StaffPayment[];
  refunds: StaffRefund[];
  /**
   * Refunds where the provider's money moved against what is recorded here: a need for staff
   * to look at the provider and settle it with the shopper. Nothing is changed by itself.
   */
  reversed: StaffReversed[];
  notes: StaffNote[];
  /** Minor units still held by the provider. */
  amount_held: number;
  /** Minor units taken from a held sum. */
  amount_captured: number;
  hold_ends_at: string | null;
  /**
   * The money held for this confirmed order was let go or ran out before all it owes was taken:
   * it cannot be sent.
   */
  hold_gone: boolean;
  /** What staff can type or add on its lines. */
  answerable: StaffAnswerable[];
}

/** The price of a line that was on request. */
export interface ConfirmLine {
  /**
   * The order line.
   * @example "oln_0123456789abcdef"
   */
  line_id: string;
  unit_amount: number;
  line_charge_amount?: number | null;
}

export interface ConfirmInput {
  /** Every line without a price, and any to reprice. */
  lines?: ConfirmLine[] | null;
  /**
   * Required when the delivery was on request.
   * @example 495
   */
  shipping_amount?: number | null;
}

export interface StaffCancelInput {
  /**
   * `full` or `none`; required when money was taken.
   * @example "full"
   */
  refund?: string | null;
}

/** How many units of one line the order should still have. */
export interface ChangeQuantity {
  /**
   * The order line.
   * @example "oln_0123456789abcdef"
   */
  line_id: string;
  /** Units to keep, from 0. Fewer takes units off; more adds them as a new line at today's price. */
  quantity: number;
}

/** What `orders.change` takes. */
export interface ChangeInput {
  /** The `version` of the order as you read it. */
  expected_version: number;
  /** A new delivery address. Delivery is priced again. */
  shipping_address?: AddressInput | null;
  /** The code of another delivery option, such as `standard`. Delivery is priced again. */
  shipping_option?: string | null;
  /** Products to add, at today's price. Each names `sku` or `variant_id`, not both. */
  add?: CartLineInput[] | null;
  /** IDs of lines to take off altogether. */
  remove?: string[] | null;
  /** New quantities of lines. */
  quantity?: ChangeQuantity[] | null;
  /**
   * Why, for the record. Required.
   * @example "Buyer phoned: one mug, not two"
   */
  note: string;
  /** Answer with what would happen and change nothing. */
  dry_run?: boolean;
}

/** What happens to one discount of the order. */
export interface ChangeDiscount {
  /** @example "Discounts on the order's lines" */
  title: string;
  before: number;
  after: number;
}

/** The difference a change makes. Sums are minor units in the order's currency. */
export interface ChangeSummary {
  /** What the order was worth: its lines still wanted, and delivery. */
  before: number;
  after: number;
  delivery_before: number;
  delivery_after: number;
  /** What the buyer still has to pay after the change. */
  to_pay: number;
  /** What the shop has to give back after the change. */
  to_refund: number;
  /**
   * What was added and taken off, one sentence each.
   * @example ["Taken off: 1 x Mug"]
   */
  lines: string[];
  discounts: ChangeDiscount[];
  /**
   * What happens to a company's credit and to an approval, one sentence each.
   * @example ["The approval still covers the order."]
   */
  terms: string[];
}

/** `orders.change` answered: the difference, and the order as it is, or would be on a dry run. */
export interface OrderChange {
  dry_run: boolean;
  change: ChangeSummary;
  order: StaffOrder;
}

export interface RefundLine {
  /** @example "oln_0123456789abcdef" */
  line_id: string;
  quantity: number;
}

export interface RefundInput {
  /** @example 500 */
  amount?: number | null;
  /** A received return: pays its `worth` less its `refunded`; `amount` beside it says less. */
  return_id?: string | null;
  /** Beside `return_id`: also give back the delivery charge the return carries. */
  delivery?: boolean | null;
  /** Units not shipped to take off the order. */
  lines?: RefundLine[] | null;
  /** `goods` or `payment`. */
  for?: string | null;
  /** `original`, `store_credit`, `manual` or `account`. */
  to?: string | null;
  payment_id?: string | null;
  currency?: string | null;
  /** Of a refund sent by hand. */
  reference?: string | null;
  /** False: take units off without sending money. */
  money?: boolean | null;
}

export interface MarkPaidInput {
  amount: number;
}

export interface HoldInput {
  /**
   * `stock_short`.
   * @example "stock_short"
   */
  reason: string;
  note?: string | null;
}

export interface ReleaseInput {
  /**
   * `captured` of the order as staff read it; not needed for `stock_short`.
   * @example 2999
   */
  captured?: number | null;
}

export interface CaptureInput {
  /**
   * Minor units; left out: all that is held and owed.
   * @example 500
   */
  amount?: number | null;
}

/** Money a provider took for a basket that has no order. */
export interface StaffUnordered {
  /** @example "pss_0123456789abcdef" */
  id: string;
  /** @example "crt_0123456789abcdef" */
  cart_id: string;
  /** @example "revolut" */
  provider: string;
  /**
   * The provider's ID of the order that took the money.
   * @example "6516e61c-d279-a454-a837-bc52ce55ed49"
   */
  provider_ref: string;
  /**
   * `captured`: to be refunded, or taken by the basket's next checkout. `refunding`, `refunded`.
   * `unreadable`: its key was replaced and is refused, so whether money was taken is unknown:
   * look at the provider. `amount` is the session's and `captured_at` when it was given up.
   * @example "captured"
   */
  state: string;
  /** Minor units. */
  amount: number;
  /** @example "GBP" */
  currency: string;
  /** @example "2026-01-05T10:00:00+00:00" */
  captured_at: string;
}

export interface NoteInput {
  /** @example "Called the shopper" */
  note: string;
}

/** One message of the outbox. */
export interface MessageView {
  /** @example "msg_2f9c1a" */
  id: string;
  /** @example "company_approved" */
  kind: string;
  /**
   * Empty once the person has been erased.
   * @example "buyer@example.com"
   */
  to: string;
  /** @example "en-GB" */
  locale: string;
  /** @example "company" */
  subject_type: string;
  /** @example "comp_2f9c1a" */
  subject_id: string;
  /** @example "failed" */
  status: string;
  /**
   * Attempts made.
   * @example 3
   */
  attempt: number;
  /**
   * Why the last attempt did not send it, as a short code (the list in `docs/operate.md`);
   * none once sent. `interrupted`: an attempt that is under way or never ended.
   * @example "connect"
   */
  last_error: string | null;
  /** @example "2026-07-01T15:04:00Z" */
  created_at: string;
  sent_at: string | null;
}

export interface MessageViewList {
  data: MessageView[];
  page: PageInfo;
}

/** The body of `POST /v1/admin/mail_previews`. */
export interface PreviewInput {
  /** @example "company_approved" */
  kind: string;
  /**
   * The ID of what the mail tells: the invite, customer, company or credit entry.
   * @example "comp_2f9c1a"
   */
  subject_id: string;
  /**
   * The storefront's code; left out, `main`.
   * @example "main"
   */
  storefront?: string | null;
  /**
   * BCP 47; left out, the store's.
   * @example "de"
   */
  locale?: string | null;
}

/** A rendered mail. */
export interface Preview {
  /** @example "Example Trading Ltd is approved at Acme Supplies" */
  subject: string;
  /** @example "Hello, ..." */
  text: string;
  /** @example "<!doctype html>..." */
  html: string;
}

/** The shop's words for one mail in one language. */
export interface MailWording {
  /** @example "order_paid" */
  kind: string;
  /**
   * Empty when the mail has no wording.
   * @example "de"
   */
  locale: string;
  /** @example "Order {number} is paid" */
  subject: string;
  /** @example "Thank you for choosing {shop}." */
  opening: string;
  /** @example "Questions? Reply to this email." */
  closing: string;
  /**
   * What may be written in braces in this mail.
   * @example ["shop","number"]
   */
  fields: string[];
}

export interface MailWordingList {
  data: MailWording[];
  page: PageInfo;
}

/** Empty parts are left as the release has them. */
export interface Wording {
  /**
   * Replaces the subject.
   * @example "Order {number} is paid"
   */
  subject?: string;
  /**
   * A paragraph under the title.
   * @example "Thank you for choosing {shop}."
   */
  opening?: string;
  /**
   * A paragraph at the end, before the shop's notes.
   * @example "Questions? Reply to this email."
   */
  closing?: string;
}

/** Asks for stock mail. */
export interface StockAlertInput {
  /**
   * The variant's ID or SKU.
   * @example "var_01"
   */
  variant: string;
  /** @example "sam@example.com" */
  email: string;
  /** The market's code, which says where stock is counted; left out, the storefront's default. */
  market?: string | null;
}

/** The same whether the address had asked before or not. */
export interface StockAlert {
  /** @example "waiting" */
  status: string;
}

/** An import. */
export interface Import {
  /** @example "imp_01j9z3k4m5n6p7q8r9s0t1v2w3" */
  id: string;
  /**
   * `waiting`, `running`, `done` or `cancelled`.
   * @example "done"
   */
  status: string;
  dry_run: boolean;
  /** Lines of the file, empty ones left out. */
  rows: number;
  written: number;
  /** Lines the store already held, and lines a later one replaces. */
  unchanged: number;
  failed: number;
  /** Written lines whose reply carried warnings. */
  warned: number;
  /** Why it stopped by itself. */
  reason: string | null;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00Z"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:05Z"
   */
  finished_at: string | null;
}

export interface ImportList {
  data: Import[];
  page: PageInfo;
}

/** What one line came to. */
export interface ImportResult {
  /**
   * The line's number in the file, from 1.
   * @example 7
   */
  line: number;
  /** @example "products" */
  resource: string;
  /** @example "aviator" */
  key: string;
  /**
   * `written`, `unchanged` or `failed`.
   * @example "written"
   */
  status: string;
  /**
   * What the line's reply warned of, as the reply gives it: saved, though perhaps not as a
   * shopper will see it. None on an `unchanged` line.
   */
  warnings: JsonValue[];
  /** The problem body the line's own `PUT` answered. */
  problem: JsonValue;
  /** The failed line this one needs, when that is why it failed. */
  needs_line: number | null;
}

export interface ImportResultList {
  data: ImportResult[];
  page: PageInfo;
}

/** A part a page gets ready-made. */
export interface BlueprintPart {
  /**
   * What it is.
   * @example "<shop-cart>"
   */
  name: string;
  /**
   * What to put on the page, or the call to make.
   * @example "<shop-cart></shop-cart>"
   */
  html: string;
  /**
   * What it takes off your hands.
   * @example "The basket button and drawer."
   */
  does: string;
}

/** One page to build. */
export interface BlueprintPage {
  /** @example "product" */
  id: string;
  /**
   * The address every shop front uses.
   * @example "/products/{handle}"
   */
  path: string;
  /** @example "Show one product and let it be bought" */
  purpose: string;
  /**
   * The operations it calls.
   * @example ["products.get"]
   */
  data: string[];
  /**
   * The states it must draw.
   * @example ["sold out"]
   */
  states: string[];
  /** @example ["Show price.unit.display, never a sum of your own"] */
  must: string[];
}

export interface BlueprintStep {
  /**
   * The operation to call.
   * @example "carts.create"
   */
  operation: string;
  /** @example "Start a basket" */
  why: string;
  /**
   * Method, path and body.
   * @example "POST /v1/carts {\"lines\":[{\"sku\":\"TEE-M\",\"quantity\":1}]}"
   */
  example: string;
}

/** One way through the pages. */
export interface BlueprintFlow {
  /** @example "buy" */
  id: string;
  steps: BlueprintStep[];
}

/** The pages of a shop front. */
export interface Blueprint {
  /**
   * The shop's name.
   * @example "Example Shop"
   */
  store: string;
  /**
   * `shop`, `service` or `trade`.
   * @example "shop"
   */
  kind: string;
  /** Ready-made parts, the first choice for what they cover. */
  parts: BlueprintPart[];
  /**
   * What this shop can do.
   * @example ["configurators"]
   */
  capabilities: string[];
  /** The pages to build. */
  pages: BlueprintPage[];
  /** The ways through them. */
  flows: BlueprintFlow[];
  /**
   * What to check before saying the shop front is done.
   * @example ["Every amount shown is a display string from the server."]
   */
  checks: string[];
}

/** A call that settles a finding. */
export interface CheckupFix {
  /**
   * The operation's ID in /openapi.json.
   * @example "price.problems_retry"
   */
  operation: string;
  /** Its path and query parameters. */
  params: JsonValue;
  /** Its body, when it takes one. */
  body: JsonValue;
}

export interface CheckupFinding {
  /** @example "no_delivery" */
  code: string;
  /** Whether it stops a sale. */
  blocks_sale: boolean;
  /**
   * What a shopper would see.
   * @example "A shopper in FR cannot choose delivery."
   */
  shopper_sees: string;
  /**
   * What to do, in words; with no `fix`, why only a person can.
   * @example "PUT /v1/admin/shipping_zones/{name} with these countries and a rate: what delivery costs is yours to say."
   */
  how: string;
  /** The exact call that settles it; null when only a person can. */
  fix: CheckupFix | null;
}

/** What is missing before a storefront can sell. */
export interface Checkup {
  /**
   * The storefront looked at.
   * @example "main"
   */
  storefront: string;
  /** True when nothing stops a sale. */
  ready: boolean;
  /** What to fix, what stops a sale first. */
  findings: CheckupFinding[];
}

/** One row of the sales report. Money is in minor units of `currency`. */
export interface SalesRow {
  /**
   * With `by=day`, `week` or `month`: the first day of the period, in the store's time zone.
   * @example "2026-12-23"
   */
  day: string | null;
  /**
   * The market's code; none with `by=product`.
   * @example "uk"
   */
  market: string | null;
  /** With `by=product`: none on a custom line and on the row of whole-order amounts. */
  product_id: string | null;
  /**
   * With `by=product`: the line's title; none on the row of whole-order amounts (delivery,
   * credit notes and refunds), which no product carries.
   */
  title: string | null;
  /** @example "GBP" */
  currency: string;
  /** Orders whose sale is in this row. */
  orders: number;
  /** Units ordered. */
  units: number;
  /** Goods before discounts, custom charges included. */
  goods: number;
  discount: number;
  delivery: number;
  /** Tax of the sales, delivery tax included. */
  tax: number;
  /** Charges in the ledger. */
  charged: number;
  /** Credit notes in the ledger: goods taken off or returned, sums given off, cancellations. */
  credited: number;
  /** Money sent back. */
  refunds: number;
  /** `charged` less `credited`. */
  net: number;
}

export interface SalesReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "day" */
  by: string;
  /**
   * What this report counts, in words.
   * @example "What this report counts, in words."
   */
  counts: string;
  rows: SalesRow[];
  /** The rows added up, one for each currency. */
  totals: SalesRow[];
}

export interface TaxRow {
  /**
   * Where the goods went; empty when the order has no delivery or billing address.
   * @example "GB"
   */
  country: string;
  /** @example "GBP" */
  currency: string;
  /** @example "VAT" */
  name: string;
  /** Parts per million: 200000 is 20%. */
  rate_ppm: number;
  tax: number;
  /** What the tax is on, without tax: with `treatment`, the boxes of a VAT return. */
  net: number;
  /**
   * `taxed`, `exempt`, `zero_rated`, `outside_scope` or `reverse_charge`.
   * @example "taxed"
   */
  treatment: string;
}

export interface TaxTotal {
  /** @example "GBP" */
  currency: string;
  charged: number;
  credited: number;
  /** `charged` less `credited`, the same as `net` of the sales report. */
  net: number;
  tax: number;
}

export interface TaxReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: TaxRow[];
  /** One for each currency. */
  totals: TaxTotal[];
}

export interface RefundRow {
  /**
   * The first day of the period.
   * @example "2026-12-01"
   */
  period: string;
  /** @example "uk" */
  market: string;
  /** @example "GBP" */
  currency: string;
  /**
   * The way of payment the money went back by; `store_credit` is credit and gift cards.
   * @example "stripe"
   */
  provider: string;
  refunds: number;
  amount: number;
}

export interface MoneyTotal {
  /** @example "GBP" */
  currency: string;
  count: number;
  amount: number;
}

export interface RefundReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: RefundRow[];
  totals: MoneyTotal[];
}

export interface DiscountRow {
  /** The code entered; none for a discount that applied by itself. */
  code: string | null;
  /** @example "Round frame" */
  title: string;
  /** @example "GBP" */
  currency: string;
  orders: number;
  /** What it took off: off the goods, or off delivery for free delivery. */
  amount: number;
}

export interface DiscountReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: DiscountRow[];
  totals: MoneyTotal[];
}

export interface BestSeller {
  /** @example "prod_01" */
  product_id: string | null;
  /** @example "Round frame" */
  title: string;
  /** @example "GBP" */
  currency: string;
  units: number;
  orders: number;
  /** What the lines came to after discounts. */
  sales: number;
}

export interface BestSellerReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: BestSeller[];
}

export interface UnsoldRow {
  /** @example "prod_01" */
  product_id: string;
  /** @example "round-frame" */
  handle: string;
  /** @example "Round frame" */
  title: string;
  /** @example "2026-12-01T09:00:00Z" */
  created_at: string;
  /** Free units of its counted variants, all places. */
  available: number;
}

export interface UnsoldReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: UnsoldRow[];
}

export interface LowStockRow {
  /** @example "var_01" */
  variant_id: string;
  /** @example "FRAME-1" */
  sku: string;
  /** @example "Round frame" */
  title: string;
  on_hand: number;
  reserved: number;
  available: number;
}

export interface LowStockReport {
  at_most: number;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: LowStockRow[];
}

/** Goods with a cost in one currency. Sums of different currencies are never added up. */
export interface StockValueSum {
  /**
   * The currency the goods were bought in.
   * @example "GBP"
   */
  currency: string;
  /**
   * Variants counted here.
   * @example 12
   */
  variants: number;
  /** @example 340 */
  units: number;
  /**
   * Units times last cost, in minor units of `currency`. Rounded once per place.
   * @example 72250
   */
  value: number;
  /**
   * Those of `variants` that no purchase order has brought yet: they count at the supplier's
   * present price.
   * @example 3
   */
  variants_at_supplier_price: number;
}

/** The goods of one place. */
export interface StockValuePlace {
  /**
   * Location code.
   * @example "main"
   */
  location: string;
  /** @example "Main" */
  name: string;
  /** One for each currency. */
  values: StockValueSum[];
  /**
   * Variants on the shelf here whose cost nobody knows; in no value.
   * @example 2
   */
  variants_without_cost: number;
  /** @example 15 */
  units_without_cost: number;
}

export interface StockValueReport {
  /**
   * What this report counts and leaves out, in words.
   * @example "What this report counts and leaves out, in words."
   */
  counts: string;
  /** Places with goods on the shelf, by code. */
  places: StockValuePlace[];
  /** All places together, one for each currency. A variant in two places is one variant. */
  totals: StockValueSum[];
  /**
   * Variants in any place whose cost nobody knows.
   * @example 2
   */
  variants_without_cost: number;
  /** @example 15 */
  units_without_cost: number;
}

export interface SearchRow {
  /** @example "monocle" */
  word: string;
  /** @example "en-GB" */
  locale: string;
  times: number;
  /** @example "2026-12-23" */
  last_day: string;
}

export interface SearchReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: SearchRow[];
}

export interface LeftRow {
  /** @example "2026-12-23" */
  day: string;
  /** @example "GBP" */
  currency: string;
  baskets: number;
  units: number;
  value: number;
  /** Baskets that know an email address. */
  with_email: number;
}

export interface LeftReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: LeftRow[];
}

export interface ReasonRow {
  /** @example "Does not fit" */
  reason: string;
  requests: number;
  units: number;
}

export interface ReturnReasonReport {
  /** @example "2026-12-01" */
  from: string;
  /** @example "2026-12-23" */
  to: string;
  /** @example "Europe/London" */
  timezone: string;
  /** @example "What this report counts, in words." */
  counts: string;
  rows: ReasonRow[];
}

export interface ExportInput {
  /**
   * The list, as its path names it: `orders` for `GET /v1/admin/orders`.
   * @example "orders"
   */
  resource: string;
  /** The list's own query parameters, such as `{"status":"confirmed"}`. */
  filter?: JsonValue;
  /**
   * `csv` (default) or `jsonl`.
   * @example "csv"
   */
  format?: string | null;
  /** Adds the private answers of each order (prescriptions and the like). Needs `private`. */
  private?: boolean;
}

export interface Export {
  /** @example "exp_01" */
  id: string;
  /** @example "orders" */
  resource: string;
  /** @example "csv" */
  format: string;
  private: boolean;
  /**
   * `waiting`, `done` or `failed`.
   * @example "done"
   */
  status: string;
  /** Why it failed. */
  reason: string | null;
  rows: number;
  /**
   * Where to fetch the file, without a key, until `expires_at`. A private export shows it only
   * to a key with `private`.
   */
  url: string | null;
  /** @example "2026-12-23T09:00:00Z" */
  created_at: string;
  expires_at: string | null;
}

export interface ExportList {
  data: Export[];
  page: PageInfo;
}

export interface BulkInput {
  /**
   * The records, as their path names them: `products`.
   * @example "products"
   */
  resource: string;
  /**
   * The records by ID or natural key; or give `filter`.
   * @example ["tee"]
   */
  ids?: string[] | null;
  /** The list's own query parameters; `{}` is every record. */
  filter?: JsonValue;
  /**
   * The top-level fields to set, as the record's own `PATCH` or `PUT` takes them.
   * @example {"status":"active"}
   */
  set: JsonValue;
}

export interface BulkRecord {
  /** @example "tee" */
  ref: string;
  /** The record as it read at the preview. */
  before: JsonValue;
  /** Why the preview found the change would be refused. */
  would_refuse: JsonValue;
  /**
   * `done`, `unchanged`, `refused`, or `changed`: somebody changed the record after the
   * preview, so it was left alone.
   */
  status: string | null;
  problem: JsonValue;
}

export interface BulkChange {
  /** @example "blk_01" */
  id: string;
  /** @example "products" */
  resource: string;
  /**
   * `preparing` the preview, `ready` to run, `running`, `done`, `cancelled` or `failed`.
   * @example "ready"
   */
  status: string;
  reason: string | null;
  /**
   * The fields it sets and their new values. In an undo (`undo_of` is not null) these are the
   * values of the change it takes back, not what will be written: see `gives_back`.
   * @example {"status":"active"}
   */
  set: JsonValue;
  /**
   * Set on an undo only: the names of the fields that get their old values back. Each record
   * gets its own, as it had them before the change that is undone.
   */
  gives_back: string[] | null;
  /** The change this one undoes. */
  undo_of: string | null;
  total: number;
  /** Rows the preview has looked at. */
  checked: number;
  would_be_refused: number;
  done: number;
  unchanged: number;
  refused: number;
  /** Rows left alone because they changed after the preview. */
  changed: number;
  /** The first ten records. */
  examples: BulkRecord[];
  /** @example "2026-12-23T09:00:00Z" */
  created_at: string;
  finished_at: string | null;
}

export interface BulkChangeList {
  data: BulkChange[];
  page: PageInfo;
}

export interface BulkRecordList {
  data: BulkRecord[];
  page: PageInfo;
}

/** One row of `baskets.list`. */
export interface Basket {
  /** @example "cart_01" */
  id: string;
  /** @example "open" */
  status: string;
  /** @example "sam@example.com" */
  email: string | null;
  /** @example "cus_01" */
  customer_id: string | null;
  /** @example "com_01" */
  company_id: string | null;
  /** @example 2 */
  lines: number;
  /** @example 4200 */
  value: number;
  /** @example "GBP" */
  currency: string;
  /** @example "PO-7" */
  po_number: string | null;
  /** @example "ord_01" */
  order_id: string | null;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  updated_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-02-05T09:00:00+00:00"
   */
  expires_at: DateTime;
}

export interface BasketList {
  data: Basket[];
  page: PageInfo;
}

/** A line of a basket. What the shopper entered is not here: see `carts.line_answers`. */
export interface BasketLine {
  /** @example "line_01" */
  id: string;
  /** @example "var_01" */
  variant_id: string | null;
  /** @example "TEE-M" */
  sku: string | null;
  /** @example "Cotton tee" */
  title: string | null;
  /** @example 1 */
  quantity: number;
  /**
   * The price last shown for one, in minor units of the basket's currency.
   * @example 1500
   */
  unit_amount: number | null;
}

/** A basket and its lines. */
export interface BasketDetail {
  basket: Basket;
  lines: BasketLine[];
}

/** One row of `payment_records.list`. */
export interface PaymentRecord {
  /** @example "pay_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string;
  /** @example 1001 */
  order_number: number | null;
  /** @example "stripe" */
  provider: string;
  /** @example "card" */
  method: string | null;
  /** @example "paid" */
  status: string;
  /** @example 4200 */
  amount: number;
  /** @example 4200 */
  captured_amount: number;
  /** @example "GBP" */
  currency: string;
  /** @example "pi_123" */
  provider_ref: string | null;
  /** @example "card_declined" */
  error_code: string | null;
  /** @example false */
  late: boolean;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  updated_at: DateTime;
}

export interface PaymentRecordList {
  data: PaymentRecord[];
  page: PageInfo;
}

/** One row of `refunds.list`. */
export interface RefundRecord {
  /** @example "ref_01" */
  id: string;
  /** @example "pay_01" */
  payment_id: string;
  /** @example "ord_01" */
  order_id: string;
  /** @example 500 */
  amount: number;
  /** @example "GBP" */
  currency: string;
  /** @example "Damaged." */
  reason: string | null;
  /** @example "done" */
  status: string;
  /** @example false */
  by_hand: boolean;
  /** @example "ret_01" */
  return_id: string | null;
  /** @example "re_123" */
  provider_ref: string | null;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  updated_at: DateTime;
}

export interface RefundRecordList {
  data: RefundRecord[];
  page: PageInfo;
}

/** One row of `shipments.list`. */
export interface ShipmentRecord {
  /** @example "shp_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string;
  /** @example 1001 */
  order_number: number | null;
  /** @example "shipped" */
  status: string;
  /** @example "Royal Mail" */
  carrier: string | null;
  /** @example "AB123" */
  tracking_number: string | null;
  /** @example "https://example.com/t/AB123" */
  tracking_url: string | null;
  /** @example 2 */
  units: number;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  shipped_at: string | null;
  /**
   * Format: date-time.
   * @example "2026-01-07T09:00:00+00:00"
   */
  delivered_at: string | null;
  /**
   * Format: date-time.
   * @example "2026-01-07T09:00:00+00:00"
   */
  updated_at: DateTime;
}

export interface ShipmentRecordList {
  data: ShipmentRecord[];
  page: PageInfo;
}

/** One row of `files.list`. */
export interface FileRecord {
  /** @example "file_01" */
  id: string;
  /** @example "cart_01" */
  cart_id: string | null;
  /** @example "ord_01" */
  order_id: string | null;
  /** @example "rx_photo" */
  purpose: string;
  /** @example "prescription.pdf" */
  filename: string;
  /** @example "application/pdf" */
  content_type: string;
  /** @example 48213 */
  size: number;
  /** @example true */
  private: boolean;
  /** @example false */
  purged: boolean;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
}

export interface FileRecordList {
  data: FileRecord[];
  page: PageInfo;
}

/** One row of `past_orders.list`. */
export interface PastOrderRecord {
  /** @example "past_01" */
  id: string;
  /** @example "magento" */
  source: string;
  /** @example "100004512" */
  number: string;
  /** @example "sam@example.com" */
  email: string;
  /**
   * Format: date-time.
   * @example "2025-03-01T10:00:00+00:00"
   */
  placed_at: DateTime;
  /** @example "GBP" */
  currency: string;
  /** @example 4200 */
  total: number;
  /** @example "completed" */
  status: string;
}

export interface PastOrderRecordList {
  data: PastOrderRecord[];
  page: PageInfo;
}

/** One row of `stock_alerts.list`. */
export interface StockAlertRecord {
  /** @example "alert_01" */
  id: string;
  /** @example "var_01" */
  variant_id: string;
  /** @example "TEE-M" */
  sku: string;
  /** @example "sam@example.com" */
  email: string;
  /** @example "en-GB" */
  locale: string;
  /** @example "waiting" */
  status: string;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-01-06T09:00:00+00:00"
   */
  queued_at: string | null;
}

export interface StockAlertRecordList {
  data: StockAlertRecord[];
  page: PageInfo;
}

/** One row of `mail_stops.list`. */
export interface MailStop {
  /** @example "9f86d081" */
  email_hash: string;
  /** @example "cart_reminder" */
  kind: string;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
}

export interface MailStopList {
  data: MailStop[];
  page: PageInfo;
}

/** One row of `discount_uses.list`. */
export interface DiscountUse {
  /** @example "dis_01" */
  discount_id: string;
  /** @example "SAVE10" */
  code: string | null;
  /** @example "ord_01" */
  order_id: string;
  /** @example "sam@example.com" */
  email: string | null;
  /** @example 420 */
  amount: number;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
}

export interface DiscountUseList {
  data: DiscountUse[];
  page: PageInfo;
}

/** One row of `price_history.list`. */
export interface PriceSeen {
  /** @example "var_01" */
  variant_id: string;
  /** @example "mkt_01" */
  market_id: string;
  /** @example "GBP" */
  currency: string;
  /** @example 1500 */
  amount: number | null;
  /** @example false */
  reduced: boolean;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  since: DateTime;
  /**
   * Format: date-time.
   * @example "2026-02-05T09:00:00+00:00"
   */
  until: string | null;
}

export interface PriceSeenList {
  data: PriceSeen[];
  page: PageInfo;
}

/** One row of `money_entries.list`. */
export interface MoneyEntry {
  /** @example "mon_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string | null;
  /** @example "pay_01" */
  payment_id: string | null;
  /** @example "ref_01" */
  refund_id: string | null;
  /** @example "payment" */
  kind: string;
  /** @example 4200 */
  amount: number;
  /** @example "GBP" */
  currency: string;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  created_at: DateTime;
}

export interface MoneyEntryList {
  data: MoneyEntry[];
  page: PageInfo;
}

/** One row of `private_access.list`. */
export interface PrivateAccess {
  /** @example "pva_01" */
  id: string;
  /** @example "key_01" */
  actor: string;
  /** @example "file_01" */
  subject: string;
  /** @example "download" */
  reason: string;
  /**
   * Format: date-time.
   * @example "2026-01-05T09:00:00+00:00"
   */
  at: DateTime;
}

export interface PrivateAccessList {
  data: PrivateAccess[];
  page: PageInfo;
}

export type ApiKeyKind = "publishable" | "secret";

/** An API key. The key itself is shown only when it is made. */
export interface ApiKey {
  /** @example "key_1f0c" */
  id: string;
  kind: ApiKeyKind;
  /** @example "warehouse" */
  name: string;
  /**
   * The last four characters of the key.
   * @example "9a2b"
   */
  last4: string;
  /**
   * Empty for a publishable key.
   * @example ["read"]
   */
  scopes: string[];
  /**
   * The storefront code of a publishable key.
   * @example "main"
   */
  storefront: string | null;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * To the minute.
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  last_used_at: string | null;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  revoked_at: string | null;
}

/**
 * What a member of staff may do: a viewer reads; staff also change the shop's things; a manager
 * and an owner also change settings, keys, staff, webhooks, storefronts and markets.
 */
export type StaffRole = "owner" | "manager" | "staff" | "viewer";

export type StaffStatus = "active" | "disabled";

/** A member of the shop's staff. */
export interface StaffMember {
  /** @example "stf_1f0c" */
  id: string;
  /**
   * The address they sign in with.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string;
  /**
   * The name the record of changes shows; empty shows the address.
   * @example "Sam Lee"
   */
  name: string;
  role: StaffRole;
  /** A disabled person cannot sign in, and their sessions have ended. */
  status: StaffStatus;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * When they were last seen, to the minute; `null` with no live session.
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  last_seen_at: string | null;
}

/** One admin write that succeeded. */
export interface AuditEntry {
  /** @example "aud_1f0c" */
  id: string;
  /**
   * `staff`, `key` or `system`.
   * @example "staff"
   */
  actor_kind: string;
  /**
   * The staff member's ID, or the key's.
   * @example "stf_1f0c"
   */
  actor_id: string;
  /**
   * Their name then, or their address; empty once erased.
   * @example "Sam Lee"
   */
  actor_name: string;
  /** @example "orders.ship" */
  operation: string;
  /** @example "orders" */
  subject_type: string;
  /**
   * What was changed or made; empty for a thing the store has one of.
   * @example "ord_1f0c"
   */
  subject_id: string;
  /**
   * The names of the fields sent. Never their values.
   * @example ["carrier"]
   */
  changed: string[];
  /** @example "req_1f0c" */
  request_id: string;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  at: DateTime;
}

/** One smaller width of a picture. */
export interface AssetSize {
  /**
   * Pixels.
   * @example 320
   */
  width: number;
  /** @example "https://shop.example.com/media/store_1/0123456789abcdef/frame.jpg/320" */
  url: string;
}

/** An uploaded picture. */
export interface Asset {
  /** @example "ast_01j9z3k4m5n6p7q8r9s0t1v2w3" */
  id: string;
  /**
   * Its address: it needs no key and its content never changes.
   * @example "https://shop.example.com/media/store_1/0123456789abcdef/frame.jpg"
   */
  url: string;
  /**
   * The safe name, with the extension of the content.
   * @example "frame.jpg"
   */
  name: string;
  /**
   * Of the picture as it is kept.
   * @example "image/jpeg"
   */
  content_type: string;
  /** Pixels, upright. */
  width: number;
  /** Pixels, upright. */
  height: number;
  /** Bytes. */
  size: number;
  /** The smaller widths and their addresses. */
  sizes: AssetSize[];
  /** Ready for the `srcset` attribute of an image. */
  srcset: string | null;
  /**
   * When it was uploaded.
   * Format: date-time.
   * @example "2026-12-22T10:00:00Z"
   */
  created_at: DateTime;
}

export interface AssetList {
  data: Asset[];
  page: PageInfo;
}

export interface DocumentRow {
  /** @example "inv_0123456789abcdef" */
  id: string;
  /**
   * `invoice` or `credit_note`.
   * @example "invoice"
   */
  kind: string;
  /**
   * The number as printed; numbers of a kind run without gaps.
   * @example "INV-00001"
   */
  number: string;
  /** @example "ord_0123456789abcdef" */
  order_id: string;
  /** @example "1001" */
  order_number: string;
  /** @example "2026-12-23T12:00:00+00:00" */
  issued_at: string;
  /**
   * The company's name, else the buyer's.
   * @example "Ada Lovelace"
   */
  buyer: string;
  /** @example "GBP" */
  currency: string;
  /** Without tax, minor units; positive on a credit note too. */
  net: number;
  tax: number;
  /** With tax. */
  gross: number;
  /**
   * On a credit note, the number of the invoice it corrects.
   * @example "INV-00001"
   */
  corrects: string | null;
}

export interface DocumentRowList {
  data: DocumentRow[];
  page: PageInfo;
}

/** An order's documents. */
export interface Issued {
  documents: DocumentRow[];
}

/** The body of `POST /v1/admin/sign_in/code`. */
export interface StaffCodeInput {
  /**
   * Where the code goes.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string;
  /**
   * The store's handle; needed only when the server has several stores.
   * @example "demo"
   */
  store?: string | null;
}

/** The body of `POST /v1/admin/sign_in`: `email` and `code`, or `link`. */
export interface StaffSignInInput {
  /** @example "demo" */
  store?: string | null;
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
  /** The `signin` value of a sign-in link, instead of `email` and `code`. No link is mailed yet. */
  link?: string | null;
  /**
   * The `request_id` the code request answered: a link signs in only with it.
   * @example "sir_1f0c"
   */
  request_id?: string | null;
}

export interface StaffSession {
  /**
   * Send as `Authorization: Bearer`, wherever a secret key goes. Shown once.
   * @example "st_9a2b"
   */
  token: string;
  /**
   * The latest it can last; it also ends after 12 hours without use.
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  expires_at: DateTime;
  staff: StaffMember;
}

/** Who is signed in. */
export interface StaffSessionInfo {
  staff: StaffMember;
  /**
   * What the role allows: `read`, `write`, `private`, `manage`.
   * @example ["read"]
   */
  scopes: string[];
  /**
   * The store's handle.
   * @example "demo"
   */
  store: string;
}

export interface StaffMemberList {
  data: StaffMember[];
  page: PageInfo;
}

/** The body of `PUT /v1/admin/staff/{email}`. What is left out stays as it is. */
export interface StaffMemberInput {
  /** @example "Sam Lee" */
  name?: string | null;
  role: StaffRole;
}

export interface ApiKeyList {
  data: ApiKey[];
  page: PageInfo;
}

export interface ApiKeyInput {
  kind: ApiKeyKind;
  /**
   * What the key is for; the record of changes shows it.
   * @example "warehouse"
   */
  name: string;
  /**
   * Of a secret key only, any of `read`, `write`, `private` and `manage`: at most what you hold
   * yourself, which is also the default.
   */
  scopes?: string[] | null;
  /**
   * Of a publishable key; `main` when left out.
   * @example "main"
   */
  storefront?: string | null;
}

export interface NewApiKey {
  /**
   * The key. It is stored only as a hash: copy it now.
   * @example "sk_9a2b"
   */
  key: string;
  details: ApiKey;
}

export interface AuditEntryList {
  data: AuditEntry[];
  page: PageInfo;
}

export interface Stage {
  /** @example "edging" */
  code: string;
  /** @example "Edging" */
  name: string;
  /** What the shopper reads at this stage; `null`: staff only. */
  shopper_words: string | null;
  /** The line is ready to send. */
  ready: boolean;
}

export interface Stages {
  stages: Stage[];
}

export interface StageInput {
  /**
   * Yours; a stage keeps its jobs under its code.
   * @example "edging"
   */
  code: string;
  /** @example "Edging" */
  name: string;
  /**
   * Left out: the shopper does not see this stage.
   * @example "Your lenses are being fitted."
   */
  shopper_words?: string | null;
  ready?: boolean;
}

export interface StagesInput {
  stages: StageInput[];
}

export interface Job {
  /** @example "job_01" */
  id: string;
  /** @example "ord_01" */
  order_id: string;
  order_number: number | null;
  /** @example "oln_01" */
  line_id: string;
  /** The order was cancelled: do no more work on it. */
  order_cancelled: boolean;
  /** @example "Reglaze your frame" */
  title: string;
  /** Units to make: those taken off the order are not counted. */
  quantity: number;
  /**
   * The stage's code.
   * @example "edging"
   */
  stage: string;
  /** @example "Edging" */
  stage_name: string;
  ready: boolean;
  person: string | null;
  due_on: string | null;
  /** The day the shopper reads, when staff set one. */
  shopper_on: string | null;
  place: string | null;
  /** Parts not arrived. */
  parts_waiting: number;
  /** @example "2026-05-14T09:00:00Z" */
  created_at: string;
  /** @example "2026-05-14T09:00:00Z" */
  updated_at: string;
}

export interface JobList {
  data: Job[];
  page: PageInfo;
}

export interface JobEvent {
  /** @example "edging" */
  stage: string;
  /** @example "Edging" */
  stage_name: string;
  /** @example "2026-05-14T09:00:00Z" */
  at: string;
  /**
   * The staff member or key that moved it.
   * @example "Sam"
   */
  by: string;
  note: string | null;
}

export interface Part {
  /** @example "part_01" */
  id: string;
  /** @example "Right lens 1.67" */
  what: string;
  supplier: string | null;
  expected_on: string | null;
  arrived_at: string | null;
}

export interface JobDetail {
  job: Job;
  /**
   * An object of the shop's own names, or `null`.
   * @example {"right_height":22}
   */
  measurements: JsonValue;
  note: string | null;
  history: JobEvent[];
  parts: Part[];
}

export interface JobCreate {
  /** @example "ord_01" */
  order_id: string;
}

export interface OrderJobs {
  jobs: Job[];
}

export interface JobStage {
  /** @example "edging" */
  stage: string;
  /**
   * For staff only.
   * @example "Second pair of lenses used."
   */
  note?: string | null;
}

export interface JobChange {
  /** @example "Sam" */
  person?: string | null;
  /** @example "2026-05-14" */
  due_on?: string | null;
  /** @example "2026-05-18" */
  shopper_on?: string | null;
  /** @example "Tray 12" */
  place?: string | null;
  /** @example {"right_height":22} */
  measurements?: JsonValue;
  /** @example "Check the left hinge." */
  note?: string | null;
}

export interface PartInput {
  /** @example "Right lens 1.67" */
  what: string;
  /** @example "Lens lab" */
  supplier?: string | null;
  /** @example "2026-05-14" */
  expected_on?: string | null;
}

export interface PartChange {
  /** @example "Right lens 1.67" */
  what?: string | null;
  /** @example "Lens lab" */
  supplier?: string | null;
  /** @example "2026-05-20" */
  expected_on?: string | null;
  arrived?: boolean | null;
}

export interface ProgressStep {
  /** @example "Your lenses are being fitted." */
  words: string;
  /** @example "2026-05-14T09:00:00Z" */
  at: string;
}

export interface LineProgress {
  /** @example "oln_01" */
  line_id: string;
  /** @example "Reglaze your frame" */
  title: string;
  /** The words of the last stage reached that has any. */
  words: string | null;
  /** The day the shop gave, when it gave one. */
  expected_on: string | null;
  steps: ProgressStep[];
}

/** What a shopper sees of the work on an order. */
export interface Progress {
  lines: LineProgress[];
}

/** The sizes a request is held to. There is no general limit of requests a minute. */
export interface MyLimits {
  page_size_default: number;
  page_size_max: number;
  /** Of a JSON body; some uploads take more, as /openapi.json says. */
  body_bytes: number;
}

/** One part of the shop. */
export interface MyArea {
  /**
   * The name in the path: after `/v1/admin/`, or after `/v1/` for a publishable key.
   * @example "products"
   */
  area: string;
  read: boolean;
  write: boolean;
}

/** What a key or session is. */
export interface Myself {
  /**
   * `publishable`, `secret`, `staff` or `installation`.
   * @example "secret"
   */
  kind: string;
  /** The store's handle; none for an installation key. */
  store: string | null;
  /** The storefront's code; none for an installation key. */
  storefront: string | null;
  /**
   * `live` when new payments take real money, else `test`.
   * @example "test"
   */
  mode: string;
  /** @example ["read","write"] */
  scopes: string[];
  /** A member of staff's name (their address when they have none). */
  name: string | null;
  /** A member of staff's role. */
  role: string | null;
  limits: MyLimits;
  /** For each part of the shop, what may be read and written. */
  areas: MyArea[];
}

/** One refusal. */
export interface ProblemKind {
  /** @example "invalid_state" */
  code: string;
  status: number;
  /**
   * The `title` of the refusal.
   * @example "Invalid state"
   */
  meaning: string;
  /**
   * The `fix` of the refusal, unless the call that refused says more.
   * @example "Read it again and use a call its status leaves open."
   */
  way_out: string;
}

/** The refusals. */
export interface Problems {
  data: ProblemKind[];
}

/** What the installation is doing. */
export interface InstallationHealth {
  /** The last database migration applied. */
  migration: number;
  stores_open: number;
  stores_closed: number;
  /** Whether a store that sets no mail of its own can send. */
  mail: boolean;
  /**
   * The ways of paying a store that sets no provider of its own offers.
   * @example ["card","page"]
   */
  payment_methods: string[];
  webhooks: boolean;
}

export type HostedStatus = "open" | "closed";

/** A store as the installation sees it: nothing from inside it. */
export interface HostedStore {
  /** @example "store_1f0c" */
  id: string;
  /** @example "demo" */
  handle: string;
  /** @example "Demo shop" */
  name: string;
  /** A closed store refuses every key and staff session of its own. */
  status: HostedStatus;
  /** @example "en-GB" */
  locale: string;
  /** @example "Europe/London" */
  timezone: string;
  /** Active owners. */
  owners: number;
  /** Secret keys that are not revoked. */
  secret_keys: number;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  created_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  updated_at: DateTime;
  /**
   * Format: date-time.
   * @example "2026-12-23T10:00:00+00:00"
   */
  closed_at: string | null;
}

export interface HostedStoreList {
  data: HostedStore[];
  page: PageInfo;
}

/** The body of `POST /v1/admin/stores`. */
export interface HostedStoreInput {
  /**
   * Up to 63 of a-z, 0-9 and `-`; no other store may have it.
   * @example "demo"
   */
  handle: string;
  /**
   * Left out, the handle.
   * @example "Demo shop"
   */
  name?: string | null;
  /**
   * An IANA time zone name; left out, `UTC`.
   * @example "Europe/London"
   */
  timezone?: string | null;
  /**
   * The shop's first language; left out, `en`.
   * @example "en-GB"
   */
  locale?: string | null;
  /**
   * Who may sign in as the first owner.
   * Format: email.
   * @example "sam@example.com"
   */
  owner_email: string;
}

/** A new store, its owner and its first secret key. */
export interface NewStore {
  store: HostedStore;
  owner: StaffMember;
  /** The only time the key is shown. */
  secret_key: NewApiKey;
}

/** The body of `PATCH /v1/admin/stores/{store}`. */
export interface HostedStorePatch {
  /** @example "Demo shop" */
  name: string;
}

/** The body of `POST /v1/admin/stores/{store}/owners`. */
export interface OwnerInput {
  /**
   * The address they sign in with.
   * Format: email.
   * @example "sam@example.com"
   */
  email: string;
  /** @example "Sam Lee" */
  name?: string | null;
}

/** One planned change. */
export interface PlannedChange {
  /** @example "plan_01" */
  id: string;
  /**
   * When it is made, RFC 3339.
   * @example "2027-01-01T00:00:00Z"
   */
  at: string;
  /**
   * `products.put`, `products.delete`, `collections.put`, `collections.delete`,
   * `price.lists_put` or `price.lists_delete`.
   * @example "collections.put"
   */
  operation: string;
  /**
   * The operation's path parameters: `handle`, or `code` for a price list.
   * @example {"handle":"sale"}
   */
  params: JsonValue;
  /** The body as written; none for a delete. */
  body: JsonValue;
  /**
   * Staff's own words.
   * @example "New year prices"
   */
  note: string;
  /**
   * `planned`, `done`, `refused` or `cancelled`.
   * @example "planned"
   */
  status: string;
  /** The problem the operation answered at its time, when `refused`. */
  refusal: JsonValue;
  /**
   * The ID of the API key or member of staff it runs as.
   * @example "key_01"
   */
  planned_by: string;
  /** @example "2026-12-24T09:00:00Z" */
  created_at: string;
  /** @example "2026-12-24T09:00:00Z" */
  updated_at: string;
  /** When it was made, refused or cancelled. */
  finished_at: string | null;
}

export interface PlannedChangeList {
  data: PlannedChange[];
  page: PageInfo;
}

/** The body that plans a change or rewrites a plan. */
export interface PlannedChangeInput {
  /**
   * RFC 3339, in the future.
   * @example "2027-01-01T00:00:00Z"
   */
  at: string;
  /**
   * `products.put`, `products.delete`, `collections.put`, `collections.delete`,
   * `price.lists_put` or `price.lists_delete`. A variant changes with its product.
   * @example "collections.put"
   */
  operation: string;
  /**
   * The operation's path parameters: `{"handle":"sun-frame"}`, or `{"code":"sale"}` for a price list.
   * @example {"handle":"sale"}
   */
  params: JsonValue;
  /**
   * The body the operation takes, kept as written; left out for a delete. A `put` writes the
   * whole record, so what others change on it before `at` is overwritten.
   * @example {"title":"New year sale"}
   */
  body?: JsonValue;
  /**
   * Staff's own words, at most 500 characters.
   * @example "New year prices"
   */
  note?: string;
}

/** A person to write to at a supplier. */
export interface SupplierContact {
  /** @example "Sam Field" */
  name: string;
  /** @example "orders@example.com" */
  email: string;
  /** @example "+44 20 7946 0000" */
  phone: string;
}

/** A person to write to at a supplier. */
export interface SupplierContactInput {
  /** @example "Sam Field" */
  name: string;
  /** @example "orders@example.com" */
  email?: string;
  /** @example "+44 20 7946 0000" */
  phone?: string;
}

/** Where a supplier is. */
export interface SupplierAddress {
  /** @example "1 Mill Lane" */
  line1: string;
  /** @example "Unit 4" */
  line2: string;
  /** @example "Leeds" */
  city: string;
  /** @example "LS1 1AA" */
  postcode: string;
  /**
   * ISO 3166 alpha-2.
   * @example "GB"
   */
  country: string;
}

/** Where a supplier is. */
export interface SupplierAddressInput {
  /** @example "1 Mill Lane" */
  line1: string;
  /** @example "Unit 4" */
  line2?: string;
  /** @example "Leeds" */
  city: string;
  /** @example "LS1 1AA" */
  postcode?: string;
  /**
   * ISO 3166 alpha-2.
   * @example "GB"
   */
  country: string;
}

/** Days from ordering to arrival. */
export interface SupplierLeadDays {
  /** @example 5 */
  min: number;
  /** @example 10 */
  max: number;
}

/** A supplier. */
export interface Supplier {
  /** @example "supp_01" */
  id: string;
  /** @example "Northern Cases Ltd" */
  name: string;
  /** @example "northern" */
  code: string;
  contacts: SupplierContact[];
  address: SupplierAddress | null;
  /** @example "GBP" */
  currency: string;
  /** @example "30 days from invoice" */
  payment_terms: string;
  lead_days: SupplierLeadDays | null;
  /** @example 10000 */
  min_order_amount: number | null;
  /** @example "Closed in August" */
  notes: string;
  /**
   * `active` or `archived`.
   * @example "active"
   */
  status: string;
}

export interface SupplierList {
  data: Supplier[];
  page: PageInfo;
}

/** The body that adds or replaces a supplier. */
export interface SupplierInput {
  /** @example "Northern Cases Ltd" */
  name: string;
  /**
   * The store's own short name for it, once per store.
   * @example "northern"
   */
  code: string;
  contacts?: SupplierContactInput[];
  address?: SupplierAddressInput | null;
  /**
   * ISO 4217. Every cost of this supplier is in it.
   * @example "GBP"
   */
  currency: string;
  /**
   * Payment terms in words.
   * @example "30 days from invoice"
   */
  payment_terms?: string;
  lead_days?: SupplierLeadDays | null;
  /**
   * Smallest order it takes, in minor units of its currency.
   * @example 10000
   */
  min_order_amount?: number | null;
  /** @example "Closed in August" */
  notes?: string;
  /**
   * `active` or `archived`.
   * @example "active"
   */
  status?: string;
}

/** What became of a removed supplier. */
export interface SupplierRemoved {
  /**
   * True when history needs it: it was archived, not deleted.
   * @example false
   */
  archived: boolean;
}

/** A variant a supplier sells. */
export interface SupplierItem {
  /** @example "CASE-BLACK" */
  sku: string;
  /** @example "NC-100" */
  supplier_sku: string;
  /**
   * Minor units of the supplier's currency, up to four decimals.
   * @example "212.5"
   */
  unit_cost_decimal: string;
  /** @example 10 */
  pack_size: number;
  /** @example 50 */
  min_quantity: number;
  /** @example true */
  preferred: boolean;
}

export interface SupplierItemList {
  data: SupplierItem[];
  page: PageInfo;
}

/** The terms on which a supplier sells one variant. */
export interface SupplierItemInput {
  /**
   * The supplier's own code for it.
   * @example "NC-100"
   */
  supplier_sku?: string;
  /**
   * Cost of one unit in minor units of the supplier's currency, up to four decimals.
   * @example "212.5"
   */
  unit_cost_decimal: string;
  /**
   * Units in a pack.
   * @example 10
   */
  pack_size?: number;
  /**
   * Fewest units it takes in one order.
   * @example 50
   */
  min_quantity?: number;
  /**
   * Whether this is the supplier to order the variant from.
   * @example true
   */
  preferred?: boolean;
}

/** One line of a purchase order. */
export interface PurchaseLine {
  /** @example "poline_01" */
  id: string;
  /**
   * Null for a line of free words.
   * @example "CASE-BLACK"
   */
  sku: string | null;
  /** @example "Black case" */
  description: string;
  /** @example "NC-100" */
  supplier_sku: string;
  /** @example 100 */
  quantity: number;
  /** @example "212.5" */
  unit_cost_decimal: string;
  /**
   * Quantity times unit cost, in minor units, halves rounded up.
   * @example 21250
   */
  total: number;
  /**
   * Good units that have arrived.
   * @example 60
   */
  received: number;
  /**
   * Units that arrived damaged; they are in no stock.
   * @example 2
   */
  damaged: number;
}

/** What arrived of one line. */
export interface PurchaseReceiptLine {
  /** @example "poline_01" */
  line_id: string;
  /**
   * Good units.
   * @example 60
   */
  quantity: number;
  /**
   * Damaged units, beside the good ones.
   * @example 2
   */
  damaged: number;
}

/** What arrived of one line. */
export interface PurchaseReceiptLineInput {
  /** @example "poline_01" */
  line_id: string;
  /**
   * Good units.
   * @example 60
   */
  quantity: number;
  /**
   * Damaged units, beside the good ones.
   * @example 2
   */
  damaged?: number;
}

/** One booking of arrived goods. */
export interface PurchaseArrival {
  /**
   * Format: date-time.
   * @example "2026-03-01T10:00:00Z"
   */
  at: DateTime;
  /**
   * Such as the number of the delivery note.
   * @example "DN-55"
   */
  reference: string;
  lines: PurchaseReceiptLine[];
}

/** A purchase order. Sums are in minor units of `currency`, without tax. */
export interface PurchaseOrder {
  /** @example "po_01" */
  id: string;
  /** @example "PO-1001" */
  number: string;
  /** @example "supp_01" */
  supplier_id: string;
  /** @example "Northern Cases Ltd" */
  supplier_name: string;
  /** @example "main" */
  location: string;
  /**
   * `draft`, `ordered`, `part_received`, `received` or `cancelled`.
   * @example "ordered"
   */
  status: string;
  /** @example "GBP" */
  currency: string;
  lines: PurchaseLine[];
  /** @example 21250 */
  lines_total: number;
  /** @example 1500 */
  delivery_cost: number;
  /** @example 22750 */
  total: number;
  /**
   * True when `lines_total` is under the supplier's smallest order.
   * @example false
   */
  below_minimum: boolean;
  /**
   * Format: date.
   * @example "2026-03-01"
   */
  expected_on: string | null;
  /** @example "Spring restock" */
  reference: string;
  /** @example "Deliver to the side door" */
  notes: string;
  /** Each booking of arrived goods, oldest first. */
  arrivals: PurchaseArrival[];
}

export interface PurchaseOrderList {
  data: PurchaseOrder[];
  page: PageInfo;
}

/** A line to order: a variant by `sku`, or free words in `description`. */
export interface PurchaseLineInput {
  /**
   * The line's ID, needed to change an order that has been sent.
   * @example "poline_01"
   */
  id?: string | null;
  /** @example "CASE-BLACK" */
  sku?: string | null;
  /**
   * Needed without a SKU; with one it replaces the variant's title.
   * @example "Printed boxes"
   */
  description?: string;
  /** @example "NC-100" */
  supplier_sku?: string;
  /** @example 100 */
  quantity: number;
  /**
   * Minor units of the supplier's currency, up to four decimals.
   * @example "212.5"
   */
  unit_cost_decimal?: string | null;
}

/** The body that starts or changes a purchase order. */
export interface PurchaseOrderInput {
  /** @example "supp_01" */
  supplier_id: string;
  /**
   * Code of the location the goods arrive at; the default one when left out.
   * @example "main"
   */
  location?: string | null;
  lines: PurchaseLineInput[];
  /**
   * Minor units of the supplier's currency.
   * @example 1500
   */
  delivery_cost?: number;
  /**
   * The day the goods are expected.
   * Format: date.
   * @example "2026-03-01"
   */
  expected_on?: string | null;
  /** @example "Spring restock" */
  reference?: string;
  /** @example "Deliver to the side door" */
  notes?: string;
}

/** The body of a booking of arrived goods. */
export interface PurchaseReceiptInput {
  lines: PurchaseReceiptLineInput[];
  /** @example "DN-55" */
  reference?: string;
  /**
   * Lets more arrive than was ordered.
   * @example false
   */
  allow_over?: boolean;
}

/** What is still to arrive of one variant. */
export interface IncomingStock {
  /** @example "CASE-BLACK" */
  sku: string;
  /** @example 40 */
  quantity: number;
  /**
   * The earliest expected day of those orders; null when none says one.
   * Format: date.
   * @example "2026-03-01"
   */
  expected: string | null;
}

export interface IncomingStockList {
  data: IncomingStock[];
  page: PageInfo;
}

/** Whom to order a variant of. The preferred supplier, or the only active one that sells it. */
export interface ReorderSupplier {
  /** @example "supp_01" */
  id: string;
  /** @example "Northern Cases Ltd" */
  name: string;
  /** @example "NC-100" */
  supplier_sku: string;
  /** @example "GBP" */
  currency: string;
  /**
   * Minor units of `currency`, up to four decimals.
   * @example "212.5"
   */
  unit_cost_decimal: string;
  /**
   * Units in a pack: only whole packs are suggested.
   * @example 10
   */
  pack_size: number;
  /**
   * Fewest units it takes.
   * @example 50
   */
  min_quantity: number;
}

/** Whether to order a variant again, how many, and every number that says so. */
export interface ReorderAdvice {
  /** @example "CASE-BLACK" */
  sku: string;
  /** @example "Case, Black" */
  title: string;
  /**
   * True when `available`, `incoming`, `on_the_way` and `in_drafts` together are at `point` or below.
   * @example true
   */
  short: boolean;
  /**
   * Units to order now, 0 when not short. A quantity set by hand, as often as needed to get
   * above the point; else enough for `point` plus `quantity`. Then at least the supplier's
   * smallest quantity, in whole packs.
   * @example 20
   */
  suggested: number;
  /**
   * `suggested` times the unit cost in minor units of the supplier's currency; null without a supplier.
   * @example 4250
   */
  suggested_cost: number | null;
  /** @example 5 */
  point: number;
  /**
   * `set` by hand or worked out from `sales`: `sold` x `lead_days` / `days`, rounded up.
   * @example "sales"
   */
  point_from: string;
  /** @example 15 */
  quantity: number;
  /**
   * `set` by hand or worked out from `sales`: `sold` x `cover_days` / `days`, rounded up.
   * @example "sales"
   */
  quantity_from: string;
  /**
   * Units free in the active places, below 0 when more is promised than there is.
   * @example 3
   */
  available: number;
  /**
   * Units still to arrive on sent purchase orders.
   * @example 0
   */
  incoming: number;
  /**
   * Units on the way between two places.
   * @example 0
   */
  on_the_way: number;
  /**
   * Units on purchase orders that are still drafts.
   * @example 0
   */
  in_drafts: number;
  /**
   * Units in orders placed in the last `days` days, without cancelled ones. Returns are not
   * taken off.
   * @example 45
   */
  sold: number;
  /** @example 90 */
  days: number;
  /**
   * Longest days from ordering to arrival.
   * @example 10
   */
  lead_days: number;
  /**
   * `supplier`, or `assumed` when it gives none or there is none: then 14.
   * @example "supplier"
   */
  lead_days_from: string;
  /** @example 30 */
  cover_days: number;
  supplier: ReorderSupplier | null;
  /**
   * Why there is no `supplier`: `no_supplier` (no active one sells it) or `none_preferred`
   * (several do and none is preferred).
   * @example "no_supplier"
   */
  supplier_missing: string | null;
}

export interface ReorderAdviceList {
  data: ReorderAdvice[];
  page: PageInfo;
}

/** What to make drafts of. */
export interface ReorderInput {
  /**
   * Days of sales to look at, 1 to 365.
   * @example 90
   */
  days?: number;
  /**
   * Days a worked-out quantity should last, 1 to 365.
   * @example 30
   */
  cover_days?: number;
  /**
   * Only what is ordered of this supplier.
   * @example "supp_01"
   */
  supplier_id?: string | null;
  /**
   * Code of the location the goods arrive at; the default one when left out.
   * @example "main"
   */
  location?: string | null;
}

/** A short variant that got no order. */
export interface ReorderLeftOut {
  /** @example "CASE-RED" */
  sku: string;
  /**
   * Units that would have been ordered.
   * @example 12
   */
  quantity: number;
  /**
   * `no_supplier` or `none_preferred`.
   * @example "no_supplier"
   */
  reason: string;
  /** @example "No active supplier sells it. Say who does with PUT /v1/admin/suppliers/{id}/items/{sku}." */
  message: string;
}

/** The drafts one call made. A repeat with the same key answers with the same ones, as they are now. */
export interface ReorderRun {
  /** @example "rorun_01" */
  id: string;
  /** One for each supplier, by its name. Never added up: currencies may differ. */
  orders: PurchaseOrder[];
  left_out: ReorderLeftOut[];
}

/** A point and a quantity set by hand; at least one. */
export interface ReorderRuleInput {
  /**
   * Order again when this many units or fewer are free or coming, 0 to 1000000.
   * @example 20
   */
  point?: number | null;
  /**
   * Units to order each time, 1 to 1000000.
   * @example 50
   */
  quantity?: number | null;
}

/** The products pinned and hidden for one term. */
export interface SearchPin {
  /**
   * The words as staff wrote them.
   * @example "Swim goggles"
   */
  term: string;
  /**
   * The words as searches are compared with them.
   * @example "swim goggl"
   */
  matched_as: string;
  /**
   * Product IDs, first one first.
   * @example ["prod_01"]
   */
  pinned: string[];
  /**
   * Product IDs left out of this term's results.
   * @example ["prod_02"]
   */
  hidden: string[];
  /**
   * When the row was first written.
   * @example "2026-05-14T09:00:00+00:00"
   */
  created_at: string;
  /**
   * When it was last written.
   * @example "2026-05-14T09:00:00+00:00"
   */
  updated_at: string;
}

export interface SearchPinList {
  data: SearchPin[];
  page: PageInfo;
}

export interface SearchPinInput {
  /**
   * Product IDs (`prod_…`, the `id` of `products.admin_list`), not handles; first one first, at
   * most 50.
   * @example ["prod_01"]
   */
  pinned?: string[];
  /**
   * Product IDs, not handles, to leave out; at most 200.
   * @example ["prod_02"]
   */
  hidden?: string[];
}

export interface SearchPinAdd {
  /**
   * Product IDs (`prod_…`), not handles, to pin after those already pinned.
   * @example ["prod_01"]
   */
  pinned?: string[];
  /**
   * A word the shop's products use for the same thing, at most 60 bytes.
   * @example "goggles"
   */
  same_as?: string | null;
}

/** How far a shop's time has been moved on. */
export interface TestClock {
  /** Whether `advance` would be accepted. */
  available: boolean;
  /**
   * Why not; empty when available.
   * @example "This installation takes live payments."
   */
  reason: string;
  /** All calls together, in hours. */
  moved_hours: number;
}

/** How far to move: the two add up, to 1 hour at least and 400 days at most. */
export interface TestClockAdvance {
  /** @example 7 */
  days?: number | null;
  hours?: number | null;
}

/** One thing that happened: an event, a mail queued or an order that ended. */
export interface TestClockItem {
  /**
   * The event's type, the mail's kind, or `order.cancelled`.
   * @example "quote.expired"
   */
  kind: string;
  /**
   * What it is about.
   * @example "quo_01hv3k"
   */
  id: string;
}

export interface TestClockList {
  /** All there were. */
  count: number;
  /** The first 50. */
  data: TestClockItem[];
}

/** What a call of `advance` did. */
export interface TestClockRun {
  moved_hours: number;
  /** Rows made older. */
  rows: number;
  /** Events written since the call began. */
  events: TestClockList;
  /** Mails queued since the call began; they are sent as usual. */
  mails: TestClockList;
  /** Orders cancelled since the call began, which gives their reserved stock back. */
  holds_ended: TestClockList;
}

/** A kind of goods that is taxed alike. */
export interface TaxClass {
  /**
   * What `tax_class` names on products, rates and custom lines.
   * @example "optical"
   */
  code: string;
  /**
   * What staff read; the code until someone names it.
   * @example "Optical goods"
   */
  name: string;
  /** @example "Frames and lenses, part exempt" */
  description: string;
  /**
   * Order in lists, lowest first.
   * @example 2
   */
  position: number;
  /**
   * Products that name it.
   * @example 12
   */
  products: number;
  /**
   * Rate rows for it.
   * @example 1
   */
  rates: number;
  /**
   * Custom lines in baskets that name it.
   * @example 0
   */
  custom_lines: number;
  /**
   * Configurators whose live document names it.
   * @example 0
   */
  configurators: number;
}

export interface TaxClassList {
  data: TaxClass[];
  page: PageInfo;
}

/** What a tax class is called. */
export interface TaxClassInput {
  /**
   * What staff read, 1 to 100 bytes.
   * @example "Optical goods"
   */
  name: string;
  /**
   * Up to 500 bytes.
   * @example "Frames and lenses, part exempt"
   */
  description?: string;
  /**
   * Order in lists, lowest first.
   * @example 2
   */
  position?: number;
}

/** One country the shop is registered in for tax. */
export interface TaxRegistration {
  /**
   * ISO 3166 alpha-2.
   * @example "DE"
   */
  country: string;
  /**
   * The number printed on invoices for deliveries there.
   * @example "NL123456789B01"
   */
  number: string;
  /**
   * `domestic`, `oss` (EU One Stop Shop) or `ioss` (EU import One Stop Shop).
   * @example "oss"
   */
  scheme: string;
}

export interface TaxRegistrationList {
  data: TaxRegistration[];
  page: PageInfo;
}

/** A registration as it is written. */
export interface TaxRegistrationInput {
  /**
   * 4 to 30 letters, digits, spaces, dots, dashes or slashes, with at least one digit.
   * @example "NL123456789B01"
   */
  number: string;
  /**
   * `domestic` (default), `oss` or `ioss`.
   * @example "domestic"
   */
  scheme?: string;
}

/** A province's standard rate. */
export interface TaxPresetRegion {
  /**
   * The code an address's `region` has, such as BC.
   * @example "BC"
   */
  region: string;
  /**
   * Parts per million, everything charged there together.
   * @example 120000
   */
  rate_ppm: number;
  /**
   * The name of the tax there.
   * @example "GST + PST"
   */
  name: string;
  /** The names inside the rate; empty when it is one tax. */
  components: TaxComponent[];
}

/** The rates of one country as we read them. */
export interface TaxPreset {
  /**
   * ISO 3166 alpha-2.
   * @example "CA"
   */
  country: string;
  /**
   * The name written into the rate rows: VAT or GST.
   * @example "GST"
   */
  name: string;
  /**
   * Parts per million: 200000 is 20%.
   * @example 50000
   */
  standard_rate_ppm: number;
  /**
   * The other rates there, highest first; 0 is a zero rate. Which goods take them is the tax
   * office's to say.
   * @example [0]
   */
  reduced_rates_ppm: number[];
  /** Provinces with their own standard rate row. */
  regions: TaxPresetRegion[];
  /**
   * The official page the rates were read from.
   * Format: uri.
   * @example "https://www.gov.uk/vat-rates"
   */
  source: string;
  /**
   * The day they were read there.
   * Format: date.
   * @example "2026-12-27"
   */
  checked_on: IsoDate;
}

export interface TaxPresetList {
  data: TaxPreset[];
  page: PageInfo;
}

/** One class and the known rate it takes. */
export interface TaxPresetClass {
  /**
   * The class's code.
   * @example "standard"
   */
  tax_class: string;
  /**
   * One of the preset's `standard_rate_ppm` or `reduced_rates_ppm`; left out for the standard.
   * @example 200000
   */
  rate_ppm?: number | null;
}

/** Which classes to write from a country's known rates. */
export interface TaxPresetApply {
  /** Left out or empty: `standard` at the standard rate. */
  classes?: TaxPresetClass[];
  /**
   * Write over rows that are there.
   * @example false
   */
  replace?: boolean;
}

/** What applying known rates did. */
export interface TaxPresetApplied {
  /** The rows written. */
  written: RuleTaxRate[];
  /** The rows that were there and were left as they are. */
  kept: RuleTaxRate[];
}

/** An amount to try the shop's rates on. */
export interface TaxTry {
  /**
   * ISO 3166 alpha-2 country of the delivery.
   * @example "GB"
   */
  country: string;
  /** The province or state, when the address has one. */
  region?: string | null;
  /**
   * The tax class of the goods, or `delivery`.
   * @example "optical"
   */
  tax_class: string;
  /**
   * Minor units of any currency: 10000 is 100.00. The whole line after discounts.
   * @example 10000
   */
  amount: number;
  /**
   * Whether `amount` holds the tax, as the market's prices do or not.
   * @example true
   */
  inclusive: boolean;
  /**
   * The buyer is tax-exempt.
   * @example false
   */
  exempt?: boolean;
}

/** The tax of the amount. `net` plus `tax` is `gross`, and the parts add up to them. */
export interface TaxTried {
  /**
   * Without tax, minor units.
   * @example 9333
   */
  net: number;
  /** @example 667 */
  tax: number;
  /** @example 10000 */
  gross: number;
  /** What is taxed, and what is not and why. */
  parts: TaxPart[];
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
  /** 409 Orders still open. Wait until every order is completed or cancelled. */
  | "open_orders"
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
  /** 409 Invalid state. Read the resource again: it cannot take this now. */
  | "invalid_state"
  /** 409 Payment in progress. Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again. */
  | "payment_in_progress"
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
  /** 422 Codes or automatic. Give the discount codes or automatic: true, not both. */
  | "codes_or_automatic"
  /** 429 Too many requests. Wait, then retry. */
  | "rate_limited"
  /** 503 Unavailable. Retry shortly. */
  | "unavailable"
  /** 500 Internal error. Retry. If it happens again, quote the request_id. */
  | "internal"
  /** 422 Code refused. Ask for a new code. */
  | "code_refused"
  /** 422 Code expired. Ask for a new code. */
  | "code_expired"
  /** 409 The cart changed since you read it.. Read it again and repeat the change. */
  | "version"
  /** 409 Cart already ordered. Reopen the order to change it, or start a new cart. */
  | "cart_completed"
  /** 409 Cart not ready. Correct what `fields` lists, then check out again. */
  | "cart_not_ready"
  /** 409 Order fixed. Leave it and start a new cart. */
  | "order_fixed"
  /** 422 Payment method required. Send `payment_method`, one the cart offers. */
  | "payment_method_required"
  /** 422 Too many codes. A cart takes at most 5 discount codes. */
  | "too_many_codes"
  /** 409 Currency fixed. A cart with a custom line keeps its market and currency. */
  | "currency_fixed"
  /** 409 Other device. Type the code, or open the link where it was asked for. */
  | "link_other_device"
  /** 401 Sign in again. Sign in again, then repeat the call. */
  | "sign_in_again"
  /** 409 Email in use. Use another address. */
  | "email_in_use"
  /** 409 Credit left. Spend the credit, or send forfeit_credit. */
  | "credit_left"
  /** 409 In use. Take it off everything that names it, then delete it. */
  | "in_use"
  /** 412 Changed since you read it. GET the record again, put your change on it, and send If-Match with its ETag. */
  | "precondition_failed";
