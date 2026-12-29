// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions, Operation } from "../index.ts";
import type { AddressBookEntry, AddressFound, AddressProvider, AddressProviderCheck, AddressProviderInput, AddressSuggestion, AdminCartCreate, AdminCartLines, AdminCartMade, AdminCollection, AdminCollectionList, AdminMenu, AdminMenuList, AdminPage, AdminPageList, AdminProduct, AdminProductList, AdminReview, AdminReviewList, Alternatives, ApiKey, ApiKeyInput, ApiKeyList, ApprovalDecline, ApprovalRequest, ApprovalSummaryList, Asset, AssetList, Attribute, AttributeInput, AttributeList, AuditEntry, AuditEntryList, BasketDetail, BasketList, BestSellerReport, Blueprint, BulkChange, BulkChangeList, BulkInput, BulkRecordList, Bundle, BundleInput, BundleList, CancelInput, CaptureInput, Carrier, CarrierInput, CarrierList, Cart, CartAdd, CartBundleAdd, CartBundlePatch, CartCreate, CartCreated, CartDrawer, CartLinePatch, CartPatch, ChangeInput, CheckoutInput, CheckoutLink, CheckoutLinkInput, CheckoutWords, Checkup, ClaimAnswerInput, ClaimInput, ClaimOpened, ClaimReason, ClaimReasonInput, ClaimReasonList, ClaimSummaryList, CodeRequest, CodeSent, Collection, CollectionInput, CollectionList, Company, CompanyApplication, CompanyChange, CompanyInvite, CompanyMember, CompanyNew, CompanyRecord, CompanyRecordList, CompanySelected, CompanySelection, CompanyTermsInput, Configuration, Configurator, ConfiguratorInput, ConfiguratorSummaryList, ConfigureInput, ConfirmInput, ContentPage, Country, Customer, CustomerChange, CustomerGroup, CustomerGroupInput, CustomerGroupList, CustomerList, CustomerMerge, CustomerMerged, CustomerNew, CustomerPut, CustomerRecord, DiscountReport, DiscountUseList, DocumentRowList, EmailChange, EmailConfirm, Erased, Erasure, EventList, Export, ExportInput, ExportList, ExpressQuote, ExpressQuoteInput, FieldDefinition, FieldDefinitionList, FieldInput, FileInfo, FileRecordList, GiftCard, GiftCardBalance, GiftCardCode, GiftCardDetail, GiftCardInput, GiftCardList, GiftCardMade, GiftCardPatch, GiftCardResend, HoldInput, HostedStore, HostedStoreInput, HostedStoreList, HostedStorePatch, Import, ImportList, ImportResultList, IncomingStockList, InstallationHealth, IntakeInput, InviteRequest, Issued, JobChange, JobCreate, JobDetail, JobList, JobStage, LabelChange, LeftReport, LineAnswers, Location, LocationInput, LocationList, LowStockReport, MailStopList, MailWording, MailWordingList, MarkPaidInput, Market, MarketInput, MarketList, Me, MemberChange, Menu, MenuInput, MessageView, MessageViewList, MoneyEntryList, MyCart, MyCompany, MyStoreCredit, Myself, NeedAnswerInput, NeedWaiveInput, NewApiKey, NewStore, NoteInput, Order, OrderAnswerInput, OrderChange, OrderJobs, OrderList, OrderPrivateData, OrderReply, OwnRange, OwnRangeInput, OwnRangeList, OwnerInput, PageCardList, PageInput, PartChange, PartInput, PastOrder, PastOrderPut, PastOrderRecordList, PayInput, Payment, PaymentRecord, PaymentRecordList, PaymentSession, PaymentSessionInput, PersonalData, PlannedChange, PlannedChangeInput, PlannedChangeList, PrescriptionChange, PrescriptionEntry, PrescriptionRule, PrescriptionRuleSet, PrescriptionWithValues, Preview, PreviewInput, PriceListDetail, PriceListInput, PriceListSummaryList, PriceProblemList, PriceSeenList, PriceStatusNow, PrivateAccessList, Problems, Product, ProductInput, ProductList, ProfileChange, Progress, ProviderAccount, ProviderAccounts, ProviderCheck, ProviderInput, PurchaseOrder, PurchaseOrderInput, PurchaseOrderList, PurchaseReceiptInput, QuantityRule, QuantityRuleInput, QuantityRuleList, Quote, QuoteAcceptance, QuoteCreated, QuoteOffer, QuotePatch, QuoteRequest, QuoteSummaryList, RecordLabels, Redirect, RedirectInput, RedirectList, RedirectTarget, RefundInput, RefundRecord, RefundRecordList, RefundReport, ReleaseInput, ReopenInput, Reopened, ReorderAdvice, ReorderAdviceList, ReorderInput, ReorderRuleInput, ReorderRun, Reordered, ReplaceAnswerInput, ResolvedDoc, ReturnAnswerInput, ReturnApproveInput, ReturnInput, ReturnNoteInput, ReturnReasonReport, ReturnReceiveInput, ReturnSummary, ReturnSummaryList, Review, ReviewImport, ReviewImported, ReviewInput, ReviewList, ReviewRecord, ReviewReplyInput, RuleCodeBatch, RuleCodeList, RuleCodeState, RuleCodesMade, RuleDiscount, RuleDiscountInput, RuleDiscountList, RuleTaxRate, RuleTaxRateInput, RuleTaxRateList, RuleZone, RuleZoneInput, RuleZoneList, SalesReport, SavedAddress, SavedList, SavedListCart, SavedListCartInput, SavedListFromOrder, SavedListFromOrderInput, SavedListInput, SavedListSummary, SavedListSummaryList, SavedPrescription, SavedPrescriptions, SearchPin, SearchPinAdd, SearchPinInput, SearchPinList, SearchReport, Sending, SendingInput, SessionsEnded, Settings, SettingsInput, ShipInput, ShipmentEdit, ShipmentRecord, ShipmentRecordList, ShownBundle, SignInInput, SignedIn, StaffCancelInput, StaffCodeInput, StaffMember, StaffMemberInput, StaffMemberList, StaffOrder, StaffOrderRowList, StaffSession, StaffSessionInfo, StaffSignInInput, StaffUnordered, Stages, StagesInput, StockAlert, StockAlertInput, StockAlertRecord, StockAlertRecordList, StockChange, StockLevel, StockLevelList, StockLocation, StockLocationInput, StockLocationList, StockMovement, StockMovementList, StockValueReport, Store, StoreCreditChanged, StoreCreditHistory, StoreCreditInput, Storefront, StorefrontInput, StorefrontList, SuggestResponse, Supplier, SupplierInput, SupplierItem, SupplierItemInput, SupplierItemList, SupplierList, SupplierRemoved, TagChange, TagUseList, TagsChanged, TaxClass, TaxClassInput, TaxClassList, TaxIdCheck, TaxPreset, TaxPresetApplied, TaxPresetApply, TaxPresetList, TaxRegistration, TaxRegistrationInput, TaxRegistrationList, TaxReport, TaxTried, TaxTry, TestClock, TestClockAdvance, TestClockRun, TestInput, TestResult, TrackingInput, Transfer, TransferArrival, TransferInput, TransferList, Translation, TranslationEntryList, TranslationInput, UnsoldReport, WalletDomain, WalletDomainInput, WalletDomains, WebhookDelivery, WebhookDeliveryList, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret, Wording } from "./types.ts";

/**
 * Every operation of the server, grouped as its operation ID: `shop.store.get()`.
 *
 * Any operation can also be refused with:
 * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
 * Refuses: `invalid_key` (401 Invalid key). Send Authorization: Bearer with a key of this store.
 * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
 * Refuses: `session_ended` (401 Session ended). Forget the Customer-Token and repeat the call as a guest, or sign in again.
 * Refuses: `idempotency_in_flight` (409 Request in progress). Wait, then repeat the call with the same key.
 * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
 * Refuses: `unavailable` (503 Unavailable). Retry shortly.
 * Refuses: `internal` (500 Internal error). Retry. If it happens again, quote the request_id.
 */
