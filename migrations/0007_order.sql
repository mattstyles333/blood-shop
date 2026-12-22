-- Orders, lines, needs, events, service jobs, shipments, returns and discount uses.

CREATE TABLE orders (
    id text CONSTRAINT orders_pkey PRIMARY KEY DEFAULT new_id('ord'),
    store_id text NOT NULL CONSTRAINT orders_store_fkey REFERENCES store (id),
    number bigint NOT NULL,
    cart_id text NOT NULL,
    -- cart.version when the order was placed: a late payment revives only an unchanged cart.
    cart_version integer NOT NULL,
    quote_id text,
    status text NOT NULL CONSTRAINT orders_status_check CHECK (status IN ('pending_payment', 'awaiting_confirmation', 'confirmed', 'completed', 'cancelled')),
    hold text CONSTRAINT orders_hold_check CHECK (hold IN ('amount_mismatch', 'late_payment', 'stock_short')),
    payment_status text NOT NULL DEFAULT 'unpaid' CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('unpaid', 'paid', 'on_account', 'part_refunded', 'refunded')),
    fulfilment_status text NOT NULL DEFAULT 'unfulfilled' CONSTRAINT orders_fulfilment_status_check CHECK (fulfilment_status IN ('unfulfilled', 'in_progress', 'part_shipped', 'shipped', 'delivered', 'returned')),
    customer_id text,
    company_id text,
    email citext NOT NULL,
    phone text,
    first_name text,
    last_name text,
    -- A snapshot of the market's code, deliberately not a foreign key.
    market_code text NOT NULL,
    currency text NOT NULL CONSTRAINT orders_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    tax_inclusive boolean NOT NULL,
    subtotal bigint NOT NULL CONSTRAINT orders_subtotal_check CHECK (subtotal >= 0),
    discount_total bigint NOT NULL DEFAULT 0 CONSTRAINT orders_discount_total_check CHECK (discount_total >= 0),
    shipping_total bigint NOT NULL DEFAULT 0 CONSTRAINT orders_shipping_total_check CHECK (shipping_total >= 0),
    shipping_tax bigint NOT NULL DEFAULT 0 CONSTRAINT orders_shipping_tax_check CHECK (shipping_tax >= 0),
    tax_total bigint NOT NULL DEFAULT 0 CONSTRAINT orders_tax_total_check CHECK (tax_total >= 0),
    total bigint NOT NULL CONSTRAINT orders_total_check CHECK (total >= 0),
    total_is_partial boolean NOT NULL DEFAULT false,
    refunded_total bigint NOT NULL DEFAULT 0 CONSTRAINT orders_refunded_total_check CHECK (refunded_total >= 0),
    shipping_address jsonb,
    billing_address jsonb,
    shipping_rate jsonb,
    discounts jsonb NOT NULL DEFAULT '[]',
    taxes jsonb NOT NULL DEFAULT '[]',
    po_number text,
    terms_due_at timestamptz,
    note text,
    attribution jsonb,
    placed_at timestamptz NOT NULL DEFAULT now(),
    payment_due_at timestamptz,
    -- The expiry runner's: when to try again, and how long its claim lasts.
    next_at timestamptz,
    leased_until timestamptz,
    cancelled_at timestamptz,
    version integer NOT NULL DEFAULT 1 CONSTRAINT orders_version_check CHECK (version >= 1),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT orders_store_id_key UNIQUE (store_id, id),
    CONSTRAINT orders_cart_id_pair_key UNIQUE (store_id, id, cart_id),
    CONSTRAINT orders_currency_pair_key UNIQUE (store_id, id, currency),
    CONSTRAINT orders_number_key UNIQUE (store_id, number),
    CONSTRAINT orders_payment_due_check CHECK (status <> 'pending_payment' OR payment_due_at IS NOT NULL),
    CONSTRAINT orders_cancelled_at_check CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL)),
    CONSTRAINT orders_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id),
    CONSTRAINT orders_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id),
    CONSTRAINT orders_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id)
);
CREATE UNIQUE INDEX orders_one_live_per_cart ON orders (store_id, cart_id) WHERE status <> 'cancelled';
-- Query: the runner claiming unpaid orders that are due, at the deadline or the retry time.
CREATE INDEX orders_payment_due_idx ON orders ((coalesce(next_at, payment_due_at))) WHERE status = 'pending_payment';
-- Query: the foreign key check when a cart is deleted (the live-order index omits cancelled ones).
CREATE INDEX orders_cart_idx ON orders (store_id, cart_id);
-- Query: admin order list and reports.sales.
CREATE INDEX orders_list_idx ON orders (store_id, placed_at DESC, id);
CREATE INDEX orders_status_idx ON orders (store_id, status, placed_at DESC, id);
-- Query: me.orders, company orders and company credit exposure.
CREATE INDEX orders_customer_idx ON orders (store_id, customer_id, placed_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX orders_company_idx ON orders (store_id, company_id, placed_at DESC) WHERE company_id IS NOT NULL;

ALTER TABLE cart ADD CONSTRAINT cart_order_fkey FOREIGN KEY (store_id, order_id, id) REFERENCES orders (store_id, id, cart_id);
ALTER TABLE file ADD CONSTRAINT file_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id);

