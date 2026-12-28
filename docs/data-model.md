# Data model

Postgres 17. The SQL is in `migrations/`, applied in file-name order by `bloodshop
migrate`, each pending file in its own transaction with its row of `schema_migrations`. An applied file is never edited: only its version is recorded, so an edit would never run. Add a new one.

## Rules everywhere

- Every table has `store_id`, except the migrator's `schema_migrations`. References between store
  rows are composite, `(store_id, x_id)`, so a row cannot point into another store.
- IDs are `new_id('<prefix>')`: the prefix, `_`, 10 characters of time and 16 random ones.
- Money is `bigint` minor units beside a `currency`. Tax rates are parts per million.
- Every constraint is named; the server maps the name to an error code.
- `updated_at` is set by the trigger function `set_updated_at`. A migration that adds a table with
  that column must add its `<table>_updated_at` trigger.
- Row locks are `FOR NO KEY UPDATE`, never `FOR UPDATE`, so inserting a child row never deadlocks
  with a lock on its parent. Runners claim with `FOR NO KEY UPDATE SKIP LOCKED`.
- Runners that call out claim a row by setting `leased_until`: `orders` (expiry), `refund`,
  `provider_event`, `webhook_endpoint` (one send in flight each). Purge and cart or quote expiry finish in one transaction
  and need no lease.
- Cascades stay inside one catalogue, people, cart or content parent. Orders, payments and ledgers
  restrict deletion.
- A column "fixed after insert" is held by a trigger that fires only when the value would change
  (`refuse_fixed`).

## Areas

### Store (`0002`)

A store is the tenant; `store.locale` is the catalogue's language. It has keys (only the token's hash is kept), markets, tax rates, number
counters and a log of private reads.

`store`, `api_key`, `market`, `tax_rate`, `counter`, `private_access`

### Catalogue (`0003`)

Products hold options and variants. `product.search` is generated from title, brand, SKUs and
description; `product.sku_text` is kept by statement triggers on `variant`. A configurator has numbered,
unchangeable versions; deleting one means setting `archived_at`. A sold or moved variant cannot be
deleted: archive it.

A picture of `media` belongs to one variant (`variant_id`), to every variant with some option values
(`options`, option code to value code), or to the product. A variant shows its own picture, else
one whose `options` fit it (more pairs first), else one of the product (`catalog.picture_rank`):
product reads (`variants[].image_id`), baskets, orders and feeds choose alike. An order line keeps
the address chosen when it was placed.

`configurator`, `configurator_version`, `product`, `product_option`, `product_option_value`,
`variant`, `media`, `attribute`, `collection`, `collection_product`

### People (`0004`)

Customers sign in with a one-time code; there are no passwords. An address belongs to one customer
or one company.

`customer`, `sign_in_code`, `customer_session`, `company`, `company_member`, `address`

`company.storefront_id` (`0020`) is the storefront a company applied on, which mail about it
names; none when staff made it.

### Prices and stock (`0005`)

A price list belongs to a market. A price is an amount or "on request", never both. Stock is a
level per variant and location plus an append-only list of movements. Locations are reserved from by
`position`, and a `disabled` one not at all (`0018`). `on_hand` may go below zero
after shipping a backorder.

A location may name the countries it serves (`0119`: `countries`, empty for every country, and
`also_elsewhere`). Reserving takes the active locations that serve the parcel's country, by
position and code, then the others that have `also_elsewhere`. "In stock" counts the same
locations for the market's first country, or for the basket's delivery address. A collected order
has no address and may take from any active location.

`price_list`, `price_list_company`, `price`, `config_price`, `location`, `stock`, `stock_movement`

### Cart, discounts and delivery (`0006`)

Private answers and files are kept apart from lines, so that they can be purged. A private answer
belongs to a cart line or an order line; generated columns let foreign keys check which.

`cart`, `cart_line`, `private_answer`, `file`, `discount`, `shipping_zone`, `shipping_rate`

### Orders (`0007`)

An order is a snapshot: its lines copy names, prices and tax. `cart_version` records the cart as it
was when ordered, and `order_line.cart_line_id` records where private answers go back to if the
order expires; it can only name a line of the order's own cart. The expiry runner claims orders by
`coalesce(next_at, payment_due_at)`.

`orders`, `order_line`, `order_need`, `order_event`, `intake`, `shipment`, `shipment_line`,
`return_request`, `return_line`, `discount_use`

### Payments and quotes (`0008`)

The money ledger is append-only. What is owed is worked out per currency: a ledger entry may be in
another currency than its order when a provider captured the wrong one. `0030` adds `payment.late`
(money that arrived late and that staff have not yet refunded or kept), `refund.note` (how much of
the refund was noted as less to pay; a record only), `refund.by_hand` (`to: manual`) and
`orders.refund_unsent` (what failed to be sent back and is not dealt with). It also
adds `company_owed(store, company)`, the one sum of what a company owes on its orders on account. A payment's `currency` is
its order's; `captured_currency` is free, and required once `paid`. Money received by hand is a
`paid` payment with provider `manual`, so every refund names a payment. Its refund is `done` at
once and, by the commit, has either `sent_at` (staff sent the money) or its `issue` entry (`to:
store_credit`), never both (`0014`, `0015`). The server refuses credit on a company's order.

`payment`, `provider_event`, `refund`, `money_entry`, `quote`, `quote_line`

A provider event needs a store, so an event for a payment nobody can name is not stored.

### Content and platform (`0009`)

Pages, menus, redirects and reviews; the event log, webhooks and idempotency keys. An event has no
`seq` when inserted. `SELECT number_events()`, in its own transaction, numbers the committed ones;
the runner calls it, and so does `GET /v1/admin/events` before reading `seq > cursor` in `seq`
order. Never page by `id`.

`page`, `menu`, `redirect`, `review`, `review_photo` (`0105`), `event`, `webhook_endpoint`, `webhook_delivery`,
`idempotency`

### Storefronts (`0011`)

A storefront is one site or channel of a store and lists the markets it sells in. Every store has
`main`. A storefront's `default_market_id` is one of its own markets, so it is written last: the
storefront, its `storefront_market` rows, then the default (a new row with the default already set
is refused). Removing that market from the storefront clears the default, so a write that
replaces the rows sets it again. A publishable key belongs to one storefront, a secret key to none. Products and
collections are on every storefront unless `all_storefronts` is off, then on those listed. A page,
menu, redirect or discount with a null `storefront_id` is for all of them.

`storefront`, `storefront_market`, `product_storefront`, `collection_storefront`

### Sign-up and mail (`0012`)

A sign-in code also carries a sign-up form or an email change. A session may act for one company
the person belongs to. A deleted customer keeps the row and has no email. `message` is the
outgoing mail queue.

`company_invite`, `message`

### Currencies and languages (`0013`)

A market may offer currencies beside its own; a price row names its currency. Carts record
storefront, market, currency and language. Texts in other languages lie in `translation`;
`product_search` holds one search document per translated locale, written by the server.
`search_term` (labels of filter values, collection titles, configurator choices) and `search_word` (the words a shop uses, for spelling) are kept by triggers and matched when asked, so changing a label rewrites no product.

`market_currency`, `translation`, `product_search`

### Discount codes and store credit (`0014`)

A discount has any number of codes (none: it applies by itself). A cart's codes are rows of
`cart_discount`, as entered. A credit account's balance is the sum of its entries.

`discount_code`, `cart_discount`, `credit_account`, `credit_entry`

### Checkout (`0015`)

`orders.created_at` is when the row was made; `placed_at` is when it was placed and may be null
even on an order with a number. Lists show orders with a number and page by `created_at, id`.
A custom line has no variant, so no stock row can name it: `stock_movement.variant_id` is never
null and is part of its key to the order line. A `store_credit` payment is inserted already paid,
and its spend written before the commit; so is the return of a done refund of it.

`orders.tax_exempt` and `orders.duties_unpaid` (`0040`) are written by checkout: the order view shows
them as they were then.

`orders.completed_at` is set by the statement that completes an order, `quote.ended_at` by the one
that declines or expires a quote; `cancelled_at` goes with `cancelled`. A revival clears
`cancelled_at`, or `ended_at` of an expired quote. The private data clock counts from them.
`cancel_reason` (`expired`, `shopper`, `staff`, `reopened`) is set with `cancelled_at`; a revival drops
it by trigger (`orders_revived`). `shop_time(at, zone)` writes a time for a storefront reply.
`file.content` is stored uncompressed (`EXTERNAL`): uploads are compressed formats.

`provider_domain`, `handoff`

### Catalogue lists (`0022`)

Kept by triggers in the writer's own transaction; nothing else writes the first four. `product_row`
is a narrow copy of what lists filter and sort products by. `facet_value` holds each code and value
a filter can name (rows nothing names any more stay) and `product_facet` which products have them.
`catalog_version` is a number per store that every write to what an unfiltered list counts raises;
`catalog_counts` holds the facet counts last made, with the number they were made at.

`product_row`, `facet_value`, `product_facet`, `catalog_version`, `catalog_counts`

### Best sellers (`0123`)

`product_sales` is the `best_selling` order: units sold in 90 days and the place of each product
that sold, rebuilt hourly by the `refresh_sales` job from paid and on-account orders.

`product_sales`

## Diagram

Main relations only; every table also belongs to a `store`.

