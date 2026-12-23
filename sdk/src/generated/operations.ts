// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { EventList, Market, MarketInput, MarketList, MyStoreCredit, RuleCodeBatch, RuleCodeList, RuleCodeState, RuleCodesMade, RuleDiscount, RuleDiscountInput, RuleDiscountList, RuleTaxRate, RuleTaxRateInput, RuleTaxRateList, RuleZone, RuleZoneInput, RuleZoneList, Settings, SettingsInput, StockChange, StockLevel, StockLevelList, StockLocation, StockLocationInput, StockLocationList, StockMovementList, Store, StoreCreditChanged, StoreCreditHistory, StoreCreditInput, Storefront, StorefrontInput, StorefrontList, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
    get(code: string, options?: CallOptions): Promise<StockLocation>;
    /**
     * Creates or replaces a location. Idempotent. Orders reserve from `active` locations, lowest
     * `position` first. A `disabled` one is not reserved from and nothing there is available;
     * what it already holds for orders still ships and releases.
     *
     * `PUT /v1/admin/locations/{code}`. Needs the secret key.
     * @param code the location's code.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    put(code: string, body: StockLocationInput, options?: CallOptions): Promise<StockLocation>;
    /**
     * Removes a location with no stock and no movements; disable any other. The last active one
     * stays.
     *
     * `DELETE /v1/admin/locations/{code}`. Needs the secret key.
     * @param code the location's code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(code: string, options?: CallOptions): Promise<void>;
  };
  stock: {
    /**
     * Stock levels, by location and SKU.
     *
     * `GET /v1/admin/stock`. Needs the secret key.
     */
    list(query?: {
      /** only this SKU. */
      sku?: string;
      /** only this location. */
      location?: string;
      /** `true` for only the levels with more reserved than on the shelf. */
      shortfall?: boolean;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StockLevelList>;
    /**
     * Sets what is on the shelf (`on_hand`) or changes it (`change`), with a reason.
     *
     * `POST /v1/admin/stock`. Needs the secret key.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    change(body: StockChange, options?: CallOptions): Promise<StockLevel>;
  };
  movements: {
    /**
     * Stock movements, newest first.
     *
     * `GET /v1/admin/stock_movements`. Needs the secret key.
     */
    list(query?: {
      /** only this SKU. */
      sku?: string;
      /** only this order's ID. */
      order?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<StockMovementList>;
  };
  discounts: {
    /**
     * A discount code, for a banner.
     * left out when it cannot be converted.
     *
     * `GET /v1/discounts/{code}`. Any key of the store. Also reads the customer token.
     * @param code the code.
     */
    get(code: string, query?: {
      /** the market the amounts are shown in; the storefront's default when left out. */
      market?: string;
      /** one the market offers; its own when left out. `min_subtotal` is in it, and */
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
    put(key: string, body: RuleDiscountInput, options?: CallOptions): Promise<RuleDiscount>;
    /**
     * Removes a discount that no order has used; disable a used one.
     *
     * `DELETE /v1/admin/discounts/{key}`. Needs the secret key.
     * @param key its key.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    delete(key: string, options?: CallOptions): Promise<void>;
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
    zones_put(name: string, body: RuleZoneInput, options?: CallOptions): Promise<RuleZone>;
    /**
     * Removes a zone and its rates.
     *
     * `DELETE /v1/admin/shipping_zones/{name}`. Needs the secret key.
     * @param name the zone's name.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    zones_delete(name: string, options?: CallOptions): Promise<void>;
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
    rates_put(body: RuleTaxRateInput, options?: CallOptions): Promise<RuleTaxRate>;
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
    }, options?: CallOptions): Promise<void>;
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
    codes_create(key: string, body: RuleCodeBatch, options?: CallOptions): Promise<RuleCodesMade>;
    /**
     * Switches one code off. It stays.
     *
     * `DELETE /v1/admin/discounts/{key}/codes/{code}`. Needs the secret key.
     * @param key the discount's key.
     * @param code the code.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    codes_disable(key: string, code: string, options?: CallOptions): Promise<void>;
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
  locations: {
    list: {"method":"GET","path":"/v1/admin/locations","query":true},
    get: {"method":"GET","path":"/v1/admin/locations/{code}"},
    put: {"method":"PUT","path":"/v1/admin/locations/{code}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/locations/{code}","response":"none"},
  },
  stock: {
    list: {"method":"GET","path":"/v1/admin/stock","query":true},
    change: {"method":"POST","path":"/v1/admin/stock","body":"json","idempotent":true},
  },
  movements: {
    list: {"method":"GET","path":"/v1/admin/stock_movements","query":true},
  },
  discounts: {
    get: {"method":"GET","path":"/v1/discounts/{code}","query":true,"tokens":["customer"]},
    list: {"method":"GET","path":"/v1/admin/discounts","query":true},
    admin_get: {"method":"GET","path":"/v1/admin/discounts/{key}"},
    put: {"method":"PUT","path":"/v1/admin/discounts/{key}","body":"json"},
    delete: {"method":"DELETE","path":"/v1/admin/discounts/{key}","response":"none"},
  },
  shipping: {
    zones_list: {"method":"GET","path":"/v1/admin/shipping_zones","query":true},
    zones_get: {"method":"GET","path":"/v1/admin/shipping_zones/{name}"},
    zones_put: {"method":"PUT","path":"/v1/admin/shipping_zones/{name}","body":"json"},
    zones_delete: {"method":"DELETE","path":"/v1/admin/shipping_zones/{name}","response":"none"},
  },
  tax: {
    rates_list: {"method":"GET","path":"/v1/admin/tax_rates","query":true},
    rates_put: {"method":"PUT","path":"/v1/admin/tax_rates","body":"json"},
    rates_delete: {"method":"DELETE","path":"/v1/admin/tax_rates","query":true,"response":"none"},
  },
  discount: {
    codes_list: {"method":"GET","path":"/v1/admin/discounts/{key}/codes","query":true},
    codes_create: {"method":"POST","path":"/v1/admin/discounts/{key}/codes","body":"json","idempotent":true},
    codes_disable: {"method":"DELETE","path":"/v1/admin/discounts/{key}/codes/{code}","response":"none"},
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
};