CREATE TABLE order_line (
    id text CONSTRAINT order_line_pkey PRIMARY KEY DEFAULT new_id('oln'),
    store_id text NOT NULL CONSTRAINT order_line_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    -- The order's cart, repeated so that cart_line_id cannot name another cart's line.
    cart_id text NOT NULL,
    -- The cart line this came from, so private answers can go back when the order expires.
    cart_line_id text,
    variant_id text NOT NULL,
    sku text NOT NULL,
    title text NOT NULL,
    variant_title text,
    handle text NOT NULL,
    image_url text,
    kind text NOT NULL CONSTRAINT order_line_kind_check CHECK (kind IN ('goods', 'made_to_order', 'service')),
    quantity integer NOT NULL CONSTRAINT order_line_quantity_check CHECK (quantity > 0),
    unit_amount bigint CONSTRAINT order_line_unit_check CHECK (unit_amount >= 0),
    line_charge_amount bigint NOT NULL DEFAULT 0 CONSTRAINT order_line_charge_check CHECK (line_charge_amount >= 0),
    discount_amount bigint NOT NULL DEFAULT 0 CONSTRAINT order_line_discount_check CHECK (discount_amount >= 0),
    tax_amount bigint NOT NULL DEFAULT 0 CONSTRAINT order_line_tax_check CHECK (tax_amount >= 0),
    tax_rate_ppm integer NOT NULL DEFAULT 0 CONSTRAINT order_line_tax_rate_check CHECK (tax_rate_ppm >= 0),
    total bigint NOT NULL DEFAULT 0 CONSTRAINT order_line_total_check CHECK (total >= 0),
    configuration jsonb,
    configurator_version_id text,
    configurator_limits jsonb,
    product_facts jsonb,
    reference text,
    shipped_quantity integer NOT NULL DEFAULT 0,
    returned_quantity integer NOT NULL DEFAULT 0,
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT order_line_store_id_key UNIQUE (store_id, id),
    CONSTRAINT order_line_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT order_line_order_variant_key UNIQUE (store_id, id, order_id, variant_id),
    CONSTRAINT order_line_shipped_check CHECK (shipped_quantity BETWEEN 0 AND quantity),
    CONSTRAINT order_line_returned_check CHECK (returned_quantity BETWEEN 0 AND shipped_quantity),
    CONSTRAINT order_line_order_fkey FOREIGN KEY (store_id, order_id, cart_id) REFERENCES orders (store_id, id, cart_id),
    CONSTRAINT order_line_cart_line_fkey FOREIGN KEY (store_id, cart_line_id, cart_id) REFERENCES cart_line (store_id, id, cart_id) ON DELETE SET NULL (cart_line_id),
    CONSTRAINT order_line_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id),
    CONSTRAINT order_line_version_fkey FOREIGN KEY (store_id, configurator_version_id) REFERENCES configurator_version (store_id, id)
);
-- Query: orders.get lines.
CREATE INDEX order_line_order_idx ON order_line (store_id, order_id, position);
-- Query: the foreign key check when a variant is deleted.
CREATE INDEX order_line_variant_idx ON order_line (store_id, variant_id);
-- Query: deleting a cart line clears the link.
CREATE INDEX order_line_cart_line_idx ON order_line (store_id, cart_line_id) WHERE cart_line_id IS NOT NULL;