```mermaid
erDiagram
    product ||--o{ product_option : has
    product_option ||--o{ product_option_value : has
    product ||--o{ variant : has
    product ||--o{ media : shows
    collection ||--o{ collection_product : lists
    product ||--o{ collection_product : in
    configurator ||--o{ configurator_version : versions
    configurator |o--o{ product : configures
    market ||--o{ price_list : prices_in
    price_list ||--o{ price : holds
    variant ||--o{ price : priced_by
    price_list ||--o{ config_price : holds
    price_list ||--o{ price_list_company : limited_to
    company ||--o{ price_list_company : may_use
    variant ||--o{ stock : stocked_as
    location ||--o{ stock : holds
    variant ||--o{ stock_movement : moved
    order_line |o--o{ stock_movement : holds
    company ||--o{ company_member : has
    customer ||--o{ company_member : is
    customer ||--o{ customer_session : signs_in
    market ||--o{ cart : sells
    cart ||--o{ cart_line : has
    cart_line ||--o{ private_answer : keeps
    order_line ||--o{ private_answer : keeps
    cart ||--o{ orders : becomes
    orders ||--|{ order_line : has
    orders ||--o{ order_need : waits_for
    orders ||--o{ order_event : records
    orders ||--o{ intake : services
    orders ||--o{ shipment : ships
    shipment ||--o{ shipment_line : carries
    orders ||--o{ return_request : returns
    return_request ||--o{ return_line : covers
    discount ||--o{ discount_use : used
    orders ||--o{ discount_use : applies
    shipping_zone ||--o{ shipping_rate : offers
    orders ||--o{ payment : paid_by
    payment ||--o{ refund : refunded
    orders ||--o{ money_entry : ledger
    cart ||--o{ quote : quoted
    quote ||--o{ quote_line : prices
    product ||--o{ review : reviewed
    event ||--o{ webhook_delivery : sent
    webhook_endpoint ||--o{ webhook_delivery : receives
    storefront ||--o{ storefront_market : sells_in
    market ||--o{ storefront_market : on
    storefront |o--o{ api_key : publishes
    storefront ||--o{ cart : holds
    market ||--o{ market_currency : offers
    discount ||--o{ discount_code : has
    cart ||--o{ cart_discount : entered
    customer ||--o{ credit_account : owns
    credit_account ||--o{ credit_entry : sums
    payment |o--o{ credit_entry : spends
    refund |o--o| credit_entry : returns
    cart |o--o{ handoff : opens
    orders |o--o{ handoff : opens
    company ||--o{ company_invite : invites
```

## Invariants

| Invariant | Held by |
|---|---|
| No reference crosses stores | composite foreign keys |
| One live payment per order; a store credit part is never live | index `payment_one_live_per_order`, `payment_store_credit_check` |
| A publishable key has a storefront, a secret key none | `api_key_storefront_check` |
| A cart's market is on its storefront, its currency is the market's or one it offers (when set or changed) | trigger `check_cart_place`: `cart_market_on_storefront`, `cart_currency_offered` |
| An order has its cart's storefront, market, currency and company | `orders_storefront_fkey`, trigger `check_order_place`: `orders_match_cart` |
| Storefront and express of a cart, express and a given number of an order never change | `refuse_fixed` triggers |
| An order awaiting confirmation, confirmed or completed has a number | `orders_number_needed_check` |
| A session's company is one the person belongs to | `customer_session_member_fkey` (cleared when the membership goes) |
| A custom line, and only it, has no variant, SKU or handle | `..._line_custom_columns_check` |
| One open invite per company and email | `company_invite_open_key` |
| A handoff is used once | trigger `handoff_used_once` |
| An amount on a discount or delivery rate has a currency | `discount_amount_currency_check`, `shipping_rate.currency` not null |
| One non-cancelled order per cart | index `orders_one_live_per_cart` |
| A cart is completed exactly when it has an order, its own | `cart_completed_order_check`, `cart_order_fkey` |
| A quote is accepted exactly when it has an order for its cart | `quote_accepted_order_check`, `quote_order_fkey` |
| An unpaid order has a deadline; a cancelled one a time | `orders_payment_due_check`, `orders_cancelled_at_check` |
| Returned ≤ shipped ≤ ordered | `order_line_shipped_check`, `order_line_returned_check` |
| Shipment, return, need and intake lines are of their order | the `..._line_fkey` keys that include `order_id` |
| Reserved stock is never negative | `stock_reserved_check` |
| A line releases or ships no more than it holds at a location | trigger `stock_movement_within_hold` |
| Every refund names a payment, in the order's currency | `refund.payment_id` not null, `payment_order_fkey` |
| A paid payment says what currency it captured | `payment_captured_currency_paid_check` |
| One ledger `payment` entry per payment, one `refund` entry per refund | `money_entry_one_per_payment`, `money_entry_one_per_refund`, the `money_entry_..._named_check`s |
| A private answer moves only between a cart line and the order line made from it | trigger `private_answer_owner_move` |
| An order line keeps its order; its cart line is of that order's cart and can only be cleared | `order_line_cart_line_fkey`, `order_line_order_fkey`, trigger `order_line_owner_fixed` |
| An order never changes cart | trigger `orders_cart_fixed` |
| A cart line never changes cart | trigger `cart_line_cart_fixed` |
| A file moves only between its cart and that cart's orders | trigger `file_owner_move` |
| One tax rate per country, class and region (or none) | `tax_rate_place_key` |
| An offered quote has a total and an expiry; one quote per quote cart | `quote_offered_check`, `quote_cart_key` |
| `created_at` and `placed_at` of an order, `completed_at`, never change | `refuse_fixed` triggers |
| Completed orders have `completed_at`; cancelled orders, and only they, `cancelled_at` | `orders_completed_at_check`, `orders_cancelled_at_check` |
| Only a cancelled order has a `cancel_reason`, one of four | `orders_cancel_reason_check`, trigger `orders_revived` |
| Declined and expired quotes, and only they, have `ended_at` | `quote_ended_at_check`, trigger `quote_ended_at_fixed`; a declined quote keeps its status |
| A handoff is for a cart or an order, and with both the order is that cart's | `handoff_target_check`, `handoff_order_cart_fkey` |
| A storefront's default market is one of its markets | `storefront_default_market_fkey` |
| A sent refund stays recorded and sent | triggers `refund_sent_kept`, `refund_sent_undeletable` |
| A discount has one key | `discount_key_key` |
| Pending and done refunds ≤ captured | trigger `refund_within_captured` |
| Neither a discount nor a code is used past its limit | triggers `discount_usage_limit`, `discount_code_usage_limit` |
| One SKU per store; one code per discount, ignoring case | `variant_sku_key`, `discount_code_key` |
| A price is an amount or on request | `price_amount_or_request_check`, `config_price_amount_or_request_check` |
| Ledger, movements and versions never change; events only gain a `seq` | triggers `money_entry_immutable`, `stock_movement_immutable`, `event_immutable`, `event_seq_unset`, `configurator_version_immutable` |
| Order events never change, except a privacy erasure | trigger `order_event_immutable` |

The privacy erasure is the one permitted change. In a transaction that has run
`SET LOCAL bloodshop.privacy_erasure = 'on'`, an `order_event` may be updated to `message = ''`,
`data = '{}'`, `actor = 'erased'`, with every other column unchanged.

The triggers bind the application, not a database owner, who can disable them. A data-only restore
needs `pg_restore --disable-triggers`: the guards refuse rows such as an event that already has a
`seq`.

## Store credit

| Rule | Held by | Cost per write |
|---|---|---|
| Balance ≥ 0 | check `credit_account_balance_check` | one comparison per account update |
| Balance = entries | trigger `credit_entry_apply` moves it; `credit_account_guard` refuses any other change | per entry: the account row locked and updated; per account write: a comparison |
| Entries never change | triggers `credit_entry_no_change`, `..._no_truncate` | nothing on insert |
| One spend per payment, one return or issue per refund | partial unique indexes | one index insert |
| A spend is a `store_credit` payment of the customer's own order, amount and currency | trigger `credit_entry_apply` | two primary-key reads |
| A return or issue is of a `done` refund; an issue of one never sent to a provider | trigger `credit_entry_apply` | the refund's row locked, its joins |
| It names no other payment; returned ≤ spent; given back ≤ taken | trigger `credit_entry_apply`, `credit_entry_named_check` | two sums over the payment's refunds |
| A refund credit was given for keeps status, amount, payment, `sent_at`, `provider_ref` | trigger `refund_credited_fixed` | one index probe, only when one of them changes |
| A `done` refund of a `manual` payment has `sent_at` or its `issue`, not both | deferred trigger `refund_credit_returned` (`refund_manual_recorded`); `credit_entry_apply`, `refund_credited_fixed` | at commit, two index probes |
| A `store_credit` payment's money never changes | trigger `payment_store_credit_fixed` | a comparison |
| A `store_credit` payment has its spend, its done refund a return | deferred triggers `payment_credit_spent`, `refund_credit_returned` | at commit, one or two index probes |

Entries of one account are serialised by its row lock: a second spend waits, then sees the new
balance. The checks bind the insert of an entry. A `store_credit` payment and a credited refund
stay as they were, but the order is not checked again if it changes afterwards.

### Using it (`src/credit`)

For d8 (checkout, `orders.pay`, expiry) and d9a (refunds, late payments).

| Call | Does |
|---|---|
| `lock(store, customer, currency)` | locks the account (made on first use) and gives a `LockedAccount`; checkout |
| `lock_order(store, order)` | order, its payments, account; `orders.pay`, refunds, expiry, late payments |
| `locked_balance(held, who)` | the balance to split with; 0 for another customer's account |
| `spend(held, who, order, amount)` | the signed-in customer pays their own order |
| `retake(held, order)` | a late payment takes back what the order gave back, pending refunds counted as gone |
| `give_back(held, payment, amount, key, reason, actor)` | spent credit returns |
| `issue_from_refund(held, payment, amount, key, reason, actor)` | provider or `manual` money becomes credit |
| `available(store, who, cart_customer, company, currency)` | what a cart view may offer, without a lock |
| `owed(store, order, currency)` | the ledger's balance |
| `refund_purpose(for, amount, due, order_currency)` | whether a refund of an amount is `goods` or `payment`, never both, or refused |
| `refund_note(purpose, amount, excess, charge_left, on_terms)` | what it notes as less to pay (all or nothing), or none: refused |
| `payment_status_of(standing)` | the order's `payment_status` from the ledger |

**Who spends.** `who` is a `kit.SignedIn`, which only `kit.signed_in()` makes, from a live
`Customer-Token`. A cart or order token opens the cart or order and never spends its owner's
credit. A `LockedAccount` works only in the transaction that locked it. The functions write the
payment or refund row, the credit entry and that row's own ledger entry (`payment` or `refund`);
`charge`, `credit_note`, order statuses and events are the caller's. A refusal ends the
transaction, or rolls back to a savepoint.

**Lock order:** quote, cart, order, payment, company, **customer**, credit account, discounts,
codes, stock, and the order-number counter **last**, in checkout, `orders.pay` and a late payment
alike. Lock the quote, cart, order and payments first (`lock_rows`; `quotes.accept` locks the
quote, then its cart, before it inserts the order). `lock` holds the customer row
`FOR SHARE`: a transaction that also updates that row locks it `FOR NO KEY UPDATE` before
`lock`. Release, too, in the order discounts, codes, stock.

