# Data model

Postgres 17. The SQL is in `migrations/`, applied in file-name order by `sql.migrate`, one
transaction per file. An applied file is never edited (its checksum is recorded): add a new one.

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
  `provider_event`, `webhook_delivery`. Purge and cart or quote expiry finish in one transaction
  and need no lease.
- Cascades stay inside one catalogue, people, cart or content parent. Orders, payments and ledgers
  restrict deletion.

## Areas

### Store (`0002`)

A store is the tenant. It has keys (only the token's hash is kept), markets, tax rates, number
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
or one company. A customer is a member of at most one company (`0010`).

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
`paid` payment with provider `manual`, so every refund names a payment.

`payment`, `provider_event`, `refund`, `money_entry`, `quote`, `quote_line`

A provider event needs a store, so an event for a payment nobody can name is not stored.

### Content and platform (`0009`)

Pages, menus, redirects and reviews; the event log, webhooks and idempotency keys. An event has no
`seq` when inserted. `SELECT number_events()`, in its own transaction, numbers the committed ones;
the runner calls it, and so does `GET /v1/admin/events` before reading `seq > cursor` in `seq`
order. Never page by `id`.

`page`, `menu`, `redirect`, `review`, `event`, `webhook_endpoint`, `webhook_delivery`,
`idempotency`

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
```

## Invariants

| Invariant | Held by |
|---|---|
| No reference crosses stores | composite foreign keys |
| One live payment per order | index `payment_one_live_per_order` |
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
| A discount has one key | `discount_key_key` |
| Pending and done refunds ≤ captured | trigger `refund_within_captured` |
| A discount is not used past its limit | trigger `discount_usage_limit` |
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

## What the database does not hold

A request that writes a `refund` sets `leased_until` in the insert, so the runner does not look it
up while the request is still calling the provider.

Reserving more than is on hand is stopped by the guarded update (`on_hand - reserved >= quantity`
unless the variant is `backorder`), not by a constraint, because backorders are allowed.

Primary keys, `customer_id` and `email` are the server's to control: no constraint or trigger stops
them being changed where no foreign key names them.

The server must: move order and payment statuses only along allowed steps; keep `stock.reserved`
equal to what movements hold; keep `orders.refunded_total`, `discount.used` and the
`shipped`/`returned` quantities in step with their rows; and keep a collection tree free of loops
longer than one.
