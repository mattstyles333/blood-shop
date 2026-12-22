// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { AdminMenu, AdminMenuList, AdminPage, AdminPageList, AdminReview, AdminReviewList, ContentPage, EventList, Market, MarketInput, MarketList, Menu, MenuInput, PageCardList, PageInput, Redirect, RedirectInput, RedirectList, RedirectTarget, Review, ReviewInput, ReviewList, Settings, SettingsInput, Store, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
  products: {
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
  products: {
    reviews: {"method":"GET","path":"/v1/products/{handle}/reviews","query":true,"tokens":["customer"]},
  },
  reviews: {
    create: {"method":"POST","path":"/v1/products/{handle}/reviews","body":"json","tokens":["customer"],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/reviews","query":true},
    publish: {"method":"POST","path":"/v1/admin/reviews/{id}/publish","idempotent":true},
    hide: {"method":"POST","path":"/v1/admin/reviews/{id}/hide","idempotent":true},
  },
};
