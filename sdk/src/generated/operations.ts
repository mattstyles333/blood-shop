// Written by tools/generate.sh from the server's OpenAPI document. Do not edit.

import type { CallOptions } from "../options.ts";
import type { Operation } from "../request.ts";
import type { AddressBookEntry, CodeRequest, CodeSent, Company, CompanyApplication, CompanyInvite, CompanyMember, CompanyRecord, CompanyRecordList, CompanySelected, CompanySelection, CompanyTermsInput, Customer, CustomerChange, CustomerList, EmailChange, EmailConfirm, Erased, Erasure, EventList, FileInfo, InviteRequest, Market, MarketInput, MarketList, Me, MemberChange, MyCart, MyCompany, MyStoreCredit, OrderPrivateData, PersonalData, ProfileChange, SavedAddress, Settings, SettingsInput, SignInInput, SignedIn, Store, StoreCreditChanged, StoreCreditHistory, StoreCreditInput, Translation, TranslationEntryList, TranslationInput, WebhookDetail, WebhookInput, WebhookList, WebhookWithSecret } from "./types.ts";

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
  files: {
    /**
     * Uploads a file for a cart or an order; it is ready when the call returns.
     * The body is the file: JPEG, PNG, WebP, HEIC or PDF, up to 15 MB, typed by its content.
     *
     * `POST /v1/files`. Any key of the store. Also reads the cart or order or customer token.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `payload_too_large` (413 Payload too large). Send a smaller body.
     * Refuses: `rate_limited` (429 Too many requests). Wait, then retry.
     */
    create(body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, query: {
      /** the cart's ID, with its `Cart-Token`; or send `order`. */
      cart?: string;
      /** the order's ID, with its `Order-Token`. */
      order?: string;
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
      /** the cart's ID, with its `Cart-Token`; or send `order`. */
      cart?: string;
      /** the order's ID, with its `Order-Token`. */
      order?: string;
    }, options?: CallOptions): Promise<FileInfo>;
    /**
     * Downloads a file. Needs the `private` scope; the read is recorded first.
     *
     * `GET /v1/admin/files/{id}`. Needs the secret key.
     * @param id the file's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Response>;
  };
  me: {
    /**
     * Downloads one of the signed-in customer's own files, from their cart, order or quote.
     *
     * `GET /v1/me/files/{id}`. Any key of the store. Needs the customer token.
     * @param id the file's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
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
      /** which one; left out, the one acted for, else the first by name. */
      company?: string;
    }, options?: CallOptions): Promise<MyCompany>;
    /**
     * Chooses who the session acts for: one of the person's approved companies, or themselves.
     * The open cart in hand (`cart`, with its `Cart-Token`) moves to the chosen company when it is
     * this person's or nobody's and acts for no company yet. A company's cart never moves.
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
     * `PUT /v1/me/company/members/{customer}`. Any key of the store. Needs the customer token.
     * @param customer the member's customer ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    set_member(customer: string, body: MemberChange, options?: CallOptions): Promise<CompanyMember>;
    /**
     * Takes a member out of the company. Only admins remove others; anyone may remove themself.
     * The last admin of a company with other members cannot go. The member loses its prices,
     * carts and terms on their next call.
     *
     * `DELETE /v1/me/company/members/{customer}`. Any key of the store. Needs the customer token.
     * @param customer the member's customer ID.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     */
    remove_member(customer: string, query?: {
      /** when leaving a company you do not act for; else the one acted for. */
      company?: string;
    }, options?: CallOptions): Promise<void>;
    /**
     * Joins the company an invite is for.
     *
     * `POST /v1/me/invites/{id}/accept`. Any key of the store. Needs the customer token.
     * @param id the invite.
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
     * The signed-in customer's store credit: balances and history, newest first.
     *
     * `GET /v1/me/credit`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     */
    credit(query?: {
      /** entries per page, 1 to 100, default 20. */
      limit?: number;
      /** `entries.page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<MyStoreCredit>;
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
     * Erases the account. Orders keep what tax law needs.
     *
     * `DELETE /v1/me`. Any key of the store. Needs the customer token.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `open_orders` (409 Orders still open). Wait until every order is completed or cancelled.
     * Refuses: `credit_left` (409 Credit left). Spend the credit, or send forfeit_credit.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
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
     * The saved addresses, the default ones first.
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
     */
    confirm_email(body: EmailConfirm, options?: CallOptions): Promise<Me>;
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
  companies: {
    /**
     * Applies for a company account. The person applying becomes its admin. The shop looks at it
     * before it gives any price or term. A rejected company applied for again keeps its ID.
     *
     * `POST /v1/companies`. Any key of the store. Also reads the customer token.
     * Refuses: `not_offered` (409 Not offered). This shop or account does not offer it.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `sign_in_required` (401 Sign in required). Send a customer token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    apply(body: CompanyApplication, options?: CallOptions): Promise<Company>;
    /**
     * Every company of the store, newest first.
     *
     * `GET /v1/admin/companies`. Needs the secret key.
     */
    list(query?: {
      /** `applied`, `approved`, `suspended` or `rejected`. */
      status?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<CompanyRecordList>;
    /**
     * Makes a company with no members yet; invite its first admin next.
     *
     * `POST /v1/admin/companies`. Needs the secret key.
     */
    create(body: CompanyApplication, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * One company with its members, invites and what it owes on account.
     *
     * `GET /v1/admin/companies/{id}`. Needs the secret key.
     * @param id the company.
     */
    get(id: string, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Invites an email address into any company. An open invite to the same address is replaced.
     *
     * `POST /v1/admin/companies/{id}/invites`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    invite(id: string, body: InviteRequest, options?: CallOptions): Promise<CompanyInvite>;
    /**
     * Sets a member's role and order limit; both are replaced. This is how a company whose only
     * admin has gone gets a new one.
     *
     * `PUT /v1/admin/companies/{id}/members/{customer}`. Needs the secret key.
     * @param id the company.
     * @param customer the member's customer ID.
     * Refuses: `last_admin` (409 Last admin of a company). Make another member an admin first.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    set_member(id: string, customer: string, body: MemberChange, options?: CallOptions): Promise<CompanyMember>;
    /**
     * Approves a company; its admins are mailed. Its members get its prices from their next call.
     *
     * `POST /v1/admin/companies/{id}/approve`. Needs the secret key.
     * @param id the company.
     */
    approve(id: string, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Turns an application down.
     *
     * `POST /v1/admin/companies/{id}/reject`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    reject(id: string, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Suspends an approved company: from the next call no member sees its prices, opens its carts
     * or orders on its terms.
     *
     * `POST /v1/admin/companies/{id}/suspend`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     */
    suspend(id: string, options?: CallOptions): Promise<CompanyRecord>;
    /**
     * Replaces the company's terms. The currency stays while the company owes anything on account
     * or a member or open invite has an order limit. Idempotent.
     *
     * `PUT /v1/admin/companies/{id}/terms`. Needs the secret key.
     * @param id the company.
     * Refuses: `conflict` (409 Conflict). Read the resource again, then retry.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    terms(id: string, body: CompanyTermsInput, options?: CallOptions): Promise<CompanyRecord>;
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
    /**
     * The store's customers, newest first.
     *
     * `GET /v1/admin/customers`. Needs the secret key.
     */
    list(query?: {
      /** only the customer with this address. */
      email?: string;
      /** customers whose address, last name or phone number starts with this. */
      search?: string;
      /** page size, 1 to 100, default 20. */
      limit?: number;
      /** `page.next_cursor` of the page before. */
      cursor?: string;
    }, options?: CallOptions): Promise<CustomerList>;
    /**
     * One customer.
     *
     * `GET /v1/admin/customers/{id}`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     */
    get(id: string, options?: CallOptions): Promise<Customer>;
    /**
     * Switches a customer off or on. Off ends every session.
     *
     * `PATCH /v1/admin/customers/{id}`. Needs the secret key.
     * @param id the customer's ID.
     * Refuses: `not_found` (404 Not found). Check the path and the ID.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    update(id: string, body: CustomerChange, options?: CallOptions): Promise<Customer>;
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
     */
    erase(id: string, body: Erasure, options?: CallOptions): Promise<Erased>;
  };
  auth: {
    /**
     * Mails a 6-digit code and a link to sign in or sign up. The reply does not say whether the
     * address is known.
     *
     * `POST /v1/auth/codes`. Any key of the store.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     */
    request_code(body: CodeRequest, options?: CallOptions): Promise<CodeSent>;
    /**
     * Signs in with the code or the link, making the account on the first time.
     *
     * `POST /v1/auth/sessions`. Any key of the store. Also reads the cart token.
     * Refuses: `invalid_input` (422 Invalid input). Correct the listed fields and send again.
     * Refuses: `code_refused` (422 Code refused). Ask for a new code.
     * Refuses: `link_other_device` (409 Other device). Type the code, or open the link where it was asked for.
     * Refuses: `forbidden` (403 Forbidden). Use a key or account with the needed scope.
     */
    sign_in(body: SignInInput, options?: CallOptions): Promise<SignedIn>;
    /**
     * Ends this session.
     *
     * `DELETE /v1/auth/sessions`. Any key of the store. Needs the customer token.
     */
    sign_out(options?: CallOptions): Promise<void>;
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
  files: {
    create: {"method":"POST","path":"/v1/files","body":"raw","query":true,"tokens":["cart","order","customer"],"needs":[["cart"],["order"]],"idempotent":true},
    delete: {"method":"DELETE","path":"/v1/files/{id}","query":true,"tokens":["cart","order","customer"],"needs":[["cart"],["order"]]},
    get: {"method":"GET","path":"/v1/admin/files/{id}","response":"raw"},
  },
  me: {
    file: {"method":"GET","path":"/v1/me/files/{id}","tokens":["customer"],"needs":[["customer"]],"response":"raw"},
    company: {"method":"GET","path":"/v1/me/company","query":true,"tokens":["customer"],"needs":[["customer"]]},
    select_company: {"method":"POST","path":"/v1/me/company/select","body":"json","tokens":["cart","customer"],"needs":[["customer"]],"idempotent":true},
    add_member: {"method":"POST","path":"/v1/me/company/members","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    set_member: {"method":"PUT","path":"/v1/me/company/members/{customer}","body":"json","tokens":["customer"],"needs":[["customer"]]},
    remove_member: {"method":"DELETE","path":"/v1/me/company/members/{customer}","query":true,"tokens":["customer"],"needs":[["customer"]],"response":"none"},
    accept_invite: {"method":"POST","path":"/v1/me/invites/{id}/accept","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    decline_invite: {"method":"POST","path":"/v1/me/invites/{id}/decline","tokens":["customer"],"needs":[["customer"]],"idempotent":true,"response":"none"},
    revoke_invite: {"method":"DELETE","path":"/v1/me/invites/{id}","tokens":["customer"],"needs":[["customer"]],"response":"none"},
    credit: {"method":"GET","path":"/v1/me/credit","query":true,"tokens":["customer"],"needs":[["customer"]]},
    get: {"method":"GET","path":"/v1/me","tokens":["customer"],"needs":[["customer"]]},
    update: {"method":"PATCH","path":"/v1/me","body":"json","tokens":["customer"],"needs":[["customer"]]},
    delete: {"method":"DELETE","path":"/v1/me","query":true,"tokens":["customer"],"needs":[["customer"]]},
    export: {"method":"GET","path":"/v1/me/export","tokens":["customer"],"needs":[["customer"]]},
    addresses: {"method":"GET","path":"/v1/me/addresses","tokens":["customer"],"needs":[["customer"]]},
    add_address: {"method":"POST","path":"/v1/me/addresses","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    set_address: {"method":"PUT","path":"/v1/me/addresses/{id}","body":"json","tokens":["customer"],"needs":[["customer"]]},
    remove_address: {"method":"DELETE","path":"/v1/me/addresses/{id}","tokens":["customer"],"needs":[["customer"]],"response":"none"},
    carts: {"method":"GET","path":"/v1/me/carts","tokens":["customer"],"needs":[["customer"]]},
    change_email: {"method":"POST","path":"/v1/me/email","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
    confirm_email: {"method":"POST","path":"/v1/me/email/confirm","body":"json","tokens":["customer"],"needs":[["customer"]],"idempotent":true},
  },
  orders: {
    private_answers: {"method":"GET","path":"/v1/admin/orders/{id}/private_answers"},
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
  companies: {
    apply: {"method":"POST","path":"/v1/companies","body":"json","tokens":["customer"],"idempotent":true},
    list: {"method":"GET","path":"/v1/admin/companies","query":true},
    create: {"method":"POST","path":"/v1/admin/companies","body":"json","idempotent":true},
    get: {"method":"GET","path":"/v1/admin/companies/{id}"},
    invite: {"method":"POST","path":"/v1/admin/companies/{id}/invites","body":"json","idempotent":true},
    set_member: {"method":"PUT","path":"/v1/admin/companies/{id}/members/{customer}","body":"json"},
    approve: {"method":"POST","path":"/v1/admin/companies/{id}/approve","idempotent":true},
    reject: {"method":"POST","path":"/v1/admin/companies/{id}/reject","idempotent":true},
    suspend: {"method":"POST","path":"/v1/admin/companies/{id}/suspend","idempotent":true},
    terms: {"method":"PUT","path":"/v1/admin/companies/{id}/terms","body":"json"},
  },
  translations: {
    list: {"method":"GET","path":"/v1/admin/translations","query":true},
    get: {"method":"GET","path":"/v1/admin/translations/{resource}/{key}/{locale}","query":true},
    put: {"method":"PUT","path":"/v1/admin/translations/{resource}/{key}/{locale}","body":"json","query":true},
  },
  customers: {
    credit: {"method":"GET","path":"/v1/admin/customers/{id}/credit","query":true},
    change_credit: {"method":"POST","path":"/v1/admin/customers/{id}/credit","body":"json","idempotent":true},
    list: {"method":"GET","path":"/v1/admin/customers","query":true},
    get: {"method":"GET","path":"/v1/admin/customers/{id}"},
    update: {"method":"PATCH","path":"/v1/admin/customers/{id}","body":"json"},
    export: {"method":"GET","path":"/v1/admin/customers/{id}/export"},
    erase: {"method":"POST","path":"/v1/admin/customers/{id}/erase","body":"json","idempotent":true},
  },
  auth: {
    request_code: {"method":"POST","path":"/v1/auth/codes","body":"json"},
    sign_in: {"method":"POST","path":"/v1/auth/sessions","body":"json","tokens":["cart"]},
    sign_out: {"method":"DELETE","path":"/v1/auth/sessions","tokens":["customer"],"needs":[["customer"]],"response":"none"},
  },
};
