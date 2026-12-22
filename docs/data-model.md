# Data model

Postgres 17. The SQL is in `migrations/`, applied in file-name order by `bloodshop
migrate`, all pending files in one transaction. An applied file is never edited: only its version is recorded, so an edit would never run. Add a new one.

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

`configurator`, `configurator_version`, `product`, `product_option`, `product_option_value`,
`variant`, `media`, `attribute`, `collection`, `collection_product`

### People (`0004`)

Customers sign in with a one-time code; there are no passwords. An address belongs to one customer
or one company.

`customer`, `sign_in_code`, `customer_session`, `company`, `company_member`, `address`

### Prices and stock (`0005`)

A price list belongs to a market. A price is an amount or "on request", never both. Stock is a
level per variant and location plus an append-only list of movements. `on_hand` may go below zero
after shipping a backorder.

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
another currency than its order when a provider captured the wrong one. A payment's `currency` is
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

`page`, `menu`, `redirect`, `review`, `event`, `webhook_endpoint`, `webhook_delivery`,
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

`orders.completed_at` is set by the statement that completes an order, `quote.ended_at` by the one
that declines or expires a quote; `cancelled_at` goes with `cancelled`. A revival clears
`cancelled_at`, or `ended_at` of an expired quote. The private data clock counts from them.
`file.content` is stored uncompressed (`EXTERNAL`): uploads are compressed formats.

`provider_domain`, `handoff`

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

Only `credit.lock(store, customer, currency)` and `credit.lock_order(store, order)` give a
`LockedAccount`, and `spend`, `give_back` and `issue_from_refund` take one. It works only in the
transaction that locked it. They write the payment or refund row, the credit entry and that row's
own ledger entry (`payment` or `refund`); `charge`, `credit_note`, order statuses and events are
the caller's. A failure ends the transaction (or rolls back to a savepoint). `available` reads
without a lock, for the cart view. Lock order: quote, cart, order, payment, company, credit
account, discounts, codes, stock.

**1. Paying with credit, in part or in full** (checkout, `orders.pay`, `quotes.accept`):

1. Lock the cart; insert the order and lines (`orders.pay`: `lock_order` instead of step 2).
2. `held = credit.lock(..)`, then count discounts and reserve stock.
3. `t = engine.split_tender(owed, credit.locked_balance(held), smallest)`; compare `t.due` with
   `expected_due`. Write the `charge` entry.
4. `t.applied > 0`: `credit.spend(held, order, t.applied)` inserts the `store_credit` payment
   (`paid`), the `spend` and the `payment` entry. At 0 do not call.
5. `t.due == 0`: order `confirmed`, `paid`, no provider. Else insert the provider payment for
   `t.due`, commit, then call the provider.

```text
in full, order 800   before: pending_payment unpaid, balance 1000
                     after:  confirmed paid, balance 200, payments store_credit:800,
                             entries spend:800, ledger charge:800 payment:800
in part, order 1000  before: pending_payment unpaid, balance 200
                     after:  pending_payment, balance 0, payments store_credit:200,
                             ledger charge:1000 payment:200
  provider takes 800 after:  confirmed paid, payments store_credit:200 test:800
```

**2. A refund** (`to: store_credit`; the `original` credit part is the same `give_back`):

1. `held = credit.lock_order(store, order)`: order, its payments, account.
2. Per part, all under one key: provider or `manual` money `credit.issue_from_refund(held,
   payment, amount, key, reason, actor)`; spent credit `credit.give_back(..)`. Each inserts the
   `done` refund, the `refund` entry, then the `issue` or `return`.
3. Write `credit_note` entries and the order's `refunded_total` and `payment_status`.

A `manual` refund that staff sent is instead a `done` row with `sent_at`, written without this
module. One or the other: neither, or both, is refused by the database.

```text
order 1000 = 200 credit + 800 card; refund 500 of the card to credit and 200 of credit
  before: balance 0,   ledger charge:1000 payment:200 payment:800
  after:  balance 700, refunds 500:done 200:done, entries issue:500 return:200,
          ledger .. refund:500 refund:200
```

**3. An expired (or cancelled) order:**

1. Close the live payment at the provider (outside any transaction).
2. `held = credit.lock_order(..)`; recheck the order; set it `cancelled`; write the
   `credit_note`.
3. `credit.give_back(held, payment, amount, "expiry", ..)` per `store_credit` payment that is
   not yet given back; then stock, discount uses, the cart.

```text
order 900, 700 of it credit, unpaid
  before: pending_payment, balance 0,   payments store_credit:700, ledger charge:900 payment:700
  after:  cancelled,       balance 700, refunds 700:done, entries return:700,
          ledger .. credit_note:900 refund:700
```

**4. A late payment** (the provider's 200 is already recorded as `paid`):

1. `held = credit.lock_order(..)`; recheck that the order may revive; savepoint.
2. Order `confirmed`, `cancelled_at` cleared (`spend` refuses a cancelled order); the `charge`
   again; stock and discount uses.
3. `credit.spend(held, order, amount)`: a new `store_credit` payment. Check
   `locked_balance(held) >= amount` first; if not, roll the revival back and set
   `hold = late_payment`.

```text
  before: cancelled, balance 700, payments store_credit:700 test:200, refunds 700:done
  after:  confirmed paid, balance 0, payments .. store_credit:700, entries spend:700,
          ledger .. charge:900 payment:700
  credit gone meanwhile: spend refuses (409 conflict), the order stays cancelled, nothing written
```

### A customer who leaves (`me.delete`, admin erase)

In the deleting transaction: `credit.left(store, customer)` and, when it gives something and
`forfeit_credit` is not true, 409 `credit_left`; else `credit.forfeit(store, customer)` (a
`remove` per currency); then mark the customer `deleted`. Both hold the customer row `FOR NO KEY
UPDATE`, which every `lock` waits for (`FOR SHARE`), so no credit arrives in between.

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

## What the database does not hold

A request that writes a `refund` sets `leased_until` in the insert, so the runner does not look it
up while the request is still calling the provider.

Reserving more than is on hand is stopped by the guarded update (`on_hand - reserved >= quantity`
unless the variant is `backorder`), not by a constraint, because backorders are allowed.

Primary keys, `customer_id` and `email` are the server's to control: no constraint or trigger stops
them being changed where no foreign key names them.

A discount limited to one storefront can still be recorded in `discount_use` for an order of
another: the server refuses that.

Search: ranking reads every match, so a word in half of 50,000 products takes tens of
milliseconds. The server ranks up to 10,000 matches; above that it
takes those with the highest `product.rank` first. With half of 50,000 products matching, ranking
all 25,000 took 38 ms; picking 10,000 by `product.rank` through a join first took 112 ms.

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