**`owed`** = charges - credit notes - payments + refunds, in one currency. `spend` never takes
more. It also refuses a held order and one with a live provider payment, so insert the provider
payment for the rest after it.

**A note is written when staff decide, a refund entry when the money has gone** (contract 7,
*Ledger*). A credit note says there is less to pay; a refund entry says money went back; neither is
worked out from the other. So a refund that fails leaves `owed` below 0.

The blocks below are the script that was run, call for call. **This is the full late-payment
script**; the stock and discount notes elsewhere point here.

One-statement stand-ins not shown. Replace each with the named call:

| Stand-in | Is |
|---|---|
| `take_uses_and_stock` | `rules.count_uses`, then `stock.reserve` (d6); false is their non-empty answer |
| `release_uses_and_stock` | `rules.give_back_uses`, then `stock.release` (d6); the flows ran with these two calls |
| `files_to_order` | `files.to_order(store, cart, order)` (d5), at checkout, quote acceptance and a revival; false is `files.MoveRefused` |
| `files_to_cart` | `files.to_cart(store, order)` (d5), after the order is `cancelled` |
| `insert_order_of_quote` | d8's insert of the order and its lines, each with its `cart_line_id` |
| `provider_payment` | d9a's insert of a `created` payment |
| `units_left`, `shipped_units` | units neither shipped nor taken off (`order_line.cancelled_quantity`, d9a); units shipped |
| `take_units_off` | d9a: raise `cancelled_quantity`, release the stock, close needs and intake; 409 for every unit of an order that shipped nothing. Returns their price |
| `intakes_done` | d8: every intake returned or closed |

30 stands for `engine.smallest_on_offer`. `place_order`, `complete_cart`, `accept_quote` and
`reopen_cart` are d8's writes, given as code. `FlowInput` is the request: `purpose` is its `for`,
`cur` its `currency`, `line` and `units` one of its `lines`, `key` the `Idempotency-Key`.

#### Shared: locks, placing, the ledger, the one function after it

`after_ledger` runs after every ledger write and refund result. It alone gives `payment_status`,
ends a `late_payment` hold with nothing left to decide, ends `stock_short` when nothing is left to
ship, and sets `completed`.

```blood
/// Locks the quote, cart, order and payments, in that order, and reads the order.
priv fn lock_rows(store: str, order: str) -> FlowOrder needs { sql.Db } fails { sql.Error, http.Answered } {
    let _ = sql"select q.id from quote q join orders o on o.store_id = q.store_id and o.quote_id = q.id
        where o.store_id = $store and o.id = $order for no key update of q".exec()?
    let _ = sql"select c.id from cart c join orders o on o.store_id = c.store_id and o.cart_id = c.id
        where o.store_id = $store and o.id = $order for no key update of c".exec()?
    let found = sql"select o.cart_id, o.customer_id, o.company_id, o.currency, o.status, o.total, o.hold,
            c.use_credit as cart_use_credit
        from orders o join cart c on c.store_id = o.store_id and c.id = o.cart_id
        where o.store_id = $store and o.id = $order for no key update of o".query_opt<FlowOrder>()?
    let .Some(o) = found else { fail kit.not_found() }
    let _ = sql"select id from payment where store_id = $store and order_id = $order order by id for no key update".exec()?
    o
}

/// Gives the order its number, once. The number comes from the store's `counter`, never from
/// `max(number)`. The counter is locked last: after credit, discounts, codes and stock.
priv fn give_number(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let needed = sql"select number is null from orders where store_id = $store and id = $order".scalar<bool>()?
    if !needed { return }
    let number = sql"insert into counter as c (store_id, name, value) values ($store, 'order', 1001)
        on conflict (store_id, name) do update set value = c.value + 1 returning value".scalar<i64>()?
    let _ = sql"update orders set number = $number where store_id = $store and id = $order".exec()?
}

/// d8's `place_order()`: the number, `placed_at` and `order.placed` (with its mail), once.
priv fn place_order(store: str, order: str) needs { sql.Db, kit.Ctx } fails { sql.Error } {
    give_number(store, order)?
    let first = sql"update orders set placed_at = now() where store_id = $store and id = $order and placed_at is null".exec()?
    if first > 0 { kit.emit("order.placed", "order", order, kit.empty_object())? }
}

/// The database refuses `confirmed` without a number, so it is taken first.
priv fn confirm_paid(store: str, order: str) needs { sql.Db, kit.Ctx } fails { sql.Error } {
    give_number(store, order)?
    let _ = sql"update orders set status = 'confirmed' where store_id = $store and id = $order".exec()?
    place_order(store, order)?
    kit.emit("order.paid", "order", order, kit.empty_object())?
}

/// The check after a provider close (d8: `orders.pay`, cancel, expiry), on the locked order.
/// `closed` is the payment just closed, "" when none was live. `seen` is "" except for a staff
/// cancel of a held order: the IDs (comma separated) of the provider payments that were `paid`
/// when staff asked. False: something moved, so write nothing and answer with the current state.
/// True: the closed payment is now `cancelled`. An order on account is `confirmed`: always false.
priv fn still_as_closed(store: str, order: str, o: FlowOrder, closed: str, seen: str) -> bool needs { sql.Db } fails { sql.Error } {
    if o.status != "pending_payment" { return false }
    let moved = sql"select exists (select 1 from payment where store_id = $store and order_id = $order
            and provider <> 'store_credit' and status = 'paid' and id <> all(string_to_array($seen, ',')))
        or exists (select 1 from payment where store_id = $store and order_id = $order
            and status in ('created', 'requires_action', 'authorised') and id <> $closed)".scalar<bool>()?
    if moved { return false }
    let _ = sql"update payment set status = 'cancelled' where store_id = $store and order_id = $order and id = $closed
        and status in ('created', 'requires_action', 'authorised')".exec()?
    true
}

/// The cart is taken: checkout, `quotes.accept`, a revival.
priv fn complete_cart(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let _ = sql"update cart c set status = 'completed', order_id = o.id from orders o
        where o.store_id = $store and o.id = $order and c.store_id = o.store_id and c.id = o.cart_id".exec()?
}

/// Nothing to do for an order that no quote made.
priv fn accept_quote(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let _ = sql"update quote q set status = 'accepted', order_id = o.id, ended_at = null from orders o
        where o.store_id = $store and o.id = $order and q.store_id = o.store_id and q.id = o.quote_id".exec()?
}

/// One ledger entry; nothing for 0.
priv fn ledger(store: str, order: str, kind: str, amount: i64, currency: str) needs { sql.Db } fails { sql.Error } {
    if amount > 0 {
        let _ = sql"insert into money_entry (store_id, order_id, kind, amount, currency) values ($store, $order, $kind, $amount, $currency)".exec()?
    }
}

/// On terms: ordered on account and not cancelled. `terms_due_at` says on account;
/// `payment_status` moves on.
priv fn on_terms(store: str, order: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select terms_due_at is not null and status <> 'cancelled' from orders where store_id = $store and id = $order".scalar<bool>()?
}

/// The refunds still pending of an order, in one currency.
priv fn pending_in(store: str, order: str, currency: str) -> i64 needs { sql.Db } fails { sql.Error } {
    sql"select coalesce(sum(r.amount), 0)::bigint from refund r join payment p on p.store_id = r.store_id and p.id = r.payment_id
        where r.store_id = $store and r.order_id = $order and r.status = 'pending' and p.captured_currency = $currency".scalar<i64>()?
}

priv fn refund_pending(store: str, order: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select exists (select 1 from refund where store_id = $store and order_id = $order and status = 'pending')".scalar<bool>()?
}

/// Charges less credit notes: what a note may still take off.
priv fn charge_left(store: str, order: str, currency: str) -> i64 needs { sql.Db } fails { sql.Error } {
    sql"select coalesce(sum(case kind when 'charge' then amount when 'credit_note' then -amount else 0 end), 0)::bigint
        from money_entry where store_id = $store and order_id = $order and currency = $currency".scalar<i64>()?
}

/// What the shop owes and has not yet sent.
priv fn excess_in(store: str, order: str, currency: str) -> i64 needs { sql.Db } fails { sql.Error } {
    std.num.max(0 - owed(store, order, currency)? - pending_in(store, order, currency)?, 0)
}

/// The need `refund_due` in one currency. On terms it is `refund_unsent` itself, also while the
/// company still owes: only a refund that failed asks for a decision there, and it is always of the
/// order's currency. Elsewhere it is the excess. 0: no need.
priv fn refund_due(store: str, order: str, currency: str) -> i64 needs { sql.Db } fails { sql.Error } {
    if !on_terms(store, order)? { return excess_in(store, order, currency)? }
    sql"select case when currency = $currency then refund_unsent else 0 end from orders where store_id = $store and id = $order".scalar<i64>()?
}

/// The call that settles what is due in one currency, as a refusal names it.
priv fn due_call(store: str, order: str, due: i64, currency: str) -> str needs { sql.Db } fails { sql.Error } {
    let call: str = "orders.refund {amount: $due, currency: $currency, for: payment}"
    if on_terms(store, order)? { "$call. To keep it as credit, or when the money went another way meanwhile: needs/refund_due/waive" } else { call }
}

/// Late money: a payment marked late, and on terms not fully refunded, otherwise `owed` below 0 in
/// its currency.
priv fn late_money(store: str, order: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select exists (select 1 from orders o join payment p on p.store_id = o.store_id and p.order_id = o.id
        where o.store_id = $store and o.id = $order and p.late and p.status = 'paid'
            and case when o.terms_due_at is not null and o.status <> 'cancelled'
                then p.captured_amount > coalesce((select sum(r.amount) from refund r where r.store_id = p.store_id
                    and r.payment_id = p.id and r.status = 'done'), 0)
                else coalesce((select sum(case when m.kind in ('charge', 'refund') then m.amount else -m.amount end)
                    from money_entry m where m.store_id = o.store_id and m.order_id = o.id
                        and m.currency = p.captured_currency), 0) < 0 end)".scalar<bool>()?
}

/// Another hold ends: `late_payment` when late money is left.
priv fn end_hold(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let next: str = if late_money(store, order)? { "late_payment" } else { "" }
    let _ = sql"update orders set hold = nullif($next, '') where store_id = $store and id = $order".exec()?
}

/// THE function after every ledger write and refund result, and after whatever else can complete an
/// order or end a hold (shipping, units off, an intake returned or closed, `confirm`,
/// `release_hold`): ends a hold that is over, gives
/// `payment_status` and sets `completed`. No flow sets one of these by itself.
priv fn after_ledger(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let before = sql"select status, coalesce(hold, '') as hold, currency from orders where store_id = $store and id = $order".query_as<FlowState>()?
    for s in before {
        // Nothing is left to ship.
        if s.hold == "stock_short" && units_left(store, order)? == 0 { end_hold(store, order)? }
        // Nothing late is left to decide: the hold ends, and the marks go whatever hold is set, so
        // that an old one raises no hold again.
        if !refund_pending(store, order)? && !late_money(store, order)? {
            let _ = sql"update orders set hold = null where store_id = $store and id = $order and hold = 'late_payment'".exec()?
            let _ = sql"update payment set late = false where store_id = $store and order_id = $order and late".exec()?
        }
        let currency = s.currency.clone()
        let facts = sql"select o.terms_due_at is not null and o.status <> 'cancelled' as on_terms,
                o.status = 'cancelled' as cancelled, o.status <> 'awaiting_confirmation' as charged,
                coalesce((select sum(case when m.kind in ('charge', 'refund') then m.amount else -m.amount end) from money_entry m
                    where m.store_id = o.store_id and m.order_id = o.id and m.currency = o.currency), 0)::bigint as owed,
                exists (select 1 from money_entry m where m.store_id = o.store_id and m.order_id = o.id
                    and m.kind in ('payment', 'refund') group by m.currency
                    having sum(case when m.kind = 'payment' then m.amount else -m.amount end) > 0) as kept,
                exists (select 1 from refund r where r.store_id = o.store_id and r.order_id = o.id and r.status <> 'pending' and r.note > 0) as noted_refund,
                exists (select 1 from refund r where r.store_id = o.store_id and r.order_id = o.id and r.status = 'done'
                    and (o.status = 'cancelled' or r.idempotency_key <> 'expiry')) as done_refund,
                exists (select 1 from money_entry m where m.store_id = o.store_id and m.order_id = o.id and m.kind = 'payment') as had_money,
                exists (select 1 from money_entry m where m.store_id = o.store_id and m.order_id = o.id and m.kind = 'credit_note') as noted
            from orders o where o.store_id = $store and o.id = $order".query_as<FlowFacts>()?
        for f in facts {
            let status = payment_status_of(Standing {
                on_terms: f.on_terms, cancelled: f.cancelled, charged: f.charged, owed: f.owed, late: late_money(store, order)?,
                kept: f.kept, noted_refund: f.noted_refund, done_refund: f.done_refund, had_money: f.had_money, noted: f.noted,
            })
            let _ = sql"update orders set payment_status = $status where store_id = $store and id = $order".exec()?
        }
        if shipped_units(store, order)? > 0 && units_left(store, order)? == 0 && owed(store, order, currency)? <= 0 && intakes_done(store, order)? {
            let _ = sql"update orders set status = 'completed', completed_at = now()
                where store_id = $store and id = $order and status = 'confirmed' and hold is null".exec()?
        }
    }
}
```