export interface Shop {
  store: {
    /**
     * The storefront: name, brand, contact, policies, markets, languages and payment methods.
     *
     * `GET /v1/store`. Any key of the store. Also reads the customer token.
     */
    get(query?: {
      /** the visitor's ISO-3166 alpha-2 country, for `suggested`. */
      country?: string;
      /** the language to answer in; else `Accept-Language`. */
      locale?: string;
    }, options?: CallOptions): Promise<Store>;
    /**
     * The empty drawer, the row of a line being added, the words and the look, for `cart.js`.
     * May be kept for 5 minutes per key, market and language.
     *
     * `GET /v1/cart_drawer`. Any key of the store. Also reads the customer token.
     */
    cart_drawer(query?: {
      /** the market's code; else the storefront's default. */
      market?: string;
      /** the language to answer in; else `Accept-Language`. */
      locale?: string;
    }, options?: CallOptions): Promise<CartDrawer>;
    /**
     * Every sentence the React checkout says itself, in the shopper's language, with its
     * `{placeholders}` to fill. May be kept for 5 minutes per key and language.
     *
     * `GET /v1/checkout_words`. Any key of the store. Also reads the customer token.
     */
    checkout_words(query?: {
      /** the language to answer in; else `Accept-Language`. */
      locale?: string;
    }, options?: CallOptions): Promise<CheckoutWords>;
    /**
     * Start here: how to build a shop front on this server, in Markdown.
     * No key needed; with a key it is about that shop, with its real handles, SKUs and markets.
     *
     * `GET /llms.txt`. No key needed.
     */
    llms(options?: CallOptions): Promise<Response>;
    /**
     * The ready parts of `/llms.txt` in full, in Markdown.
     * Their attributes, events, script calls and CSS variables.
     * No key needed; with a key it is about that shop.
     *
     * `GET /llms/parts.md`. No key needed.
     */
    llms_parts(options?: CallOptions): Promise<Response>;
    /**
     * The same guide as `/llms.txt`.
     *
     * `GET /v1/guide`. Any key of the store. Also reads the customer token.
     */
    guide(options?: CallOptions): Promise<Response>;
    /**
     * The pages to build for this shop, with the operations each one calls.
     *
     * `GET /v1/blueprint`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_key` (401 Invalid key). Send Authorization: Bearer with a key of this store.
     */
    blueprint(options?: CallOptions): Promise<Blueprint>;
    /**
     * What is still missing before this shop can sell: what a shopper would see, and the call
     * that fixes it.
     *
     * `GET /v1/admin/checkup`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    checkup(query?: {
      /** a storefront's code; left out, `main`. */
      storefront?: string;
    }, options?: CallOptions): Promise<Checkup>;
  };
  storefronts: {
    /**
     * The store's storefronts, by code.
     *
     * `GET /v1/admin/storefronts`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StorefrontList>;
    /**
     * One storefront.
     *
     * `GET /v1/admin/storefronts/{code}`. Needs the secret key.
     * @param code the storefront's code.
     */
    get(code: string, options?: CallOptions): Promise<Storefront>;
    /**
     * Creates or replaces a storefront. Idempotent. 409 when an active one would have no open
     * default market.
     *
     * `PUT /v1/admin/storefronts/{code}`. Needs the secret key.
     * @param code the storefront's code.
     */
    put(code: string, body: StorefrontInput, options?: CallOptions): Promise<Storefront>;
  };
  markets: {
    /**
     * The store's markets, by code.
     *
     * `GET /v1/admin/markets`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<MarketList>;
    /**
     * One market.
     *
     * `GET /v1/admin/markets/{code}`. Needs the secret key.
     * @param code the market's code.
     */
    get(code: string, options?: CallOptions): Promise<Market>;
    /**
     * Creates or replaces a market. Idempotent. 409 when it is an active storefront's default and
     * would be switched off.
     *
     * `PUT /v1/admin/markets/{code}`. Needs the secret key.
     * @param code the market's code.
     */
    put(code: string, body: MarketInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Market>;
    /**
     * Removes a market. 409 while it is a storefront's default, only or last open market.
     *
     * `DELETE /v1/admin/markets/{code}`. Needs the secret key.
     * @param code the market's code.
     */
    delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  settings: {
    /**
     * The store's settings.
     *
     * `GET /v1/admin/settings`. Needs the secret key.
     */
    get(options?: CallOptions): Promise<Settings>;
    /**
     * Replaces the store's settings. Idempotent. Search synonyms are `search.same_words`;
     * `checkout` switches the checkout off (`enabled`).
     *
     * `PUT /v1/admin/settings`. Needs the secret key.
     */
    put(body: SettingsInput, options?: CallOptions): Promise<Settings>;
  };
  products: {
    /**
     * Products on this storefront, with search, filters and facets.
     *
     * Follow `page.next_cursor` with the same parameters until `page.has_more` is false. Filter
     * by any attribute or option code: `filter[colour]=black,brown&filter[frame_shape]=round`.
     * Values of one code are alternatives; codes must all hold. A code the shop never defined is
     * refused, naming those this storefront shows; one it knows that nothing here has gives an
     * empty list.
     *
     * `GET /v1/products`. Any key of the store. Also reads the customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    list(query?: {
      /** the market's code; left out, the storefront's default. */
      market?: string;
      /** one the market offers; its own when left out. Prices, `price_min`, `price_max` and the price sort are in it. */
      currency?: string;
      /** words to search for; the last one may be unfinished. A word that finds nothing is compared with the shop's own words, and `searched_for` in the reply says what was searched instead. Only the first 200 bytes and 12 words count. */
      q?: string;
      /** a collection's handle; its own order is the default sort. */
      collection?: string;
      /** a brand, exactly as the `brand` facet's `value`. Several: `filter[brand]=A,B`. */
      brand?: string;
      /** lowest price, in minor units of the reply's currency. */
      price_min?: number;
      /** highest price, in minor units of the reply's currency. */
      price_max?: number;
      /** only what the product page says is available: stock, backorder, service and made to order. */
      in_stock?: boolean;
      /** `rank` (default), `relevance` (default with `q`), `newest`, `title`, `price_asc`, `price_desc` or `best_selling`: most units sold in the last 90 days first (paid or on-account orders, less cancelled and returned units), then by rank. It is worked out about once an hour. `relevance` without `q` is `rank`. `title` goes by the title in the reply's language, case and accents second. */
      sort?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. It holds for the same sort, market and currency (a title sort: the same `locale` too); with another, 400 `bad_request`. */
      cursor?: string;
      /** `true` counts the values of every filter. */
      facets?: boolean;
      /** `attributes` puts each product's attributes on its card. */
      include?: string;
      /** only products changed at or after this time, such as `2026-01-05T09:00:00Z`. A change of price, stock or translation alone does not count. */
      updated_since?: string;
      /** with `q` and a secret key or staff session, `true` says in `explain` why each result stands where it does. */
      explain?: boolean;
      /** attributes and options. Sent as filter[code]=a,b. */
      filter?: Record<string, string[]>;
    }, options?: CallOptions): Promise<ProductList>;
    /**
     * Lightweight storefront search autocomplete for products and search phrases.
     *
     * Returns matching active products visible on this storefront and deduplicated autocomplete
     * terms from active collections and the store's search vocabulary. A blank `q` returns empty
     * lists without querying the database.
     *
     * `GET /v1/products/suggest`. Any key of the store. Also reads the customer token.
     */
    suggest(query: {
      /** search prefix or words to autocomplete; trimmed and capped to 200 bytes. */
      q: string;
      /** maximum suggestions per list, clamped to 1 to 20, default 8. */
      limit?: number;
      /** language of titles and terms; falls back to the request or store locale. */
      locale?: string;
    }, options?: CallOptions): Promise<SuggestResponse>;
    /**
     * One product with its variants, media, prices and availability.
     *
     * `GET /v1/products/{handle}`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    get(handle: string, query?: {
      /** the market's code; left out, the storefront's default. */
      market?: string;
      /** one the market offers; its own when left out. Prices are in it. */
      currency?: string;
    }, options?: CallOptions): Promise<Product>;
    /**
     * Every product, drafts included, by handle.
     *
     * `GET /v1/admin/products`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    admin_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. `updated_since` does not count a change of price, stock or translation alone. */
      cursor?: string;
      /** Words of the title, brand, SKU or description, or the start of a handle. */
      q?: string;
      /** Only these. One or several of `draft`, `active`, `archived`, comma separated. */
      status?: string;
      /** Only these. One or several of `goods`, `made_to_order`, `service`, `gift_card`, comma separated. */
      kind?: string;
      /** Only this brand. */
      brand?: string;
      /** Products put into the collection of this handle. */
      collection?: string;
      /** `code:value`: products whose attribute has this value. */
      attribute?: string;
      /** The product of the variant with this SKU. */
      sku?: string;
      /** Only records with this tag. */
      tag?: string;
      /** `name:value`: records whose own field has this value. */
      field?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `handle`, `created`, `oldest`, `updated`, `title`, `best_selling`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<AdminProductList>;
    /**
     * One product as stored.
     *
     * `GET /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(handle: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<AdminProduct>;
    /**
     * Creates or replaces a product with its options, variants and media. Idempotent.
     *
     * Variants are matched by `sku` and keep their IDs. A variant left out is removed, or
     * archived when a cart or an order names it. One that would be removed while an open purchase
     * order or transfer names it is refused, and the refusal says which. Stock is not changed.
     *
     * `PUT /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     */
    put(handle: string, body: ProductInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<AdminProduct>;
    /**
     * Removes a product, or archives it when a cart or an order names one of its variants. Refused
     * while an open purchase order or transfer names a variant that would go.
     *
     * `DELETE /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(handle: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * The configurator of a product as this caller sees it: the steps with the product's limits,
     * the market's prices and the shopper's language. A caller who may not see prices gets none.
     * A product without a configurator answers with no steps.
     *
     * `GET /v1/products/{handle}/configurator`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    configurator(handle: string, query?: {
      /** the market's code; left out, the storefront's default. */
      market?: string;
      /** the variant's ID or SKU; left out, the first one. */
      variant?: string;
      /** one of the market's currencies; left out, its first. */
      currency?: string;
      /** with `Accept: text/html`, `form` draws the form of `<shop-configurator layout="form">`. */
      layout?: string;
    }, options?: CallOptions): Promise<ResolvedDoc>;
    /**
     * Checks and prices one set of answers; a product without a configurator is priced on its
     * own. Reads only. A file answer counts only with the
     * `Cart-Token` of the cart the file was uploaded to.
     *
     * `POST /v1/products/{handle}/configure`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    configure(handle: string, body: ConfigureInput, options?: CallOptions): Promise<Configuration>;
    /**
     * Other products that can be bought with the prescription in `answers`, nearest first (same
     * collection, kind, then price): in stock or made to order, with at least one choice of lenses
     * that takes it. Empty when none does, or `answers` holds no sphere, cylinder or add.
     * Prescription fields are matched by eye (`side`, else `right_`/`left_`) and the rest of their
     * ID; a product whose form lacks one is left out. Reads only.
     *
     * `POST /v1/products/{handle}/alternatives`. Any key of the store. Also reads the customer token.
     * @param handle the handle or ID of the product `answers` were typed on.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    alternatives(handle: string, body: ConfigureInput, query?: {
      /** most products, 1 to 12, default 3. */
      limit?: number;
    }, options?: CallOptions): Promise<Alternatives>;
    /**
     * The published reviews of a product, newest first, with their count and average.
     *
     * `GET /v1/products/{handle}/reviews`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    reviews(handle: string, query?: {
      /** true for reviews with photos only, false for those without. */
      has_photo?: boolean;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ReviewList>;
    /**
     * Mails the address once when the variant can be bought again. The answer is the same whether
     * the address had asked before or not.
     *
     * `POST /v1/products/{handle}/stock_alerts`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    stock_alert(handle: string, body: StockAlertInput, options?: CallOptions): Promise<StockAlert>;
  };
  collections: {
    /**
     * Every collection of this storefront with its number of products. `parent` makes the tree.
     *
     * `GET /v1/collections`. Any key of the store. Also reads the customer token.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100; left out, 100. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<CollectionList>;
    /**
     * One collection. Its products: `products.list?collection=<handle>`.
     *
     * `GET /v1/collections/{handle}`. Any key of the store. Also reads the customer token.
     * @param handle the collection's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(handle: string, options?: CallOptions): Promise<Collection>;
    /**
     * Every collection, by handle.
     *
     * `GET /v1/admin/collections`. Needs the secret key.
     */
    admin_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AdminCollectionList>;
    /**
     * One collection as stored.
     *
     * `GET /v1/admin/collections/{handle}`. Needs the secret key.
     * @param handle the collection's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(handle: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<AdminCollection>;
    /**
     * Creates or replaces a collection. Idempotent. Write its products and parent first.
     *
     * `PUT /v1/admin/collections/{handle}`. Needs the secret key.
     * @param handle the collection's handle.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(handle: string, body: CollectionInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<AdminCollection>;
    /**
     * Removes a collection that has no collection under it.
     *
     * `DELETE /v1/admin/collections/{handle}`. Needs the secret key.
     * @param handle the collection's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(handle: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  attributes: {
    /**
     * The attributes, by code.
     *
     * `GET /v1/admin/attributes`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AttributeList>;
    /**
     * One attribute.
     *
     * `GET /v1/admin/attributes/{code}`. Needs the secret key.
     * @param code the attribute's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(code: string, options?: CallOptions): Promise<Attribute>;
    /**
     * Creates or replaces an attribute. Idempotent.
     *
     * `PUT /v1/admin/attributes/{code}`. Needs the secret key.
     * @param code the attribute's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(code: string, body: AttributeInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Attribute>;
    /**
     * Removes an attribute. Values that products hold stay, unshown.
     *
     * `DELETE /v1/admin/attributes/{code}`. Needs the secret key.
     * @param code the attribute's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  bundles: {
    /**
     * The store's bundles, by key.
     *
     * `GET /v1/admin/bundles`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<BundleList>;
    /**
     * One bundle.
     *
     * `GET /v1/admin/bundles/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(key: string, options?: CallOptions): Promise<Bundle>;
    /**
     * Creates or replaces a bundle. Give `prices` (one bundle, per currency) or `percent_off_bp`
     * (off the sum of its parts' prices), one of the two. A part with several `skus` is a choice
     * the shopper makes. Idempotent.
     *
     * `PUT /v1/admin/bundles/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(key: string, body: BundleInput, options?: CallOptions): Promise<Bundle>;
    /**
     * Removes a bundle: it is archived, can no longer be bought and blocks a cart that holds it.
     *
     * `DELETE /v1/admin/bundles/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(key: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * A bundle as a shopper's page needs it, without the choices kept from this buyer. Add it to a cart with `carts.add_bundle`.
     *
     * `GET /v1/bundles/{key}`. Any key of the store. Also reads the customer token.
     * @param key the bundle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    shown(key: string, query?: {
      /** the market's code, which says where stock is counted; left out, the storefront's default. */
      market?: string;
    }, options?: CallOptions): Promise<ShownBundle>;
  };
  price: {
    /**
     * The store's price lists, by code, without their rows.
     *
     * `GET /v1/admin/price_lists`. Needs the secret key.
     */
    lists_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<PriceListSummaryList>;
    /**
     * How many products are still to be worked out after a big write.
     *
     * `GET /v1/admin/price_status`. Needs the secret key.
     */
    status_get(options?: CallOptions): Promise<PriceStatusNow>;
    /**
     * Products whose `from` price could not be worked out, by product ID. None of theirs is listed
     * until it works; each is tried again ten minutes after it failed, and at once when a price of
     * its changes. One whose working out never finished three times is left until it changes.
     *
     * `GET /v1/admin/price_problems`. Needs the secret key.
     */
    problems_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<PriceProblemList>;
    /**
     * Takes up every product in `price_problems` again, now: for when what stood in the way was
     * put right without changing the product or its prices. Answers how many are waiting.
     *
     * `POST /v1/admin/price_problems/retry`. Needs the secret key.
     */
    problems_retry(options?: CallOptions): Promise<PriceStatusNow>;
    /**
     * One price list with its companies and every row.
     *
     * `GET /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     */
    lists_get(code: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<PriceListDetail>;
    /**
     * Creates or replaces a price list: the companies and rows in the body are all it has after.
     * Idempotent; the same body twice changes nothing.
     * A row naming an unknown SKU or configurator, an unknown company or customer group, or two rows for one SKU, currency and
     * quantity, is refused with its path.
     *
     * `PUT /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    lists_put(code: string, body: PriceListInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<PriceListDetail>;
    /**
     * Removes a price list and its rows.
     *
     * `DELETE /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     */
    lists_delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * What each variant was shown at, in each market and currency, and when: the newest first.
     *
     * `GET /v1/admin/price_history`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    history_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** A variant's ID. */
      variant?: string;
      /** A market's ID. */
      market?: string;
      /** Such as `GBP`. */
      currency?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PriceSeenList>;
  };
  quantity: {
    /**
     * The store's quantity rules.
     *
     * `GET /v1/admin/quantity_rules`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    rules_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** The rules of the variant of this SKU. */
      sku?: string;
      /** The rules of the product of this handle. */
      product?: string;
      /** The rules on this price list. */
      price_list?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<QuantityRuleList>;
    /**
     * One quantity rule.
     *
     * `GET /v1/admin/quantity_rules/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    rules_get(key: string, options?: CallOptions): Promise<QuantityRule>;
    /**
     * Creates or replaces a quantity rule, for one variant (`sku`) or a whole product (`product`,
     * whose variants are then counted together). Allowed numbers are the multiples of `step` from
     * `min` to `max`. A basket that breaks it cannot be checked out. Idempotent.
     *
     * `PUT /v1/admin/quantity_rules/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    rules_put(key: string, body: QuantityRuleInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<QuantityRule>;
    /**
     * Removes a quantity rule.
     *
     * `DELETE /v1/admin/quantity_rules/{key}`. Needs the secret key.
     * @param key your own name for it.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    rules_delete(key: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  me: {
    /**
     * The signed-in customer's saved prescriptions, newest first, without their values, and the
     * shop's rule in words. Put one on a basket line with `carts.update_line` or `carts.add_lines`
     * and `prescription_id`.
     *
     * `GET /v1/me/prescriptions`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    prescriptions(options?: CallOptions): Promise<SavedPrescriptions>;
    /**
     * Saves one: typed `values`, or what was entered on a line of the person's own basket or order
     * (`line_id` with `cart_id` or `order_id`), typed or the photo sent for it.
     *
     * `POST /v1/me/prescriptions`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    save_prescription(body: PrescriptionEntry, options?: CallOptions): Promise<SavedPrescription>;
    /**
     * One of them with its values.
     *
     * `GET /v1/me/prescriptions/{id}`. Any key of the store. Needs the customer token.
     * @param id the prescription ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    prescription(id: string, options?: CallOptions): Promise<PrescriptionWithValues>;
    /**
     * Changes its name, test date or expiry date. Empty text clears a date.
     *
     * `PATCH /v1/me/prescriptions/{id}`. Any key of the store. Needs the customer token.
     * @param id the prescription ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    change_prescription(id: string, body: PrescriptionChange, options?: CallOptions): Promise<SavedPrescription>;
    /**
     * Deletes it. Lines it was put on keep what they hold.
     *
     * `DELETE /v1/me/prescriptions/{id}`. Any key of the store. Needs the customer token.
     * @param id the prescription ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    remove_prescription(id: string, options?: CallOptions): Promise<void>;
    /**
     * Downloads the file of one of them.
     *
     * `GET /v1/me/prescriptions/{id}/file`. Any key of the store. Needs the customer token.
     * @param id the prescription ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    prescription_file(id: string, options?: CallOptions): Promise<Response>;
    /**
     * Downloads one of the signed-in customer's own files, from their cart, order or quote.
     * Two at a time for one customer and from one address, 16 MB together: only one file over 8 MB.
     *
     * `GET /v1/me/files/{id}`. Any key of the store. Needs the customer token.
     * @param id the file's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    file(id: string, options?: CallOptions): Promise<Response>;
    /**
     * One of the signed-in person's companies, with its members and invites when they administer
     * it, and the invites that wait for them.
     *
     * `GET /v1/me/company`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    company(query?: {
      company_id?: string;
    }, options?: CallOptions): Promise<MyCompany>;
    /**
     * Chooses who the session acts for: one of the person's approved companies, or themselves.
     * The open cart in hand (`cart_id`, with its `Cart-Token`) moves to the chosen company when it is
     * this person's or nobody's and acts for no company yet. A company's cart never moves.
     * Without `cart_id`, on a `trade` or `both` storefront, the person's own open cart here moves to
     * the chosen company: the newest with goods, unless the company's cart is newer. The reply's
     * `cart` is the one to go on with. Choosing yourself moves nothing.
     *
     * `POST /v1/me/company/select`. Any key of the store. Needs the customer token. Also reads the cart token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    select_company(body: CompanySelection, options?: CallOptions): Promise<CompanySelected>;
    /**
     * Invites an email address into the company acted for. Nobody joins without accepting, and
     * only a signed-in customer with that address can. The invite lasts 14 days.
     *
     * `POST /v1/me/company/members`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    add_member(body: InviteRequest, options?: CallOptions): Promise<CompanyInvite>;
    /**
     * Sets a member's role and order limit; both are replaced.
     *
     * `PUT /v1/me/company/members/{customer_id}`. Any key of the store. Needs the customer token.
     * @param customer_id the member's customer ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    set_member(customer_id: string, body: MemberChange, options?: CallOptions): Promise<CompanyMember>;
    /**
     * Takes a member out of the company. Only admins remove others; anyone may remove themself.
     * The last admin of a company with other members cannot go. The member loses its prices,
     * carts and terms on their next call.
     *
     * `DELETE /v1/me/company/members/{customer_id}`. Any key of the store. Needs the customer token.
     * @param customer_id the member's customer ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     */
    remove_member(customer_id: string, query?: {
      company_id?: string;
    }, options?: CallOptions): Promise<void>;
    /**
     * Joins the company an invite is for.
     *
     * `POST /v1/me/invites/{id}/accept`. Any key of the store. Needs the customer token.
     * @param id the invite. A session that acted for nobody now acts for this company, and on a `trade` or `both` storefront the person's own open cart here moves to it, as `me.select_company` moves it: read the cart again. A buyer or admin acting for a company may not check out a person's own cart (blocker `cart_not_for_company`); a viewer may, as it stays theirs.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    accept_invite(id: string, options?: CallOptions): Promise<Company>;
    /**
     * Turns an invite down.
     *
     * `POST /v1/me/invites/{id}/decline`. Any key of the store. Needs the customer token.
     * @param id the invite.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    decline_invite(id: string, options?: CallOptions): Promise<void>;
    /**
     * Withdraws an invite of the company acted for.
     *
     * `DELETE /v1/me/invites/{id}`. Any key of the store. Needs the customer token.
     * @param id the invite.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    revoke_invite(id: string, options?: CallOptions): Promise<void>;
    /**
     * The branches of the company acted for that the signed-in person may buy for.
     *
     * `GET /v1/me/company/locations`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    company_locations(options?: CallOptions): Promise<Location[]>;
    /**
     * The signed-in customer's store credit: balances and history, newest first.
     *
     * `GET /v1/me/credit`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    credit(query?: {
      /** a market of this storefront, its default without it. The amounts are written in the request's language (`?locale=`, `Accept-Language`). */
      market?: string;
      /** entries per page, 1 to 100, default 20. */
      limit?: number;
      /** `entries.page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<MyStoreCredit>;
    /**
     * Adds a photo to the signed-in customer's own review: up to three, while it is pending, so
     * that staff see every photo before anyone else does. The body is the file: JPEG, PNG or
     * WebP, up to 15 MB, typed by its content. It is kept at most 1920 pixels wide, without the
     * place and camera a file may carry. The same photo twice is one.
     *
     * `POST /v1/me/reviews/{id}/photos`. Any key of the store. Needs the customer token.
     * @param id the review's ID, as `reviews.create` gave it.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    add_review_photo(id: string, body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, options?: CallOptions): Promise<Review>;
    /**
     * One photo of the signed-in customer's own review, whether or not it is published.
     *
     * `GET /v1/me/reviews/{id}/photos/{photo}`. Any key of the store. Needs the customer token.
     * @param id the review's ID.
     * @param photo the photo's ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    review_photo(id: string, photo: string, options?: CallOptions): Promise<Response>;
    /**
     * The signed-in person, their companies and the invites waiting for them.
     *
     * `GET /v1/me`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    get(options?: CallOptions): Promise<Me>;
    /**
     * Changes name, phone, consent or profile answers.
     *
     * `PATCH /v1/me`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update(body: ProfileChange, options?: CallOptions): Promise<Me>;
    /**
     * Erases the account. Orders keep what tax law needs; invoices and credit notes stay as issued.
     *
     * `DELETE /v1/me`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `open_orders` (409 Orders still open). Wait until every order is completed or cancelled.
     * Refuses: `credit_left` (409 Credit left). Spend the credit, or send forfeit_credit.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `session_ended` (401 Session ended). Forget the Customer-Token and repeat the call as a guest, or sign in again.
     */
    delete(query?: {
      /** give up any store credit left. */
      forfeit_credit?: boolean;
    }, options?: CallOptions): Promise<Erased>;
    /**
     * Everything the shop holds about the signed-in person.
     *
     * Five an hour for one person.
     *
     * `GET /v1/me/export`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    export(options?: CallOptions): Promise<PersonalData>;
    /**
     * The saved addresses, the default ones first. A session that acts for a company gets that
     * company's addresses before its own, each with `company_id`; those are changed by the shop.
     *
     * `GET /v1/me/addresses`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    addresses(options?: CallOptions): Promise<SavedAddress[]>;
    /**
     * Saves an address.
     *
     * `POST /v1/me/addresses`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    add_address(body: AddressBookEntry, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Replaces a saved address.
     *
     * `PUT /v1/me/addresses/{id}`. Any key of the store. Needs the customer token.
     * @param id the address ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    set_address(id: string, body: AddressBookEntry, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Removes a saved address.
     *
     * `DELETE /v1/me/addresses/{id}`. Any key of the store. Needs the customer token.
     * @param id the address ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    remove_address(id: string, options?: CallOptions): Promise<void>;
    /**
     * The person's open carts on this storefront.
     *
     * `GET /v1/me/carts`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    carts(options?: CallOptions): Promise<MyCart[]>;
    /**
     * Mails a code to a new address. Needs a session begun in the last 15 minutes.
     *
     * `POST /v1/me/email`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `sign_in_again` (401 Sign in again). Sign in again, then repeat the call.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    change_email(body: EmailChange, options?: CallOptions): Promise<CodeSent>;
    /**
     * Takes the new address with its code. Other sessions end.
     *
     * `POST /v1/me/email/confirm`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `sign_in_again` (401 Sign in again). Sign in again, then repeat the call.
     * Refuses: `code_refused` (422 Code refused). Ask for a new code.
     * Refuses: `email_in_use` (409 Email in use). Use another address.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    confirm_email(body: EmailConfirm, options?: CallOptions): Promise<Me>;
    /**
     * Requests for approval, newest first: an admin's company's, anyone else's own.
     *
     * `GET /v1/me/approvals`. Any key of the store. Needs the customer token.
     */
    approvals(query?: {
      /** `requested`, `placed`, `declined` or `withdrawn`. */
      status?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ApprovalSummaryList>;
    /**
     * The signed-in person's own lists, and those shared in the company acted for.
     *
     * `GET /v1/me/order_lists`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    order_lists(options?: CallOptions): Promise<SavedListSummary[]>;
    /**
     * Makes a list. `shared` puts it in the company acted for, for a buyer or admin of it.
     *
     * `POST /v1/me/order_lists`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    order_lists_create(body: SavedListInput, options?: CallOptions): Promise<SavedList>;
    /**
     * One list with its lines.
     *
     * `GET /v1/me/order_lists/{id}`. Any key of the store. Needs the customer token.
     * @param id the list.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    order_lists_get(id: string, options?: CallOptions): Promise<SavedList>;
    /**
     * Replaces a list's name and lines. Only the person who made a list may change `shared`.
     *
     * `PUT /v1/me/order_lists/{id}`. Any key of the store. Needs the customer token.
     * @param id the list.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    order_lists_put(id: string, body: SavedListInput, options?: CallOptions): Promise<SavedList>;
    /**
     * Removes a list.
     *
     * `DELETE /v1/me/order_lists/{id}`. Any key of the store. Needs the customer token.
     * @param id the list.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    order_lists_delete(id: string, options?: CallOptions): Promise<void>;
    /**
     * Puts a list into a basket: the one named, with its `Cart-Token`, or a new one. A line that
     * cannot be bought is named in `unavailable` and the others go in.
     *
     * `POST /v1/me/order_lists/{id}/cart`. Any key of the store. Needs the customer token.
     * @param id the list.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    order_lists_cart(id: string, body: SavedListCartInput, options?: CallOptions): Promise<SavedListCart>;
    /**
     * Makes a list from an order of the signed-in person or of the company acted for.
     *
     * `POST /v1/me/orders/{id}/order_list`. Any key of the store. Needs the customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    order_lists_from_order(id: string, body: SavedListFromOrderInput, options?: CallOptions): Promise<SavedListFromOrder>;
    /**
     * The signed-in shopper's own orders, and those they placed for the company they act for,
     * newest first.
     *
     * `GET /v1/me/orders`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    orders(query?: {
      /** the order's number, or part of its PO number, of a line's reference or of a product title. */
      q?: string;
      /** only orders of this status. */
      status?: string;
      /** placed or begun on or after this day (`2026-03-01`, the shop's time zone). */
      from?: string;
      /** on or before this day. */
      to?: string;
      /** true for orders imported from the shop's earlier system instead, not for finished ones; `status` is not used. */
      past?: boolean;
      /** true for every order of the company the caller acts for, with `placed_by`; only its admin may ask; not with `past`. */
      company?: boolean;
      /** 1 to 100, 20 by default. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<OrderList>;
    /**
     * The signed-in shopper's quotes, and those of the company they act for, newest first.
     *
     * `GET /v1/me/quotes`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    quotes(query?: {
      /** `requested`, `offered`, `accepted`, `declined` or `expired`. */
      status?: string;
      /** 1 to 100, 20 when left out. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<QuoteSummaryList>;
  };
  prescription: {
    /**
     * How old an eye test may be in this shop, for a lens form.
     *
     * `GET /v1/prescription_rule`. Any key of the store. Also reads the customer token.
     */
    rule(options?: CallOptions): Promise<PrescriptionRule>;
    /**
     * The shop's rule on the age of an eye test.
     *
     * `GET /v1/admin/prescription_rules`. Needs the secret key.
     */
    rules_get(options?: CallOptions): Promise<PrescriptionRule>;
    /**
     * Sets it. Without `max_age_months` there is no rule. With `refuse` an older, undated or
     * expired saved prescription cannot be put on a line; without it the words are shown only.
     *
     * `PUT /v1/admin/prescription_rules`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    rules_set(body: PrescriptionRuleSet, options?: CallOptions): Promise<PrescriptionRule>;
  };
  customers: {
    /**
     * A customer's saved prescriptions, without values. Needs `private`; recorded.
     *
     * `GET /v1/admin/customers/{id}/prescriptions`. Needs the secret key.
     * @param id the customer ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    prescriptions(id: string, options?: CallOptions): Promise<SavedPrescriptions>;
    /**
     * Saves typed values for a customer, as staff. Needs `private`; recorded.
     *
     * `POST /v1/admin/customers/{id}/prescriptions`. Needs the secret key.
     * @param id the customer ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    save_prescription(id: string, body: PrescriptionEntry, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SavedPrescription>;
    /**
     * A customer's store credit: balances and history, newest first.
     *
     * `GET /v1/admin/customers/{id}/credit`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    credit(id: string, query?: {
      /** entries per page, 1 to 100, default 20. */
      limit?: number;
      /** `entries.page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StoreCreditHistory>;
    /**
     * Gives a customer store credit, or takes it away with a negative amount. Needs an
     * `Idempotency-Key`: a repeat answers with the entry already made. Removing more than the
     * balance, or any change for a deleted customer, is a `conflict`.
     *
     * `POST /v1/admin/customers/{id}/credit`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `idempotency_mismatch` (409 Idempotency key reused). Use a new Idempotency-Key for a different request.
     */
    change_credit(id: string, body: StoreCreditInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<StoreCreditChanged>;
    /**
     * The store's customers, newest first.
     *
     * `GET /v1/admin/customers`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only the customer with this address. */
      email?: string;
      /** Customers whose address, last name or phone number starts with this. */
      q?: string;
      /** The same as `q`. */
      search?: string;
      /** Only these. One or several of `active`, `disabled`, `deleted`, comma separated. */
      status?: string;
      /** Members of the company of this ID. */
      company?: string;
      /** Whether they agreed to marketing. */
      marketing_consent?: boolean;
      /** Only records with this tag. */
      tag?: string;
      /** `name:value`: records whose own field has this value. */
      field?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`, `email`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<CustomerList>;
    /**
     * Makes a customer. No mail is sent.
     *
     * `POST /v1/admin/customers`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    create(body: CustomerNew, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CustomerRecord>;
    /**
     * One customer, with their addresses, companies and past orders.
     *
     * `GET /v1/admin/customers/{id}`. Needs the secret key.
     * @param id the customer's ID or email address.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<CustomerRecord>;
    /**
     * Makes the customer with this address, or adds to the one there is: for moving in from
     * another system. No mail is sent, and nothing the customer has is removed.
     *
     * `PUT /v1/admin/customers/{id}`. Needs the secret key.
     * @param id the customer's email address.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(id: string, body: CustomerPut, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CustomerRecord>;
    /**
     * Changes a customer: name, phone, language, address, marketing consent with where and when
     * it was given, or switches them off or on. Off ends every session. What is left out stays.
     *
     * `PATCH /v1/admin/customers/{id}`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    update(id: string, body: CustomerChange, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Customer>;
    /**
     * The customer's saved addresses.
     *
     * `GET /v1/admin/customers/{id}/addresses`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    addresses(id: string, options?: CallOptions): Promise<SavedAddress[]>;
    /**
     * Saves an address for the customer.
     *
     * `POST /v1/admin/customers/{id}/addresses`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    add_address(id: string, body: AddressBookEntry, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SavedAddress>;
    /**
     * One saved address.
     *
     * `GET /v1/admin/customers/{id}/addresses/{address}`. Needs the secret key.
     * @param id the customer's ID.
     * @param address the address's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get_address(id: string, address: string, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Replaces a saved address.
     *
     * `PUT /v1/admin/customers/{id}/addresses/{address}`. Needs the secret key.
     * @param id the customer's ID.
     * @param address the address's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put_address(id: string, address: string, body: AddressBookEntry, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Removes a saved address.
     *
     * `DELETE /v1/admin/customers/{id}/addresses/{address}`. Needs the secret key.
     * @param id the customer's ID.
     * @param address the address's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    remove_address(id: string, address: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Signs the customer out everywhere.
     *
     * `DELETE /v1/admin/customers/{id}/sessions`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    end_sessions(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SessionsEnded>;
    /**
     * Merges `from_id` into this customer: orders, quotes, carts, addresses, companies, reviews,
     * store credit and past orders move, and the old ID answers with this record. A dry run
     * unless `dry_run` is false.
     *
     * `POST /v1/admin/customers/{id}/merge`. Needs the secret key.
     * @param id the ID of the customer who stays.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    merge(id: string, body: CustomerMerge, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CustomerMerged>;
    /**
     * Everything held about a customer, for a request made by letter. Needs the `private` scope
     * and is written to the access log.
     *
     * `GET /v1/admin/customers/{id}/export`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    export(id: string, options?: CallOptions): Promise<PersonalData>;
    /**
     * Erases a customer, keeping what tax law needs of their orders.
     *
     * `POST /v1/admin/customers/{id}/erase`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `open_orders` (409 Orders still open). Wait until every order is completed or cancelled.
     * Refuses: `credit_left` (409 Credit left). Spend the credit, or send forfeit_credit.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    erase(id: string, body: Erasure, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Erased>;
  };
  prescriptions: {
    /**
     * One saved prescription with its values. Needs `private`; the read is recorded first.
     *
     * `GET /v1/admin/prescriptions/{id}`. Needs the secret key.
     * @param id the prescription ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<PrescriptionWithValues>;
    /**
     * Deletes it. Needs `private`; recorded.
     *
     * `DELETE /v1/admin/prescriptions/{id}`. Needs the secret key.
     * @param id the prescription ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Downloads its file. Needs `private`; the read is recorded first.
     *
     * `GET /v1/admin/prescriptions/{id}/file`. Needs the secret key.
     * @param id the prescription ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    file(id: string, options?: CallOptions): Promise<Response>;
  };
  files: {
    /**
     * Uploads a file for a cart or an order; it is ready when the call returns.
     * The body is the file: JPEG, PNG, WebP, HEIC or PDF, up to 15 MB, typed by its content.
     * One address may have two uploads under way: send more photos two at a time, and on
     * `unavailable` wait and try again.
     * A secret key with `write` needs no `Cart-Token` or `Order-Token`: staff, and a system
     * acting for them, add a file a customer sent by email with `order_id`, then give its ID as
     * the answer with `orders.answer_need` or `orders.replace_answer`.
     * A site with its own file input lists types without `image/heic` and never `image/*`: an
     * iPhone then hands over a JPEG, which every browser can show.
     *
     * `POST /v1/files`. Any key of the store. Also reads the cart or order or customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    create(body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, query: {
      cart_id?: string;
      order_id?: string;
      /** what the file is for, usually the configurator step's ID. */
      purpose: string;
      /** its name; path and odd characters are dropped. */
      filename: string;
    }, options?: CallOptions): Promise<FileInfo>;
    /**
     * Takes a wrong upload back: its content and name are emptied at once. On a cart while it is
     * open; on an order only while its question is still open.
     *
     * `DELETE /v1/files/{id}`. Any key of the store. Also reads the cart or order or customer token.
     * @param id the file's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    delete(id: string, query?: {
      cart_id?: string;
      order_id?: string;
    }, options?: CallOptions): Promise<FileInfo>;
    /**
     * Downloads a file. Needs the `private` scope; the read is recorded first. Two at a time from
     * one address, 16 MB together: only one file over 8 MB.
     *
     * `GET /v1/admin/files/{id}`. Needs the secret key.
     * @param id the file's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    get(id: string, options?: CallOptions): Promise<Response>;
    /**
     * The files shoppers uploaded, newest first, without their content: download one with
     * `files.get`. Needs the `private` scope.
     *
     * `GET /v1/admin/files`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** An order's ID. */
      order?: string;
      /** A basket's ID. */
      cart?: string;
      /** What the file is for. */
      purpose?: string;
      /** Private files, or the others. */
      private?: boolean;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<FileRecordList>;
  };
  orders: {
    /**
     * An order's private answers and files. Needs the `private` scope; the read is recorded first.
     *
     * `GET /v1/admin/orders/{id}/private_answers`. Needs the secret key.
     * @param id the order's ID or number.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    private_answers(id: string, options?: CallOptions): Promise<OrderPrivateData>;
    /**
     * One order, for the holder of its `Order-Token`, its customer or a member of its company.
     *
     * `GET /v1/orders/{id}`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Order>;
    /**
     * Another attempt, or another way of paying, for an order that waits for money.
     *
     * `POST /v1/orders/{id}/pay`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     * Refuses: `price_changed` (409 Price changed). Show the new amount, then send again with it.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    pay(id: string, body: PayInput, options?: CallOptions): Promise<OrderReply>;
    /**
     * The shopper cancels an order, while its `can_cancel` is true. Refused with `invalid_state` once
     * work on it has begun or a parcel left, when some of the money was paid to the shop by hand,
     * when something was spent of a gift card it sold, and while staff decide about it: the shopper
     * asks the shop then. All the money taken goes back, also when `refund` is left out; `none` is
     * then refused with `invalid_input`. A company's viewer is refused with `forbidden`.
     *
     * `POST /v1/orders/{id}/cancel`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    cancel(id: string, body: CancelInput, options?: CallOptions): Promise<OrderReply>;
    /**
     * Answers what an order still asks, or names the parcel the shopper sent in.
     * A need with `missing: ["pd"]` takes the PD alone, as `{"<field>":{"pd":63}}`: what was stored
     * stays, and is not sent back.
     *
     * `POST /v1/orders/{id}/answers`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    answer(id: string, body: OrderAnswerInput, options?: CallOptions): Promise<Order>;
    /**
     * Asks to send goods back.
     *
     * `POST /v1/orders/{id}/returns`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    request_return(id: string, body: ReturnInput, options?: CallOptions): Promise<Order>;
    /**
     * Says that something sent arrived damaged, faulty, missing or wrong.
     *
     * `POST /v1/orders/{id}/claims`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    claim(id: string, body: ClaimInput, options?: CallOptions): Promise<Order>;
    /**
     * Everything entered for a line, private values included: for the holder of the order token,
     * the signed-in owner and members of its company who may order. The read is recorded.
     *
     * `GET /v1/orders/{id}/lines/{line_id}/answers`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * @param line_id the line.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    line_answers(id: string, line_id: string, options?: CallOptions): Promise<LineAnswers>;
    /**
     * Puts what can still be bought of an earlier order into a new cart; not while it awaits payment.
     *
     * `POST /v1/orders/{id}/reorder`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    reorder(id: string, options?: CallOptions): Promise<Reordered>;
    /**
     * Sends a parcel: the lines named, or everything still to send.
     *
     * `POST /v1/admin/orders/{id}/ship`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    ship(id: string, body: ShipInput, options?: CallOptions): Promise<Order>;
    /**
     * For an order to be collected: says the parcel waits at its place, and mails the buyer
     * where, when and with what to come. `orders.ship` makes the parcel first and sends no mail
     * for such an order; `orders.deliver` then means collected. Saying it again changes nothing.
     *
     * `POST /v1/admin/orders/{id}/shipments/{shipment_id}/ready`. Needs the secret key.
     * @param id the order.
     * @param shipment_id the parcel, `shipments[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    ready(id: string, shipment_id: string, options?: CallOptions): Promise<Order>;
    /**
     * Says a parcel has arrived, and tells the buyer. Saying it again changes nothing. For a
     * collected order it says collected, with no mail.
     *
     * `POST /v1/admin/orders/{id}/shipments/{shipment_id}/deliver`. Needs the secret key.
     * @param id the order.
     * @param shipment_id the parcel, `shipments[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    deliver(id: string, shipment_id: string, options?: CallOptions): Promise<Order>;
    /**
     * Corrects a parcel that is not said to have arrived: carrier, number, link, or what is in
     * it. No mail is sent; one still waiting to go says the new facts.
     *
     * `PATCH /v1/admin/orders/{id}/shipments/{shipment_id}`. Needs the secret key.
     * @param id the order.
     * @param shipment_id the parcel, `shipments[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    edit_shipment(id: string, shipment_id: string, body: ShipmentEdit, options?: CallOptions): Promise<Order>;
    /**
     * Cancels a parcel that is not said to have arrived: its goods are to be sent again and their
     * stock is held again. The buyer is told only if they were told of the parcel. Not possible
     * once an invoice names it. Saying it again changes nothing.
     *
     * `POST /v1/admin/orders/{id}/shipments/{shipment_id}/cancel`. Needs the secret key.
     * @param id the order.
     * @param shipment_id the parcel, `shipments[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    cancel_shipment(id: string, shipment_id: string, options?: CallOptions): Promise<Order>;
    /**
     * Records what a carrier, or an adapter in front of one, said about a parcel. Send
     * `external_id` to make a repeat harmless. `delivered` closes the parcel as
     * `orders.deliver` does.
     *
     * `POST /v1/admin/orders/{id}/shipments/{shipment_id}/events`. Needs the secret key.
     * @param id the order.
     * @param shipment_id the parcel, `shipments[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    track_shipment(id: string, shipment_id: string, body: TrackingInput, options?: CallOptions): Promise<Order>;
    /**
     * Moves the service job of a line on: `received`, `in_work`, `ready`, `returned`.
     *
     * `POST /v1/admin/orders/{id}/intake`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    intake(id: string, body: IntakeInput, options?: CallOptions): Promise<Order>;
    /**
     * Staff type in what an order asked for, as read from a photo or heard by phone, or add the
     * file a customer sent by email. A secret key with `write` does it alone: first
     * `files.upload` with `order_id` (the file is the body), then this with `need` set to the file
     * step (`needs[].or_input.id`) and `{"line_id":"oln_01","answer":"file_01..."}`; or with
     * `need` set to the form step and the values. To change an answer already there, use
     * `orders.replace_answer`.
     *
     * `POST /v1/admin/orders/{id}/needs/{need}/answer`. Needs the secret key.
     * @param id the order.
     * @param need the step asked, `needs[].field`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    answer_need(id: string, need: string, body: NeedAnswerInput, options?: CallOptions): Promise<Order>;
    /**
     * Puts another answer where one is already there, given at checkout or since, or where staff
     * waived the question: a prescription that came again by email, say. Allowed while nothing of
     * the line has been sent, also after making began: staff decide. The new answer goes into the
     * step `field`, however the old one came: `rx` takes the values, `rx_photo` the ID of a file
     * sent before with `files.upload` (`order_id`). The other way's answer no longer counts; its
     * file stays with the order until its time is up. The same answer again changes nothing.
     * Nothing is mailed. Needs the `write` scope and no order token, so an order system outside
     * the shop can do it.
     *
     * `POST /v1/admin/orders/{id}/answers/{field}/replace`. Needs the secret key.
     * @param id the order.
     * @param field the step the new answer goes into, such as `rx` or `rx_photo`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    replace_answer(id: string, field: string, body: ReplaceAnswerInput, options?: CallOptions): Promise<Order>;
    /**
     * Stops asking for something.
     *
     * `POST /v1/admin/orders/{id}/needs/{need}/waive`. Needs the secret key.
     * @param id the order.
     * @param need the step asked, `needs[].field`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    waive_need(id: string, need: string, body: NeedWaiveInput, options?: CallOptions): Promise<Order>;
    /**
     * Records a claim a shopper made by phone or mail. The reply is the order, with `claim_id`,
     * the new claim. Next: answer it with `claims.answer`
     * (`POST /v1/admin/claims/{claim_id}/answer`).
     *
     * `POST /v1/admin/orders/{id}/claims`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    open_claim(id: string, body: ClaimInput, options?: CallOptions): Promise<ClaimOpened>;
    /**
     * Orders, newest first. `sort=dispatch_by` has only those with a day to leave, soonest first.
     *
     * `GET /v1/admin/orders`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** 1 to 100, 20 by default. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `pending_payment`, `awaiting_confirmation`, `confirmed`, `completed`, `cancelled`, comma separated. */
      status?: string;
      /** Only these. One or several of `unpaid`, `paid`, `on_account`, `part_refunded`, `refunded`, comma separated. */
      payment_status?: string;
      /** Only these. One or several of `unfulfilled`, `in_progress`, `part_shipped`, `shipped`, `delivered`, `returned`, comma separated. */
      fulfilment_status?: string;
      /** Orders held back. One or several of `stock_short`, `amount_mismatch`, `late_payment`, `any`, comma separated. */
      hold?: string;
      /** Only this shopper's. */
      email?: string;
      /** A customer's ID or email address. */
      customer?: string;
      /** A company's ID. */
      company?: string;
      /** A company branch's ID. */
      company_location?: string;
      /** The order of this number. */
      number?: number;
      /** An order number, or the start of an email address or last name. */
      q?: string;
      /** Total of at least this, in minor units of the order's own currency. */
      total_min?: number;
      /** Total of at most this, in minor units. */
      total_max?: number;
      /** True for orders holding stock that is counted below what is reserved. */
      short?: boolean;
      /** Orders on account past their due date. */
      overdue?: boolean;
      /** Only orders to leave on or before this day. */
      dispatch_by_to?: string;
      /** Only records with this tag. */
      tag?: string;
      /** `name:value`: records whose own field has this value. */
      field?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`, `dispatch_by`, `total_desc`, `total_asc`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<StaffOrderRowList>;
    /**
     * One order with its money.
     *
     * `GET /v1/admin/orders/{id}`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(id: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Prices an order awaiting confirmation and charges it.
     *
     * `POST /v1/admin/orders/{id}/confirm`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `credit_limit` (409 Over the credit limit). Pay now instead, or pay what the company owes first.
     * Refuses: `order_limit` (409 Over your order limit). Pay now instead, or ask a company admin.
     */
    confirm(id: string, body: ConfirmInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Cancels an order with nothing shipped; closes a live payment first.
     *
     * `POST /v1/admin/orders/{id}/cancel`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     */
    admin_cancel(id: string, body: StaffCancelInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Changes an order before it is sent: address, delivery option, lines and quantities. Units
     * taken off are priced as sold; more units and new products are new lines at today's price.
     * With `dry_run` it answers with the difference and changes nothing. More to pay shows on the
     * order as `payment_due`; money to give back as `refund_due`, paid with `orders.refund`.
     *
     * `POST /v1/admin/orders/{id}/change`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    change(id: string, body: ChangeInput, options?: CallOptions): Promise<OrderChange>;
    /**
     * Gives money back, pays for a received return, or takes unshipped units off.
     *
     * `POST /v1/admin/orders/{id}/refund`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    refund(id: string, body: RefundInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Records money received outside the shop's providers.
     *
     * `POST /v1/admin/orders/{id}/mark_paid`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     */
    mark_paid(id: string, body: MarkPaidInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Stops shipping: stock is short.
     *
     * `POST /v1/admin/orders/{id}/hold`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    hold(id: string, body: HoldInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Ends a hold; for a payment hold, keeps the money.
     *
     * `POST /v1/admin/orders/{id}/release_hold`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    release_hold(id: string, body: ReleaseInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Takes held money, whole or in part, until the held sum is used.
     *
     * `POST /v1/orders/{id}/capture`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    capture(id: string, body: CaptureInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Gives back to the shopper what is still held.
     *
     * `POST /v1/orders/{id}/release`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    release(id: string, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Adds a staff note.
     *
     * `POST /v1/admin/orders/{id}/note`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    note(id: string, body: NoteInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Rewrites a staff note.
     *
     * `PATCH /v1/admin/orders/{id}/notes/{note_id}`. Needs the secret key.
     * @param id the order.
     * @param note_id the note, `notes[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    edit_note(id: string, note_id: string, body: NoteInput, options?: CallOptions): Promise<StaffOrder>;
    /**
     * Removes a staff note. That it was done, and by whom, stays in the audit.
     *
     * `DELETE /v1/admin/orders/{id}/notes/{note_id}`. Needs the secret key.
     * @param id the order.
     * @param note_id the note, `notes[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete_note(id: string, note_id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<StaffOrder>;
    /**
     * On terms: keeps what a failed refund left as the company's credit.
     *
     * `POST /v1/admin/orders/{id}/needs/refund_due/waive`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    waive_refund(id: string, options?: CallOptions): Promise<StaffOrder>;
    /**
     * How far the work on an order is, in the shop's words for shoppers: only stages that have
     * words. For the holder of the order, as `orders.get`.
     *
     * `GET /v1/orders/{id}/progress`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    progress(id: string, options?: CallOptions): Promise<Progress>;
  };
  companies: {
    /**
     * Applies for a company account. The person applying becomes its admin. The shop looks at it
     * before it gives any price or term. A rejected company applied for again keeps its ID.
     *
     * `POST /v1/companies`. Any key of the store. Also reads the customer token.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    apply(body: CompanyApplication, options?: CallOptions): Promise<Company>;
    /**
     * Every company of the store, newest first.
     *
     * `GET /v1/admin/companies`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `applied`, `approved`, `suspended`, `rejected`, comma separated. */
      status?: string;
      /** Companies whose name has this in it. */
      q?: string;
      /** What HMRC or VIES said about the company's own tax ID; companies without one are left out. One or several of `valid`, `invalid`, `unknown`, comma separated. */
      tax_id_result?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<CompanyRecordList>;
    /**
     * Makes a company with no members yet; invite its first admin next.
     *
     * `POST /v1/admin/companies`. Needs the secret key.
     */
    create(body: CompanyNew, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * One company with its members, invites, addresses, needs and what it owes on account.
     *
     * `GET /v1/admin/companies/{id}`. Needs the secret key.
     * @param id the company.
     */
    get(id: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Changes a company's name, VAT number, company number or website; only what is sent changes,
     * and an empty number or website is removed. Placed orders, invoices and quotes keep what they
     * said, and the company keeps its prices and terms.
     *
     * `PATCH /v1/admin/companies/{id}`. Needs the secret key.
     * @param id the company.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update(id: string, body: CompanyChange, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Invites an email address into any company. An open invite to the same address is replaced.
     *
     * `POST /v1/admin/companies/{id}/invites`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    invite(id: string, body: InviteRequest, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyInvite>;
    /**
     * Sets a member's role and order limit; both are replaced. This is how a company whose only
     * admin has gone gets a new one.
     *
     * `PUT /v1/admin/companies/{id}/members/{customer_id}`. Needs the secret key.
     * @param id the company.
     * @param customer_id the member's customer ID.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    set_member(id: string, customer_id: string, body: MemberChange, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyMember>;
    /**
     * Takes a member out of a company, its last admin too: the company then needs one
     * (`no_admin`). The member's sessions stop acting for it; its carts, quotes and orders stay
     * with it.
     *
     * `DELETE /v1/admin/companies/{id}/members/{customer_id}`. Needs the secret key.
     * @param id the company.
     * @param customer_id the member's customer ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    remove_member(id: string, customer_id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Approves a company; its admins are mailed. Its members get its prices from their next call.
     *
     * `POST /v1/admin/companies/{id}/approve`. Needs the secret key.
     * @param id the company.
     */
    approve(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Turns an application down.
     *
     * `POST /v1/admin/companies/{id}/reject`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    reject(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Suspends an approved company: from the next call no member sees its prices, opens its carts
     * or orders on its terms.
     *
     * `POST /v1/admin/companies/{id}/suspend`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    suspend(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Replaces the company's terms. The currency stays while the company owes anything on account
     * or a member or open invite has an order limit. Idempotent.
     *
     * `PUT /v1/admin/companies/{id}/terms`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    terms(id: string, body: CompanyTermsInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * The company's addresses, the default ones first.
     *
     * `GET /v1/admin/companies/{id}/addresses`. Needs the secret key.
     * @param id the company.
     */
    addresses(id: string, options?: CallOptions): Promise<SavedAddress[]>;
    /**
     * Adds an address to a company. Its members see it. At most 50.
     *
     * `POST /v1/admin/companies/{id}/addresses`. Needs the secret key.
     * @param id the company.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    add_address(id: string, body: AddressBookEntry, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Replaces a company's address.
     *
     * `PUT /v1/admin/companies/{id}/addresses/{address_id}`. Needs the secret key.
     * @param id the company.
     * @param address_id the address ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    set_address(id: string, address_id: string, body: AddressBookEntry, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SavedAddress>;
    /**
     * Removes a company's address. A default it held passes to another of its addresses.
     *
     * `DELETE /v1/admin/companies/{id}/addresses/{address_id}`. Needs the secret key.
     * @param id the company.
     * @param address_id the address ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    remove_address(id: string, address_id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Takes back an invite that has not been accepted; taking it back again changes nothing.
     *
     * `DELETE /v1/admin/companies/{id}/invites/{invite_id}`. Needs the secret key.
     * @param id the company.
     * @param invite_id the invite ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    revoke_invite(id: string, invite_id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * A company's branches.
     *
     * `GET /v1/admin/companies/{id}/locations`. Needs the secret key.
     * @param id the company.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    locations_list(id: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Branches whose name holds this. */
      q?: string;
      /** Only these. One or several of `active`, `archived`, comma separated. */
      status?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<LocationList>;
    /**
     * Adds a branch to a company. At most 200.
     *
     * `POST /v1/admin/companies/{id}/locations`. Needs the secret key.
     * @param id the company.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    locations_create(id: string, body: LocationInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Location>;
    /**
     * One branch.
     *
     * `GET /v1/admin/companies/{id}/locations/{location_id}`. Needs the secret key.
     * @param id the company.
     * @param location_id the branch.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    locations_get(id: string, location_id: string, options?: CallOptions): Promise<Location>;
    /**
     * Replaces a branch, its buyers included.
     *
     * `PUT /v1/admin/companies/{id}/locations/{location_id}`. Needs the secret key.
     * @param id the company.
     * @param location_id the branch.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    locations_put(id: string, location_id: string, body: LocationInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Location>;
    /**
     * Archives a branch: orders keep it, nothing new is bought for it, and its buyers are untied.
     *
     * `DELETE /v1/admin/companies/{id}/locations/{location_id}`. Needs the secret key.
     * @param id the company.
     * @param location_id the branch.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    locations_archive(id: string, location_id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Asks HMRC or VIES again about the company's tax ID, or a branch's own. The answer comes in
     * the background: read the company, or wait for the event `company.tax_id_checked`. Until
     * then the last answer stands. A check never blocks an order and never changes tax.
     *
     * `POST /v1/admin/companies/{id}/tax_id/check`. Needs the secret key.
     * @param id the company.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    check_tax_id(id: string, query?: {
      location_id?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<TaxIdCheck>;
    /**
     * The lists shared in a company.
     *
     * `GET /v1/admin/companies/{id}/order_lists`. Needs the secret key.
     * @param id the company.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    order_lists_list(id: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Lists whose name holds this. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<SavedListSummaryList>;
    /**
     * One list shared in a company.
     *
     * `GET /v1/admin/companies/{id}/order_lists/{list_id}`. Needs the secret key.
     * @param id the company.
     * @param list_id the list.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    order_lists_get(id: string, list_id: string, options?: CallOptions): Promise<SavedList>;
  };
  customer: {
    /**
     *
     *
     * `GET /v1/admin/customer_groups`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    groups_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. Customer groups, by code. */
      cursor?: string;
    }, options?: CallOptions): Promise<CustomerGroupList>;
    /**
     * One customer group.
     *
     * `GET /v1/admin/customer_groups/{code}`. Needs the secret key.
     * @param code its code.
     */
    groups_get(code: string, options?: CallOptions): Promise<CustomerGroup>;
    /**
     * Creates or replaces one customer group: what the body holds is all it has after. Idempotent.
     * `tag` fills it by itself: everyone with the tag is in it, as `by_tag` of the reply shows.
     *
     * `PUT /v1/admin/customer_groups/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    groups_put(code: string, body: CustomerGroupInput, options?: CallOptions): Promise<CustomerGroup>;
    /**
     * Removes one customer group. One a discount is for is kept: `conflict` names the discount.
     *
     * `DELETE /v1/admin/customer_groups/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    groups_delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  own: {
    /**
     *
     *
     * `GET /v1/admin/own_ranges`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    ranges_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. Own ranges, by code. */
      cursor?: string;
    }, options?: CallOptions): Promise<OwnRangeList>;
    /**
     * One own range.
     *
     * `GET /v1/admin/own_ranges/{code}`. Needs the secret key.
     * @param code its code.
     */
    ranges_get(code: string, options?: CallOptions): Promise<OwnRange>;
    /**
     * Creates or replaces one own range: what the body holds is all it has after. Idempotent.
     *
     * `PUT /v1/admin/own_ranges/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    ranges_put(code: string, body: OwnRangeInput, options?: CallOptions): Promise<OwnRange>;
    /**
     * Removes one own range.
     *
     * `DELETE /v1/admin/own_ranges/{code}`. Needs the secret key.
     * @param code its code.
     */
    ranges_delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  locations: {
    /**
     * The store's locations, by code. Reserving takes from them by `position`, not by code.
     *
     * `GET /v1/admin/locations`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StockLocationList>;
    /**
     * One location.
     *
     * `GET /v1/admin/locations/{code}`. Needs the secret key.
     * @param code the location's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(code: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<StockLocation>;
    /**
     * Creates or replaces a location. Idempotent. An order reserves from the `active` locations
     * that serve its delivery country (`countries`), lowest `position` first, then from the
     * others that have `also_elsewhere`; what a shop page calls in stock follows the same rule
     * for the market's country. A `disabled` one is not reserved from and nothing there is available;
     * what it already holds for orders still ships and releases.
     *
     * `PUT /v1/admin/locations/{code}`. Needs the secret key.
     * @param code the location's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(code: string, body: StockLocationInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<StockLocation>;
    /**
     * Removes a location with no stock and no movements; disable any other. The last active one
     * stays.
     *
     * `DELETE /v1/admin/locations/{code}`. Needs the secret key.
     * @param code the location's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  stock: {
    /**
     * Stock levels, by location and SKU.
     *
     * `GET /v1/admin/stock`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only this SKU. */
      sku?: string;
      /** Only this location's code. */
      location?: string;
      /** Stock with more reserved than is on the shelf. */
      shortfall?: boolean;
      /** Changed at or after this moment. */
      updated_since?: string;
    }, options?: CallOptions): Promise<StockLevelList>;
    /**
     * Sets what is on the shelf (`on_hand`) or changes it (`change`), with a reason: words, a
     * `reason_code`, or both. To move goods between locations use a transfer instead.
     *
     * `POST /v1/admin/stock`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    change(body: StockChange, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<StockLevel>;
    /**
     * Stock movements, newest first: every change of stock, who made it, why and for which
     * document.
     *
     * `GET /v1/admin/stock_movements`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    movements_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only this SKU. */
      sku?: string;
      /** Only this location's code. */
      location?: string;
      /** Only these. One or several of `receive`, `adjust`, `reserve`, `release`, `ship`, `return`, `unship`, `transfer_out`, `transfer_in`, `write_off`, comma separated. */
      kind?: string;
      /** Only corrections for these. One or several of `count`, `damaged`, `lost`, `found`, `other`, comma separated. */
      reason_code?: string;
      /** Only this order's ID. */
      order_id?: string;
      /** Only this document's ID, such as a transfer's. */
      document_id?: string;
      /** Who did it: a member of staff's or a key's ID. */
      actor?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<StockMovementList>;
    /**
     * One stock movement.
     *
     * `GET /v1/admin/stock_movements/{id}`. Needs the secret key.
     * @param id the movement's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    movements_get(id: string, options?: CallOptions): Promise<StockMovement>;
    /**
     * Who asked to be told when something is back in stock, newest first.
     *
     * `GET /v1/admin/stock_alerts`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    alerts_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `waiting`, `sent`, `cancelled`, comma separated. */
      status?: string;
      /** Only this address's. */
      email?: string;
      /** A variant's ID. */
      variant?: string;
      /** A SKU. */
      sku?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<StockAlertRecordList>;
    /**
     * One of `stock_alerts.list`.
     *
     * `GET /v1/admin/stock_alerts/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    alerts_get(id: string, options?: CallOptions): Promise<StockAlertRecord>;
    /**
     * Goods on order per variant: what is still to arrive on orders that are `ordered` or
     * `part_received`.
     *
     * `GET /v1/admin/stock/incoming`. Needs the secret key.
     */
    incoming(query?: {
      /** only this SKU. */
      sku?: string;
      /** only what is to arrive at the location of this code. */
      location?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<IncomingStockList>;
  };
  transfers: {
    /**
     * Transfers, newest first.
     *
     * `GET /v1/admin/transfers`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `draft`, `on_the_way`, `part_arrived`, `arrived`, `cancelled`, comma separated. */
      status?: string;
      /** The code of the location the goods leave. */
      from?: string;
      /** The code of the location the goods go to. */
      to?: string;
      /** Transfers whose reference has this in it. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<TransferList>;
    /**
     * Plans a transfer as a `draft`. No stock changes until it is sent.
     *
     * `POST /v1/admin/transfers`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    create(body: TransferInput, options?: CallOptions): Promise<Transfer>;
    /**
     * One transfer.
     *
     * `GET /v1/admin/transfers/{id}`. Needs the secret key.
     * @param id the transfer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Transfer>;
    /**
     * Replaces a `draft`: places, lines, reference and notes.
     *
     * `PATCH /v1/admin/transfers/{id}`. Needs the secret key.
     * @param id the transfer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update(id: string, body: TransferInput, options?: CallOptions): Promise<Transfer>;
    /**
     * Sends a `draft`: the goods leave the first location's stock and are on the way. Units held
     * for orders cannot be sent.
     *
     * `POST /v1/admin/transfers/{id}/send`. Needs the secret key.
     * @param id the transfer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    send(id: string, options?: CallOptions): Promise<Transfer>;
    /**
     * Books what came: `arrived` goes into the second location's stock; `damaged` and `missing`
     * units are written off with that reason. Call again for the rest. Send an
     * `Idempotency-Key`, so that a repeat does not book twice.
     *
     * `POST /v1/admin/transfers/{id}/arrive`. Needs the secret key.
     * @param id the transfer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    arrive(id: string, body: TransferArrival, options?: CallOptions): Promise<Transfer>;
    /**
     * Cancels a `draft`, or a transfer `on_the_way` of which nothing has arrived: its goods are
     * back in the first location's stock.
     *
     * `POST /v1/admin/transfers/{id}/cancel`. Needs the secret key.
     * @param id the transfer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    cancel(id: string, options?: CallOptions): Promise<Transfer>;
  };
  discounts: {
    /**
     * A discount code, for a banner.
     *
     * `GET /v1/discounts/{code}`. Any key of the store. Also reads the customer token.
     * @param code the code.
     */
    get(code: string, query?: {
      /** the market the amounts are shown in; the storefront's default when left out. */
      market?: string;
      /** one the market offers; its own when left out. `min_subtotal` is in it, and left out when it cannot be converted. */
      currency?: string;
    }, options?: CallOptions): Promise<RuleCodeState>;
    /**
     * Discounts, by key.
     *
     * `GET /v1/admin/discounts`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<RuleDiscountList>;
    /**
     * One discount.
     *
     * `GET /v1/admin/discounts/{key}`. Needs the secret key.
     * @param key its key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(key: string, options?: CallOptions): Promise<RuleDiscount>;
    /**
     * Creates or replaces a discount. Idempotent. An `active` one has codes or `automatic: true`,
     * never both: for one that needs a code, send `codes` here, or make it `disabled` until codes
     * are made. Codes are switched off, never removed, and a `PUT` that leaves them out keeps them.
     *
     * `PUT /v1/admin/discounts/{key}`. Needs the secret key.
     * @param key its key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `codes_or_automatic` (422 Codes or automatic). Give the discount codes or automatic: true, not both.
     */
    put(key: string, body: RuleDiscountInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<RuleDiscount>;
    /**
     * Removes a discount that no order has used; disable a used one.
     *
     * `DELETE /v1/admin/discounts/{key}`. Needs the secret key.
     * @param key its key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(key: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  shipping: {
    /**
     * Delivery zones, by name.
     *
     * `GET /v1/admin/shipping_zones`. Needs the secret key.
     */
    zones_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<RuleZoneList>;
    /**
     * One delivery zone with its rates.
     *
     * `GET /v1/admin/shipping_zones/{name}`. Needs the secret key.
     * @param name the zone's name.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    zones_get(name: string, options?: CallOptions): Promise<RuleZone>;
    /**
     * Creates or replaces a zone with all its rates. Idempotent.
     *
     * `PUT /v1/admin/shipping_zones/{name}`. Needs the secret key.
     * @param name the zone's name.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    zones_put(name: string, body: RuleZoneInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<RuleZone>;
    /**
     * Removes a zone and its rates.
     *
     * `DELETE /v1/admin/shipping_zones/{name}`. Needs the secret key.
     * @param name the zone's name.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    zones_delete(name: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  tax: {
    /**
     * Tax rates, by country, class and region.
     *
     * `GET /v1/admin/tax_rates`. Needs the secret key.
     */
    rates_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<RuleTaxRateList>;
    /**
     * Creates or replaces the rate of one country, region and tax class. Idempotent. Delivery is
     * taxed at the rate of class `delivery` for the place, and `standard` when the place has none.
     * Where delivery follows the goods' rate, as it often does in the UK, set `delivery` to what
     * your goods mostly bear.
     *
     * `PUT /v1/admin/tax_rates`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    rates_put(body: RuleTaxRateInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<RuleTaxRate>;
    /**
     * Removes one rate.
     *
     * `DELETE /v1/admin/tax_rates`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    rates_delete(query: {
      /** its country. */
      country: string;
      /** its class. */
      tax_class: string;
      /** its region; left out for the country's own rate. */
      region?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * The tax classes, in their `position`, then by code. A class is a kind of goods that is taxed
     * alike: a product names one in `tax_class`, and a rate row
     * (`PUT /v1/admin/tax_rates`) says what it pays in a country. Every shop has `standard` (a
     * product that names none) and `delivery` (delivery charges; falls back to `standard`). A code
     * first used on a product, a rate or a custom line gets its record by itself, so nothing has
     * to be made first.
     *
     * `GET /v1/admin/tax_classes`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    classes_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Part of the code or the name. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `position`, `code`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<TaxClassList>;
    /**
     * One tax class, with what uses it.
     *
     * `GET /v1/admin/tax_classes/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    classes_get(code: string, options?: CallOptions): Promise<TaxClass>;
    /**
     * Creates a tax class, or renames and reorders it. Idempotent. Needed only for a name a person
     * reads: a code in use already has a record.
     *
     * `PUT /v1/admin/tax_classes/{code}`. Needs the secret key.
     * @param code 1 to 64 bytes, no `/`. It is what `tax_class` names on products and rates.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    classes_put(code: string, body: TaxClassInput, options?: CallOptions): Promise<TaxClass>;
    /**
     * Removes a tax class that nothing uses. While a product, a tax rate or a custom line in a
     * basket names it, it stays and the refusal says which; `standard` and `delivery` always stay.
     *
     * `DELETE /v1/admin/tax_classes/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `in_use` (409 In use). Take it off everything that names it, then delete it.
     */
    classes_delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Where the shop is registered for tax, by country. An invoice prints the number of the
     * delivery's country, else the seller's own number from the settings. Registrations change no
     * amount: rates do.
     *
     * `GET /v1/admin/tax_registrations`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    registrations_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `domestic`, `oss`, `ioss`, comma separated. */
      scheme?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `country`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<TaxRegistrationList>;
    /**
     * The registration in one country.
     *
     * `GET /v1/admin/tax_registrations/{country}`. Needs the secret key.
     * @param country ISO 3166 alpha-2.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    registrations_get(country: string, options?: CallOptions): Promise<TaxRegistration>;
    /**
     * Creates or replaces the registration in one country. Idempotent. Under the EU's One Stop
     * Shop, give the home country `domestic` with its number, and each other EU country you sell
     * to `oss` with that same number. The number is checked for its form only, not with the tax
     * office.
     *
     * `PUT /v1/admin/tax_registrations/{country}`. Needs the secret key.
     * @param country ISO 3166 alpha-2.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    registrations_put(country: string, body: TaxRegistrationInput, options?: CallOptions): Promise<TaxRegistration>;
    /**
     * Removes the registration in one country.
     *
     * `DELETE /v1/admin/tax_registrations/{country}`. Needs the secret key.
     * @param country ISO 3166 alpha-2.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    registrations_delete(country: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * The standard and reduced rates this server knows, for the EU's 27 countries, GB, CH, NO, AU,
     * NZ and CA with its provinces, each with the official page it was read from and the day. They
     * change nothing until applied, and a shop's own rate rows always win. All in one page.
     *
     * `GET /v1/admin/tax_presets`. Needs the secret key.
     */
    presets_list(options?: CallOptions): Promise<TaxPresetList>;
    /**
     * The known rates of one country.
     *
     * `GET /v1/admin/tax_presets/{country}`. Needs the secret key.
     * @param country ISO 3166 alpha-2.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    presets_get(country: string, options?: CallOptions): Promise<TaxPreset>;
    /**
     * Writes ordinary rate rows from the known rates of a country: the country's row and, for the
     * standard rate, its provinces'. Without `classes` it writes class `standard` at the standard
     * rate, which delivery then follows. A row that is there already is left as it is and listed
     * in `kept`, unless `replace` is true; where the kept country row has another rate, no province
     * row is added over it; the replaced row then has the whole price taxed. All or
     * nothing, and safe to repeat; a repeat with the same `Idempotency-Key` writes nothing, with
     * `written` empty and the rows that are there now in `kept`. For a taxed share, a zero rate or an exemption, use
     * `PUT /v1/admin/tax_rates`.
     *
     * `POST /v1/admin/tax_presets/{country}/apply`. Needs the secret key.
     * @param country ISO 3166 alpha-2.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    presets_apply(country: string, body: TaxPresetApply, options?: CallOptions): Promise<TaxPresetApplied>;
    /**
     * The tax of one amount as a basket would work it out, from the shop's own rate rows. A class
     * or a country without a row pays nothing. `delivery` uses the `delivery` rows of the place,
     * else `standard`. Reads only.
     *
     * `POST /v1/admin/tax/calculate`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    calculate(body: TaxTry, options?: CallOptions): Promise<TaxTried>;
  };
  discount: {
    /**
     * A discount's codes.
     *
     * `GET /v1/admin/discounts/{key}/codes`. Needs the secret key.
     * @param key the discount's key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    codes_list(key: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<RuleCodeList>;
    /**
     * Makes new codes, each usable once unless `usage_limit` says otherwise.
     *
     * `POST /v1/admin/discounts/{key}/codes`. Needs the secret key.
     * @param key the discount's key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `codes_or_automatic` (422 Codes or automatic). Give the discount codes or automatic: true, not both.
     */
    codes_create(key: string, body: RuleCodeBatch, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<RuleCodesMade>;
    /**
     * Switches one code off. It stays.
     *
     * `DELETE /v1/admin/discounts/{key}/codes/{code}`. Needs the secret key.
     * @param key the discount's key.
     * @param code the code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    codes_disable(key: string, code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Every order a discount or one of its codes was used on, newest first.
     *
     * `GET /v1/admin/discount_uses`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    uses_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** A discount's ID. */
      discount?: string;
      /** A discount code. */
      code?: string;
      /** An order's ID. */
      order?: string;
      /** Only this address's. */
      email?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<DiscountUseList>;
  };
  gift: {
    /**
     * What is left on the gift card a code opens. For anyone holding the code, so it is sent in
     * the body, never in the address. Wrong codes are counted like wrong discount codes.
     *
     * `POST /v1/gift_cards/balance`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    cards_balance(body: GiftCardCode, options?: CallOptions): Promise<GiftCardBalance>;
    /**
     * The shop's gift cards, newest first.
     *
     * `GET /v1/admin/gift_cards`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    cards_list(query?: {
      /** the end of the code. */
      last4?: string;
      /** the ID or number of the order that sold them. */
      order?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<GiftCardList>;
    /**
     * Makes a gift card by hand. The reply holds its code: it is stored nowhere and cannot be
     * asked for again. With `to_email` the code is mailed too. Needs an `Idempotency-Key`.
     *
     * `POST /v1/admin/gift_cards`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `idempotency_mismatch` (409 Idempotency key reused). Use a new Idempotency-Key for a different request.
     */
    cards_create(body: GiftCardInput, options?: CallOptions): Promise<GiftCardMade>;
    /**
     * One gift card and what happened to its money.
     *
     * `GET /v1/admin/gift_cards/{id}`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    cards_get(id: string, options?: CallOptions): Promise<GiftCardDetail>;
    /**
     * Blocks or unblocks a card, or changes when it expires. A blocked card pays for nothing and
     * takes refunds as before.
     *
     * `PATCH /v1/admin/gift_cards/{id}`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    cards_update(id: string, body: GiftCardPatch, options?: CallOptions): Promise<GiftCard>;
    /**
     * Mails the card again with a new code. The code before stops working at once; the money
     * stays. Needs an `Idempotency-Key`.
     *
     * `POST /v1/admin/gift_cards/{id}/resend`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `idempotency_mismatch` (409 Idempotency key reused). Use a new Idempotency-Key for a different request.
     */
    cards_resend(id: string, body: GiftCardResend, options?: CallOptions): Promise<GiftCard>;
  };
  events: {
    /**
     * What happened in the store, oldest first.
     *
     * `GET /v1/admin/events`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      after?: number;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before; it wins over `after`. */
      cursor?: string;
      /** Only events of these types, such as `order.paid`, comma separated. */
      kind?: string;
      /** Only about this sort of record, such as `order`. */
      subject_type?: string;
      /** Only about the record of this ID. */
      subject_id?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
    }, options?: CallOptions): Promise<EventList>;
  };
  webhooks: {
    /**
     * The webhook endpoints, by ID.
     *
     * `GET /v1/admin/webhooks`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<WebhookList>;
    /**
     * One webhook endpoint, without its secret, and how it is doing.
     *
     * `GET /v1/admin/webhooks/{id}`. Needs the secret key.
     * @param id the endpoint's ID.
     */
    get(id: string, options?: CallOptions): Promise<WebhookDetail>;
    /**
     * Creates or replaces a webhook endpoint. Idempotent. The answer holds the signing secret.
     *
     * `PUT /v1/admin/webhooks/{id}`. Needs the secret key.
     * @param id `whk_` and 8 to 60 of a-z, 0-9, `_` and `-`, chosen by you.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(id: string, body: WebhookInput, options?: CallOptions): Promise<WebhookWithSecret>;
    /**
     * Removes a webhook endpoint and what is still to be sent to it. A call that did not finish
     * is repeated.
     *
     * `DELETE /v1/admin/webhooks/{id}`. Needs the secret key.
     * @param id the endpoint's ID.
     */
    delete(id: string, options?: CallOptions): Promise<void>;
    /**
     * What was queued for an endpoint, newest first, with how each send went. Finished
     * deliveries are kept for 30 days.
     *
     * `GET /v1/admin/webhooks/{id}/deliveries`. Needs the secret key.
     * @param id the endpoint's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    deliveries(id: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `pending`, `delivered`, `failed`, comma separated. */
      status?: string;
      /** Only events of these types, comma separated. */
      kind?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
    }, options?: CallOptions): Promise<WebhookDeliveryList>;
    /**
     * One delivery.
     *
     * `GET /v1/admin/webhooks/{id}/deliveries/{event_id}`. Needs the secret key.
     * @param id the endpoint's ID.
     * @param event_id the event's `id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delivery(id: string, event_id: number, options?: CallOptions): Promise<WebhookDelivery>;
    /**
     * Queues a delivery again, whether it was delivered, failed or is waiting for a retry. Its
     * tries start at 0. An event more than three days old is tried once.
     *
     * `POST /v1/admin/webhooks/{id}/deliveries/{event_id}/redeliver`. Needs the secret key.
     * @param id the endpoint's ID.
     * @param event_id the event's `id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    redeliver(id: string, event_id: number, options?: CallOptions): Promise<WebhookDelivery>;
    /**
     * Records a `webhook.test` event and queues it for this endpoint alone, whatever types it
     * takes. Read the delivery to see what the receiver answered.
     *
     * `POST /v1/admin/webhooks/{id}/test`. Needs the secret key.
     * @param id the endpoint's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    test(id: string, options?: CallOptions): Promise<WebhookDelivery>;
  };
  fields: {
    /**
     * The fields the shop defined.
     *
     * `GET /v1/admin/fields`. Needs the secret key.
     */
    list(query?: {
      /** only those of this kind of record. */
      record_kind?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<FieldDefinitionList>;
    /**
     * One field's definition.
     *
     * `GET /v1/admin/fields/{record_kind}/{name}`. Needs the secret key.
     */
    get(record_kind: string, name: string, options?: CallOptions): Promise<FieldDefinition>;
    /**
     * Defines a field, or changes its label and whether a storefront reads it. Its kind stays once
     * a record has a value.
     *
     * `PUT /v1/admin/fields/{record_kind}/{name}`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(record_kind: string, name: string, body: FieldInput, options?: CallOptions): Promise<FieldDefinition>;
    /**
     * Removes a definition that no record has a value of.
     *
     * `DELETE /v1/admin/fields/{record_kind}/{name}`. Needs the secret key.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(record_kind: string, name: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  tags: {
    /**
     * The tags in use, with how many records have each.
     *
     * `GET /v1/admin/tags`. Needs the secret key.
     */
    list(query?: {
      /** only those of this kind of record. */
      record_kind?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<TagUseList>;
    /**
     * Adds and removes tags on up to 200 records at once.
     *
     * `POST /v1/admin/tags`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    change(body: TagChange, options?: CallOptions): Promise<TagsChanged>;
  };
  labels: {
    /**
     * A record's tags, fields and outside IDs. `record_id` may be the handle, SKU, email, number
     * or code.
     *
     * `GET /v1/admin/labels/{record_kind}/{record_id}`. Needs the secret key.
     */
    get(record_kind: string, record_id: string, options?: CallOptions): Promise<RecordLabels>;
    /**
     * Writes a record's labels: each member sent replaces that set, one left out stays.
     *
     * `PATCH /v1/admin/labels/{record_kind}/{record_id}`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    update(record_kind: string, record_id: string, body: LabelChange, options?: CallOptions): Promise<RecordLabels>;
  };
  configurators: {
    /**
     * The store's configurators, by code, without their documents.
     *
     * `GET /v1/admin/configurators`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ConfiguratorSummaryList>;
    /**
     * One configurator with its live document.
     *
     * `GET /v1/admin/configurators/{code}`. Needs the secret key.
     * @param code the configurator's code.
     */
    get(code: string, options?: CallOptions): Promise<Configurator>;
    /**
     * Creates a configurator or publishes a new version of it; the same document again changes
     * nothing. A document with a fault, or one that a price list's rows do not fit, is refused with
     * every fault and its path. `warnings` never refuse.
     *
     * `PUT /v1/admin/configurators/{code}`. Needs the secret key.
     * @param code the configurator's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(code: string, body: ConfiguratorInput, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Configurator>;
    /**
     * Archives a configurator; its versions are kept for what was sold. 409 while a product that is
     * not archived names it.
     *
     * `DELETE /v1/admin/configurators/{code}`. Needs the secret key.
     * @param code the configurator's code.
     */
    delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  translations: {
    /**
     * The texts of every resource in one language, with what each still needs. By default the
     * missing and the stale ones, ordered by resource, key and path.
     *
     * `GET /v1/admin/translations`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query: {
      /** the language, for example `fr` or `fr-CA`. */
      locale: string;
      /** only `missing`, `stale` or `translated` texts. */
      status?: string;
      /** only one kind: product, collection, attribute, configurator, page, menu, discount, shipping_rate, storefront, market or note. */
      resource?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<TranslationEntryList>;
    /**
     * Every translatable path of one resource, with its source text and translation.
     *
     * `GET /v1/admin/translations/{resource}/{key}/{locale}`. Needs the secret key.
     * @param resource one of `product`, `collection`, `attribute`, `configurator`, `page`, `menu`, `discount`, `shipping_rate`, `storefront`, `market`, `note` (singular).
     * @param key the handle of a product, collection, page or menu; the code of an attribute, configurator or storefront; the key of a discount; `<zone name>:<rate code>` for a shipping rate.
     * @param locale the language.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(resource: string, key: string, locale: string, query?: {
      /** the storefront's own page or menu; without it the shared one. */
      storefront?: string;
    }, options?: CallOptions): Promise<Translation>;
    /**
     * Replaces the translation of one resource in one language. Idempotent. A path left out is no
     * longer translated; an empty `fields` removes the translation. Each text is taken as made from
     * the source text of this moment. The store's own language is refused: change the resource.
     *
     * `PUT /v1/admin/translations/{resource}/{key}/{locale}`. Needs the secret key.
     * @param resource one of `product`, `collection`, `attribute`, `configurator`, `page`, `menu`, `discount`, `shipping_rate`, `storefront`, `market`, `note` (singular).
     * @param key as in `translations.get`.
     * @param locale the language.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    put(resource: string, key: string, locale: string, body: TranslationInput, query?: {
      /** the storefront's own page or menu; without it the shared one. */
      storefront?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Translation>;
  };
  pages: {
    /**
     * The published pages of this storefront, by handle.
     *
     * `GET /v1/pages`. Any key of the store. Also reads the customer token.
     */
    list(query?: {
      /** only pages of this kind. */
      kind?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<PageCardList>;
    /**
     * One published page. The storefront's own page wins over a shared one. The body is markdown,
     * returned as stored.
     *
     * `GET /v1/pages/{handle}`. Any key of the store. Also reads the customer token.
     * @param handle the page's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(handle: string, options?: CallOptions): Promise<ContentPage>;
    /**
     * All pages, drafts too, by handle.
     *
     * `GET /v1/admin/pages`. Needs the secret key.
     */
    admin_list(query?: {
      /** only the rows of this storefront. */
      storefront?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AdminPageList>;
    /**
     * One page as stored.
     *
     * `GET /v1/admin/pages/{handle}`. Needs the secret key.
     * @param handle the page's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(handle: string, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
    }, options?: CallOptions): Promise<AdminPage>;
    /**
     * Creates or replaces a page. Idempotent.
     *
     * `PUT /v1/admin/pages/{handle}`. Needs the secret key.
     * @param handle the page's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(handle: string, body: PageInput, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
    }, options?: CallOptions): Promise<AdminPage>;
    /**
     * Removes a page.
     *
     * `DELETE /v1/admin/pages/{handle}`. Needs the secret key.
     * @param handle the page's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(handle: string, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  menus: {
    /**
     * A menu of this storefront.
     *
     * `GET /v1/menus/{handle}`. Any key of the store. Also reads the customer token.
     * @param handle the menu's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(handle: string, options?: CallOptions): Promise<Menu>;
    /**
     * All menus, by handle.
     *
     * `GET /v1/admin/menus`. Needs the secret key.
     */
    admin_list(query?: {
      /** only the rows of this storefront. */
      storefront?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AdminMenuList>;
    /**
     * One menu as stored.
     *
     * `GET /v1/admin/menus/{handle}`. Needs the secret key.
     * @param handle the menu's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(handle: string, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
    }, options?: CallOptions): Promise<AdminMenu>;
    /**
     * Creates or replaces a menu. Idempotent. Links to things that do not exist are kept and
     * listed in `warnings`.
     *
     * `PUT /v1/admin/menus/{handle}`. Needs the secret key.
     * @param handle the menu's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(handle: string, body: MenuInput, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
    }, options?: CallOptions): Promise<AdminMenu>;
    /**
     * Removes a menu.
     *
     * `DELETE /v1/admin/menus/{handle}`. Needs the secret key.
     * @param handle the menu's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(handle: string, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  redirects: {
    /**
     * Where an old address goes. Ask only when the storefront has no page for the path. A row
     * matches its exact path; a `from_path` ending in `/*` matches every path below it. The exact
     * row wins, then the longer pattern, then the storefront's own row over a shared one. Chains
     * are followed to their end and the visitor's query is kept. No redirect is not a failure:
     * the answer is 200 with `to_path` null.
     *
     * `GET /v1/redirects`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    resolve(query: {
      /** the path the visitor asked for, with its query. */
      path: string;
    }, options?: CallOptions): Promise<RedirectTarget>;
    /**
     * Redirects, by their old path.
     *
     * `GET /v1/admin/redirects`. Needs the secret key.
     */
    list(query?: {
      /** only the rows of this storefront. */
      storefront?: string;
      /** only the rows of this old path. */
      from_path?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<RedirectList>;
    /**
     * Creates or replaces the redirect of one old path. Idempotent. A redirect that would loop is
     * refused.
     *
     * `PUT /v1/admin/redirects`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(body: RedirectInput, query?: {
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<Redirect>;
    /**
     * Removes a redirect.
     *
     * `DELETE /v1/admin/redirects`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    delete(query: {
      /** the old path. */
      from_path: string;
      /** the storefront's own row; absent means the shared one. */
      storefront?: string;
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  reviews: {
    /**
     * Reviews a product, once per customer. The review is pending until staff publish it.
     *
     * `POST /v1/products/{handle}/reviews`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    create(handle: string, body: ReviewInput, options?: CallOptions): Promise<Review>;
    /**
     * Reviews to moderate, oldest first.
     *
     * `GET /v1/admin/reviews`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `pending`, `published`, `hidden`, comma separated. */
      status?: string;
      /** A product's handle. */
      product?: string;
      /** Only this many stars. */
      rating?: number;
      /** A product's ID. */
      product_id?: string;
      /** Where an imported review comes from. */
      source?: string;
      /** True for reviews the shop has replied to. */
      has_reply?: boolean;
      /** True for reviews with photos. */
      has_photo?: boolean;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `oldest`, `created`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<AdminReviewList>;
    /**
     * Shows a review on the storefront. One with photos is published only with the IDs of the
     * photos you have seen, so that one added since does not go out unseen.
     *
     * `POST /v1/admin/reviews/{id}/publish`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    publish(id: string, query?: {
      /** the IDs of its photos, with commas between; leave it out when it has none. */
      photos?: string;
    }, options?: CallOptions): Promise<AdminReview>;
    /**
     * Takes a review off the storefront.
     *
     * `POST /v1/admin/reviews/{id}/hide`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    hide(id: string, options?: CallOptions): Promise<AdminReview>;
    /**
     * Writes the shop's reply to a review, over the one there was. The shopper gets no mail.
     *
     * `POST /v1/admin/reviews/{id}/reply`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    reply(id: string, body: ReviewReplyInput, options?: CallOptions): Promise<AdminReview>;
    /**
     * Takes the reply back.
     *
     * `DELETE /v1/admin/reviews/{id}/reply`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    unreply(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<AdminReview>;
    /**
     * One photo of a review, published or not.
     *
     * `GET /v1/admin/reviews/{id}/photos/{photo}`. Needs the secret key.
     * @param id the review's ID.
     * @param photo the photo's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    photo(id: string, photo: string, options?: CallOptions): Promise<Response>;
    /**
     * Removes one photo of a review for good.
     *
     * `DELETE /v1/admin/reviews/{id}/photos/{photo}`. Needs the secret key.
     * @param id the review's ID.
     * @param photo the photo's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    remove_photo(id: string, photo: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<AdminReview>;
    /**
     * Takes up to 500 reviews from another system, published. Photos cannot be brought along. One already held, by `source` and
     * `source_id`, is left as it is. A fault anywhere writes nothing.
     *
     * `POST /v1/admin/reviews/import`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    import(body: ReviewImport, options?: CallOptions): Promise<ReviewImported>;
    /**
     * One review from another system, for an import file: `{"put":"imported_reviews","key":"source/id",..}`.
     * One already held is left as it is.
     *
     * `PUT /v1/admin/imported_reviews/{source}/{source_id}`. Needs the secret key.
     * @param source where it comes from.
     * @param source_id its ID there.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(source: string, source_id: string, body: ReviewRecord, options?: CallOptions): Promise<AdminReview>;
    /**
     * A review, published or not.
     *
     * `GET /v1/admin/reviews/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<AdminReview>;
  };
  payments: {
    /**
     * The page that approves or declines a test payment, as HTML.
     * Reads only.
     *
     * `GET /v1/test_payments/{id}`. No key needed.
     * @param id the payment's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    test_page(id: string, options?: CallOptions): Promise<Response>;
    /**
     * Approves or declines a test payment, then goes back to where the shopper came from. A
     * decline refuses the attempt: it can still be approved after. A paid or closed one stays.
     *
     * `POST /v1/test_payments/{id}`. No key needed.
     * @param id the payment's ID, or the token of a payment session.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    test_submit(id: string, query: {
      /** `approve`, `decline` or `other_amount` (takes a penny less than asked). */
      outcome: string;
    }, options?: CallOptions): Promise<Response>;
    /**
     * One payment of an order, for whoever may read the order. A live one is read at its
     * provider first, and what is heard is written.
     *
     * `GET /v1/payments/{id}`. Any key of the store. Also reads the order or customer token.
     * @param id the payment.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Payment>;
    /**
     * For the payment provider, not for a shop: it says that a payment or refund changed. The
     * request is taken only with the provider's signature over its body, and nothing in it is
     * believed: the provider is asked. 204 when done; on anything else the provider sends again.
     *
     * `POST /v1/webhooks/{provider}`. No key needed.
     * @param provider `revolut` or `stripe`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_key` (401 Invalid key). Send Authorization: Bearer with a key of this store.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    webhook(provider: string, body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, options?: CallOptions): Promise<Response>;
  };
  payment: {
    /**
     * What each provider is set to for this store.
     *
     * `GET /v1/admin/payment_providers`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    providers_list(options?: CallOptions): Promise<ProviderAccounts>;
    /**
     * Sets the store's own account at a provider, in place of the server's. Payments under way
     * finish with the keys they began with. Going live, and any change on a server that takes live
     * payments, needs the owner or a key with the scope `payments`.
     *
     * `PUT /v1/admin/payment_providers/{provider}`. Needs the secret key.
     * @param provider `stripe`, `revolut`, or `test`, which takes only `capture` and `capture_when_sent`.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    providers_put(provider: string, body: ProviderInput, options?: CallOptions): Promise<ProviderAccount>;
    /**
     * Goes back to the server's settings for this provider.
     *
     * `DELETE /v1/admin/payment_providers/{provider}`. Needs the secret key.
     * @param provider `stripe` or `revolut`.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    providers_remove(provider: string, options?: CallOptions): Promise<void>;
    /**
     * Asks the provider for one payment in a list, which proves the secret key without charging.
     *
     * `POST /v1/admin/payment_providers/{provider}/check`. Needs the secret key.
     * @param provider `stripe` or `revolut`.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    providers_check(provider: string, options?: CallOptions): Promise<ProviderCheck>;
    /**
     * The provider's order behind a card field (`payment_setup[].card_form` is `field`), for what
     * the basket leaves to pay. Taken once nothing but payment is missing. One per basket: asked
     * again it answers the same token while the sum is the same. It places no order and reserves
     * nothing; draw the field with `token`, then send its `id` to `carts.checkout`, and submit
     * the card only when that answers `payment.action.kind` `submit`.
     *
     * `POST /v1/carts/{id}/payment_session`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `cart_not_ready` (409 Cart not ready). Correct what `fields` lists, then check out again.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    sessions_create(id: string, body: PaymentSessionInput, options?: CallOptions): Promise<PaymentSession>;
    /**
     * Card payments taken for a basket that became no order (event `payment.unordered`), and
     * sessions that could not be read (`payment.session_unreadable`), newest
     * first, at most 100.
     *
     * `GET /v1/admin/payment_sessions`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    sessions_list(options?: CallOptions): Promise<StaffUnordered[]>;
    /**
     * Gives back, whole, money taken without an order. Call again while it answers `refunding`.
     *
     * `POST /v1/admin/payment_sessions/{id}/refund`. Needs the secret key.
     * @param id the payment session.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    sessions_refund(id: string, options?: CallOptions): Promise<StaffUnordered>;
    /**
     * Every attempt to pay, newest first.
     *
     * `GET /v1/admin/payments`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    records_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `created`, `requires_action`, `authorised`, `paid`, `failed`, `cancelled`, comma separated. */
      status?: string;
      /** An order's ID. */
      order?: string;
      /** Such as `stripe`. */
      provider?: string;
      /** At least this, in minor units. */
      amount_min?: number;
      /** At most this, in minor units. */
      amount_max?: number;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PaymentRecordList>;
    /**
     * One of `payment_records.list`.
     *
     * `GET /v1/admin/payments/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    records_get(id: string, options?: CallOptions): Promise<PaymentRecord>;
  };
  wallet: {
    /**
     * The hosts registered for Apple Pay, with what the provider says of each.
     *
     * `GET /v1/admin/wallet_domains`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    domains_list(options?: CallOptions): Promise<WalletDomains>;
    /**
     * Registers a host for Apple Pay with the store's provider. Idempotent.
     *
     * `POST /v1/admin/wallet_domains`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    domains_create(body: WalletDomainInput, options?: CallOptions): Promise<WalletDomain>;
  };
  sending: {
    /**
     * Which sender, receiver and switches this store uses.
     *
     * `GET /v1/admin/sending`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    get(options?: CallOptions): Promise<Sending>;
    /**
     * Sets what differs from the server for this store. A field left out stays as it was.
     *
     * `PUT /v1/admin/sending`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    put(body: SendingInput, options?: CallOptions): Promise<Sending>;
    /**
     * Goes back to the server's settings in everything.
     *
     * `DELETE /v1/admin/sending`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    delete(query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Sends one test mail now, with the settings in use, and says what became of it.
     *
     * `POST /v1/admin/sending/test`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    test(body: TestInput, options?: CallOptions): Promise<TestResult>;
  };
  addresses: {
    /**
     * Up to 8 addresses that match what was typed. Empty where the store offers no search, the
     * daily cap is reached or the provider does not answer: show the address fields then.
     *
     * `GET /v1/addresses`. Any key of the store. Also reads the cart or customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    list(query?: {
      /** what was typed, 3 to 100 characters. */
      q?: string;
      /** ISO 3166 alpha-2; left out, the first country offered. */
      country?: string;
      /** at most 8. */
      limit?: number;
      /** the basket, for a shopper who is not signed in. Reads only. */
      cart_id?: string;
    }, options?: CallOptions): Promise<AddressSuggestion[]>;
    /**
     * One suggested address in full. All null where it cannot be had: show the fields then.
     *
     * `GET /v1/addresses/{id}`. Any key of the store. Also reads the cart or customer token.
     * @param id from `addresses.list`.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    get(id: string, query?: {
      /** the basket, for a shopper who is not signed in. */
      cart_id?: string;
    }, options?: CallOptions): Promise<AddressFound>;
  };
  address: {
    /**
     * What the address search is set to.
     *
     * `GET /v1/admin/address_provider`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    provider_get(options?: CallOptions): Promise<AddressProvider>;
    /**
     * Chooses the provider, its key, the daily cap and the countries.
     *
     * `PUT /v1/admin/address_provider`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    provider_put(body: AddressProviderInput, options?: CallOptions): Promise<AddressProvider>;
    /**
     * Asks the provider whether the key can be used. Costs no lookup.
     *
     * Reads only.
     *
     * `POST /v1/admin/address_provider/check`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    provider_check(options?: CallOptions): Promise<AddressProviderCheck>;
  };
  auth: {
    /**
     * Mails a 6-digit code and a link to sign in or sign up. The reply does not say whether the
     * address is known.
     *
     * `POST /v1/auth/codes`. Any key of the store.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    request_code(body: CodeRequest, options?: CallOptions): Promise<CodeSent>;
    /**
     * Signs in with the code or the link, making the account on the first time.
     *
     * `POST /v1/auth/sessions`. Any key of the store. Also reads the cart token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `code_refused` (422 Code refused). Ask for a new code.
     * Refuses: `code_expired` (422 Code expired). Ask for a new code.
     * Refuses: `link_other_device` (409 Other device). Type the code, or open the link where it was asked for.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    sign_in(body: SignInInput, options?: CallOptions): Promise<SignedIn>;
    /**
     * Ends this session.
     *
     * `DELETE /v1/auth/sessions`. Any key of the store. Needs the customer token.
     */
    sign_out(options?: CallOptions): Promise<void>;
  };
  past: {
    /**
     * One order from the shop's earlier system.
     *
     * `GET /v1/admin/past_orders/{source}/{number}`. Needs the secret key.
     * @param source the system it came from.
     * @param number its number there.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    orders_get(source: string, number: string, options?: CallOptions): Promise<PastOrder>;
    /**
     * Keeps an order from the shop's earlier system, to read and to order again. It is never in
     * the ledger, the stock or the reports.
     *
     * `PUT /v1/admin/past_orders/{source}/{number}`. Needs the secret key.
     * @param source the system it came from.
     * @param number its number there.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    orders_put(source: string, number: string, body: PastOrderPut, options?: CallOptions): Promise<PastOrder>;
    /**
     * The orders brought over from the shop's earlier system, the one placed last first. Read
     * one with its lines at `/admin/past_orders/{source}/{number}`.
     *
     * `GET /v1/admin/past_orders`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    orders_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only this address's. */
      email?: string;
      /** The system it came from. */
      source?: string;
      /** Its number there. */
      number?: string;
      /** As the earlier system said. */
      status?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PastOrderRecordList>;
  };
  countries: {
    /**
     * The countries of this storefront's markets, with the fields of an address in each.
     *
     * `GET /v1/countries`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** the language of the names and labels. */
      locale?: string;
      /** one market's countries only. */
      market?: string;
    }, options?: CallOptions): Promise<Country[]>;
  };
  carts: {
    /**
     * Delivery options and totals for a wallet's sheet, priced for a part of an address: for a
     * cart, or for `lines` bought on their own. Reads only. `status` is `refused`, with a
     * `reason`, where express payment cannot go on.
     *
     * `POST /v1/express_quote`. Any key of the store. Also reads the customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    express_quote(body: ExpressQuoteInput, options?: CallOptions): Promise<ExpressQuote>;
    /**
     * Starts a cart, on the market, currency and language asked for. The reply alone carries
     * `token`: send it as `Cart-Token` from then on. Lines, when sent, are all added or none.
     *
     * `POST /v1/carts`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `too_many_codes` (422 Too many codes). A cart takes at most 5 discount codes.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    create(body: CartCreate, query?: {
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
    }, options?: CallOptions): Promise<CartCreated>;
    /**
     * The cart, priced now.
     *
     * `GET /v1/carts/{id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    get(id: string, query?: {
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
      /** the code of another market of the storefront, to see the cart as it would be there: its prices, problems and codes, without the address. Nothing changes; send `carts.update` with `market` to move it. */
      market?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Changes any of the cart's own fields, in one write.
     *
     * `PATCH /v1/carts/{id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `too_many_codes` (422 Too many codes). A cart takes at most 5 discount codes.
     * Refuses: `currency_fixed` (409 Currency fixed). A cart with a custom line keeps its market and currency.
     */
    update(id: string, body: CartPatch, query?: {
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Adds lines, all or none. The same SKU with the same answers and reference adds to the line
     * already there.
     *
     * `POST /v1/carts/{id}/lines`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    add_lines(id: string, body: CartAdd, query?: {
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Changes a line's quantity, answers or reference. Lowering a quantity is always accepted.
     * A private answer not sent again is kept; `null` forgets it.
     *
     * `PATCH /v1/carts/{id}/lines/{line_id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * @param line_id the line.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    update_line(id: string, line_id: string, body: CartLinePatch, query?: {
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Removes a line.
     *
     * `DELETE /v1/carts/{id}/lines/{line_id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * @param line_id the line.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    remove_line(id: string, line_id: string, query?: {
      /** the version the cart was read at. */
      version?: number;
      /** `pricing` adds what the browser needs to total the cart itself, `drawer` the drawer's HTML, `goes_with` the products that go with what is in it; several as `pricing,drawer`. */
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Everything entered for a line, private values included, for the holder of the cart and members
     * of its company who may order. Not for a secret key: staff read an order's with `orders.private_answers`, which is recorded.
     *
     * `GET /v1/carts/{id}/lines/{line_id}/answers`. Any key of the store. Needs the cart token. Also reads the customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    line_answers(id: string, line_id: string, options?: CallOptions): Promise<LineAnswers>;
    /**
     * Sends a company's cart to the admins who may order it at its total; each gets a mail. Send
     * it again after a change. An admin orders it with `carts.checkout`.
     *
     * `POST /v1/carts/{id}/approval`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    request_approval(id: string, body: ApprovalRequest, query?: {
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Takes the request back.
     *
     * `DELETE /v1/carts/{id}/approval`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    withdraw_approval(id: string, query?: {
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * An admin says no; the person who asked gets a mail and keeps the cart.
     *
     * `POST /v1/carts/{id}/approval/decline`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    decline_approval(id: string, body: ApprovalDecline, query?: {
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Adds a bundle in one call. Each part becomes a line named by the bundle in its `reference`;
     * their amounts add up to the bundle's price.
     *
     * `POST /v1/carts/{id}/bundles`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    add_bundle(id: string, body: CartBundleAdd, query?: {
      /** as for `carts.add_lines`. */
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Changes how many of a bundle the cart holds.
     *
     * `PATCH /v1/carts/{id}/bundles/{line_id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * @param line_id any line of the bundle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    update_bundle(id: string, line_id: string, body: CartBundlePatch, query?: {
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Takes a bundle out: all its lines.
     *
     * `DELETE /v1/carts/{id}/bundles/{line_id}`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * @param line_id any line of the bundle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    remove_bundle(id: string, line_id: string, query?: {
      version?: number;
      include?: string;
    }, options?: CallOptions): Promise<Cart>;
    /**
     * Places the cart as an order and starts its payment. Send an `Idempotency-Key`; a repeat
     * answers the same order.
     * A signed-in customer's delivery address joins their address book (`me.addresses`) unless it
     * is there already; an order for a company or by a wallet's sheet leaves the book as it is.
     * Without `payment_session`, the card field's provider order is closed first, so that the
     * basket is never payable twice. `payment_in_progress`: money of it is taken or being worked
     * on. Do not pay again: ask `payment_sessions.create` until it answers `paid`, then send its
     * `id` here.
     *
     * `POST /v1/carts/{id}/checkout`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `cart_not_ready` (409 Cart not ready). Correct what `fields` lists, then check out again.
     * Refuses: `price_changed` (409 Price changed). Show the new amount, then send again with it.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `payment_method_required` (422 Payment method required). Send `payment_method`, one the cart offers.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `order_limit` (409 Over your order limit). Pay now instead, or ask a company admin.
     * Refuses: `credit_limit` (409 Over the credit limit). Pay now instead, or pay what the company owes first.
     * Refuses: `payment_in_progress` (409 Payment in progress). Call payments.get with the order's payment.id until it settles (or read the order until being_checked is false), then send the request again.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    checkout(id: string, body: CheckoutInput, options?: CallOptions): Promise<OrderReply>;
    /**
     * Ends the cart's unpaid order and gives the cart back.
     *
     * `POST /v1/carts/{id}/reopen`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `order_fixed` (409 Order fixed). Leave it and start a new cart.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    reopen(id: string, body: ReopenInput, options?: CallOptions): Promise<Reopened>;
    /**
     * Where to send the shopper to check out: the hosted checkout, by a link that works once, for
     * ten minutes; `return_url` is where its way back to the shop leads. A storefront with a
     * checkout of its own (`settings.checkout.own` true), or a server without `PUBLIC_URL`, gets
     * the storefront's `/checkout` page on the origin of `return_url`, with the cart's ID in `cart`.
     *
     * `POST /v1/carts/{id}/checkout_link`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     */
    checkout_link(id: string, body: CheckoutLinkInput, options?: CallOptions): Promise<CheckoutLink>;
    /**
     * Makes a cart with custom lines, or puts them into an existing one (`cart_id`). The reply
     * has the cart, its token and the address of its checkout.
     *
     * `POST /v1/admin/carts`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `currency_fixed` (409 Currency fixed). A cart with a custom line keeps its market and currency.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    admin_create(body: AdminCartCreate, options?: CallOptions): Promise<AdminCartMade>;
    /**
     * Adds, replaces (the same `item`) or removes (`quantity: 0`) custom lines, all or none.
     *
     * `POST /v1/admin/carts/{id}/lines`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `currency_fixed` (409 Currency fixed). A cart with a custom line keeps its market and currency.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    admin_lines(id: string, body: AdminCartLines, options?: CallOptions): Promise<Cart>;
    /**
     * Asks for a quote on the cart. The goods, their answers and files are copied into the quote;
     * the cart stays the shopper's own. The reply alone carries `quote_token`: send it as
     * `Quote-Token`. The cart needs an `email`, unless the shopper is signed in.
     *
     * `POST /v1/carts/{id}/quote`. Any key of the store. Needs the cart token. Also reads the customer token.
     * @param id the cart.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `cart_completed` (409 Cart already ordered). Reopen the order to change it, or start a new cart.
     * Refuses: `version` (409 The cart changed since you read it.). Read it again and repeat the change.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    request_quote(id: string, body: QuoteRequest, options?: CallOptions): Promise<QuoteCreated>;
  };
  quotes: {
    /**
     * The quote, at the offered prices once there are any.
     *
     * `GET /v1/quotes/{id}`. Any key of the store. Also reads the quote or customer token.
     * @param id the quote.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    get(id: string, query?: {
      /** `system:id`: the record with this outside ID, whatever the path says. */
      external?: string;
    }, options?: CallOptions): Promise<Quote>;
    /**
     * The delivery address, delivery option and PO number of a quote that is still open. Nothing
     * else of a quote can be changed.
     *
     * `PATCH /v1/quotes/{id}`. Any key of the store. Also reads the quote or customer token.
     * @param id the quote.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    update(id: string, body: QuotePatch, options?: CallOptions): Promise<Quote>;
    /**
     * Accepts the offer: places the order at the offered prices. Repeating it answers the same
     * order.
     *
     * `POST /v1/quotes/{id}/accept`. Any key of the store. Also reads the quote or customer token.
     * @param id the quote.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     * Refuses: `price_changed` (409 Price changed). Show the new amount, then send again with it.
     * Refuses: `order_limit` (409 Over your order limit). Pay now instead, or ask a company admin.
     * Refuses: `credit_limit` (409 Over the credit limit). Pay now instead, or pay what the company owes first.
     */
    accept(id: string, body: QuoteAcceptance, options?: CallOptions): Promise<OrderReply>;
    /**
     * Declines the quote.
     *
     * `POST /v1/quotes/{id}/decline`. Any key of the store. Also reads the quote or customer token.
     * @param id the quote.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    decline(id: string, options?: CallOptions): Promise<Quote>;
    /**
     * The store's quotes, newest first.
     *
     * `GET /v1/admin/quotes`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** 1 to 100, 20 when left out. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `requested`, `offered`, `accepted`, `declined`, `expired`, comma separated. */
      status?: string;
      /** A company's ID. */
      company?: string;
      /** Only this shopper's. */
      email?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<QuoteSummaryList>;
    /**
     * Offers prices, and mails the shopper. A line left out is offered at its price of now.
     * Offering again replaces the offer.
     *
     * `POST /v1/admin/quotes/{id}/offer`. Needs the secret key.
     * @param id the quote.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    offer(id: string, body: QuoteOffer, options?: CallOptions): Promise<Quote>;
  };
  returns: {
    /**
     * The store's returns, newest first.
     *
     * `GET /v1/admin/returns`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `requested`, `approved`, `received`, `closed`, `rejected`, comma separated. */
      status?: string;
      /** An order's ID. */
      order?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<ReturnSummaryList>;
    /**
     * Agrees to a requested return. With `replace_with` it is an exchange: those products go on
     * the order at today's price and hold stock. What they cost beyond the return is owed now
     * (`needs`: `payment_due`); what the return is worth beyond them is owed back once the item is
     * received, or now with `refund_now`. `dry_run` answers the order as it would be.
     * `price` says how it is priced: `paid` (the default) or `today`. A replacement without
     * `answers` keeps the returned line's options where the product has the same configurator,
     * and `replace_with[].kept` of the return says which. A product with another configurator is
     * refused without `answers` when the returned item had options.
     *
     * `POST /v1/admin/returns/{id}/approve`. Needs the secret key.
     * @param id the return.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    approve(id: string, body: ReturnApproveInput, options?: CallOptions): Promise<Order>;
    /**
     * Refuses a requested return.
     *
     * `POST /v1/admin/returns/{id}/reject`. Needs the secret key.
     * @param id the return.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    reject(id: string, body: ReturnAnswerInput, options?: CallOptions): Promise<Order>;
    /**
     * The goods of an approved return are back.
     *
     * `POST /v1/admin/returns/{id}/receive`. Needs the secret key.
     * @param id the return.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    receive(id: string, body: ReturnReceiveInput, options?: CallOptions): Promise<Order>;
    /**
     * Ends an approved or received return.
     *
     * `POST /v1/admin/returns/{id}/close`. Needs the secret key.
     * @param id the return.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    close(id: string, body: ReturnNoteInput, options?: CallOptions): Promise<Order>;
    /**
     * A return.
     *
     * `GET /v1/admin/returns/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<ReturnSummary>;
  };
  carriers: {
    /**
     * Carriers, by code: the release's and the shop's own.
     *
     * `GET /v1/admin/carriers`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<CarrierList>;
    /**
     * One carrier.
     *
     * `GET /v1/admin/carriers/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(code: string, options?: CallOptions): Promise<Carrier>;
    /**
     * Adds a carrier, or rewords one of the release under its code.
     *
     * `PUT /v1/admin/carriers/{code}`. Needs the secret key.
     * @param code lower case letters, digits and `_`, at most 40.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    put(code: string, body: CarrierInput, options?: CallOptions): Promise<Carrier>;
    /**
     * Takes away the shop's own entry; a carrier of the release is then as it came. Parcels
     * already sent keep their name and link.
     *
     * `DELETE /v1/admin/carriers/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  claims: {
    /**
     * The store's claims, newest first.
     *
     * `GET /v1/admin/claims`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `open`, `answered`, comma separated. */
      status?: string;
      /** An order's ID. */
      order?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<ClaimSummaryList>;
    /**
     * Answers an open claim. A replacement is an order of its own at no charge, which holds stock
     * and is shipped like any other; it never counts as a sale. A refund goes the way of
     * `orders.refund`.
     *
     * `POST /v1/admin/claims/{id}/answer`. Needs the secret key.
     * @param id the claim.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    answer(id: string, body: ClaimAnswerInput, options?: CallOptions): Promise<Order>;
  };
  claim: {
    /**
     * The reasons a claim can give: the release's and the shop's own, by code.
     *
     * `GET /v1/admin/claim_reasons`. Needs the secret key.
     */
    reasons_list(options?: CallOptions): Promise<ClaimReasonList>;
    /**
     * Adds a reason, or rewords one under its code.
     *
     * `PUT /v1/admin/claim_reasons/{code}`. Needs the secret key.
     * @param code lower case letters, digits and `_`, at most 40.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    reasons_put(code: string, body: ClaimReasonInput, options?: CallOptions): Promise<ClaimReason>;
    /**
     * Takes away the shop's own entry; a reason of the release is then as it came.
     *
     * `DELETE /v1/admin/claim_reasons/{code}`. Needs the secret key.
     * @param code its code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    reasons_delete(code: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  messages: {
    /**
     * The queued, sent, failed and skipped messages, newest first. A sign-in mail is never here.
     *
     * `GET /v1/admin/messages`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** only those of the last so many days, 1 to 365; left out, all. */
      days?: number;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `queued`, `sent`, `failed`, `skipped`, comma separated. */
      status?: string;
      /** Only mails of these kinds, such as `order_paid`, comma separated. */
      kind?: string;
      /** Only those about this order, shipment or other subject. */
      subject_id?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
    }, options?: CallOptions): Promise<MessageViewList>;
    /**
     * Queues a copy of a mail that was sent, failed or skipped. It is written from what is true
     * now: a mail whose news or link no longer holds is skipped as `stale`. Sign-in mails are
     * never stored, so none can be sent again.
     *
     * `POST /v1/admin/messages/{id}/resend`. Needs the secret key.
     * @param id the message's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    resend(id: string, options?: CallOptions): Promise<MessageView>;
    /**
     * One mail of the outbox. A sign-in mail is never here.
     *
     * `GET /v1/admin/messages/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<MessageView>;
  };
  mail: {
    /**
     * The mail that would go out now for one subject. Sends nothing and stores nothing.
     * Reads only.
     *
     * `POST /v1/admin/mail_previews`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    preview(body: PreviewInput, options?: CallOptions): Promise<Preview>;
    /**
     * The shop's own wording, by mail and language, with the `{fields}` each mail takes. A mail
     * with none set is listed once, with an empty `locale`.
     *
     * `GET /v1/admin/mail_wordings`. Needs the secret key.
     */
    wordings_list(options?: CallOptions): Promise<MailWordingList>;
    /**
     * Sets the shop's words for one mail in one language. A mail in `de-AT` takes `de-AT`, else
     * `de`. The shop's notes are printed as before.
     *
     * `PUT /v1/admin/mail_wordings/{kind}/{locale}`. Needs the secret key.
     * @param kind the mail, as `GET /mail_wordings` lists it.
     * @param locale BCP 47.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    wordings_put(kind: string, locale: string, body: Wording, options?: CallOptions): Promise<MailWording>;
    /**
     * Goes back to the release's own words.
     *
     * `DELETE /v1/admin/mail_wordings/{kind}/{locale}`. Needs the secret key.
     * @param kind the mail.
     * @param locale BCP 47, as it was set.
     */
    wordings_delete(kind: string, locale: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * Who asked for no more of a kind of mail, newest first. Only a hash of the address is
     * kept: ask with `email` whether one is here.
     *
     * `GET /v1/admin/mail_stops`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    stops_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `cart_reminder`, `review_request`, `back_in_stock`, comma separated. */
      kind?: string;
      /** Only this address's. */
      email?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<MailStopList>;
  };
  imports: {
    /**
     * Takes a file of up to 50 MB, one `{"put":"products","key":"..","body":{..}}` a line, and
     * runs each line as that resource's own `PUT`, in any order. A `stock` line, keyed
     * `sku@location` with the body of `POST /stock`, sets `on_hand` when it differs. Lines are
     * worked in file order; where nothing else orders a list, that is the order shown. Poll the
     * answer's import.
     *
     * `POST /v1/admin/imports`. Needs the secret key.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    create(body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, query?: {
      /** run every line and take it back: nothing is written. */
      dry_run?: boolean;
      /** hold the answer until the import ends or these seconds (1 to 20) are over. Two requests can wait at a time; further ones are answered at once, to be polled. */
      wait?: number;
    }, options?: CallOptions): Promise<Import>;
    /**
     * The store's imports, newest first.
     *
     * `GET /v1/admin/imports`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ImportList>;
    /**
     * One import and its counts.
     *
     * `GET /v1/admin/imports/{id}`. Needs the secret key.
     * @param id the import's ID.
     */
    get(id: string, options?: CallOptions): Promise<Import>;
    /**
     * What each line that has run came to, by line. Kept for 30 days. A line that changes nothing
     * is `unchanged` and records no warnings: sending a file again does not settle the earlier
     * ones.
     *
     * `GET /v1/admin/imports/{id}/results`. Needs the secret key.
     * @param id the import's ID.
     */
    results(id: string, query?: {
      /** only `written`, `unchanged`, `failed`, or `warned`: written with warnings. */
      status?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ImportResultList>;
    /**
     * Stops an import; what is written stays. One that has ended is answered as it is.
     *
     * `POST /v1/admin/imports/{id}/cancel`. Needs the secret key.
     * @param id the import's ID.
     */
    cancel(id: string, options?: CallOptions): Promise<Import>;
  };
  reports: {
    /**
     * Sales from the ledger, by day, week or month and market, by market or by product. A sale counts on the day
     * its order was placed (or charged, when that came later), a credit note on the day it was
     * written, a refund on the day the money went. An order never placed is left out. Days are of
     * the store's time zone.
     *
     * `GET /v1/admin/reports/sales`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    sales(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** `day` (default), `week`, `month`, `market` or `product`. */
      by?: string;
      /** only this market's code. */
      market?: string;
    }, options?: CallOptions): Promise<SalesReport>;
    /**
     * The same report as a CSV file, for a bookkeeper: amounts in major units.
     *
     * `GET /v1/admin/reports/sales.csv`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    sales_csv(query?: {
      /** as above. */
      from?: string;
      /** as above. */
      to?: string;
      /** as above. */
      by?: string;
      /** as above. */
      market?: string;
    }, options?: CallOptions): Promise<Response>;
    /**
     * Tax charged less tax credited, by delivery country and rate.
     *
     * `GET /v1/admin/reports/tax`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    tax(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** only this market's code. */
      market?: string;
    }, options?: CallOptions): Promise<TaxReport>;
    /**
     * Money sent back, by day, week or month, market and way of payment.
     *
     * `GET /v1/admin/reports/refunds`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    refunds(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** `day` (default), `week` or `month`. */
      by?: string;
      /** only this market's code. */
      market?: string;
    }, options?: CallOptions): Promise<RefundReport>;
    /**
     * What discounts took off the orders sold, by discount and code.
     *
     * `GET /v1/admin/reports/discounts`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    discounts(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** only this market's code. */
      market?: string;
    }, options?: CallOptions): Promise<DiscountReport>;
    /**
     * The products that sold the most units.
     *
     * `GET /v1/admin/reports/best_sellers`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    best_sellers(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** only this market's code. */
      market?: string;
      /** rows, 1 to 100, default 20. */
      limit?: number;
    }, options?: CallOptions): Promise<BestSellerReport>;
    /**
     * Products on sale that no order took in these days, the oldest first.
     *
     * `GET /v1/admin/reports/unsold`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    unsold(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** rows, 1 to 100, default 20. */
      limit?: number;
    }, options?: CallOptions): Promise<UnsoldReport>;
    /**
     * Stock that is counted and nearly gone, the lowest first.
     *
     * `GET /v1/admin/reports/low_stock`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    low_stock(query?: {
      /** list variants with at most this many free units, default 5. */
      at_most?: number;
      /** rows, 1 to 100, default 20. */
      limit?: number;
    }, options?: CallOptions): Promise<LowStockReport>;
    /**
     * What the goods on the shelf now cost, per place and currency, at the last cost paid for each
     * variant. `counts` says in words what is in it and what is not; variants without a cost are
     * counted beside the values.
     *
     * `GET /v1/admin/reports/stock_value`. Needs the secret key.
     */
    stock_value(options?: CallOptions): Promise<StockValueReport>;
    /**
     * Words shoppers searched for that found nothing, the most searched first.
     *
     * `GET /v1/admin/reports/searches`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    searches(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** rows, 1 to 100, default 20. */
      limit?: number;
    }, options?: CallOptions): Promise<SearchReport>;
    /**
     * Baskets with goods in them that were left, by the day last touched.
     *
     * `GET /v1/admin/reports/baskets_left`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    baskets_left(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** a basket counts after this long without a change, default 24. */
      idle_hours?: number;
    }, options?: CallOptions): Promise<LeftReport>;
    /**
     * Returns asked for, by the reason given.
     *
     * `GET /v1/admin/reports/returns`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    returns(query?: {
      /** the first day, `YYYY-MM-DD`; 29 days before `to` when not given. */
      from?: string;
      /** the last day, today when not given. At most 366 days. */
      to?: string;
      /** rows, 1 to 100, default 20. */
      limit?: number;
    }, options?: CallOptions): Promise<ReturnReasonReport>;
  };
  exports: {
    /**
     * Writes a list, with its own filters, to a file in the background. Poll the export for the
     * link, which works for 24 hours. A CSV cell that starts like a formula is led by `'`.
     *
     * `POST /v1/admin/exports`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    create(body: ExportInput, options?: CallOptions): Promise<Export>;
    /**
     * Exports, newest first. One is kept until a day after it finishes.
     *
     * `GET /v1/admin/exports`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `waiting`, `done`, `failed`, comma separated. */
      status?: string;
      /** Only exports of this list, such as `orders`. */
      resource?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<ExportList>;
    /**
     * One export.
     *
     * `GET /v1/admin/exports/{id}`. Needs the secret key.
     * @param id the export.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Export>;
    /**
     * The file of a finished export; the link is the only proof it asks.
     *
     * `GET /v1/export_files/{token}`. No key needed.
     * @param token from the export's `url`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    file(token: string, options?: CallOptions): Promise<Response>;
  };
  bulk: {
    /**
     * Prepares a change to many records: which they are and what would be refused. Nothing is
     * written until it is run. Each record is changed by its own `PATCH` or `PUT`, with that
     * call's checks and events. At most 10000 records.
     *
     * `POST /v1/admin/bulk_changes`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    create(body: BulkInput, options?: CallOptions): Promise<BulkChange>;
    /**
     * Bulk changes, newest first, each as reading one gives it. One is kept for 30 days.
     *
     * `GET /v1/admin/bulk_changes`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `preparing`, `ready`, `running`, `done`, `cancelled`, `failed`, comma separated. */
      status?: string;
      /** Only changes to these records, such as `products`. */
      resource?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<BulkChangeList>;
    /**
     * One bulk change and how far it is.
     *
     * `GET /v1/admin/bulk_changes/{id}`. Needs the secret key.
     * @param id the change.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<BulkChange>;
    /**
     * Its records.
     *
     * `GET /v1/admin/bulk_changes/{id}/records`. Needs the secret key.
     * @param id the change.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    records(id: string, query?: {
      /** `done`, `unchanged`, `refused`, `changed` or `would_be_refused`. */
      status?: string;
      limit?: number;
      cursor?: string;
    }, options?: CallOptions): Promise<BulkRecordList>;
    /**
     * Runs a change that is `ready`, on the records of its preview. One that changed since is
     * left alone and reported as `changed`.
     *
     * `POST /v1/admin/bulk_changes/{id}/run`. Needs the secret key.
     * @param id the change.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    run(id: string, options?: CallOptions): Promise<BulkChange>;
    /**
     * Stops a change; what is written stays.
     *
     * `POST /v1/admin/bulk_changes/{id}/cancel`. Needs the secret key.
     * @param id the change.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    cancel(id: string, options?: CallOptions): Promise<BulkChange>;
    /**
     * Prepares the change back for the records a finished change wrote: running it gives each
     * record the old values of the fields in `gives_back`. Run it like any other.
     *
     * `POST /v1/admin/bulk_changes/{id}/undo`. Needs the secret key.
     * @param id the change to undo.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    undo(id: string, options?: CallOptions): Promise<BulkChange>;
  };
  baskets: {
    /**
     * Every basket, the one changed last first. `value` adds up its lines at the prices last
     * shown to the shopper, before discounts, delivery and tax.
     *
     * `GET /v1/admin/baskets`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `open`, `quoted`, `completed`, `expired`, comma separated. */
      status?: string;
      /** Only this address's. */
      email?: string;
      /** A customer's ID. */
      customer?: string;
      /** A company's ID. */
      company?: string;
      /** Open baskets with something in them, not changed since this moment. */
      abandoned_since?: string;
      /** Lines worth at least this, in minor units. */
      value_min?: number;
      /** Lines worth at most this, in minor units. */
      value_max?: number;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `updated`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<BasketList>;
    /**
     * One of `baskets.list`.
     *
     * `GET /v1/admin/baskets/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<BasketDetail>;
  };
  refunds: {
    /**
     * Every refund, newest first.
     *
     * `GET /v1/admin/refunds`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `pending`, `done`, `failed`, comma separated. */
      status?: string;
      /** An order's ID. */
      order?: string;
      /** A payment's ID. */
      payment?: string;
      /** At least this, in minor units. */
      amount_min?: number;
      /** At most this, in minor units. */
      amount_max?: number;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<RefundRecordList>;
    /**
     * One of `refunds.list`.
     *
     * `GET /v1/admin/refunds/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<RefundRecord>;
  };
  shipments: {
    /**
     * Every parcel, the one sent last first.
     *
     * `GET /v1/admin/shipments`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `shipped`, `delivered`, `cancelled`, comma separated. */
      status?: string;
      /** An order's ID. */
      order?: string;
      /** As written on the shipment. */
      carrier?: string;
      /** The whole number. */
      tracking_number?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<ShipmentRecordList>;
    /**
     * One of `shipments.list`.
     *
     * `GET /v1/admin/shipments/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<ShipmentRecord>;
  };
  money: {
    /**
     * The money ledger, newest first: every charge, payment, refund and credit note.
     *
     * `GET /v1/admin/money_entries`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    entries_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `charge`, `payment`, `refund`, `credit_note`, comma separated. */
      kind?: string;
      /** An order's ID. */
      order?: string;
      /** A payment's ID. */
      payment?: string;
      /** A refund's ID. */
      refund?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<MoneyEntryList>;
  };
  private: {
    /**
     * Who read private data, newest first.
     *
     * `GET /v1/admin/private_access`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    access_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Who read. */
      actor?: string;
      /** The ID of what was read. */
      subject?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PrivateAccessList>;
  };
  keys: {
    /**
     * An API key, revoked or not. Never the key itself.
     *
     * `GET /v1/admin/keys/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<ApiKey>;
    /**
     * Revokes a key: every request with it is refused from now on. Idempotent.
     *
     * `DELETE /v1/admin/keys/{id}`. Needs the secret key.
     * @param id the key's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    revoke(id: string, options?: CallOptions): Promise<void>;
    /**
     * The store's API keys, oldest first, the revoked ones too. Never the key itself.
     *
     * `GET /v1/admin/keys`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ApiKeyList>;
    /**
     * Makes an API key and shows it, once. Among staff only an owner makes one that holds
     * `manage`.
     *
     * `POST /v1/admin/keys`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    create(body: ApiKeyInput, options?: CallOptions): Promise<NewApiKey>;
  };
  staff: {
    /**
     * A member of staff, by email address or ID.
     *
     * `GET /v1/admin/staff/{email}`. Needs the secret key.
     * @param email the address they sign in with, or the ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(email: string, options?: CallOptions): Promise<StaffMember>;
    /**
     * Invites a member of staff, or changes their name or role; a disabled person is active
     * again. They sign in with their own address, so no mail is sent. Only an owner, or a secret
     * key, makes or changes an owner, nobody gives a role with scopes they lack, and the last active owner keeps the role. Idempotent.
     *
     * `PUT /v1/admin/staff/{email}`. Needs the secret key.
     * @param email the address they sign in with.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     */
    put(email: string, body: StaffMemberInput, options?: CallOptions): Promise<StaffMember>;
    /**
     * Mails a 6-digit code to sign in to the admin. No link is mailed yet. The reply does not say
     * whether the address is known. Takes no key.
     *
     * `POST /v1/admin/sign_in/code`. No key needed.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    request_code(body: StaffCodeInput, options?: CallOptions): Promise<CodeSent>;
    /**
     * Signs in with the code or the link. Takes no key.
     *
     * `POST /v1/admin/sign_in`. No key needed.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `code_refused` (422 Code refused). Ask for a new code.
     * Refuses: `link_other_device` (409 Other device). Type the code, or open the link where it was asked for.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    sign_in(body: StaffSignInInput, options?: CallOptions): Promise<StaffSession>;
    /**
     * Who is signed in, and what they may do. Only for a session: a key has none.
     *
     * `GET /v1/admin/session`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    me(options?: CallOptions): Promise<StaffSessionInfo>;
    /**
     * Ends this session.
     *
     * `DELETE /v1/admin/session`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    sign_out(query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * The staff, by address.
     *
     * `GET /v1/admin/staff`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StaffMemberList>;
    /**
     * Stops a member of staff and ends their sessions at once. Not the last active owner.
     * Idempotent.
     *
     * `POST /v1/admin/staff/{email}/disable`. Needs the secret key.
     * @param email the address they sign in with.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     */
    disable(email: string, options?: CallOptions): Promise<StaffMember>;
  };
  audit: {
    /**
     * One entry of who changed what.
     *
     * `GET /v1/admin/audit/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<AuditEntry>;
    /**
     * Who changed what: one entry for every admin write that succeeded, newest first. An import
     * is one entry per run.
     *
     * `GET /v1/admin/audit`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Who did it: a member of staff's or a key's ID. */
      actor?: string;
      /** The ID of what was changed. */
      subject?: string;
      /** At or after this time or date. */
      since?: string;
      /** Before this time or date. */
      until?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<AuditEntryList>;
  };
  assets: {
    /**
     * Uploads a picture or a web font. The body is the file: JPEG, PNG or WebP, up to 20 MB and 40
     * megapixels, or a WOFF2 font up to 300 KB (for `brand.font.url`; kept as sent, no size),
     * typed by its content. A picture is turned upright and written anew, so that place, camera and other
     * hidden data are gone. The same file twice is one picture. Give `url` wherever the platform
     * takes a picture address. One picture is read at a time: on `unavailable` wait and try again.
     *
     * `POST /v1/admin/assets`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     * Refuses: `unavailable` (503 Unavailable). Retry shortly.
     */
    create(body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, query?: {
      /** its name in the address; path and odd characters are dropped. */
      name?: string;
    }, options?: CallOptions): Promise<Asset>;
    /**
     * Pictures, newest first.
     *
     * `GET /v1/admin/assets`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AssetList>;
    /**
     * One picture.
     *
     * `GET /v1/admin/assets/{id}`. Needs the secret key.
     * @param id the picture's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Asset>;
    /**
     * Deletes a picture that nothing names: no product, collection, page, menu, configurator,
     * setting or order.
     *
     * `DELETE /v1/admin/assets/{id}`. Needs the secret key.
     * @param id the picture's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `in_use` (409 In use). Take it off everything that names it, then delete it.
     */
    delete(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  media: {
    /**
     * A picture, as `url` gives it.
     *
     * `GET /media/{store}/{key}/{name}`. No key needed.
     * @param store part of the address.
     * @param key part of the address.
     * @param name part of the address.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    file(store: string, key: string, name: string, options?: CallOptions): Promise<Response>;
    /**
     * A photo of a review, as `photos[].url` gives it, while the review is published.
     *
     * `GET /media/{store}/{key}`. No key needed.
     * @param store part of the address.
     * @param key part of the address.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    review_photo(store: string, key: string, options?: CallOptions): Promise<Response>;
    /**
     * A picture at a smaller width, as `srcset` gives it.
     *
     * `GET /media/{store}/{key}/{name}/{width}`. No key needed.
     * @param store part of the address.
     * @param key part of the address.
     * @param name part of the address.
     * @param width in pixels.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    size(store: string, key: string, name: string, width: number, options?: CallOptions): Promise<Response>;
  };
  documents: {
    /**
     * The document as a PDF, or with `Accept: text/html` as a page to print. The holder of the
     * order's `Order-Token`, its customer and members of its company may read it, as `orders.get`.
     *
     * `GET /v1/orders/{id}/documents/{document_id}`. Any key of the store. Also reads the order or customer token.
     * @param id the order.
     * @param document_id the document's ID, from the order's `documents`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    get(id: string, document_id: string, options?: CallOptions): Promise<Response>;
    /**
     * Invoices and credit notes, newest first. Days are of the store's time zone.
     *
     * `GET /v1/admin/documents`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** the first day of issue, `YYYY-MM-DD`. */
      from?: string;
      /** the last day of issue. */
      to?: string;
      /** `invoice` or `credit_note`. */
      kind?: string;
      /** rows in a page. */
      limit?: number;
      /** from `page.next_cursor`. */
      cursor?: string;
    }, options?: CallOptions): Promise<DocumentRowList>;
    /**
     * The same as a CSV file, oldest first, for a bookkeeper: amounts in major units, positive on
     * credit notes too. Up to 50000 rows: narrow the days for more.
     *
     * `GET /v1/admin/documents.csv`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list_csv(query?: {
      /** as above. */
      from?: string;
      /** as above. */
      to?: string;
      /** as above. */
      kind?: string;
    }, options?: CallOptions): Promise<Response>;
    /**
     * Issues what an order lacks: for one confirmed before invoices were switched on, which gets
     * none by itself. Calling it again issues nothing more.
     *
     * `POST /v1/admin/orders/{id}/documents`. Needs the secret key.
     * @param id the order.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    issue(id: string, options?: CallOptions): Promise<Issued>;
  };
  work: {
    /**
     * The shop's stages, in order. None: no jobs are made.
     *
     * `GET /v1/admin/work_stages`. Needs the secret key.
     */
    stages_list(options?: CallOptions): Promise<Stages>;
    /**
     * Sets the whole list of stages. A stage left out is archived: jobs keep its name until they
     * move. Orders placed from then on get a job for each line that needs work.
     *
     * `PUT /v1/admin/work_stages`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    stages_set(body: StagesInput, options?: CallOptions): Promise<Stages>;
  };
  jobs: {
    /**
     * The board: jobs, newest first or by due day. One whose order was cancelled, or whose line
     * was taken off the order whole, is not on it, also when asked for by order; `jobs.get` still
     * answers it.
     *
     * `GET /v1/admin/jobs`. Needs the secret key.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Stage codes, comma separated. */
      stage?: string;
      /** Who has it. */
      person?: string;
      /** An order's ID. */
      order?: string;
      /** Due on or before this day. */
      due_to?: string;
      /** Waiting for a part. */
      waiting?: boolean;
      /** A part is past its expected day. */
      late?: boolean;
      /** At a ready stage. */
      ready?: boolean;
      /** Units of the line are still to be sent. */
      open?: boolean;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`, `due`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<JobList>;
    /**
     * Makes the missing jobs of an order: for orders placed before the shop had stages.
     *
     * `POST /v1/admin/jobs`. Needs the secret key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    create(body: JobCreate, options?: CallOptions): Promise<OrderJobs>;
    /**
     * One job with its history, parts, measurements and note.
     *
     * `GET /v1/admin/jobs/{id}`. Needs the secret key.
     * @param id the job.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<JobDetail>;
    /**
     * Changes who has it, the due day, the place, measurements, note, or the day the shopper reads.
     * A field left out stays; empty text clears it.
     *
     * `PATCH /v1/admin/jobs/{id}`. Needs the secret key.
     * @param id the job.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update(id: string, body: JobChange, options?: CallOptions): Promise<JobDetail>;
    /**
     * Moves a job to a stage. A `ready` stage says the line is ready to send.
     *
     * `POST /v1/admin/jobs/{id}/stage`. Needs the secret key.
     * @param id the job.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    stage(id: string, body: JobStage, options?: CallOptions): Promise<JobDetail>;
    /**
     * A part the job waits for. A later `expected_on` moves the job's due day with it, never the
     * shopper's.
     *
     * `POST /v1/admin/jobs/{id}/parts`. Needs the secret key.
     * @param id the job.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    add_part(id: string, body: PartInput, options?: CallOptions): Promise<JobDetail>;
    /**
     * Changes a part, or says it arrived.
     *
     * `PATCH /v1/admin/jobs/{id}/parts/{part_id}`. Needs the secret key.
     * @param id the job.
     * @param part_id `parts[].id`.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update_part(id: string, part_id: string, body: PartChange, options?: CallOptions): Promise<JobDetail>;
  };
  admin: {
    /**
     * What this key or session is and may do: the first call to make. Every kind of key and
     * signed-in staff.
     *
     * `GET /v1/admin/me`. Any key of the store. Also reads the customer token.
     * Refuses: `invalid_key` (401 Invalid key). Send Authorization: Bearer with a key of this store.
     */
    me(options?: CallOptions): Promise<Myself>;
  };
  problems: {
    /**
     * Every refusal this server answers: its code, meaning, status and the way out.
     *
     * `GET /v1/problems`. Any key of the store. Also reads the customer token.
     */
    list(options?: CallOptions): Promise<Problems>;
  };
  installation: {
    /**
     * The health of the installation as a whole.
     *
     * `GET /v1/admin/installation`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    health(options?: CallOptions): Promise<InstallationHealth>;
  };
  stores: {
    /**
     * The installation's stores, by handle.
     *
     * `GET /v1/admin/stores`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Stores whose handle or name holds this. */
      q?: string;
      /** Only these. One or several of `open`, `closed`, comma separated. */
      status?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `handle`, `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<HostedStoreList>;
    /**
     * Makes a store with its storefront `main`, its first owner and its first secret key. The
     * key is shown only here. The owner signs in with a code sent to their address.
     *
     * `POST /v1/admin/stores`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    create(body: HostedStoreInput, options?: CallOptions): Promise<NewStore>;
    /**
     * One store.
     *
     * `GET /v1/admin/stores/{store}`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    get(store: string, options?: CallOptions): Promise<HostedStore>;
    /**
     * Renames a store.
     *
     * `PATCH /v1/admin/stores/{store}`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    update(store: string, body: HostedStorePatch, options?: CallOptions): Promise<HostedStore>;
    /**
     * Closes a store: its keys and staff sessions are refused from now on. Nothing is deleted,
     * and what a payment provider still reports about its orders is recorded. Idempotent.
     *
     * `POST /v1/admin/stores/{store}/close`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    close(store: string, options?: CallOptions): Promise<HostedStore>;
    /**
     * Opens a closed store again. Idempotent.
     *
     * `POST /v1/admin/stores/{store}/reopen`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    reopen(store: string, options?: CallOptions): Promise<HostedStore>;
    /**
     * Invites an owner: the address can sign in as one. Idempotent.
     *
     * `POST /v1/admin/stores/{store}/owners`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    invite_owner(store: string, body: OwnerInput, options?: CallOptions): Promise<StaffMember>;
    /**
     * Makes a store's first key of a kind and shows it, once. Refused while the store has a live
     * key of that kind: from then on its own staff and keys make them.
     *
     * `POST /v1/admin/stores/{store}/keys`. Needs the secret key.
     * @param store its handle or ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    first_key(store: string, body: ApiKeyInput, options?: CallOptions): Promise<NewApiKey>;
  };
  planned: {
    /**
     * Planned changes, newest first.
     *
     * `GET /v1/admin/planned_changes`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     */
    changes_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `planned`, `done`, `refused`, `cancelled`, comma separated. */
      status?: string;
      /** Such as `products.put`. */
      operation?: string;
      /** Part of the handle, the code or the note. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`, `at`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PlannedChangeList>;
    /**
     * Plans a change. It is tried now and taken back: what the operation itself would refuse is
     * refused here with the operation's own problem. At `at` it is made as whoever planned it. A key
     * revoked by then, or a record that no longer allows it, leaves it `refused` with the reason.
     * Changes of one record are made in the order of their times: a later one waits while an earlier
     * one is still being tried.
     * Events: `planned_change.done` and `planned_change.refused`.
     *
     * `POST /v1/admin/planned_changes`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     */
    changes_create(body: PlannedChangeInput, options?: CallOptions): Promise<PlannedChange>;
    /**
     * One planned change.
     *
     * `GET /v1/admin/planned_changes/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    changes_get(id: string, options?: CallOptions): Promise<PlannedChange>;
    /**
     * Rewrites a change that is still `planned`, tried again as when it was planned; it then runs
     * as whoever rewrote it.
     *
     * `PUT /v1/admin/planned_changes/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     */
    changes_put(id: string, body: PlannedChangeInput, options?: CallOptions): Promise<PlannedChange>;
    /**
     * Cancels a change that is still `planned`, or clears a `refused` one from the checkup. It stays
     * listed as `cancelled`.
     *
     * `DELETE /v1/admin/planned_changes/{id}`. Needs the secret key.
     * @param id its ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    changes_delete(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  suppliers: {
    /**
     * Suppliers, newest first. Publishable keys reach none of this: costs need a secret key.
     *
     * `GET /v1/admin/suppliers`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Suppliers whose name or code holds this. */
      q?: string;
      /** Only these. One or several of `active`, `archived`, comma separated. */
      status?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<SupplierList>;
    /**
     * Adds a supplier.
     *
     * `POST /v1/admin/suppliers`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    create(body: SupplierInput, options?: CallOptions): Promise<Supplier>;
    /**
     * One supplier.
     *
     * `GET /v1/admin/suppliers/{id}`. Needs the secret key.
     * @param id the supplier's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Supplier>;
    /**
     * Replaces a supplier's details. What it sells stays.
     *
     * `PUT /v1/admin/suppliers/{id}`. Needs the secret key.
     * @param id the supplier's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(id: string, body: SupplierInput, options?: CallOptions): Promise<Supplier>;
    /**
     * Removes a supplier. One that has purchase orders is archived instead, and the reply says so.
     *
     * `DELETE /v1/admin/suppliers/{id}`. Needs the secret key.
     * @param id the supplier's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(id: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<SupplierRemoved>;
    /**
     * What a supplier sells, by SKU.
     *
     * `GET /v1/admin/suppliers/{id}/items`. Needs the secret key.
     * @param id the supplier's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    items_list(id: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<SupplierItemList>;
    /**
     * Says that a supplier sells a variant, or changes on what terms. Idempotent. With
     * `preferred`, no other supplier of the variant stays preferred.
     *
     * `PUT /v1/admin/suppliers/{id}/items/{sku}`. Needs the secret key.
     * @param id the supplier's ID.
     * @param sku the variant's SKU.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    items_put(id: string, sku: string, body: SupplierItemInput, options?: CallOptions): Promise<SupplierItem>;
    /**
     * Says that a supplier no longer sells a variant.
     *
     * `DELETE /v1/admin/suppliers/{id}/items/{sku}`. Needs the secret key.
     * @param id the supplier's ID.
     * @param sku the variant's SKU.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    items_delete(id: string, sku: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  purchase: {
    /**
     * Purchase orders, newest first.
     *
     * `GET /v1/admin/purchase_orders`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    orders_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Only these. One or several of `draft`, `ordered`, `part_received`, `received`, `cancelled`, comma separated. */
      status?: string;
      /** A supplier's ID. */
      supplier?: string;
      /** Goods to arrive at the location of this code. */
      location?: string;
      /** An order number such as `PO-1001`, or part of the reference. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<PurchaseOrderList>;
    /**
     * Starts a draft. A line with a SKU takes the supplier's code and cost when it gives none.
     *
     * `POST /v1/admin/purchase_orders`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    orders_create(body: PurchaseOrderInput, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * One purchase order.
     *
     * `GET /v1/admin/purchase_orders/{id}`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    orders_get(id: string, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * Replaces a draft, lines and all. After `ordered`, send every line with its `id`: a quantity
     * may only fall, to what has arrived at the least; `expected_on`, `reference` and `notes`
     * change; everything else stays.
     *
     * `PUT /v1/admin/purchase_orders/{id}`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    orders_put(id: string, body: PurchaseOrderInput, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * Marks a draft as ordered. The goods then count as incoming.
     *
     * `POST /v1/admin/purchase_orders/{id}/order`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    orders_order(id: string, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * Cancels an order that is not wholly received. What has arrived stays in stock.
     *
     * `POST /v1/admin/purchase_orders/{id}/cancel`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    orders_cancel(id: string, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * Books what has arrived. Needs `Idempotency-Key`. Good units raise the stock of the order's
     * location at once; damaged ones are only counted on the order.
     *
     * `POST /v1/admin/purchase_orders/{id}/receive`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `invalid_state` (409 Invalid state). Read the resource again: it cannot take this now.
     */
    orders_receive(id: string, body: PurchaseReceiptInput, options?: CallOptions): Promise<PurchaseOrder>;
    /**
     * The order as a PDF, to send to the supplier.
     *
     * `GET /v1/admin/purchase_orders/{id}/document`. Needs the secret key.
     * @param id the order's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    orders_document(id: string, options?: CallOptions): Promise<Response>;
  };
  reorder: {
    /**
     * Variants at their point to order again or below, by SKU, with how many to order and of whom.
     * A point or quantity not set by hand is worked out: what sold in the last `days` days, spread
     * over the supplier's longest lead days (point) and over `cover_days` (quantity). Every row
     * shows the numbers used. Only active variants whose stock is counted.
     *
     * `GET /v1/admin/reorder`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** days of sales to look at, 1 to 365, default 90. */
      days?: number;
      /** days a worked-out quantity should last, 1 to 365, default 30. */
      cover_days?: number;
      /** only what would be ordered of the supplier with this ID. */
      supplier?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ReorderAdviceList>;
    /**
     * Makes a draft purchase order for each supplier of everything the list shows as short, in
     * that supplier's currency; more than 500 lines make a second draft. Needs `Idempotency-Key`.
     * Units in drafts count as coming, so pressing again orders nothing twice. What gets no order
     * is named in `left_out`. Nothing is sent to a supplier.
     *
     * `POST /v1/admin/reorder/orders`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    orders(body: ReorderInput, options?: CallOptions): Promise<ReorderRun>;
    /**
     * One variant's point and quantity to order again, whether it is short or not.
     *
     * `GET /v1/admin/reorder/rules/{sku}`. Needs the secret key.
     * @param sku the variant's SKU.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    rules_get(sku: string, query?: {
      /** days of sales to look at, 1 to 365, default 90. */
      days?: number;
      /** days a worked-out quantity should last, 1 to 365, default 30. */
      cover_days?: number;
    }, options?: CallOptions): Promise<ReorderAdvice>;
    /**
     * Sets a variant's point, its quantity or both by hand. What is left out is worked out from
     * sales. Idempotent.
     *
     * `PUT /v1/admin/reorder/rules/{sku}`. Needs the secret key.
     * @param sku the variant's SKU.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    rules_put(sku: string, body: ReorderRuleInput, options?: CallOptions): Promise<ReorderAdvice>;
    /**
     * Takes back what was set by hand: both are worked out from sales again.
     *
     * `DELETE /v1/admin/reorder/rules/{sku}`. Needs the secret key.
     * @param sku the variant's SKU.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    rules_delete(sku: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
  };
  search: {
    /**
     * The terms that have pinned or hidden products.
     *
     * `GET /v1/admin/search_pins`. Needs the secret key.
     * Refuses: `bad_request` (400 Bad request). Check the path, query and headers against /openapi.json.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    pins_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** Terms that start with this. */
      q?: string;
      /** Made at or after this moment, such as `2026-01-05T09:00:00Z`. */
      created_since?: string;
      /** Made at or before this moment. */
      created_until?: string;
      /** Changed at or after this moment. */
      updated_since?: string;
      /** One of `created`, `oldest`; the first is the default. */
      sort?: string;
    }, options?: CallOptions): Promise<SearchPinList>;
    /**
     * What one term pins and hides.
     *
     * `GET /v1/admin/search_pins/{term}`. Needs the secret key.
     * @param term the words, as a shopper would type them.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    pins_get(term: string, options?: CallOptions): Promise<SearchPin>;
    /**
     * Sets what one term pins and hides. Idempotent. The term is cleaned as a search cleans it
     * (case, accents, plural) and also applies to searches for a same word. Pinned products come
     * first by relevance, in this order, while they can be sold and pass the shopper's filters,
     * whether or not they hold the words. Hidden ones leave the results of this term only.
     *
     * `PUT /v1/admin/search_pins/{term}`. Needs the secret key.
     * @param term the words, as a shopper would type them.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     */
    pins_put(term: string, body: SearchPinInput, options?: CallOptions): Promise<SearchPin>;
    /**
     * Removes what one term pins and hides.
     *
     * `DELETE /v1/admin/search_pins/{term}`. Needs the secret key.
     * @param term the words, as a shopper would type them.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    pins_delete(term: string, query?: {
      /** true: answer what this would do (`would`, `changed`, `events`, `before`, `after`) and write nothing. */
      dry_run?: boolean;
    }, options?: CallOptions): Promise<void>;
    /**
     * From a search that found nothing to an answer: pins more products under the term, names a
     * word that means the same, or both. `same_as` is added to the store's lists of same words
     * only when the term is in none, and needs the `manage` scope.
     *
     * `POST /v1/admin/search_pins/{term}/pin`. Needs the secret key.
     * @param term the words, as a shopper would type them.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    pins_pin(term: string, body: SearchPinAdd, options?: CallOptions): Promise<SearchPin>;
  };
  clock: {
    /**
     * Whether this shop's time may be moved on, and how far it has been.
     *
     * `GET /v1/admin/test_clock`. Needs the secret key.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    get(options?: CallOptions): Promise<TestClock>;
    /**
     * Moves a test shop's time on, then runs the due jobs once and says what happened.
     *
     * Every moment the store holds becomes that much older (dates by whole days as the hours add
     * up), so reservations end, reminders and review requests go out, and quotes, codes and gift
     * cards expire. Kept as they are: keys, staff sessions, the audit, idempotency keys and the
     * day of an exchange rate. A signed link or token that carries its own end keeps it.
     * Only for a test shop: the installation sets `TEST_CLOCK_ENABLED=true`, takes no live
     * payments, and the store never had a live provider account or money taken by a real
     * provider on the server's keys. Time cannot be moved back.
     *
     * As after a server that was down, what is long past is not told: a reminder or review request
     * more than 3 days late is not sent, and an offer that ran out more than 3 days ago writes no
     * `quote.expired`. To see each of them, move in steps of 3 days at most.
     *
     * `POST /v1/admin/test_clock/advance`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `not_offered` (409 Not offered). This is not available here; choose another way.
     */
    advance(body: TestClockAdvance, options?: CallOptions): Promise<TestClockRun>;
  };
}

