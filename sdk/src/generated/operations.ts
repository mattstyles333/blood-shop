// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { Configuration, Configurator, ConfiguratorInput, ConfiguratorSummaryList, ConfigureInput, EventList, Market, MarketInput, MarketList, MyStoreCredit, PriceListDetail, PriceListInput, PriceListSummaryList, PriceProblemList, ResolvedDoc, Settings, SettingsInput, Store, StoreCreditChanged, StoreCreditHistory, StoreCreditInput, Storefront, StorefrontInput, StorefrontList, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
     * Products whose `from` price could not be worked out, by product ID. None of theirs is listed
     * until it works; each is tried again ten minutes after it failed, and at once when a price of
     * its changes.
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
     * One price list with its companies and every row.
     *
     * `GET /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     */
    lists_get(code: string, options?: CallOptions): Promise<PriceListDetail>;
    /**
     * Creates or replaces a price list: the companies and rows in the body are all it has after.
     * Idempotent; the same body twice changes nothing.
     * A row naming an unknown SKU, configurator or company, or two rows for one SKU, currency and
     * quantity, is refused with its path.
     *
     * `PUT /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    lists_put(code: string, body: PriceListInput, options?: CallOptions): Promise<PriceListDetail>;
    /**
     * Removes a price list and its rows.
     *
     * `DELETE /v1/admin/price_lists/{code}`. Needs the secret key.
     * @param code the list's code.
     */
    lists_delete(code: string, options?: CallOptions): Promise<void>;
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
  products: {
    /**
     * The configurator of a product as this caller sees it: the steps with the product's limits,
     * the market's prices and the shopper's language. A caller who may not see prices gets none.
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
    put(code: string, body: ConfiguratorInput, options?: CallOptions): Promise<Configurator>;
    /**
     * Archives a configurator; its versions are kept for what was sold. 409 while a product that is
     * not archived names it.
     *
     * `DELETE /v1/admin/configurators/{code}`. Needs the secret key.
     * @param code the configurator's code.
     */
    delete(code: string, options?: CallOptions): Promise<void>;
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
  price: {
    lists_list: {"method":"GET","path":"/v1/admin/price_lists","query":true},
    problems_list: {"method":"GET","path":"/v1/admin/price_problems","query":true},
    lists_get: {"method":"GET","path":"/v1/admin/price_lists/{code}"},
    lists_put: {"method":"PUT","path":"/v1/admin/price_lists/{code}","body":"json"},
    lists_delete: {"method":"DELETE","path":"/v1/admin/price_lists/{code}","response":"none"},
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
  products: {
    configurator: {"method":"GET","path":"/v1/products/{handle}/configurator","query":true,"tokens":["customer"]},
    configure: {"method":"POST","path":"/v1/products/{handle}/configure","body":"json","tokens":["customer"]},
  },
  configurators: {
    list: {"method":"GET","path":"/v1/admin/configurators","query":true},
    get: {"method":"GET","path":"/v1/admin/configurators/{code}"},
    put: {"method":"PUT","path":"/v1/admin/configurators/{code}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/configurators/{code}","response":"none"},
  },
};