`part_refunded` needs a `done` refund and a noted one that is `done` or `failed`: the money of a
noted refund that failed goes back by a second refund, which carries no note. What an expiry or a
reopen gave back counts as such a `done` refund only while the order is cancelled, not after a revival.

#### 1. Checkout and `quotes.accept`: credit in full or in part

Credit is taken only with `use_credit`. `expected_due`, when sent, must equal what is left to pay,
else 409 `price_changed` and nothing is written. `awaiting_confirmation` takes nothing. Call the
provider after the commit.

```blood
/// d8, `carts.checkout` and `quotes.accept`, after the cart is locked and the order inserted.
/// `carts.checkout` passes the request's `use_credit` (none: the cart's, set by `carts.update`);
/// `quotes.accept` passes `.Some(request's use_credit, else false)`. `expected_due` is the
/// request's.
priv fn flow_checkout(store: str, order: str, use_credit: Option<bool>, expected_due: Option<i64>) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered, engine.BadMoneyInput } {
    let o = lock_rows(store, order)?
    ledger(store, order, "charge", o.total, o.currency)?
    let applied: i64 = 0
    // Credit needs the signed-in customer, and theirs must be the order. A cart token is not enough.
    let wants: bool = use_credit ?? o.cart_use_credit
    if wants {
        if kit.signed_in() is .Some(who) {
            if o.company_id == .None && (o.customer_id ?? "") == who.id() {
                let held = lock(store, who.id(), o.currency)?
                let t = engine.split_tender(owed(store, order, o.currency)?, locked_balance(held, who)?, 30)?
                if t.applied > 0 { let _ = spend(held, who, order, t.applied)? }
                applied = t.applied
            }
        }
    }
    if !take_uses_and_stock(store, order)? { fail kit.refuse("conflict", "Not enough stock, or a discount is used up.") }
    let due = owed(store, order, o.currency)?
    if expected_due is .Some(expected) {
        if expected != due { fail kit.refuse("price_changed", "What is left to pay has changed.") }
    }
    // After the order's lines (each with its `cart_line_id`), and in the transaction that takes the
    // cart out of `open`: `files.to_order` (d5), at checkout and at quote acceptance alike.
    if !files_to_order(store, o.cart_id, order)? { fail kit.refuse("conflict", "A file or answer is gone.") }
    complete_cart(store, order)?
    if due == 0 { confirm_paid(store, order)? } else { provider_payment(store, order, due, o.currency)? }
    after_ledger(store, order)?
    "applied $applied due $due"
}

/// d8, `quotes.accept`: the quote, then its cart, both BEFORE the order is inserted.
priv fn flow_accept(store: str, quote: str, use_credit: bool, expected_due: Option<i64>) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered, engine.BadMoneyInput } {
    let _ = sql"select id from quote where store_id = $store and id = $quote for no key update".exec()?
    let _ = sql"select c.id from cart c join quote q on q.store_id = c.store_id and q.cart_id = c.id
        where q.store_id = $store and q.id = $quote for no key update of c".exec()?
    // d8: refuse a quote that is not `offered` or is past `expires_at`.
    let order = insert_order_of_quote(store, quote)?
    let said = flow_checkout(store, order, .Some(use_credit), expected_due)?
    accept_quote(store, order)?
    "order $order $said"
}
```

#### 2. `orders.pay`

No `charge`: the order already has one. A guest may call it, and pays without credit.
`before_close_pay` runs before the provider close, `flow_pay` after it. `invoice` (an order on
account) is not this flow: it takes no credit and writes no payment. Contract section 12, "Orders
on account, one charge": it runs the credit check in the lease transaction before the close and
again after it, then gives the number and sets `confirmed` with `terms_due_at` in one statement; `payment_status` comes from `after_ledger`.

```blood
/// d8, `orders.pay`, in the lease transaction BEFORE the provider close: a wrong `expected_due`
/// is refused while the live payment is still open. Nothing is written; `flow_pay` checks again.
priv fn before_close_pay(store: str, order: str, use_credit: bool, expected_due: Option<i64>) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered, engine.BadMoneyInput } {
    let o = lock_rows(store, order)?
    if o.hold != .None || o.status != "pending_payment" { return "unchanged" }
    let due = owed(store, order, o.currency)?
    if use_credit {
        if kit.signed_in() is .Some(who) {
            if o.company_id == .None && (o.customer_id ?? "") == who.id() {
                let t = engine.split_tender(due, available(store, who, o.customer_id, o.company_id, o.currency)?, 30)?
                due -= t.applied
            }
        }
    }
    if expected_due is .Some(expected) {
        if expected != due { fail kit.refuse("price_changed", "What is left to pay has changed.") }
    }
    "close"
}