export const operations: Record<string, Record<string, Operation>> = {
  store: {
    get: {"method":"GET","path":"/v1/store","query":true,"tokens":["customer"]},
    cart_drawer: {"method":"GET","path":"/v1/cart_drawer","query":true,"tokens":["customer"]},
    checkout_words: {"method":"GET","path":"/v1/checkout_words","query":true,"tokens":["customer"]},
    llms: {"method":"GET","path":"/llms.txt","response":"raw"},
    llms_parts: {"method":"GET","path":"/llms/parts.md","response":"raw"},
    guide: {"method":"GET","path":"/v1/guide","tokens":["customer"],"response":"raw"},
    blueprint: {"method":"GET","path":"/v1/blueprint","tokens":["customer"]},
    checkup: {"method":"GET","path":"/v1/admin/checkup","query":true},
  },
  storefronts: {
    list: {"method":"GET","path":"/v1/admin/storefronts","query":true},
    get: {"method":"GET","path":"/v1/admin/storefronts/{code}"},
    put: {"method":"PUT","path":"/v1/admin/storefronts/{code}","body":"json","idempotent":true},
  },
  markets: {
    list: {"method":"GET","path":"/v1/admin/markets","query":true},
    get: {"method":"GET","path":"/v1/admin/markets/{code}"},
    put: {"method":"PUT","path":"/v1/admin/markets/{code}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/markets/{code}","query":true,"idempotent":true,"response":"none"},
  },
  settings: {
    get: {"method":"GET","path":"/v1/admin/settings"},
    put: {"method":"PUT","path":"/v1/admin/settings","body":"json","idempotent":true},
  },
  products: {
    list: {"method":"GET","path":"/v1/products","query":true,"tokens":["customer"]},
    suggest: {"method":"GET","path":"/v1/products/suggest","query":true,"tokens":["customer"]},
    get: {"method":"GET","path":"/v1/products/{handle}","query":true,"tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/products","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/products/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/products/{handle}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/products/{handle}","query":true,"idempotent":true,"response":"none"},
    configurator: {"method":"GET","path":"/v1/products/{handle}/configurator","query":true,"tokens":["customer"]},
    configure: {"method":"POST","path":"/v1/products/{handle}/configure","body":"json","tokens":["customer"]},
    alternatives: {"method":"POST","path":"/v1/products/{handle}/alternatives","body":"json","query":true,"tokens":["customer"]},
    reviews: {"method":"GET","path":"/v1/products/{handle}/reviews","query":true,"tokens":["customer"]},
    stock_alert: {"method":"POST","path":"/v1/products/{handle}/stock_alerts","body":"json","tokens":["customer"],"idempotent":true},
  },
  collections: {
    list: {"method":"GET","path":"/v1/collections","query":true,"tokens":["customer"]},
    get: {"method":"GET","path":"/v1/collections/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/collections","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/collections/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/collections/{handle}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/collections/{handle}","query":true,"idempotent":true,"response":"none"},
  },
  attributes: {
    list: {"method":"GET","path":"/v1/admin/attributes","query":true},
    get: {"method":"GET","path":"/v1/admin/attributes/{code}"},
    put: {"method":"PUT","path":"/v1/admin/attributes/{code}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/attributes/{code}","query":true,"idempotent":true,"response":"none"},
  },
  bundles: {
    list: {"method":"GET","path":"/v1/admin/bundles","query":true},
    get: {"method":"GET","path":"/v1/admin/bundles/{key}"},
    put: {"method":"PUT","path":"/v1/admin/bundles/{key}","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/bundles/{key}","query":true,"idempotent":true,"response":"none"},
    shown: {"method":"GET","path":"/v1/bundles/{key}","query":true,"tokens":["customer"]},
  },
  price: {
    lists_list: {"method":"GET","path":"/v1/admin/price_lists","query":true},
    status_get: {"method":"GET","path":"/v1/admin/price_status"},
    problems_list: {"method":"GET","path":"/v1/admin/price_problems","query":true},
    problems_retry: {"method":"POST","path":"/v1/admin/price_problems/retry","idempotent":true},
    lists_get: {"method":"GET","path":"/v1/admin/price_lists/{code}","query":true},
    lists_put: {"method":"PUT","path":"/v1/admin/price_lists/{code}","body":"json","query":true,"idempotent":true},
    lists_delete: {"method":"DELETE","path":"/v1/admin/price_lists/{code}","query":true,"idempotent":true,"response":"none"},
    history_list: {"method":"GET","path":"/v1/admin/price_history","query":true},
  },
  quantity: {
    rules_list: {"method":"GET","path":"/v1/admin/quantity_rules","query":true},
    rules_get: {"method":"GET","path":"/v1/admin/quantity_rules/{key}"},
    rules_put: {"method":"PUT","path":"/v1/admin/quantity_rules/{key}","body":"json","query":true,"idempotent":true},
    rules_delete: {"method":"DELETE","path":"/v1/admin/quantity_rules/{key}","query":true,"idempotent":true,"response":"none"},
  },
  me: {
    prescriptions: {"method":"GET","path":"/v1/me/prescriptions","tokens":["customer"],"needs":[["customer"]]},
    save_prescription: {"method":"POST","path":"/v1/me/prescriptions","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    prescription: {"method":"GET","path":"/v1/me/prescriptions/{id}","tokens":["customer"],"needs":[["customer"]]},
    change_prescription: {"method":"PATCH","path":"/v1/me/prescriptions/{id}","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    remove_prescription: {"method":"DELETE","path":"/v1/me/prescriptions/{id}","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    prescription_file: {"method":"GET","path":"/v1/me/prescriptions/{id}/file","tokens":["customer"],"needs":[["customer"]],"response":"raw"},
    file: {"method":"GET","path":"/v1/me/files/{id}","tokens":["customer"],"needs":[["customer"]],"response":"raw"},
    company: {"method":"GET","path":"/v1/me/company","query":true,"tokens":["customer"],"needs":[["customer"]]},
    select_company: {"method":"POST","path":"/v1/me/company/select","body":"json","tokens":["cart","customer"],"needs":[["customer"]],"idempotent":true},
    add_member: {"method":"POST","path":"/v1/me/company/members","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    set_member: {"method":"PUT","path":"/v1/me/company/members/{customer_id}","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    remove_member: {"method":"DELETE","path":"/v1/me/company/members/{customer_id}","query":true,"tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    accept_invite: {"method":"POST","path":"/v1/me/invites/{id}/accept","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    decline_invite: {"method":"POST","path":"/v1/me/invites/{id}/decline","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    revoke_invite: {"method":"DELETE","path":"/v1/me/invites/{id}","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    company_locations: {"method":"GET","path":"/v1/me/company/locations","tokens":["customer"],"needs":[["customer"]]},
    credit: {"method":"GET","path":"/v1/me/credit","query":true,"tokens":["customer"],"needs":[["customer"]]},
    add_review_photo: {"method":"POST","path":"/v1/me/reviews/{id}/photos","body":"raw","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    review_photo: {"method":"GET","path":"/v1/me/reviews/{id}/photos/{photo}","tokens":["customer"],"needs":[["customer"]],"response":"raw"},
    get: {"method":"GET","path":"/v1/me","tokens":["customer"],"needs":[["customer"]]},
    update: {"method":"PATCH","path":"/v1/me","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/me","query":true,"tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    export: {"method":"GET","path":"/v1/me/export","tokens":["customer"],"needs":[["customer"]]},
    addresses: {"method":"GET","path":"/v1/me/addresses","tokens":["customer"],"needs":[["customer"]]},
    add_address: {"method":"POST","path":"/v1/me/addresses","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    set_address: {"method":"PUT","path":"/v1/me/addresses/{id}","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    remove_address: {"method":"DELETE","path":"/v1/me/addresses/{id}","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    carts: {"method":"GET","path":"/v1/me/carts","tokens":["customer"],"needs":[["customer"]]},
    change_email: {"method":"POST","path":"/v1/me/email","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    confirm_email: {"method":"POST","path":"/v1/me/email/confirm","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    approvals: {"method":"GET","path":"/v1/me/approvals","query":true,"tokens":["customer"],"needs":[["customer"]]},
    order_lists: {"method":"GET","path":"/v1/me/order_lists","tokens":["customer"],"needs":[["customer"]]},
    order_lists_create: {"method":"POST","path":"/v1/me/order_lists","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    order_lists_get: {"method":"GET","path":"/v1/me/order_lists/{id}","tokens":["customer"],"needs":[["customer"]]},
    order_lists_put: {"method":"PUT","path":"/v1/me/order_lists/{id}","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    order_lists_delete: {"method":"DELETE","path":"/v1/me/order_lists/{id}","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    order_lists_cart: {"method":"POST","path":"/v1/me/order_lists/{id}/cart","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    order_lists_from_order: {"method":"POST","path":"/v1/me/orders/{id}/order_list","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    orders: {"method":"GET","path":"/v1/me/orders","query":true,"tokens":["customer"],"needs":[["customer"]]},
    quotes: {"method":"GET","path":"/v1/me/quotes","query":true,"tokens":["customer"],"needs":[["customer"]]},
  },
  prescription: {
    rule: {"method":"GET","path":"/v1/prescription_rule","tokens":["customer"]},
    rules_get: {"method":"GET","path":"/v1/admin/prescription_rules"},
    rules_set: {"method":"PUT","path":"/v1/admin/prescription_rules","body":"json","idempotent":true},
  },
  customers: {
    prescriptions: {"method":"GET","path":"/v1/admin/customers/{id}/prescriptions"},
    save_prescription: {"method":"POST","path":"/v1/admin/customers/{id}/prescriptions","body":"json","query":true,"idempotent":true},
    credit: {"method":"GET","path":"/v1/admin/customers/{id}/credit","query":true},
    change_credit: {"method":"POST","path":"/v1/admin/customers/{id}/credit","body":"json","query":true,"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/customers","query":true},
    create: {"method":"POST","path":"/v1/admin/customers","body":"json","query":true,"idempotent":true},
    get: {"method":"GET","path":"/v1/admin/customers/{id}","query":true},
    put: {"method":"PUT","path":"/v1/admin/customers/{id}","body":"json","query":true,"idempotent":true},
    update: {"method":"PATCH","path":"/v1/admin/customers/{id}","body":"json","query":true,"idempotent":true},
    addresses: {"method":"GET","path":"/v1/admin/customers/{id}/addresses"},
    add_address: {"method":"POST","path":"/v1/admin/customers/{id}/addresses","body":"json","query":true,"idempotent":true},
    get_address: {"method":"GET","path":"/v1/admin/customers/{id}/addresses/{address}"},
    put_address: {"method":"PUT","path":"/v1/admin/customers/{id}/addresses/{address}","body":"json","query":true,"idempotent":true},
    remove_address: {"method":"DELETE","path":"/v1/admin/customers/{id}/addresses/{address}","query":true,"idempotent":true,"response":"none"},
    end_sessions: {"method":"DELETE","path":"/v1/admin/customers/{id}/sessions","query":true,"idempotent":true},
    merge: {"method":"POST","path":"/v1/admin/customers/{id}/merge","body":"json","query":true,"idempotent":true},
    export: {"method":"GET","path":"/v1/admin/customers/{id}/export"},
    erase: {"method":"POST","path":"/v1/admin/customers/{id}/erase","body":"json","query":true,"idempotent":true},
  },
  prescriptions: {
    get: {"method":"GET","path":"/v1/admin/prescriptions/{id}"},
    delete: {"method":"DELETE","path":"/v1/admin/prescriptions/{id}","query":true,"idempotent":true,"response":"none"},
    file: {"method":"GET","path":"/v1/admin/prescriptions/{id}/file","response":"raw"},
  },
  files: {
    create: {"method":"POST","path":"/v1/files","body":"raw","query":true,"tokens":["cart","order","customer"],"needs":[["cart"],["order"]],"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/files/{id}","query":true,"tokens":["cart","order","customer"],"needs":[["cart"],["order"]],"idempotent":true},
    get: {"method":"GET","path":"/v1/admin/files/{id}","response":"raw"},
    list: {"method":"GET","path":"/v1/admin/files","query":true},
  },
  orders: {
    private_answers: {"method":"GET","path":"/v1/admin/orders/{id}/private_answers"},
    get: {"method":"GET","path":"/v1/orders/{id}","tokens":["order","customer"],"needs":[["order"],["customer"]]},
    pay: {"method":"POST","path":"/v1/orders/{id}/pay","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    cancel: {"method":"POST","path":"/v1/orders/{id}/cancel","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    answer: {"method":"POST","path":"/v1/orders/{id}/answers","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    request_return: {"method":"POST","path":"/v1/orders/{id}/returns","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    claim: {"method":"POST","path":"/v1/orders/{id}/claims","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    line_answers: {"method":"GET","path":"/v1/orders/{id}/lines/{line_id}/answers","tokens":["order","customer"],"needs":[["order"],["customer"]]},
    reorder: {"method":"POST","path":"/v1/orders/{id}/reorder","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    ship: {"method":"POST","path":"/v1/admin/orders/{id}/ship","body":"json","idempotent":true},
    ready: {"method":"POST","path":"/v1/admin/orders/{id}/shipments/{shipment_id}/ready","idempotent":true},
    deliver: {"method":"POST","path":"/v1/admin/orders/{id}/shipments/{shipment_id}/deliver","idempotent":true},
    edit_shipment: {"method":"PATCH","path":"/v1/admin/orders/{id}/shipments/{shipment_id}","body":"json","idempotent":true},
    cancel_shipment: {"method":"POST","path":"/v1/admin/orders/{id}/shipments/{shipment_id}/cancel","idempotent":true},
    track_shipment: {"method":"POST","path":"/v1/admin/orders/{id}/shipments/{shipment_id}/events","body":"json","idempotent":true},
    intake: {"method":"POST","path":"/v1/admin/orders/{id}/intake","body":"json","idempotent":true},
    answer_need: {"method":"POST","path":"/v1/admin/orders/{id}/needs/{need}/answer","body":"json","idempotent":true},
    replace_answer: {"method":"POST","path":"/v1/admin/orders/{id}/answers/{field}/replace","body":"json","idempotent":true},
    waive_need: {"method":"POST","path":"/v1/admin/orders/{id}/needs/{need}/waive","body":"json","idempotent":true},
    open_claim: {"method":"POST","path":"/v1/admin/orders/{id}/claims","body":"json","idempotent":true},
    list: {"method":"GET","path":"/v1/admin/orders","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/orders/{id}","query":true},
    confirm: {"method":"POST","path":"/v1/admin/orders/{id}/confirm","body":"json","idempotent":true},
    admin_cancel: {"method":"POST","path":"/v1/admin/orders/{id}/cancel","body":"json","idempotent":true},
    change: {"method":"POST","path":"/v1/admin/orders/{id}/change","body":"json","idempotent":true},
    refund: {"method":"POST","path":"/v1/admin/orders/{id}/refund","body":"json","idempotent":true},
    mark_paid: {"method":"POST","path":"/v1/admin/orders/{id}/mark_paid","body":"json","idempotent":true},
    hold: {"method":"POST","path":"/v1/admin/orders/{id}/hold","body":"json","idempotent":true},
    release_hold: {"method":"POST","path":"/v1/admin/orders/{id}/release_hold","body":"json","idempotent":true},
    capture: {"method":"POST","path":"/v1/orders/{id}/capture","body":"json","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    release: {"method":"POST","path":"/v1/orders/{id}/release","tokens":["order","customer"],"needs":[["order"],["customer"]],"idempotent":true},
    note: {"method":"POST","path":"/v1/admin/orders/{id}/note","body":"json","idempotent":true},
    edit_note: {"method":"PATCH","path":"/v1/admin/orders/{id}/notes/{note_id}","body":"json","idempotent":true},
    delete_note: {"method":"DELETE","path":"/v1/admin/orders/{id}/notes/{note_id}","query":true,"idempotent":true},
    waive_refund: {"method":"POST","path":"/v1/admin/orders/{id}/needs/refund_due/waive","idempotent":true},
    progress: {"method":"GET","path":"/v1/orders/{id}/progress","tokens":["order","customer"],"needs":[["order"],["customer"]]},
  },
  companies: {
    apply: {"method":"POST","path":"/v1/companies","body":"json","tokens":["customer"],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/companies","query":true},
    create: {"method":"POST","path":"/v1/admin/companies","body":"json","query":true,"idempotent":true},
    get: {"method":"GET","path":"/v1/admin/companies/{id}","query":true},
    update: {"method":"PATCH","path":"/v1/admin/companies/{id}","body":"json","query":true,"idempotent":true},
    invite: {"method":"POST","path":"/v1/admin/companies/{id}/invites","body":"json","query":true,"idempotent":true},
    set_member: {"method":"PUT","path":"/v1/admin/companies/{id}/members/{customer_id}","body":"json","query":true,"idempotent":true},
    remove_member: {"method":"DELETE","path":"/v1/admin/companies/{id}/members/{customer_id}","query":true,"idempotent":true,"response":"none"},
    approve: {"method":"POST","path":"/v1/admin/companies/{id}/approve","query":true,"idempotent":true},
    reject: {"method":"POST","path":"/v1/admin/companies/{id}/reject","query":true,"idempotent":true},
    suspend: {"method":"POST","path":"/v1/admin/companies/{id}/suspend","query":true,"idempotent":true},
    terms: {"method":"PUT","path":"/v1/admin/companies/{id}/terms","body":"json","query":true,"idempotent":true},
    addresses: {"method":"GET","path":"/v1/admin/companies/{id}/addresses"},
    add_address: {"method":"POST","path":"/v1/admin/companies/{id}/addresses","body":"json","query":true,"idempotent":true},
    set_address: {"method":"PUT","path":"/v1/admin/companies/{id}/addresses/{address_id}","body":"json","query":true,"idempotent":true},
    remove_address: {"method":"DELETE","path":"/v1/admin/companies/{id}/addresses/{address_id}","query":true,"idempotent":true,"response":"none"},
    revoke_invite: {"method":"DELETE","path":"/v1/admin/companies/{id}/invites/{invite_id}","query":true,"idempotent":true,"response":"none"},
    locations_list: {"method":"GET","path":"/v1/admin/companies/{id}/locations","query":true},
    locations_create: {"method":"POST","path":"/v1/admin/companies/{id}/locations","body":"json","query":true,"idempotent":true},
    locations_get: {"method":"GET","path":"/v1/admin/companies/{id}/locations/{location_id}"},
    locations_put: {"method":"PUT","path":"/v1/admin/companies/{id}/locations/{location_id}","body":"json","query":true,"idempotent":true},
    locations_archive: {"method":"DELETE","path":"/v1/admin/companies/{id}/locations/{location_id}","query":true,"idempotent":true,"response":"none"},
    check_tax_id: {"method":"POST","path":"/v1/admin/companies/{id}/tax_id/check","query":true,"idempotent":true},
    order_lists_list: {"method":"GET","path":"/v1/admin/companies/{id}/order_lists","query":true},
    order_lists_get: {"method":"GET","path":"/v1/admin/companies/{id}/order_lists/{list_id}"},
  },
  customer: {
    groups_list: {"method":"GET","path":"/v1/admin/customer_groups","query":true},
    groups_get: {"method":"GET","path":"/v1/admin/customer_groups/{code}"},
    groups_put: {"method":"PUT","path":"/v1/admin/customer_groups/{code}","body":"json","idempotent":true},
    groups_delete: {"method":"DELETE","path":"/v1/admin/customer_groups/{code}","query":true,"idempotent":true,"response":"none"},
  },
  own: {
    ranges_list: {"method":"GET","path":"/v1/admin/own_ranges","query":true},
    ranges_get: {"method":"GET","path":"/v1/admin/own_ranges/{code}"},
    ranges_put: {"method":"PUT","path":"/v1/admin/own_ranges/{code}","body":"json","idempotent":true},
    ranges_delete: {"method":"DELETE","path":"/v1/admin/own_ranges/{code}","query":true,"idempotent":true,"response":"none"},
  },
  locations: {
    list: {"method":"GET","path":"/v1/admin/locations","query":true},
    get: {"method":"GET","path":"/v1/admin/locations/{code}","query":true},
    put: {"method":"PUT","path":"/v1/admin/locations/{code}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/locations/{code}","query":true,"idempotent":true,"response":"none"},
  },
  stock: {
    list: {"method":"GET","path":"/v1/admin/stock","query":true},
    change: {"method":"POST","path":"/v1/admin/stock","body":"json","query":true,"idempotent":true},
    movements_list: {"method":"GET","path":"/v1/admin/stock_movements","query":true},
    movements_get: {"method":"GET","path":"/v1/admin/stock_movements/{id}"},
    alerts_list: {"method":"GET","path":"/v1/admin/stock_alerts","query":true},
    alerts_get: {"method":"GET","path":"/v1/admin/stock_alerts/{id}"},
    incoming: {"method":"GET","path":"/v1/admin/stock/incoming","query":true},
  },
  transfers: {
    list: {"method":"GET","path":"/v1/admin/transfers","query":true},
    create: {"method":"POST","path":"/v1/admin/transfers","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/transfers/{id}"},
    update: {"method":"PATCH","path":"/v1/admin/transfers/{id}","body":"json","idempotent":true},
    send: {"method":"POST","path":"/v1/admin/transfers/{id}/send","idempotent":true},
    arrive: {"method":"POST","path":"/v1/admin/transfers/{id}/arrive","body":"json","idempotent":true},
    cancel: {"method":"POST","path":"/v1/admin/transfers/{id}/cancel","idempotent":true},
  },
  discounts: {
    get: {"method":"GET","path":"/v1/discounts/{code}","query":true,"tokens":["customer"]},
    list: {"method":"GET","path":"/v1/admin/discounts","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/discounts/{key}"},
    put: {"method":"PUT","path":"/v1/admin/discounts/{key}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/discounts/{key}","query":true,"idempotent":true,"response":"none"},
  },
  shipping: {
    zones_list: {"method":"GET","path":"/v1/admin/shipping_zones","query":true},
    zones_get: {"method":"GET","path":"/v1/admin/shipping_zones/{name}"},
    zones_put: {"method":"PUT","path":"/v1/admin/shipping_zones/{name}","body":"json","query":true,"idempotent":true},
    zones_delete: {"method":"DELETE","path":"/v1/admin/shipping_zones/{name}","query":true,"idempotent":true,"response":"none"},
  },
  tax: {
    rates_list: {"method":"GET","path":"/v1/admin/tax_rates","query":true},
    rates_put: {"method":"PUT","path":"/v1/admin/tax_rates","body":"json","query":true,"idempotent":true},
    rates_delete: {"method":"DELETE","path":"/v1/admin/tax_rates","query":true,"idempotent":true,"response":"none"},
    classes_list: {"method":"GET","path":"/v1/admin/tax_classes","query":true},
    classes_get: {"method":"GET","path":"/v1/admin/tax_classes/{code}"},
    classes_put: {"method":"PUT","path":"/v1/admin/tax_classes/{code}","body":"json","idempotent":true},
    classes_delete: {"method":"DELETE","path":"/v1/admin/tax_classes/{code}","query":true,"idempotent":true,"response":"none"},
    registrations_list: {"method":"GET","path":"/v1/admin/tax_registrations","query":true},
    registrations_get: {"method":"GET","path":"/v1/admin/tax_registrations/{country}"},
    registrations_put: {"method":"PUT","path":"/v1/admin/tax_registrations/{country}","body":"json","idempotent":true},
    registrations_delete: {"method":"DELETE","path":"/v1/admin/tax_registrations/{country}","query":true,"idempotent":true,"response":"none"},
    presets_list: {"method":"GET","path":"/v1/admin/tax_presets"},
    presets_get: {"method":"GET","path":"/v1/admin/tax_presets/{country}"},
    presets_apply: {"method":"POST","path":"/v1/admin/tax_presets/{country}/apply","body":"json","idempotent":true},
    calculate: {"method":"POST","path":"/v1/admin/tax/calculate","body":"json"},
  },
  discount: {
    codes_list: {"method":"GET","path":"/v1/admin/discounts/{key}/codes","query":true},
    codes_create: {"method":"POST","path":"/v1/admin/discounts/{key}/codes","body":"json","query":true,"idempotent":true},
    codes_disable: {"method":"DELETE","path":"/v1/admin/discounts/{key}/codes/{code}","query":true,"idempotent":true,"response":"none"},
    uses_list: {"method":"GET","path":"/v1/admin/discount_uses","query":true},
  },
  gift: {
    cards_balance: {"method":"POST","path":"/v1/gift_cards/balance","body":"json","tokens":["customer"],"idempotent":true},
    cards_list: {"method":"GET","path":"/v1/admin/gift_cards","query":true},
    cards_create: {"method":"POST","path":"/v1/admin/gift_cards","body":"json","idempotent":true},
    cards_get: {"method":"GET","path":"/v1/admin/gift_cards/{id}"},
    cards_update: {"method":"PATCH","path":"/v1/admin/gift_cards/{id}","body":"json","idempotent":true},
    cards_resend: {"method":"POST","path":"/v1/admin/gift_cards/{id}/resend","body":"json","idempotent":true},
  },
  events: {
    list: {"method":"GET","path":"/v1/admin/events","query":true},
  },
  webhooks: {
    list: {"method":"GET","path":"/v1/admin/webhooks","query":true},
    get: {"method":"GET","path":"/v1/admin/webhooks/{id}"},
    put: {"method":"PUT","path":"/v1/admin/webhooks/{id}","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/webhooks/{id}","idempotent":true,"response":"none"},
    deliveries: {"method":"GET","path":"/v1/admin/webhooks/{id}/deliveries","query":true},
    delivery: {"method":"GET","path":"/v1/admin/webhooks/{id}/deliveries/{event_id}"},
    redeliver: {"method":"POST","path":"/v1/admin/webhooks/{id}/deliveries/{event_id}/redeliver","idempotent":true},
    test: {"method":"POST","path":"/v1/admin/webhooks/{id}/test","idempotent":true},
  },
  fields: {
    list: {"method":"GET","path":"/v1/admin/fields","query":true},
    get: {"method":"GET","path":"/v1/admin/fields/{record_kind}/{name}"},
    put: {"method":"PUT","path":"/v1/admin/fields/{record_kind}/{name}","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/fields/{record_kind}/{name}","query":true,"idempotent":true,"response":"none"},
  },
  tags: {
    list: {"method":"GET","path":"/v1/admin/tags","query":true},
    change: {"method":"POST","path":"/v1/admin/tags","body":"json","idempotent":true},
  },
  labels: {
    get: {"method":"GET","path":"/v1/admin/labels/{record_kind}/{record_id}"},
    update: {"method":"PATCH","path":"/v1/admin/labels/{record_kind}/{record_id}","body":"json","idempotent":true},
  },
  configurators: {
    list: {"method":"GET","path":"/v1/admin/configurators","query":true},
    get: {"method":"GET","path":"/v1/admin/configurators/{code}"},
    put: {"method":"PUT","path":"/v1/admin/configurators/{code}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/configurators/{code}","query":true,"idempotent":true,"response":"none"},
  },
  translations: {
    list: {"method":"GET","path":"/v1/admin/translations","query":true},
    get: {"method":"GET","path":"/v1/admin/translations/{resource}/{key}/{locale}","query":true},
    put: {"method":"PUT","path":"/v1/admin/translations/{resource}/{key}/{locale}","body":"json","query":true,"idempotent":true},
  },
  pages: {
    list: {"method":"GET","path":"/v1/pages","query":true,"tokens":["customer"]},
    get: {"method":"GET","path":"/v1/pages/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/pages","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/pages/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/pages/{handle}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/pages/{handle}","query":true,"idempotent":true,"response":"none"},
  },
  menus: {
    get: {"method":"GET","path":"/v1/menus/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/menus","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/menus/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/menus/{handle}","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/menus/{handle}","query":true,"idempotent":true,"response":"none"},
  },
  redirects: {
    resolve: {"method":"GET","path":"/v1/redirects","query":true,"tokens":["customer"]},
    list: {"method":"GET","path":"/v1/admin/redirects","query":true},
    put: {"method":"PUT","path":"/v1/admin/redirects","body":"json","query":true,"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/redirects","query":true,"idempotent":true,"response":"none"},
  },
  reviews: {
    create: {"method":"POST","path":"/v1/products/{handle}/reviews","body":"json","tokens":["customer"],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/reviews","query":true},
    publish: {"method":"POST","path":"/v1/admin/reviews/{id}/publish","query":true,"idempotent":true},
    hide: {"method":"POST","path":"/v1/admin/reviews/{id}/hide","idempotent":true},
    reply: {"method":"POST","path":"/v1/admin/reviews/{id}/reply","body":"json","idempotent":true},
    unreply: {"method":"DELETE","path":"/v1/admin/reviews/{id}/reply","query":true,"idempotent":true},
    photo: {"method":"GET","path":"/v1/admin/reviews/{id}/photos/{photo}","response":"raw"},
    remove_photo: {"method":"DELETE","path":"/v1/admin/reviews/{id}/photos/{photo}","query":true,"idempotent":true},
    import: {"method":"POST","path":"/v1/admin/reviews/import","body":"json","idempotent":true},
    put: {"method":"PUT","path":"/v1/admin/imported_reviews/{source}/{source_id}","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/reviews/{id}"},
  },
  payments: {
    test_page: {"method":"GET","path":"/v1/test_payments/{id}","response":"raw"},
    test_submit: {"method":"POST","path":"/v1/test_payments/{id}","query":true,"response":"raw"},
    get: {"method":"GET","path":"/v1/payments/{id}","tokens":["order","customer"],"needs":[["order"],["customer"]]},
    webhook: {"method":"POST","path":"/v1/webhooks/{provider}","body":"raw","response":"raw"},
  },
  payment: {
    providers_list: {"method":"GET","path":"/v1/admin/payment_providers"},
    providers_put: {"method":"PUT","path":"/v1/admin/payment_providers/{provider}","body":"json","idempotent":true},
    providers_remove: {"method":"DELETE","path":"/v1/admin/payment_providers/{provider}","idempotent":true,"response":"none"},
    providers_check: {"method":"POST","path":"/v1/admin/payment_providers/{provider}/check"},
    sessions_create: {"method":"POST","path":"/v1/carts/{id}/payment_session","body":"json","tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    sessions_list: {"method":"GET","path":"/v1/admin/payment_sessions"},
    sessions_refund: {"method":"POST","path":"/v1/admin/payment_sessions/{id}/refund","idempotent":true},
    records_list: {"method":"GET","path":"/v1/admin/payments","query":true},
    records_get: {"method":"GET","path":"/v1/admin/payments/{id}"},
  },
  wallet: {
    domains_list: {"method":"GET","path":"/v1/admin/wallet_domains"},
    domains_create: {"method":"POST","path":"/v1/admin/wallet_domains","body":"json"},
  },
  sending: {
    get: {"method":"GET","path":"/v1/admin/sending"},
    put: {"method":"PUT","path":"/v1/admin/sending","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/sending","query":true,"idempotent":true,"response":"none"},
    test: {"method":"POST","path":"/v1/admin/sending/test","body":"json"},
  },
  addresses: {
    list: {"method":"GET","path":"/v1/addresses","query":true,"tokens":["cart","customer"],"needs":[["cart"],["customer"]]},
    get: {"method":"GET","path":"/v1/addresses/{id}","query":true,"tokens":["cart","customer"],"needs":[["cart"],["customer"]]},
  },
  address: {
    provider_get: {"method":"GET","path":"/v1/admin/address_provider"},
    provider_put: {"method":"PUT","path":"/v1/admin/address_provider","body":"json","idempotent":true},
    provider_check: {"method":"POST","path":"/v1/admin/address_provider/check"},
  },
  auth: {
    request_code: {"method":"POST","path":"/v1/auth/codes","body":"json"},
    sign_in: {"method":"POST","path":"/v1/auth/sessions","body":"json","tokens":["cart"]},
    sign_out: {"method":"DELETE","path":"/v1/auth/sessions","tokens":["customer"],"needs":[["customer"]],"response":"none"},
  },
  past: {
    orders_get: {"method":"GET","path":"/v1/admin/past_orders/{source}/{number}"},
    orders_put: {"method":"PUT","path":"/v1/admin/past_orders/{source}/{number}","body":"json","idempotent":true},
    orders_list: {"method":"GET","path":"/v1/admin/past_orders","query":true},
  },
  countries: {
    list: {"method":"GET","path":"/v1/countries","query":true,"tokens":["customer"]},
  },
  carts: {
    express_quote: {"method":"POST","path":"/v1/express_quote","body":"json","tokens":["customer"]},
    create: {"method":"POST","path":"/v1/carts","body":"json","query":true,"tokens":["customer"],"idempotent":true},
    get: {"method":"GET","path":"/v1/carts/{id}","query":true,"tokens":["cart","customer"],"needs":[["cart"]]},
    update: {"method":"PATCH","path":"/v1/carts/{id}","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    add_lines: {"method":"POST","path":"/v1/carts/{id}/lines","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    update_line: {"method":"PATCH","path":"/v1/carts/{id}/lines/{line_id}","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    remove_line: {"method":"DELETE","path":"/v1/carts/{id}/lines/{line_id}","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    line_answers: {"method":"GET","path":"/v1/carts/{id}/lines/{line_id}/answers","tokens":["cart","customer"],"needs":[["cart"]]},
    request_approval: {"method":"POST","path":"/v1/carts/{id}/approval","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    withdraw_approval: {"method":"DELETE","path":"/v1/carts/{id}/approval","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    decline_approval: {"method":"POST","path":"/v1/carts/{id}/approval/decline","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    add_bundle: {"method":"POST","path":"/v1/carts/{id}/bundles","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    update_bundle: {"method":"PATCH","path":"/v1/carts/{id}/bundles/{line_id}","body":"json","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    remove_bundle: {"method":"DELETE","path":"/v1/carts/{id}/bundles/{line_id}","query":true,"tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    checkout: {"method":"POST","path":"/v1/carts/{id}/checkout","body":"json","tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    reopen: {"method":"POST","path":"/v1/carts/{id}/reopen","body":"json","tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    checkout_link: {"method":"POST","path":"/v1/carts/{id}/checkout_link","body":"json","tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
    admin_create: {"method":"POST","path":"/v1/admin/carts","body":"json","idempotent":true},
    admin_lines: {"method":"POST","path":"/v1/admin/carts/{id}/lines","body":"json","idempotent":true},
    request_quote: {"method":"POST","path":"/v1/carts/{id}/quote","body":"json","tokens":["cart","customer"],"needs":[["cart"]],"idempotent":true},
  },
  quotes: {
    get: {"method":"GET","path":"/v1/quotes/{id}","query":true,"tokens":["quote","customer"],"needs":[["quote"],["customer"]]},
    update: {"method":"PATCH","path":"/v1/quotes/{id}","body":"json","tokens":["quote","customer"],"needs":[["quote"],["customer"]],"idempotent":true},
    accept: {"method":"POST","path":"/v1/quotes/{id}/accept","body":"json","tokens":["quote","customer"],"needs":[["quote"],["customer"]],"idempotent":true},
    decline: {"method":"POST","path":"/v1/quotes/{id}/decline","tokens":["quote","customer"],"needs":[["quote"],["customer"]],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/quotes","query":true},
    offer: {"method":"POST","path":"/v1/admin/quotes/{id}/offer","body":"json","idempotent":true},
  },
  returns: {
    list: {"method":"GET","path":"/v1/admin/returns","query":true},
    approve: {"method":"POST","path":"/v1/admin/returns/{id}/approve","body":"json","idempotent":true},
    reject: {"method":"POST","path":"/v1/admin/returns/{id}/reject","body":"json","idempotent":true},
    receive: {"method":"POST","path":"/v1/admin/returns/{id}/receive","body":"json","idempotent":true},
    close: {"method":"POST","path":"/v1/admin/returns/{id}/close","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/returns/{id}"},
  },
  carriers: {
    list: {"method":"GET","path":"/v1/admin/carriers","query":true},
    get: {"method":"GET","path":"/v1/admin/carriers/{code}"},
    put: {"method":"PUT","path":"/v1/admin/carriers/{code}","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/carriers/{code}","query":true,"idempotent":true,"response":"none"},
  },
  claims: {
    list: {"method":"GET","path":"/v1/admin/claims","query":true},
    answer: {"method":"POST","path":"/v1/admin/claims/{id}/answer","body":"json","idempotent":true},
  },
  claim: {
    reasons_list: {"method":"GET","path":"/v1/admin/claim_reasons"},
    reasons_put: {"method":"PUT","path":"/v1/admin/claim_reasons/{code}","body":"json","idempotent":true},
    reasons_delete: {"method":"DELETE","path":"/v1/admin/claim_reasons/{code}","query":true,"idempotent":true,"response":"none"},
  },
  messages: {
    list: {"method":"GET","path":"/v1/admin/messages","query":true},
    resend: {"method":"POST","path":"/v1/admin/messages/{id}/resend","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/messages/{id}"},
  },
  mail: {
    preview: {"method":"POST","path":"/v1/admin/mail_previews","body":"json"},
    wordings_list: {"method":"GET","path":"/v1/admin/mail_wordings"},
    wordings_put: {"method":"PUT","path":"/v1/admin/mail_wordings/{kind}/{locale}","body":"json","idempotent":true},
    wordings_delete: {"method":"DELETE","path":"/v1/admin/mail_wordings/{kind}/{locale}","query":true,"idempotent":true,"response":"none"},
    stops_list: {"method":"GET","path":"/v1/admin/mail_stops","query":true},
  },
  imports: {
    create: {"method":"POST","path":"/v1/admin/imports","body":"raw","query":true,"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/imports","query":true},
    get: {"method":"GET","path":"/v1/admin/imports/{id}"},
    results: {"method":"GET","path":"/v1/admin/imports/{id}/results","query":true},
    cancel: {"method":"POST","path":"/v1/admin/imports/{id}/cancel","idempotent":true},
  },
  reports: {
    sales: {"method":"GET","path":"/v1/admin/reports/sales","query":true},
    sales_csv: {"method":"GET","path":"/v1/admin/reports/sales.csv","query":true,"response":"raw"},
    tax: {"method":"GET","path":"/v1/admin/reports/tax","query":true},
    refunds: {"method":"GET","path":"/v1/admin/reports/refunds","query":true},
    discounts: {"method":"GET","path":"/v1/admin/reports/discounts","query":true},
    best_sellers: {"method":"GET","path":"/v1/admin/reports/best_sellers","query":true},
    unsold: {"method":"GET","path":"/v1/admin/reports/unsold","query":true},
    low_stock: {"method":"GET","path":"/v1/admin/reports/low_stock","query":true},
    stock_value: {"method":"GET","path":"/v1/admin/reports/stock_value"},
    searches: {"method":"GET","path":"/v1/admin/reports/searches","query":true},
    baskets_left: {"method":"GET","path":"/v1/admin/reports/baskets_left","query":true},
    returns: {"method":"GET","path":"/v1/admin/reports/returns","query":true},
  },
  exports: {
    create: {"method":"POST","path":"/v1/admin/exports","body":"json","idempotent":true},
    list: {"method":"GET","path":"/v1/admin/exports","query":true},
    get: {"method":"GET","path":"/v1/admin/exports/{id}"},
    file: {"method":"GET","path":"/v1/export_files/{token}","response":"raw"},
  },
  bulk: {
    create: {"method":"POST","path":"/v1/admin/bulk_changes","body":"json","idempotent":true},
    list: {"method":"GET","path":"/v1/admin/bulk_changes","query":true},
    get: {"method":"GET","path":"/v1/admin/bulk_changes/{id}"},
    records: {"method":"GET","path":"/v1/admin/bulk_changes/{id}/records","query":true},
    run: {"method":"POST","path":"/v1/admin/bulk_changes/{id}/run","idempotent":true},
    cancel: {"method":"POST","path":"/v1/admin/bulk_changes/{id}/cancel","idempotent":true},
    undo: {"method":"POST","path":"/v1/admin/bulk_changes/{id}/undo","idempotent":true},
  },
  baskets: {
    list: {"method":"GET","path":"/v1/admin/baskets","query":true},
    get: {"method":"GET","path":"/v1/admin/baskets/{id}"},
  },
  refunds: {
    list: {"method":"GET","path":"/v1/admin/refunds","query":true},
    get: {"method":"GET","path":"/v1/admin/refunds/{id}"},
  },
  shipments: {
    list: {"method":"GET","path":"/v1/admin/shipments","query":true},
    get: {"method":"GET","path":"/v1/admin/shipments/{id}"},
  },
  money: {
    entries_list: {"method":"GET","path":"/v1/admin/money_entries","query":true},
  },
  private: {
    access_list: {"method":"GET","path":"/v1/admin/private_access","query":true},
  },
  keys: {
    get: {"method":"GET","path":"/v1/admin/keys/{id}"},
    revoke: {"method":"DELETE","path":"/v1/admin/keys/{id}","idempotent":true,"response":"none"},
    list: {"method":"GET","path":"/v1/admin/keys","query":true},
    create: {"method":"POST","path":"/v1/admin/keys","body":"json"},
  },
  staff: {
    get: {"method":"GET","path":"/v1/admin/staff/{email}"},
    put: {"method":"PUT","path":"/v1/admin/staff/{email}","body":"json"},
    request_code: {"method":"POST","path":"/v1/admin/sign_in/code","body":"json"},
    sign_in: {"method":"POST","path":"/v1/admin/sign_in","body":"json"},
    me: {"method":"GET","path":"/v1/admin/session"},
    sign_out: {"method":"DELETE","path":"/v1/admin/session","query":true,"idempotent":true,"response":"none"},
    list: {"method":"GET","path":"/v1/admin/staff","query":true},
    disable: {"method":"POST","path":"/v1/admin/staff/{email}/disable"},
  },
  audit: {
    get: {"method":"GET","path":"/v1/admin/audit/{id}"},
    list: {"method":"GET","path":"/v1/admin/audit","query":true},
  },
  assets: {
    create: {"method":"POST","path":"/v1/admin/assets","body":"raw","query":true,"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/assets","query":true},
    get: {"method":"GET","path":"/v1/admin/assets/{id}"},
    delete: {"method":"DELETE","path":"/v1/admin/assets/{id}","query":true,"idempotent":true,"response":"none"},
  },
  media: {
    file: {"method":"GET","path":"/media/{store}/{key}/{name}","response":"raw"},
    review_photo: {"method":"GET","path":"/media/{store}/{key}","response":"raw"},
    size: {"method":"GET","path":"/media/{store}/{key}/{name}/{width}","response":"raw"},
  },
  documents: {
    get: {"method":"GET","path":"/v1/orders/{id}/documents/{document_id}","tokens":["order","customer"],"needs":[["order"],["customer"]],"response":"raw"},
    list: {"method":"GET","path":"/v1/admin/documents","query":true},
    list_csv: {"method":"GET","path":"/v1/admin/documents.csv","query":true,"response":"raw"},
    issue: {"method":"POST","path":"/v1/admin/orders/{id}/documents","idempotent":true},
  },
  work: {
    stages_list: {"method":"GET","path":"/v1/admin/work_stages"},
    stages_set: {"method":"PUT","path":"/v1/admin/work_stages","body":"json","idempotent":true},
  },
  jobs: {
    list: {"method":"GET","path":"/v1/admin/jobs","query":true},
    create: {"method":"POST","path":"/v1/admin/jobs","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/jobs/{id}"},
    update: {"method":"PATCH","path":"/v1/admin/jobs/{id}","body":"json","idempotent":true},
    stage: {"method":"POST","path":"/v1/admin/jobs/{id}/stage","body":"json","idempotent":true},
    add_part: {"method":"POST","path":"/v1/admin/jobs/{id}/parts","body":"json","idempotent":true},
    update_part: {"method":"PATCH","path":"/v1/admin/jobs/{id}/parts/{part_id}","body":"json","idempotent":true},
  },
  admin: {
    me: {"method":"GET","path":"/v1/admin/me","tokens":["customer"]},
  },
  problems: {
    list: {"method":"GET","path":"/v1/problems","tokens":["customer"]},
  },
  installation: {
    health: {"method":"GET","path":"/v1/admin/installation"},
  },
  stores: {
    list: {"method":"GET","path":"/v1/admin/stores","query":true},
    create: {"method":"POST","path":"/v1/admin/stores","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/stores/{store}"},
    update: {"method":"PATCH","path":"/v1/admin/stores/{store}","body":"json","idempotent":true},
    close: {"method":"POST","path":"/v1/admin/stores/{store}/close","idempotent":true},
    reopen: {"method":"POST","path":"/v1/admin/stores/{store}/reopen","idempotent":true},
    invite_owner: {"method":"POST","path":"/v1/admin/stores/{store}/owners","body":"json","idempotent":true},
    first_key: {"method":"POST","path":"/v1/admin/stores/{store}/keys","body":"json","idempotent":true},
  },
  planned: {
    changes_list: {"method":"GET","path":"/v1/admin/planned_changes","query":true},
    changes_create: {"method":"POST","path":"/v1/admin/planned_changes","body":"json","idempotent":true},
    changes_get: {"method":"GET","path":"/v1/admin/planned_changes/{id}"},
    changes_put: {"method":"PUT","path":"/v1/admin/planned_changes/{id}","body":"json","idempotent":true},
    changes_delete: {"method":"DELETE","path":"/v1/admin/planned_changes/{id}","query":true,"idempotent":true,"response":"none"},
  },
  suppliers: {
    list: {"method":"GET","path":"/v1/admin/suppliers","query":true},
    create: {"method":"POST","path":"/v1/admin/suppliers","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/suppliers/{id}"},
    put: {"method":"PUT","path":"/v1/admin/suppliers/{id}","body":"json","idempotent":true},
    delete: {"method":"DELETE","path":"/v1/admin/suppliers/{id}","query":true,"idempotent":true},
    items_list: {"method":"GET","path":"/v1/admin/suppliers/{id}/items","query":true},
    items_put: {"method":"PUT","path":"/v1/admin/suppliers/{id}/items/{sku}","body":"json","idempotent":true},
    items_delete: {"method":"DELETE","path":"/v1/admin/suppliers/{id}/items/{sku}","query":true,"idempotent":true,"response":"none"},
  },
  purchase: {
    orders_list: {"method":"GET","path":"/v1/admin/purchase_orders","query":true},
    orders_create: {"method":"POST","path":"/v1/admin/purchase_orders","body":"json","idempotent":true},
    orders_get: {"method":"GET","path":"/v1/admin/purchase_orders/{id}"},
    orders_put: {"method":"PUT","path":"/v1/admin/purchase_orders/{id}","body":"json","idempotent":true},
    orders_order: {"method":"POST","path":"/v1/admin/purchase_orders/{id}/order","idempotent":true},
    orders_cancel: {"method":"POST","path":"/v1/admin/purchase_orders/{id}/cancel","idempotent":true},
    orders_receive: {"method":"POST","path":"/v1/admin/purchase_orders/{id}/receive","body":"json","idempotent":true},
    orders_document: {"method":"GET","path":"/v1/admin/purchase_orders/{id}/document","response":"raw"},
  },
  reorder: {
    list: {"method":"GET","path":"/v1/admin/reorder","query":true},
    orders: {"method":"POST","path":"/v1/admin/reorder/orders","body":"json","idempotent":true},
    rules_get: {"method":"GET","path":"/v1/admin/reorder/rules/{sku}","query":true},
    rules_put: {"method":"PUT","path":"/v1/admin/reorder/rules/{sku}","body":"json","idempotent":true},
    rules_delete: {"method":"DELETE","path":"/v1/admin/reorder/rules/{sku}","query":true,"idempotent":true,"response":"none"},
  },
  search: {
    pins_list: {"method":"GET","path":"/v1/admin/search_pins","query":true},
    pins_get: {"method":"GET","path":"/v1/admin/search_pins/{term}"},
    pins_put: {"method":"PUT","path":"/v1/admin/search_pins/{term}","body":"json","idempotent":true},
    pins_delete: {"method":"DELETE","path":"/v1/admin/search_pins/{term}","query":true,"idempotent":true,"response":"none"},
    pins_pin: {"method":"POST","path":"/v1/admin/search_pins/{term}/pin","body":"json","idempotent":true},
  },
  clock: {
    get: {"method":"GET","path":"/v1/admin/test_clock"},
    advance: {"method":"POST","path":"/v1/admin/test_clock/advance","body":"json","idempotent":true},
  },
};