ALTER TABLE private_answer ADD CONSTRAINT private_answer_order_line_fkey
    FOREIGN KEY (store_id, order_line_id) REFERENCES order_line (store_id, id);
-- Query: answers of an order line (admin private_answers, move at expiry).
CREATE INDEX private_answer_order_line_idx ON private_answer (store_id, order_line_id) WHERE order_line_id IS NOT NULL;

ALTER TABLE stock_movement ADD CONSTRAINT stock_movement_line_fkey
    FOREIGN KEY (store_id, order_line_id, order_id, variant_id) REFERENCES order_line (store_id, id, order_id, variant_id);

-- A release or ship takes no more than the line still holds at that location.
CREATE FUNCTION check_stock_hold() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    held bigint;
BEGIN
    -- Serialises writers of one line; the sum below then sees what they committed.
    PERFORM 1 FROM order_line WHERE store_id = NEW.store_id AND id = NEW.order_line_id FOR NO KEY UPDATE;
    SELECT coalesce(sum(CASE kind WHEN 'reserve' THEN quantity WHEN 'release' THEN -quantity WHEN 'ship' THEN -quantity ELSE 0 END), 0)
        INTO held FROM stock_movement
        WHERE store_id = NEW.store_id AND order_line_id = NEW.order_line_id AND location_id = NEW.location_id;
    IF NEW.quantity > held THEN
        RAISE EXCEPTION '% of % exceeds the % held', NEW.kind, NEW.quantity, held
            USING ERRCODE = 'check_violation', CONSTRAINT = 'stock_movement_within_hold';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER stock_movement_hold BEFORE INSERT ON stock_movement
    FOR EACH ROW WHEN (NEW.kind IN ('release', 'ship')) EXECUTE FUNCTION check_stock_hold();

CREATE TABLE order_need (
    id text CONSTRAINT order_need_pkey PRIMARY KEY DEFAULT new_id('need'),
    store_id text NOT NULL CONSTRAINT order_need_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    line_id text NOT NULL,
    field text NOT NULL,
    kind text NOT NULL,
    label text NOT NULL,
    status text NOT NULL DEFAULT 'open' CONSTRAINT order_need_status_check CHECK (status IN ('open', 'answered', 'waived')),
    answered_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT order_need_line_fkey FOREIGN KEY (store_id, line_id, order_id) REFERENCES order_line (store_id, id, order_id)
);
-- Query: an order's needs (orders.get, ship check).
CREATE INDEX order_need_order_idx ON order_need (store_id, order_id);
-- Query: admin list of open needs, oldest first.
CREATE INDEX order_need_open_idx ON order_need (store_id, created_at, id) WHERE status = 'open';