/// d8, `orders.pay`. The order was charged at checkout (or `confirm`): no `charge` here.
/// The live payment `closed` has been closed at the provider and read back before this.
/// `use_credit` and `expected_due` are the request's.
priv fn flow_pay(store: str, order: str, closed: str, use_credit: bool, expected_due: Option<i64>) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered, engine.BadMoneyInput } {
    let o = lock_rows(store, order)?
    if o.hold != .None || !still_as_closed(store, order, o, closed, "")? { return "unchanged" }
    let applied: i64 = 0
    let wants: bool = use_credit
    if wants {
        if kit.signed_in() is .Some(who) {
            if o.company_id == .None && (o.customer_id ?? "") == who.id() {
                let held = lock_order(store, order)?
                let t = engine.split_tender(owed(store, order, o.currency)?, locked_balance(held, who)?, 30)?
                if t.applied > 0 { let _ = spend(held, who, order, t.applied)? }
                applied = t.applied
            }
        }
    }
    let due = owed(store, order, o.currency)?
    if expected_due is .Some(expected) {
        if expected != due { fail kit.refuse("price_changed", "What is left to pay has changed.") }
    }
    if due == 0 { confirm_paid(store, order)? } else { provider_payment(store, order, due, o.currency)? }
    after_ledger(store, order)?
    "applied $applied due $due"
}
```

#### 3. A refund

The `credit_note` and the `pending` rows are written together, under the order lock; the `refund`
entry comes when the provider says done. Credit, `manual` and `to: manual` parts are done at once,
the last two with `sent_at`. `refund.note` only records how much of a row was noted. Money goes back
from card and wallet payments first, then `manual`, store credit last, the newest first. A card row
is inserted free: d8p's `with_refund` claims it in the same transaction. Every refusal writes
nothing. A result that contradicts a settled refund changes nothing and is answered as its own case,
and `refund.reversed` is raised.

**On terms** (on account and not cancelled) a refund is a note on the invoice (`to: account`) unless
the call says otherwise, up to what is left of the charge, also when the invoice is paid: what is
then below 0 is the company's credit, and counts in its exposure with the refunds still pending.
There the need `refund_due` is
`orders.refund_unsent` itself, also while the company still owes: a failed refund raises it, a refund
`for: payment` lowers it when asked for, `waive` and cancel set it to 0. Money of a late payment
never touches it: there the hold speaks. Elsewhere the need is the excess.

**Units taken off** note their price or what is left of the charge, whichever is less; `amount`
beside `lines` may say less, down to 0, which writes no note and no refund row. While `refund_due` is
open no call writes a further note without sending what is due: 409, naming the call.

**One call never does two things.** An amount without `for` sends what is due in the order's currency,
and may not be above it (409 with the sum); when nothing is due it is goods; in another currency it
is money owed back. So a refund row's `note` is 0 or its whole amount. A need in another currency
blocks nothing in the order's.

**On terms, late money moves only when named.** A call without `payment_id` passes over a payment
marked late; `for: goods` or `lines` naming one is 409 (keep it, send it back first, or `to:
account`), and so is a call that finds no other money: the refusal names the `payment_id`, as d8's
need for the hold does. `for: payment` without `payment_id` is 409 too when nothing is due and a late payment still holds
money: staff say which of the two they mean. So `refund_unsent` is never above what is left of the
payments not marked late. A cancel with `refund: full` sends all of it.

```blood
/// The payments of an order in one currency, in the order money goes back: card and wallet, then
/// `manual`, store credit last, the newest first within each. `only` is one payment's ID or "". On
/// terms a payment marked late is passed over unless `only` names it: its money settles that payment
/// and nothing else.
priv fn payments_of(store: str, order: str, currency: str, only: str = "") -> Vec<FlowPaid> needs { sql.Db } fails { sql.Error } {
    sql"select p.id, p.provider, p.captured_amount as captured, coalesce((select sum(r.amount) from refund r
            where r.store_id = p.store_id and r.payment_id = p.id and r.status <> 'failed'), 0)::bigint as refunded
        from payment p where p.store_id = $store and p.order_id = $order and p.status = 'paid' and p.captured_currency = $currency
            and ($only = '' or p.id = $only)
            and ($only <> '' or not p.late or not exists (select 1 from orders o where o.store_id = p.store_id and o.id = p.order_id
                and o.terms_due_at is not null and o.status <> 'cancelled'))
        order by case p.provider when 'store_credit' then 2 when 'manual' then 1 else 0 end,
            (select max(m.created_at) from money_entry m where m.store_id = p.store_id and m.payment_id = p.id
                and m.kind = 'payment') desc nulls last, p.created_at desc, p.id".query_as<FlowPaid>()?
}

/// What each currency still holds: captured less refunds pending or done.
priv fn captured_in(store: str, order: str, order_currency: str) -> Vec<FlowLeft> needs { sql.Db } fails { sql.Error } {
    sql"select p.captured_currency as currency, sum(p.captured_amount - coalesce((select sum(r.amount) from refund r
            where r.store_id = p.store_id and r.payment_id = p.id and r.status <> 'failed'), 0))::bigint as remaining
        from payment p where p.store_id = $store and p.order_id = $order and p.status = 'paid'
        group by p.captured_currency order by p.captured_currency <> $order_currency, 1".query_as<FlowLeft>()?
}

/// What the payments a call without `payment_id` may move still hold, in one currency.
priv fn unmarked_left(store: str, order: str, currency: str) -> i64 needs { sql.Db } fails { sql.Error } {
    let left: i64 = 0
    for p in payments_of(store, order, currency)? { left += p.captured - p.refunded }
    left
}

/// Why goods never come from a late payment, and what to do instead.
priv fn not_for_goods(late: str) -> str {
    "Late payment $late is not for goods: keep it or send it back first, or `to: account` without `payment_id`."
}

/// The late payments that still hold money, as a refusal names them, in one currency or with "" in
/// any; "" when none.
priv fn late_held(store: str, order: str, currency: str) -> str needs { sql.Db } fails { sql.Error } {
    sql"select coalesce(string_agg(p.id, ', ' order by p.id), '') from payment p
        where p.store_id = $store and p.order_id = $order and p.status = 'paid' and p.late and ($currency = '' or p.captured_currency = $currency)
            and p.captured_amount > coalesce((select sum(r.amount) from refund r
                where r.store_id = p.store_id and r.payment_id = p.id and r.status <> 'failed'), 0)".scalar<str>()?
}

/// A refund that is `done` counts in `refunded_total` when it is of the order's currency.
priv fn count_refunded(store: str, order: str, amount: i64, currency: str) needs { sql.Db } fails { sql.Error } {
    let _ = sql"update orders set refunded_total = refunded_total + $amount
        where store_id = $store and id = $order and currency = $currency".exec()?
}

priv fn book_refund(store: str, order: str, payment: str, refund: str, amount: i64, currency: str) needs { sql.Db } fails { sql.Error } {
    let _ = sql"insert into money_entry (store_id, order_id, payment_id, refund_id, kind, amount, currency)
        values ($store, $order, $payment, $refund, 'refund', $amount, $currency)".exec()?
}

/// The refund rows of `amount` out of the money captured in `currency`, under the order and
/// payment locks. All of it is noted (`noted`: goods) or none of it (money
/// owed back): one call never does both. `to` is `original`, `store_credit` or `manual`. With `settles` (a refund `for: payment`),
/// what goes back from a payment not marked late lowers `refund_unsent`. A card part is inserted `pending`, free
/// for the runner to claim; every other part is `done` here.
priv fn send_back(store: str, order: str, order_currency: str, currency: str, amount: i64, noted: bool, to: str, key: str, only: str, reference: str, settles: bool = false) -> str needs { sql.Db } fails { sql.Error, http.Answered, engine.BadMoneyInput, engine.RefundTooLarge } {
    let paid: Vec<engine.CapturedPayment> = []
    let by_staff: str = ""
    for p in payments_of(store, order, currency, only)? {
        let tender: engine.TenderKind = if p.provider == "store_credit" { .StoreCredit } else { .Provider }
        if p.provider == "manual" { by_staff = "$by_staff ${p.id}" }
        paid.push(engine.CapturedPayment { payment: p.id.clone(), tender, captured: p.captured, refunded: p.refunded })
    }
    let way: engine.RefundTo = if to == "store_credit" { .StoreCredit } else { .Original }
    let parts = engine.split_refund(paid.view_of(), amount, way)?
    // The account is locked only when a part touches credit: a card refund needs none, also for a
    // guest, a company or a deleted customer.
    let held: Option<LockedAccount> = .None
    for part in parts {
        if part.route != .Provider && held is .None { held = .Some(lock_order(store, order)?) }
    }
    let said: str = ""
    for part in parts {
        let payment = part.payment.clone()
        let part_note: i64 = if noted { part.amount } else { 0 }
        let row: str = ""
        match part.route {
            .Provider => {
                let by_hand: bool = to == "manual"
                // Staff send, or have sent, this money themselves: `done` at once.
                if by_hand || by_staff.contains(payment) {
                    row = sql"insert into refund (store_id, payment_id, order_id, amount, status, idempotency_key, by_hand, provider_ref, sent_at)
                        values ($store, $payment, $order, ${part.amount}, 'done', $key, $by_hand, nullif($reference, ''), now()) returning id".scalar<str>()?
                    book_refund(store, order, payment, row, part.amount, currency)?
                } else {
                    row = sql"insert into refund (store_id, payment_id, order_id, amount, idempotency_key)
                        values ($store, $payment, $order, ${part.amount}, $key) returning id".scalar<str>()?
                }
            },
            .IssueCredit => {
                let .Some(h) = held else { fail kit.refuse("internal", "No account locked.") }
                row = issue_from_refund(h, payment, part.amount, key, "refund", "staff")?
            },
            .ReturnCredit => {
                // Spent credit goes back to its account, never by hand.
                if to == "manual" { fail kit.refuse("invalid_state", "Store credit is not sent by hand.") }
                let .Some(h) = held else { fail kit.refuse("internal", "No account locked.") }
                row = give_back(h, payment, part.amount, key, "refund", "staff")?
            },
        }
        let _ = sql"update refund set note = $part_note where store_id = $store and id = $row".exec()?
        let done = sql"select exists (select 1 from refund where store_id = $store and id = $row and status = 'done')".scalar<bool>()?
        if done { count_refunded(store, order, part.amount, currency)? }
        if settles {
            // Asked for is enough. Money of a late payment settles that payment, not this.
            let _ = sql"update orders set refund_unsent = greatest(refund_unsent - ${part.amount}, 0) where store_id = $store and id = $order
                and not exists (select 1 from payment where store_id = $store and id = $payment and late)".exec()?
        }
        said = "$said $payment ${part.amount} $currency note $part_note;"
    }
    said
}

