// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { AdminCollection, AdminCollectionList, AdminProduct, AdminProductList, Attribute, AttributeInput, AttributeList, Collection, CollectionInput, CollectionList, EventList, Market, MarketInput, MarketList, Product, ProductInput, ProductList, Settings, SettingsInput, Store, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
     * The store: name, brand, contact, policies, markets, payment methods and capabilities.
     *
     * `GET /v1/store`. Any key of the store. Also reads the customer token.
     */
    get(options?: CallOptions): Promise<Store>;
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
     * Creates or replaces a market. Idempotent.
     *
     * `PUT /v1/admin/markets/{code}`. Needs the secret key.
     * @param code the market's code.
     */
    put(code: string, body: MarketInput, options?: CallOptions): Promise<Market>;
    /**
     * Removes a market.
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
}

export const operations: Record<string, Record<string, Operation>> = {
  store: {
    get: {"method":"GET","path":"/v1/store","tokens":["customer"]},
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
  translations: {
    list: {"method":"GET","path":"/v1/admin/translations","query":true},
    get: {"method":"GET","path":"/v1/admin/translations/{resource}/{key}/{locale}","query":true},
    put: {"method":"PUT","path":"/v1/admin/translations/{resource}/{key}/{locale}","body":"json","query":true},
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
};