CREATE TABLE order_event (
    id text CONSTRAINT order_event_pkey PRIMARY KEY DEFAULT new_id('oev'),
    store_id text NOT NULL CONSTRAINT order_event_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    type text NOT NULL,
    message text NOT NULL DEFAULT '',
    data jsonb NOT NULL DEFAULT '{}',
    actor text NOT NULL,
    visible_to_customer boolean NOT NULL DEFAULT false,
    -- clock_timestamp: events of one transaction keep the order they were written in.
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    CONSTRAINT order_event_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
-- Query: an order's timeline.
CREATE INDEX order_event_order_idx ON order_event (store_id, order_id, created_at, id);

-- The one privacy erasure: in a transaction that has run SET LOCAL bloodshop.privacy_erasure = 'on',
-- message, data and actor may be blanked. Nothing else changes, and rows are never removed.
CREATE FUNCTION guard_order_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF current_setting('bloodshop.privacy_erasure', true) = 'on'
            AND NEW.message = '' AND NEW.data = '{}'::jsonb AND NEW.actor = 'erased'
            AND (to_jsonb(NEW) - 'message' - 'data' - 'actor') = (to_jsonb(OLD) - 'message' - 'data' - 'actor')
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'order_event rows are never changed or removed'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'order_event_immutable';
END
$$;
CREATE TRIGGER order_event_no_change BEFORE UPDATE OR DELETE ON order_event
    FOR EACH ROW EXECUTE FUNCTION guard_order_event();
CREATE TRIGGER order_event_no_truncate BEFORE TRUNCATE ON order_event
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('order_event_immutable');

CREATE TABLE intake (
    id text CONSTRAINT intake_pkey PRIMARY KEY DEFAULT new_id('intk'),
    store_id text NOT NULL CONSTRAINT intake_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    line_id text NOT NULL,
    status text NOT NULL DEFAULT 'awaiting_item' CONSTRAINT intake_status_check CHECK (status IN ('awaiting_item', 'received', 'in_work', 'ready', 'returned')),
    instructions text,
    carrier text,
    tracking_number text,
    tracking_url text,
    label_url text,
    received_at timestamptz,
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT intake_line_fkey FOREIGN KEY (store_id, line_id, order_id) REFERENCES order_line (store_id, id, order_id)
);
-- Query: an order's service jobs.
CREATE INDEX intake_order_idx ON intake (store_id, order_id);

CREATE TABLE shipment (
    id text CONSTRAINT shipment_pkey PRIMARY KEY DEFAULT new_id('shp'),
    store_id text NOT NULL CONSTRAINT shipment_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    status text NOT NULL DEFAULT 'shipped' CONSTRAINT shipment_status_check CHECK (status IN ('shipped', 'delivered')),
    carrier text,
    tracking_number text,
    tracking_url text,
    shipped_at timestamptz NOT NULL DEFAULT now(),
    delivered_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT shipment_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT shipment_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
-- Query: orders.get shipments.
CREATE INDEX shipment_order_idx ON shipment (store_id, order_id);

-- order_id is repeated so that the shipment and the line must be of one order.
CREATE TABLE shipment_line (
    store_id text NOT NULL CONSTRAINT shipment_line_store_fkey REFERENCES store (id),
    shipment_id text NOT NULL,
    order_id text NOT NULL,
    order_line_id text NOT NULL,
    quantity integer NOT NULL CONSTRAINT shipment_line_quantity_check CHECK (quantity > 0),
    CONSTRAINT shipment_line_pkey PRIMARY KEY (store_id, shipment_id, order_line_id),
    CONSTRAINT shipment_line_shipment_fkey FOREIGN KEY (store_id, shipment_id, order_id) REFERENCES shipment (store_id, id, order_id),
    CONSTRAINT shipment_line_line_fkey FOREIGN KEY (store_id, order_line_id, order_id) REFERENCES order_line (store_id, id, order_id)
);

CREATE TABLE return_request (
    id text CONSTRAINT return_request_pkey PRIMARY KEY DEFAULT new_id('ret'),
    store_id text NOT NULL CONSTRAINT return_request_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    status text NOT NULL DEFAULT 'requested' CONSTRAINT return_request_status_check CHECK (status IN ('requested', 'approved', 'received', 'closed', 'rejected')),
    reason text NOT NULL,
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT return_request_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT return_request_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
-- Query: orders.get returns.
CREATE INDEX return_request_order_idx ON return_request (store_id, order_id);
-- Query: admin list of returns by status.
CREATE INDEX return_request_status_idx ON return_request (store_id, status, created_at);

CREATE TABLE return_line (
    store_id text NOT NULL CONSTRAINT return_line_store_fkey REFERENCES store (id),
    return_id text NOT NULL,
    order_id text NOT NULL,
    order_line_id text NOT NULL,
    quantity integer NOT NULL CONSTRAINT return_line_quantity_check CHECK (quantity > 0),
    restock boolean NOT NULL DEFAULT false,
    CONSTRAINT return_line_pkey PRIMARY KEY (store_id, return_id, order_line_id),
    CONSTRAINT return_line_return_fkey FOREIGN KEY (store_id, return_id, order_id) REFERENCES return_request (store_id, id, order_id),
    CONSTRAINT return_line_line_fkey FOREIGN KEY (store_id, order_line_id, order_id) REFERENCES order_line (store_id, id, order_id)
);

CREATE TABLE discount_use (
    store_id text NOT NULL CONSTRAINT discount_use_store_fkey REFERENCES store (id),
    discount_id text NOT NULL,
    order_id text NOT NULL,
    customer_email citext NOT NULL,
    amount bigint NOT NULL CONSTRAINT discount_use_amount_check CHECK (amount >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT discount_use_pkey PRIMARY KEY (store_id, discount_id, order_id),
    CONSTRAINT discount_use_discount_fkey FOREIGN KEY (store_id, discount_id) REFERENCES discount (store_id, id),
    CONSTRAINT discount_use_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
-- Query: per customer limit.
CREATE INDEX discount_use_customer_idx ON discount_use (store_id, discount_id, customer_email);
-- Query: release an order's uses at expiry.
CREATE INDEX discount_use_order_idx ON discount_use (store_id, order_id);

-- Composite keys prove only the store. These triggers keep private answers and files with their shopper.

-- cart_line_id may only be cleared, which deleting the cart line does.
CREATE FUNCTION guard_order_line_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.order_id IS DISTINCT FROM OLD.order_id
        OR (NEW.cart_line_id IS NOT NULL AND NEW.cart_line_id IS DISTINCT FROM OLD.cart_line_id)
    THEN
        RAISE EXCEPTION 'an order line keeps its order and its cart line'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'order_line_owner_fixed';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER order_line_owner_fixed BEFORE UPDATE OF order_id, cart_line_id ON order_line
    FOR EACH ROW EXECUTE FUNCTION guard_order_line_owner();

-- An answer moves only between a cart line and the order line made from it, either way.
CREATE FUNCTION guard_private_answer_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.store_id = OLD.store_id THEN
        IF NEW.owner_type = OLD.owner_type AND NEW.owner_id = OLD.owner_id THEN
            RETURN NEW;
        END IF;
        IF OLD.owner_type = 'cart_line' AND NEW.owner_type = 'order_line' AND EXISTS (
            SELECT 1 FROM order_line WHERE store_id = NEW.store_id AND id = NEW.owner_id AND cart_line_id = OLD.owner_id)
        THEN
            RETURN NEW;
        END IF;
        IF OLD.owner_type = 'order_line' AND NEW.owner_type = 'cart_line' AND EXISTS (
            SELECT 1 FROM order_line WHERE store_id = NEW.store_id AND id = OLD.owner_id AND cart_line_id = NEW.owner_id)
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'a private answer moves only between a cart line and its own order line'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'private_answer_owner_move';
END
$$;
CREATE TRIGGER private_answer_owner_move BEFORE UPDATE OF store_id, owner_type, owner_id ON private_answer
    FOR EACH ROW EXECUTE FUNCTION guard_private_answer_owner();

-- A file moves only between its cart and an order of that cart, either way.
CREATE FUNCTION guard_file_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.store_id = OLD.store_id THEN
        IF NEW.cart_id IS NOT DISTINCT FROM OLD.cart_id AND NEW.order_id IS NOT DISTINCT FROM OLD.order_id THEN
            RETURN NEW;
        END IF;
        IF OLD.cart_id IS NOT NULL AND NEW.cart_id IS NULL AND EXISTS (
            SELECT 1 FROM orders WHERE store_id = NEW.store_id AND id = NEW.order_id AND cart_id = OLD.cart_id)
        THEN
            RETURN NEW;
        END IF;
        IF OLD.order_id IS NOT NULL AND NEW.order_id IS NULL AND EXISTS (
            SELECT 1 FROM orders WHERE store_id = NEW.store_id AND id = OLD.order_id AND cart_id = NEW.cart_id)
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'a file stays with its cart and that cart''s orders'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'file_owner_move';
END
$$;
CREATE TRIGGER file_owner_move BEFORE UPDATE OF store_id, cart_id, order_id ON file
    FOR EACH ROW EXECUTE FUNCTION guard_file_owner();

-- No checkout step changes an order's cart; doing so would let its files reach another cart.
CREATE FUNCTION refuse_order_cart_move() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'an order never changes cart'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'orders_cart_fixed';
END
$$;
CREATE TRIGGER orders_cart_fixed BEFORE UPDATE OF cart_id ON orders
    FOR EACH ROW WHEN (NEW.cart_id IS DISTINCT FROM OLD.cart_id) EXECUTE FUNCTION refuse_order_cart_move();