/// d9a, `orders.refund {amount | lines, for?, to?, payment_id?, currency?, reference?, money?}`.
/// `ask.purpose` is the request's `for`, `ask.line` and `ask.units` one of its `lines`. The credit
/// note is written now; the refund entry when the refund is `done`.
priv fn flow_refund(store: str, order: str, ask: FlowInput) -> str needs { sql.Db } fails { sql.Error, http.Answered, engine.BadMoneyInput, engine.RefundTooLarge } {
    let o = lock_rows(store, order)?
    if o.status == "pending_payment" { fail kit.refuse("invalid_state", "This order is not paid for: accept or cancel it.") }
    let terms = on_terms(store, order)?
    let lines: bool = ask.line != ""
    let amount: i64 = ask.amount
    let purpose: str = ask.purpose.clone()
    if terms && ask.payment_id != "" && (lines || purpose == "goods") {
        let named = sql"select exists (select 1 from payment where store_id = $store and order_id = $order
            and id = ${ask.payment_id} and late)".scalar<bool>()?
        if named {
            let text = not_for_goods(ask.payment_id)
            fail kit.refuse("invalid_state", text)
        }
    }
    if lines {
        if ask.amount != 0 || ask.purpose == "payment" { fail kit.refuse("invalid_input", "`lines` are goods.") }
        if o.status != "confirmed" { fail kit.refuse("invalid_state", "This order has no units to take off.") }
        let price = take_units_off(store, order, ask.line, ask.units)?
        // No more is noted, or sent, than is left of the charge; `amount` beside `lines` says less,
        // for money given back before by amount. 0: the units still come off.
        let cap = std.num.min(price, std.num.max(charge_left(store, order, o.currency)?, 0))
        amount = ask.less ?? cap
        if amount < 0 || amount > cap { fail kit.refuse("invalid_input", "`amount` is from 0 up to the price, and no more than is left of the charge.") }
        purpose = "goods"
    } else {
        if !ask.money { fail kit.refuse("invalid_input", "`money: false` goes with `lines`.") }
        if amount <= 0 { fail kit.refuse("invalid_input", "Say an amount above 0.") }
        if purpose != "" && purpose != "goods" && purpose != "payment" { fail kit.refuse("invalid_input", "`for` is goods or payment.") }
    }
    let to: str = if ask.to != "" { ask.to.clone() } else if terms && ask.payment_id == "" && purpose != "payment" { "account" } else { "original" }
    if to != "account" && to != "original" && to != "store_credit" && to != "manual" { fail kit.refuse("invalid_input", "Unknown `to`.") }
    // While something is due, no call writes a further note without sending it: else a call repeated
    // after a failed refund gives money off twice, or takes a second unit off.
    let notes_only: bool = if lines { ask.money && (ask.less ?? 1) != 0 } else { purpose == "goods" || (to == "account" && purpose != "payment") }
    // A need in another currency blocks nothing here.
    let open_need: i64 = refund_due(store, order, o.currency)?
    if notes_only && open_need > 0 {
        let call = due_call(store, order, open_need, o.currency)?
        fail kit.refuse("invalid_state", "First send what is due: $call.")
    }
    // No money moves: less to pay, and nothing else.
    if !ask.money || to == "account" || amount == 0 {
        if ask.money && to == "account" && (!terms || ask.payment_id != "" || purpose == "payment" || (ask.cur != "" && ask.cur != o.currency)) {
            fail kit.refuse("invalid_input", "`to: account` is a note on an order on terms: no payment, and goods only.")
        }
        if amount > charge_left(store, order, o.currency)? { fail kit.refuse("invalid_input", "Above what is left of the charge.") }
        ledger(store, order, "credit_note", amount, o.currency)?
        after_ledger(store, order)?
        return "noted $amount ${o.currency}"
    }
    if to == "manual" && ask.reference == "" { fail kit.refuse("invalid_input", "`to: manual` needs a reference.") }
    if terms && purpose == "" { fail kit.refuse("invalid_input", "Say for: goods or for: payment.") }
    // One call is one currency.
    let currency: str = ""
    if ask.payment_id != "" {
        let found = sql"select captured_currency from payment where store_id = $store and order_id = $order
            and id = ${ask.payment_id} and status = 'paid'".query_opt<FlowCurrency>()?
        let .Some(p) = found else { fail kit.not_found() }
        currency = p.captured_currency
    }
    if purpose == "goods" {
        if currency != "" && currency != o.currency { fail kit.refuse("invalid_input", "Goods are charged in the order's currency.") }
        currency = o.currency.clone()
    } else if currency == "" {
        if ask.cur != "" {
            currency = ask.cur.clone()
        } else {
            let holding: Vec<str> = []
            for c in captured_in(store, order, o.currency)? {
                // On terms only the money not marked late counts.
                let movable: bool = !terms || unmarked_left(store, order, c.currency)? > 0
                if c.remaining > 0 && movable { holding.push(c.currency.clone()) }
            }
            if holding.len() > 1u64 { fail kit.refuse("invalid_input", "Money is held in more than one currency: say `currency`.") }
            currency = holding.get(0u64) ?? o.currency.clone()
        }
    }
    if ask.cur != "" && ask.cur != currency { fail kit.refuse("invalid_input", "That is not the payment's currency.") }
    if terms && ask.payment_id == "" {
        // With no currency named either, late money in any currency counts.
        let late = late_held(store, order, ask.cur)?
        if late != "" {
            let only_late: bool = unmarked_left(store, order, currency)? <= 0
            if only_late && purpose == "goods" {
                let text = not_for_goods(late)
                fail kit.refuse("invalid_state", text)
            }
            if only_late { fail kit.refuse("invalid_state", "Only late money is here, which moves only when named: payment_id $late.") }
            // With a need open, the need decides. With none, staff say which money they mean.
            if purpose == "payment" && refund_due(store, order, currency)? == 0 {
                fail kit.refuse("invalid_state", "Nothing is due: say which money, by payment_id. Late: $late.")
            }
        }
    }
    // Without `for`: what is due when something is, and no more than that; else goods.
    let meant = refund_purpose(purpose, amount, open_need, currency == o.currency)
    let .Some(one) = meant else {
        let call = due_call(store, order, open_need, o.currency)?
        fail kit.refuse("invalid_state", "Above what is due. Send that first: $call.")
    }
    let left: i64 = if currency == o.currency { charge_left(store, order, currency)? } else { 0 }
    let due = refund_note(one, amount, excess_in(store, order, currency)?, left, terms)
    let .Some(note) = due else { fail kit.refuse("invalid_input", "Above what is left of the charge, or above what is owed back.") }
    ledger(store, order, "credit_note", note, currency)?
    let said = send_back(store, order, o.currency, currency, amount, note > 0, to, ask.key, ask.payment_id, ask.reference, ask.purpose == "payment")?
    after_ledger(store, order)?
    said
}

/// d9a, the provider says a pending refund is done (its reply, a webhook or the runner).
priv fn flow_settle(store: str, order: str, refund: str) -> str needs { sql.Db } fails { sql.Error, http.Answered } {
    let _ = lock_rows(store, order)?
    let n = sql"update refund set status = 'done', leased_until = null
        where store_id = $store and order_id = $order and id = $refund and status = 'pending'".exec()?
    if n == 0 {
        // d9a raises `refund.reversed` for "contradicts".
        return if refund_is(store, order, refund, "failed")? { "contradicts failed" } else { "already settled" }
    }
    let rows = sql"select r.amount, p.captured_currency as currency from refund r join payment p on p.store_id = r.store_id and p.id = r.payment_id
        where r.store_id = $store and r.id = $refund".query_as<FlowRefund>()?
    for r in rows {
        let payment = sql"select payment_id from refund where store_id = $store and id = $refund".scalar<str>()?
        book_refund(store, order, payment, refund, r.amount, r.currency)?
        count_refunded(store, order, r.amount, r.currency)?
    }
    after_ledger(store, order)?
    "done"
}

/// d9a, the provider says a pending refund failed. No entry: the note stays, so `owed` stays
/// below 0.
priv fn flow_fail(store: str, order: str, refund: str) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered } {
    let _ = lock_rows(store, order)?
    let n = sql"update refund set status = 'failed', leased_until = null
        where store_id = $store and order_id = $order and id = $refund and status = 'pending'".exec()?
    if n == 0 {
        // d9a raises `refund.reversed` for this answer.
        return if refund_is(store, order, refund, "done")? { "contradicts done" } else { "already settled" }
    }
    // Not for a late payment's money: there the hold speaks.
    let _ = sql"update orders o set refund_unsent = o.refund_unsent + r.amount from refund r
        join payment p on p.store_id = r.store_id and p.id = r.payment_id and not p.late
        where o.store_id = $store and o.id = $order and r.store_id = o.store_id and r.id = $refund".exec()?
    kit.emit("refund.failed", "order", order, kit.empty_object())?
    after_ledger(store, order)?
    "failed"
}

priv fn refund_is(store: str, order: str, refund: str, status: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select exists (select 1 from refund where store_id = $store and order_id = $order and id = $refund and status = $status)".scalar<bool>()?
}

/// d9a, `needs/refund_due/waive`, on terms: `refund_unsent` becomes 0. What failed to be sent back
/// stays as the company's credit, or had gone another way meanwhile.
priv fn flow_waive(store: str, order: str) -> str needs { sql.Db } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    if !on_terms(store, order)? || refund_due(store, order, o.currency)? == 0 { fail kit.refuse("invalid_state", "Nothing here can be waived.") }
    let _ = sql"update orders set refund_unsent = 0 where store_id = $store and id = $order".exec()?
    after_ledger(store, order)?
    "waived"
}
```

A deleted customer's order: the card or `manual` part still goes back; a call that reaches the
credit part is refused (409).

#### 4. An order that is not paid for: expiry, cancel, accept

First close the live payment at the provider and read it back, outside any transaction. A cancel
runs `before_close_cancel` before that, so that nothing is closed for a request it refuses. Cancel
with `refund: full` notes everything left of the charge at once, so a refund that fails leaves the
order saying what the shop owes; expiry does the same with the store credit. `cancel` with
`refund: none` keeps the money and notes what it keeps or was never paid; only
staff may ask that once money was taken.

```blood
priv fn spent_credit(store: str, order: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select exists (select 1 from payment where store_id = $store and order_id = $order and provider = 'store_credit')".scalar<bool>()?
}

/// Expiry (and d8's `carts.reopen`): an ordinary cart is `open` again, a quote's cart `quoted`,
/// never `open`, and its quote `offered`, or `expired` when past its date. `version` stays.
priv fn reopen_cart(store: str, order: str) needs { sql.Db } fails { sql.Error } {
    let _ = sql"update cart c set status = case when o.quote_id is null then 'open' else 'quoted' end, order_id = null,
            expires_at = now() + interval '30 days'
        from orders o where o.store_id = $store and o.id = $order and c.store_id = o.store_id and c.id = o.cart_id".exec()?
    let _ = sql"update quote q set order_id = null,
            status = case when q.expires_at < now() then 'expired' else 'offered' end,
            ended_at = case when q.expires_at < now() then now() end
        from orders o where o.store_id = $store and o.id = $order and q.store_id = o.store_id and q.id = o.quote_id".exec()?
}

/// The order is `cancelled`, with the reason.
priv fn end_order(store: str, order: str, reason: str) needs { sql.Db } fails { sql.Error } {
    // Not on terms any more: the excess speaks from now on.
    let _ = sql"update orders set status = 'cancelled', cancelled_at = now(), cancel_reason = $reason, refund_unsent = 0
        where store_id = $store and id = $order".exec()?
}

