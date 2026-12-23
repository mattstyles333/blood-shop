// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { AdminCollection, AdminCollectionList, AdminMenu, AdminMenuList, AdminPage, AdminPageList, AdminProduct, AdminProductList, AdminReview, AdminReviewList, Attribute, AttributeInput, AttributeList, Collection, CollectionInput, CollectionList, ContentPage, EventList, Market, MarketInput, MarketList, Menu, MenuInput, MyStoreCredit, PageCardList, PageInput, Product, ProductInput, ProductList, Redirect, RedirectInput, RedirectList, RedirectTarget, Review, ReviewInput, ReviewList, Settings, SettingsInput, Store, StoreCreditChanged, StoreCreditHistory, StoreCreditInput, Storefront, StorefrontInput, StorefrontList, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
    put(code: string, body: MarketInput, options?: CallOptions): Promise<Market>;
    /**
     * Removes a market. 409 while it is a storefront's default, only or last open market.
     *
     * `DELETE /v1/admin/markets/{code}`. Needs the secret key.
     * @param code the market's code.
     */
    delete(code: string, options?: CallOptions): Promise<void>;
  };
  settings: {
    /**
     * The store's settings.
     *
     * `GET /v1/admin/settings`. Needs the secret key.
     */
    get(options?: CallOptions): Promise<Settings>;
    /**
     * Replaces the store's settings. Idempotent.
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
     * Values of one code are alternatives; codes must all hold.
     *
     * `GET /v1/products`. Any key of the store. Also reads the customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    list(query?: {
      /** the market's code; left out, the storefront's default. */
      market?: string;
      /** words to search for; the last one may be unfinished. Typos in titles are forgiven. */
      q?: string;
      /** a collection's handle; its own order is the default sort. */
      collection?: string;
      /** exact brand. */
      brand?: string;
      /** lowest price in minor units. */
      price_min?: number;
      /** highest price in minor units. */
      price_max?: number;
      /** only what can be bought from stock now. */
      in_stock?: boolean;
      /** `rank` (default), `relevance` (default with `q`), `newest`, `title`, `price_asc` or `price_desc`. */
      sort?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
      /** `true` counts the values of every filter. */
      facets?: boolean;
      /** attributes and options. Sent as filter[code]=a,b. */
      filter?: Record<string, string[]>;
    }, options?: CallOptions): Promise<ProductList>;
    /**
     * One product with its variants, media, prices and availability.
     *
     * `GET /v1/products/{handle}`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle or ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    get(handle: string, query?: {
      /** the market's code; left out, the storefront's default. */
      market?: string;
    }, options?: CallOptions): Promise<Product>;
    /**
     * Every product, drafts included, by handle.
     *
     * `GET /v1/admin/products`. Needs the secret key.
     */
    admin_list(query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AdminProductList>;
    /**
     * One product as stored.
     *
     * `GET /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    admin_get(handle: string, options?: CallOptions): Promise<AdminProduct>;
    /**
     * Creates or replaces a product with its options, variants and media. Idempotent.
     *
     * Variants are matched by `sku` and keep their IDs. A variant left out is removed, or
     * archived when a cart or an order names it. Stock is not changed.
     *
     * `PUT /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     */
    put(handle: string, body: ProductInput, options?: CallOptions): Promise<AdminProduct>;
    /**
     * Removes a product, or archives it when a cart or an order names one of its variants.
     *
     * `DELETE /v1/admin/products/{handle}`. Needs the secret key.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(handle: string, options?: CallOptions): Promise<void>;
    /**
     * The published reviews of a product, newest first, with their count and average.
     *
     * `GET /v1/products/{handle}/reviews`. Any key of the store. Also reads the customer token.
     * @param handle the product's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    reviews(handle: string, query?: {
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<ReviewList>;
  };
  collections: {
    /**
     * Every collection of this storefront with its number of products. `parent` makes the tree.
     * Not paged.
     *
     * `GET /v1/collections`. Any key of the store. Also reads the customer token.
     */
    list(options?: CallOptions): Promise<CollectionList>;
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
    admin_get(handle: string, options?: CallOptions): Promise<AdminCollection>;
    /**
     * Creates or replaces a collection. Idempotent. Write its products and parent first.
     *
     * `PUT /v1/admin/collections/{handle}`. Needs the secret key.
     * @param handle the collection's handle.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `unknown_field` (422 Unknown field). Remove the field, or check its spelling in /openapi.json.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(handle: string, body: CollectionInput, options?: CallOptions): Promise<AdminCollection>;
    /**
     * Removes a collection that has no collection under it.
     *
     * `DELETE /v1/admin/collections/{handle}`. Needs the secret key.
     * @param handle the collection's handle.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(handle: string, options?: CallOptions): Promise<void>;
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
    put(code: string, body: AttributeInput, options?: CallOptions): Promise<Attribute>;
    /**
     * Removes an attribute. Values that products hold stay, unshown.
     *
     * `DELETE /v1/admin/attributes/{code}`. Needs the secret key.
     * @param code the attribute's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    delete(code: string, options?: CallOptions): Promise<void>;
  };
  customers: {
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
    change_credit(id: string, body: StoreCreditInput, options?: CallOptions): Promise<StoreCreditChanged>;
  };
  me: {
    /**
     * The signed-in customer's store credit: balances and history, newest first.
     * the request's language (`?locale=`, `Accept-Language`).
     *
     * `GET /v1/me/credit`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    credit(query?: {
      /** a market of this storefront, its default without it. The amounts are written in */
      market?: string;
      /** entries per page, 1 to 100, default 20. */
      limit?: number;
      /** `entries.page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<MyStoreCredit>;
  };
  events: {
    /**
     * What happened in the store, oldest first.
     *
     * `GET /v1/admin/events`. Needs the secret key.
     */
    list(query?: {
      /** only events whose `seq` is greater: the last one you have handled. */
      after?: number;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before; it wins over `after`. */
      cursor?: string;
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
      /** only one kind: product, collection, attribute, configurator, page, menu, discount, shipping_rate or storefront. */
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
     * @param resource product, collection, attribute, configurator, page, menu, discount, shipping_rate or storefront.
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
     * @param resource product, collection, attribute, configurator, page, menu, discount, shipping_rate or storefront.
     * @param key as in `translations.get`.
     * @param locale the language.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    put(resource: string, key: string, locale: string, body: TranslationInput, query?: {
      /** the storefront's own page or menu; without it the shared one. */
      storefront?: string;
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
    }, options?: CallOptions): Promise<void>;
  };
  redirects: {
    /**
     * Where an old address goes. Ask only when the storefront has no page for the path. A row
     * matches its exact path; a `from_path` ending in `/*` matches every path below it. The exact
     * row wins, then the longer pattern, then the storefront's own row over a shared one. Chains
     * are followed to their end and the visitor's query is kept.
     *
     * `GET /v1/redirects`. Any key of the store. Also reads the customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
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
     */
    list(query?: {
      /** `pending`, `published` or `hidden`. */
      status?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<AdminReviewList>;
    /**
     * Shows a review on the storefront.
     *
     * `POST /v1/admin/reviews/{id}/publish`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    publish(id: string, options?: CallOptions): Promise<AdminReview>;
    /**
     * Takes a review off the storefront.
     *
     * `POST /v1/admin/reviews/{id}/hide`. Needs the secret key.
     * @param id the review's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    hide(id: string, options?: CallOptions): Promise<AdminReview>;
  };
}

export const operations: Record<string, Record<string, Operation>> = {
  store: {
    get: {"method":"GET","path":"/v1/store","query":true,"tokens":["customer"]},
  },
  storefronts: {
    list: {"method":"GET","path":"/v1/admin/storefronts","query":true},
    get: {"method":"GET","path":"/v1/admin/storefronts/{code}"},
    put: {"method":"PUT","path":"/v1/admin/storefronts/{code}","body":"json"},
  },
  markets: {
    list: {"method":"GET","path":"/v1/admin/markets","query":true},
    get: {"method":"GET","path":"/v1/admin/markets/{code}"},
    put: {"method":"PUT","path":"/v1/admin/markets/{code}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/markets/{code}","response":"none"},
  },
  settings: {
    get: {"method":"GET","path":"/v1/admin/settings"},
    put: {"method":"PUT","path":"/v1/admin/settings","body":"json"},
  },
  products: {
    list: {"method":"GET","path":"/v1/products","query":true,"tokens":["customer"]},
    get: {"method":"GET","path":"/v1/products/{handle}","query":true,"tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/products","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/products/{handle}"},
    put: {"method":"PUT","path":"/v1/admin/products/{handle}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/products/{handle}","response":"none"},
    reviews: {"method":"GET","path":"/v1/products/{handle}/reviews","query":true,"tokens":["customer"]},
  },
  collections: {
    list: {"method":"GET","path":"/v1/collections","tokens":["customer"]},
    get: {"method":"GET","path":"/v1/collections/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/collections","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/collections/{handle}"},
    put: {"method":"PUT","path":"/v1/admin/collections/{handle}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/collections/{handle}","response":"none"},
  },
  attributes: {
    list: {"method":"GET","path":"/v1/admin/attributes","query":true},
    get: {"method":"GET","path":"/v1/admin/attributes/{code}"},
    put: {"method":"PUT","path":"/v1/admin/attributes/{code}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/attributes/{code}","response":"none"},
  },
  customers: {
    credit: {"method":"GET","path":"/v1/admin/customers/{id}/credit","query":true},
    change_credit: {"method":"POST","path":"/v1/admin/customers/{id}/credit","body":"json","idempotent":true},
  },
  me: {
    credit: {"method":"GET","path":"/v1/me/credit","query":true,"tokens":["customer"],"needs":[["customer"]]},
  },
  events: {
    list: {"method":"GET","path":"/v1/admin/events","query":true},
  },
  webhooks: {
    list: {"method":"GET","path":"/v1/admin/webhooks","query":true},
    get: {"method":"GET","path":"/v1/admin/webhooks/{id}"},
    put: {"method":"PUT","path":"/v1/admin/webhooks/{id}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/webhooks/{id}","response":"none"},
  },
  translations: {
    list: {"method":"GET","path":"/v1/admin/translations","query":true},
    get: {"method":"GET","path":"/v1/admin/translations/{resource}/{key}/{locale}","query":true},
    put: {"method":"PUT","path":"/v1/admin/translations/{resource}/{key}/{locale}","body":"json","query":true},
  },
  pages: {
    list: {"method":"GET","path":"/v1/pages","query":true,"tokens":["customer"]},
    get: {"method":"GET","path":"/v1/pages/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/pages","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/pages/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/pages/{handle}","body":"json","query":true},
    delete: {"method":"DELETE","path":"/v1/admin/pages/{handle}","query":true,"response":"none"},
  },
  menus: {
    get: {"method":"GET","path":"/v1/menus/{handle}","tokens":["customer"]},
    admin_list: {"method":"GET","path":"/v1/admin/menus","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/menus/{handle}","query":true},
    put: {"method":"PUT","path":"/v1/admin/menus/{handle}","body":"json","query":true},
    delete: {"method":"DELETE","path":"/v1/admin/menus/{handle}","query":true,"response":"none"},
  },
  redirects: {
    resolve: {"method":"GET","path":"/v1/redirects","query":true,"tokens":["customer"]},
    list: {"method":"GET","path":"/v1/admin/redirects","query":true},
    put: {"method":"PUT","path":"/v1/admin/redirects","body":"json","query":true},
    delete: {"method":"DELETE","path":"/v1/admin/redirects","query":true,"response":"none"},
  },
  reviews: {
    create: {"method":"POST","path":"/v1/products/{handle}/reviews","body":"json","tokens":["customer"],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/reviews","query":true},
    publish: {"method":"POST","path":"/v1/admin/reviews/{id}/publish","idempotent":true},
    hide: {"method":"POST","path":"/v1/admin/reviews/{id}/hide","idempotent":true},
  },
};