/// d8, the expiry runner, after the live payment `closed` was closed at the provider and read
/// back. Never an order on account: it is `confirmed`. As a cancel with `refund: full`: a note
/// for everything left of the charge, and the store credit goes back. `reason` is `expired`, or
/// `reopened` when d8's `carts.reopen` ends the order this way.
priv fn flow_expire(store: str, order: str, closed: str, reason: str) -> str needs { sql.Db } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    if o.status == "pending_payment" && o.hold != .None {
        // Held: staff decide. Move the next look on, so that the runner does not take it each pass.
        let _ = sql"update orders set next_at = now() + interval '1 day' where store_id = $store and id = $order".exec()?
        return "unchanged: held"
    }
    if o.status != "pending_payment" { fail kit.refuse("invalid_state", "Only an order that waits for payment expires.") }
    if !still_as_closed(store, order, o, closed, "")? { return "unchanged" }
    end_order(store, order, reason)?
    let note = std.num.max(charge_left(store, order, o.currency)?, 0)
    ledger(store, order, "credit_note", note, o.currency)?
    // Only an order with a store_credit payment has an account to lock. A guest's or a company's
    // order has none, and `lock_order` would refuse it.
    if spent_credit(store, order)? {
        let held = lock_order(store, order)?
        for p in payments_of(store, order, o.currency)? {
            let left = p.captured - p.refunded
            if p.provider != "store_credit" || left == 0 { continue }
            let _ = give_back(held, p.id, left, "expiry", "expired", "runner")?
            count_refunded(store, order, left, o.currency)?
        }
    }
    release_uses_and_stock(store, order)?
    files_to_cart(store, order)?
    reopen_cart(store, order)?
    after_ledger(store, order)?
    "expired, note $note"
}

/// d8, `orders.cancel`, BEFORE the provider close: a hold stops the shopper, and money taken
/// needs a refund choice, while the live payment is still open. `flow_cancel` checks again.
priv fn before_close_cancel(store: str, order: str, choice: str, by: str) -> str needs { sql.Db } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    may_ask_cancel(store, order, o, choice, by)?
    "close"
}

/// What refuses a cancel before anything is closed.
priv fn may_ask_cancel(store: str, order: str, o: FlowOrder, choice: str, by: str) needs { sql.Db } fails { sql.Error, http.Answered } {
    if by == "shopper" && o.hold != .None { fail kit.refuse("invalid_state", "Staff decide about this order.") }
    if o.status == "cancelled" || o.status == "completed" { fail kit.refuse("invalid_state", "This order is over.") }
    if shipped_units(store, order)? > 0 { fail kit.refuse("invalid_state", "Units have shipped: return them, or take the rest off.") }
    if choice != "full" && choice != "none" && (choice != "" || money_held(store, order, o.currency)?) {
        fail kit.refuse("invalid_input", "Money was taken: choose refund full or none.")
    }
}

priv fn money_held(store: str, order: str, currency: str) -> bool needs { sql.Db } fails { sql.Error } {
    for c in captured_in(store, order, currency)? {
        if c.remaining > 0 { return true }
    }
    false
}

/// An order that waits for payment is checked against the closed payment. A confirmed one (also on
/// account) or one awaiting confirmation is stopped by money recorded since staff asked, and by a
/// live payment other than the one just closed, which is now `cancelled`.
priv fn may_cancel(store: str, order: str, o: FlowOrder, closed: str, seen: str) -> bool needs { sql.Db } fails { sql.Error } {
    if o.status == "pending_payment" { return still_as_closed(store, order, o, closed, seen)? }
    let moved = sql"select exists (select 1 from payment where store_id = $store and order_id = $order
            and provider <> 'store_credit' and status = 'paid' and id <> all(string_to_array($seen, ',')))
        or exists (select 1 from payment where store_id = $store and order_id = $order
            and status in ('created', 'requires_action', 'authorised') and id <> $closed)".scalar<bool>()?
    if moved { return false }
    let _ = sql"update payment set status = 'cancelled' where store_id = $store and order_id = $order and id = $closed
        and status in ('created', 'requires_action', 'authorised')".exec()?
    true
}

/// d8, `orders.cancel {refund: full|none}`, by `shopper` or `staff`, of an order with nothing
/// shipped, after the live payment `closed` was closed. A hold stops the shopper, not staff; for a
/// held or confirmed order d8 reads `seen` (see `still_as_closed`) when the cancel is asked. The
/// cart stays `completed` and the quote `accepted`: only expiry and `carts.reopen` give them back.
priv fn flow_cancel(store: str, order: str, closed: str, choice: str, by: str, seen: str, key: str) -> str needs { sql.Db } fails { sql.Error, http.Answered, engine.BadMoneyInput, engine.RefundTooLarge } {
    let o = lock_rows(store, order)?
    may_ask_cancel(store, order, o, choice, by)?
    if !may_cancel(store, order, o, closed, seen)? { return "unchanged" }
    let money = money_held(store, order, o.currency)?
    end_order(store, order, by)?
    let said: str = ""
    if choice == "full" && money {
        // Everything left of the charge is noted at once; the money that goes back carries no note,
        // and refunds already pending need no change.
        let note = std.num.max(charge_left(store, order, o.currency)?, 0)
        ledger(store, order, "credit_note", note, o.currency)?
        said = "note $note;"
        for c in captured_in(store, order, o.currency)? {
            if c.remaining > 0 { said = "$said ${send_back(store, order, o.currency, c.currency, c.remaining, false, "original", key, "", "")?}" }
        }
    } else {
        // What the shop keeps, or what was never paid, is no longer owed to it.
        let note = std.num.max(owed(store, order, o.currency)? + pending_in(store, order, o.currency)?, 0)
        ledger(store, order, "credit_note", note, o.currency)?
        said = "note $note;"
    }
    let hold: str = o.hold ?? ""
    if hold == "stock_short" || hold == "amount_mismatch" { end_hold(store, order)? }
    release_uses_and_stock(store, order)?
    after_ledger(store, order)?
    said
}

/// d8, `release_hold {captured}`. `captured` is all money received in the order's currency before
/// refunds, store credit included, as the order shows it to staff.
priv fn flow_release(store: str, order: str, captured: i64) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    let hold: str = o.hold ?? ""
    if hold == "stock_short" {
        end_hold(store, order)?
        after_ledger(store, order)?
        return "stock released"
    }
    if hold != "amount_mismatch" && hold != "late_payment" { fail kit.refuse("invalid_state", "There is no hold to release.") }
    let received = sql"select coalesce(sum(captured_amount), 0)::bigint from payment where store_id = $store
        and order_id = $order and status = 'paid' and captured_currency = ${o.currency}".scalar<i64>()?
    if received != captured { fail kit.refuse("conflict", "Not what has arrived: read the order again.") }
    if hold == "late_payment" {
        // Only on terms may money be kept, and only of the order's currency.
        let elsewhere = sql"select exists (select 1 from payment p where p.store_id = $store and p.order_id = $order
                and p.late and p.status = 'paid' and p.captured_currency <> ${o.currency}
                and p.captured_amount > coalesce((select sum(r.amount) from refund r where r.store_id = p.store_id
                    and r.payment_id = p.id and r.status = 'done'), 0))".scalar<bool>()?
        if !on_terms(store, order)? || elsewhere || refund_pending(store, order)? { fail kit.refuse("invalid_state", "Refund it first.") }
        let _ = sql"update payment set late = false where store_id = $store and order_id = $order".exec()?
        let _ = sql"update orders set hold = null where store_id = $store and id = $order".exec()?
        after_ledger(store, order)?
        return "released"
    }
    let live = sql"select count(*) from payment where store_id = $store and order_id = $order
        and status in ('created', 'requires_action', 'authorised')".scalar<i64>()?
    if live != 0 { fail kit.refuse("conflict", "Close the order's live payment first.") }
    for c in captured_in(store, order, o.currency)? {
        if c.currency != o.currency && c.remaining > 0 { fail kit.refuse("invalid_state", "The money came in another currency: cancel with a full refund.") }
    }
    let short = std.num.max(owed(store, order, o.currency)?, 0)
    ledger(store, order, "credit_note", short, o.currency)?
    end_hold(store, order)?
    confirm_paid(store, order)?
    after_ledger(store, order)?
    "accepted, note $short"
}
```

#### 5. A late payment, a capture, `mark_paid`

`flow_capture` takes the locks before the capture is recorded, also for a confirmed or completed
order. A payment recorded on an order that no longer waits for it, and does not revive it, is marked
`payment.late`. A revival asks about money, not about the hold: every capture in the order's currency
on an order cancelled by expiry or `carts.reopen` tries it, also on one held as `late_payment`; a
refund or another ledger write never does. The marks go once no refund is pending and no late money is left, whatever hold is set, and a `late_payment` hold ends with them. Late money is a marked payment: on terms while it is not fully refunded, otherwise
while `owed` is below 0 in its currency. It decides about the hold only, never about an amount.
`retake` takes what is owed after the new charge, so a revival ends at 0. A refusal (`lock_order`'s,
stock, a used-up discount, a purged file, the credit, an amount that does not fit) undoes everything
since the savepoint. Every payment that does not revive its order leaves it with a number, a hold
and `payment.late`.

```blood
/// Whether a payment that arrives now may bring its cancelled order back: cancelled by expiry or
/// `carts.reopen`, the cart given back, unchanged and with no other order, the quote still open. A
/// `late_payment` hold does not stop it: a revival asks about money, not about the hold.
priv fn may_revive(store: str, order: str) -> bool needs { sql.Db } fails { sql.Error } {
    sql"select o.status = 'cancelled' and coalesce(o.hold, 'late_payment') = 'late_payment'
            and coalesce(o.cancel_reason, '') not in ('shopper', 'staff')
            and c.status <> 'completed' and c.version = o.cart_version
            and not exists (select 1 from orders n where n.store_id = o.store_id and n.cart_id = o.cart_id
                and n.id <> o.id and (n.status <> 'cancelled' or n.created_at > o.created_at))
            and (o.quote_id is null or exists (select 1 from quote q where q.store_id = o.store_id
                and q.id = o.quote_id and q.status in ('offered', 'expired')))
        from orders o join cart c on c.store_id = o.store_id and c.id = o.cart_id
        where o.store_id = $store and o.id = $order".scalar<bool>()?
}

/// Money on an order that stays as it is: the payment is marked late (`payment.late`, whatever
/// hold the order has), the order gets a number (it has money on it), a hold (one already set
/// stays) and `payment.late`, for staff to refund or keep.
priv fn hold_late(store: str, order: str, payment: str) -> str needs { sql.Db, kit.Ctx } fails { sql.Error } {
    let _ = sql"update payment set late = true where store_id = $store and order_id = $order and id = $payment".exec()?
    give_number(store, order)?
    let _ = sql"update orders set hold = coalesce(hold, 'late_payment') where store_id = $store and id = $order".exec()?
    kit.emit("payment.late", "order", order, kit.empty_object())?
    "held"
}

/// d9a's record of a capture: the payment `paid` with its amount and its `payment` entry, once.
/// False: it was recorded before, and nothing was written.
priv fn record_capture(store: str, order: str, payment: str, amount: i64, currency: str) -> bool needs { sql.Db } fails { sql.Error } {
    let first = sql"update payment set status = 'paid', captured_amount = $amount, captured_currency = $currency
        where store_id = $store and order_id = $order and id = $payment and status <> 'paid'".exec()?
    if first > 0 {
        let _ = sql"insert into money_entry (store_id, order_id, payment_id, kind, amount, currency)
            values ($store, $order, $payment, 'payment', $amount, $currency)".exec()?
    }
    first > 0
}

/// Money recorded on an order that waits for it. The right amount and currency confirm it; else
/// `amount_mismatch`. An order that has a hold is left to staff, even when the sum is right.
priv fn apply_capture(store: str, order: str, o: FlowOrder, currency: str) -> str needs { sql.Db, kit.Ctx } fails { sql.Error } {
    if o.hold != .None { return "recorded, held" }
    if currency == o.currency && owed(store, order, o.currency)? == 0 {
        confirm_paid(store, order)?
        return "paid"
    }
    give_number(store, order)?
    let _ = sql"update orders set hold = 'amount_mismatch' where store_id = $store and id = $order".exec()?
    "held"
}

/// Money recorded on an order that no longer waits for it: it revives a cancelled order when it
/// may, and is held otherwise. It never returns silently. Only a capture in the order's currency
/// tries a revival.
priv fn arrived_late(store: str, order: str, o: FlowOrder, payment: str, currency: str) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered } {
    if currency != o.currency || !may_revive(store, order)? { return hold_late(store, order, payment)? }
    let _ = sql"savepoint revive".exec()?
    try {
        // Credit account, then discounts, codes and stock, then the counter.
        let held: Option<LockedAccount> = .None
        if spent_credit(store, order)? { held = .Some(lock_order(store, order)?) }
        if !take_uses_and_stock(store, order)? { fail kit.refuse("conflict", "Not enough stock, or a discount is used up.") }
        if !files_to_order(store, o.cart_id, order)? { fail kit.refuse("conflict", "A file or answer is gone.") }
        give_number(store, order)?
        let _ = sql"update orders set status = 'confirmed', cancelled_at = null where store_id = $store and id = $order".exec()?
        ledger(store, order, "charge", o.total, o.currency)?
        let said: str = "revived, no credit needed"
        if held is .Some(h) {
            if retake(h, order)? is .Some(_) { said = "revived, credit taken again" }
        }
        if owed(store, order, o.currency)? + pending_in(store, order, o.currency)? != 0 {
            fail kit.refuse("conflict", "The revival does not end at 0.")
        }
        complete_cart(store, order)?
        accept_quote(store, order)?
        place_order(store, order)?
        kit.emit("order.paid", "order", order, kit.empty_object())?
        said
    } catch {
        http.Answered { answer } => {
            // Everything of the revival is undone; the payment stays recorded.
            let _ = sql"rollback to savepoint revive".exec()?
            hold_late(store, order, payment)?
        },
        e => fail e,
    }
}

/// d9a: a provider says it captured `amount` on a payment. `lock_rows` FIRST, then the capture is
/// recorded; a report that records nothing changes nothing, no hold, no event.
priv fn flow_capture(store: str, order: str, payment: str, amount: i64, currency: str) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    if !record_capture(store, order, payment, amount, currency)? { return "already recorded" }
    let said: str = if o.status == "pending_payment" {
        apply_capture(store, order, o, currency)?
    } else {
        arrived_late(store, order, o, payment, currency)?
    }
    after_ledger(store, order)?
    said
}

/// d9a, `mark_paid`: money staff received, a `manual` payment already `paid`. On terms any amount
/// above 0, never late; elsewhere the rules of a capture. Returns the payment's ID.
priv fn flow_mark_paid(store: str, order: str, amount: i64) -> str needs { sql.Db, kit.Ctx } fails { sql.Error, http.Answered } {
    let o = lock_rows(store, order)?
    if amount <= 0 { fail kit.refuse("invalid_input", "Say an amount above 0.") }
    if o.status == "awaiting_confirmation" { fail kit.refuse("invalid_state", "Confirm the order first.") }
    let terms = on_terms(store, order)?
    if !terms && (o.status == "confirmed" || o.status == "completed") { fail kit.refuse("invalid_state", "Nothing is owed here.") }
    // The provider is asked to close it first; the stand-in has none to ask.
    if o.status == "pending_payment" {
        let _ = sql"update payment set status = 'cancelled' where store_id = $store and order_id = $order
            and status in ('created', 'requires_action', 'authorised')".exec()?
    }
    let id = sql"insert into payment (store_id, order_id, provider, status, amount, captured_amount, currency, captured_currency, attempt)
        select $store, $order, 'manual', 'paid', $amount, $amount, ${o.currency}, ${o.currency}, coalesce(max(attempt), 0) + 1
            from payment where store_id = $store and order_id = $order returning id".scalar<str>()?
    let _ = sql"insert into money_entry (store_id, order_id, payment_id, kind, amount, currency)
        values ($store, $order, $id, 'payment', $amount, ${o.currency})".exec()?
    if !terms {
        if o.status == "pending_payment" {
            let _ = apply_capture(store, order, o, o.currency)?
        } else {
            let _ = arrived_late(store, order, o, id, o.currency)?
        }
    }
    after_ledger(store, order)?
    id
}
```

### A customer who leaves (`me.delete`, admin erase)

In the deleting transaction, in this order: `credit.left(store, customer, locale)`, which locks the
customer row; **then check `open_orders` again**, as a checkout that held the row may just have
committed; then, when `left` gave something and `forfeit_credit` is not true, 409 `credit_left`;
else `credit.forfeit(store, customer, locale)` (a `remove` per currency); then mark the customer
`deleted`. Both hold the customer row `FOR NO KEY UPDATE`, which every `lock` waits for (`FOR
SHARE`), so no credit arrives in between.

An open order that holds spent credit is 409 `open_orders`. **Credit that would come back after
the deletion cannot:** `lock` and `lock_order` refuse a deleted customer. For a refund of a
finished order, the card or `manual` part can still go `to: original`; the part paid with credit
cannot be refunded in the system (the database refuses a `done` refund of it without its
`return`), so staff settle it outside or not at all. A late payment cannot take credit again and
ends as `late_payment`.

### The check that everything adds up

No row is the pass.

```sql
SELECT a.store_id, a.id, a.balance,
    coalesce(sum(CASE WHEN e.kind IN ('issue', 'return') THEN e.amount ELSE -e.amount END), 0) AS entries
FROM credit_account a LEFT JOIN credit_entry e ON e.store_id = a.store_id AND e.account_id = a.id
GROUP BY a.store_id, a.id, a.balance
HAVING a.balance <> coalesce(sum(CASE WHEN e.kind IN ('issue', 'return') THEN e.amount ELSE -e.amount END), 0);
```

## Gift cards

A gift card is a `credit_account` of kind `gift_card`: no customer, its own balance and entries, so
every rule of store credit holds for it. A spend of one is an ordinary `store_credit` payment.

- **The code** is derived from `TOKEN_SECRET`, the account and its `generation`; only its hash is
  stored. "Send again" raises the generation, so the code before stops working.
- **In a basket** `gift_cards` holds at most three accounts. They pay before store credit, soonest
  expiry first, never for gift card lines. A fully covered basket is ordered with
  `payment_method: "none"`, as any order with nothing due.
- **Spent** at checkout, at an order on account and when staff confirm an order.
- **Checkout** of a cart holding a gift card needs `expected_due`, so a card spent elsewhere in the
  meantime is a `price_changed`, not a larger charge.
- **Never shipped.** A gift card line is not a unit to send; a paid order with nothing else to send
  is `completed` at once, its `fulfilment_status` left `unfulfilled`.
- **Sold** cards are made when their order is paid, one per unit. Refunding the order, or taking the
  line off with `orders.change`, empties them; a used one refunds only what is left.
- **Refunds** of an order go to the gift cards it was paid with first (`engine.split_refund`).
- A late payment does not revive an order a gift card paid: it is held for staff.

## What the database does not hold

A request that writes a `refund` takes its lease in the same transaction, after the insert, so the
runner does not look it up while the request is still calling the provider. The later parts of a
split refund are committed free: whoever takes a part's lease first calls the provider for it.

Reserving more than is on hand is stopped by the guarded update (`on_hand - reserved >= quantity`
unless the variant is `backorder`), not by a constraint, because backorders are allowed.

Primary keys, `customer_id` and `email` are the server's to control: no constraint or trigger stops
them being changed where no foreign key names them.

A discount limited to one storefront can still be recorded in `discount_use` for an order of
another: the server refuses that.

Search: `products.list` ranks every match, with no cap, so an exact title is always first. The cost
grows with the number of matches: a word in half of 50,000 products takes tens of milliseconds.

A `store_credit` payment of 0 can never commit (its spend would have no amount), so the server
skips it.

A `PUT` of a storefront sets the default market last even when it did not change: replacing the
`storefront_market` rows clears it.

`product_search` is written only when its text changed.

The server must: move order and payment statuses only along allowed steps; keep `stock.reserved`
equal to what movements hold; put a new market on a storefront; write the credit entry with every
`store_credit` payment and every refund of one; set `placed_at` once; keep
`orders.refunded_total`, `discount.used`, `discount_code.used` and the
`shipped`/`returned` quantities in step with their rows; and keep a collection tree free of loops
longer than one.

## Merged customers

A merge (`people/merge.blood`) keeps the customer who goes as an empty `deleted` row with
`merged_into`. Their ID answers reads with the other; writes to it are refused. Store credit moves
with `bloodshop.merge` set, the one case in which `credit_account.customer_id`, a balance or
`credit_entry.account_id` change outside an insert; the check above still holds.
