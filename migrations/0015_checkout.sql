SET LOCAL lock_timeout = '5s';

-- Orders on a storefront, custom lines, paying in the page, hosted checkout.

ALTER TABLE orders
    ADD COLUMN storefront_id text,
    ADD COLUMN locale text,
    -- The rate of the day of sale, so that reports can add currencies up.
    ADD COLUMN base_currency text CONSTRAINT orders_base_currency_check CHECK (base_currency ~ '^[A-Z]{3}$'),
    ADD COLUMN base_rate numeric(20, 10) CONSTRAINT orders_base_rate_check CHECK (base_rate > 0),
    ADD COLUMN created_at timestamptz,
    ADD COLUMN completed_at timestamptz,
    -- Made by an express wallet. Set at insert.
    ADD COLUMN express boolean NOT NULL DEFAULT false;
ALTER TABLE orders DISABLE TRIGGER orders_updated_at;
UPDATE orders o SET storefront_id = c.storefront_id, locale = c.locale,
        base_currency = o.currency, base_rate = 1, created_at = o.placed_at
    FROM cart c WHERE c.store_id = o.store_id AND c.id = o.cart_id;
UPDATE orders SET completed_at = updated_at WHERE status = 'completed';
ALTER TABLE orders ENABLE TRIGGER orders_updated_at;
ALTER TABLE orders
    ALTER COLUMN storefront_id SET NOT NULL,
    ALTER COLUMN locale SET NOT NULL,
    ALTER COLUMN base_currency SET NOT NULL,
    ALTER COLUMN base_rate SET NOT NULL,
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN created_at SET NOT NULL,
    -- placed_at is now set by the placing step, not by the insert.
    ALTER COLUMN placed_at DROP DEFAULT,
    ALTER COLUMN placed_at DROP NOT NULL,
    ALTER COLUMN number DROP NOT NULL,
    ADD CONSTRAINT orders_number_needed_check
        CHECK (number IS NOT NULL OR status NOT IN ('awaiting_confirmation', 'confirmed', 'completed')),
    ADD CONSTRAINT orders_completed_at_check CHECK (status <> 'completed' OR completed_at IS NOT NULL),
    ADD CONSTRAINT orders_storefront_pair_key UNIQUE (store_id, id, storefront_id),
    ADD CONSTRAINT orders_storefront_fkey FOREIGN KEY (store_id, cart_id, storefront_id)
        REFERENCES cart (store_id, id, storefront_id);
-- A partial index, not a constraint: a column in a full unique key takes the strongest row lock
-- when set, which would wait for every open insert that references the order, with the store's
-- counter held.
ALTER TABLE orders DROP CONSTRAINT orders_number_key;
CREATE UNIQUE INDEX orders_number_key ON orders (store_id, number) WHERE number IS NOT NULL;
CREATE TRIGGER orders_created_at_fixed BEFORE UPDATE OF created_at ON orders
    FOR EACH ROW WHEN (NEW.created_at IS DISTINCT FROM OLD.created_at) EXECUTE FUNCTION refuse_fixed('orders_created_at_fixed');
CREATE TRIGGER orders_placed_at_fixed BEFORE UPDATE OF placed_at ON orders
    FOR EACH ROW WHEN (OLD.placed_at IS NOT NULL AND NEW.placed_at IS DISTINCT FROM OLD.placed_at)
    EXECUTE FUNCTION refuse_fixed('orders_placed_at_fixed');
-- completed_at is set by the statement that completes the order, and stays.
CREATE TRIGGER orders_completed_at_fixed BEFORE UPDATE OF completed_at ON orders
    FOR EACH ROW WHEN (NEW.completed_at IS DISTINCT FROM OLD.completed_at
        AND (OLD.completed_at IS NOT NULL OR NEW.status <> 'completed'))
    EXECUTE FUNCTION refuse_fixed('orders_completed_at_fixed');
CREATE TRIGGER orders_completed_at_new BEFORE INSERT ON orders
    FOR EACH ROW WHEN (NEW.completed_at IS NOT NULL AND NEW.status <> 'completed')
    EXECUTE FUNCTION refuse_fixed('orders_completed_at_fixed');
-- orders_cancelled_at_check already ties cancelled_at to the status, so a revival clears it;
-- while the order stays cancelled it does not change.
CREATE TRIGGER orders_cancelled_at_fixed BEFORE UPDATE OF cancelled_at ON orders
    FOR EACH ROW WHEN (OLD.cancelled_at IS NOT NULL AND NEW.cancelled_at IS NOT NULL AND NEW.cancelled_at <> OLD.cancelled_at)
    EXECUTE FUNCTION refuse_fixed('orders_cancelled_at_fixed');
-- Query: the purge of private data, so many days after completion or cancellation.
CREATE INDEX orders_closed_idx ON orders (greatest(completed_at, cancelled_at))
    WHERE completed_at IS NOT NULL OR cancelled_at IS NOT NULL;
CREATE TRIGGER orders_number_fixed BEFORE UPDATE OF number ON orders
    FOR EACH ROW WHEN (OLD.number IS NOT NULL AND NEW.number IS DISTINCT FROM OLD.number)
    EXECUTE FUNCTION refuse_fixed('orders_number_fixed');
CREATE TRIGGER orders_express_fixed BEFORE UPDATE OF express ON orders
    FOR EACH ROW WHEN (NEW.express IS DISTINCT FROM OLD.express) EXECUTE FUNCTION refuse_fixed('orders_express_fixed');

-- An order is made with its cart's market, currency and company.
CREATE FUNCTION check_order_place() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.market_code = OLD.market_code AND NEW.currency = OLD.currency
            AND NEW.company_id IS NOT DISTINCT FROM OLD.company_id
        THEN
            RETURN NEW;
        END IF;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM cart c JOIN market m ON m.store_id = c.store_id AND m.id = c.market_id
        WHERE c.store_id = NEW.store_id AND c.id = NEW.cart_id AND m.code = NEW.market_code
            AND c.currency = NEW.currency AND c.company_id IS NOT DISTINCT FROM NEW.company_id)
    THEN
        RAISE EXCEPTION 'an order has the market, currency and company of its cart'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'orders_match_cart';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER orders_place BEFORE INSERT OR UPDATE OF market_code, currency, company_id ON orders
    FOR EACH ROW EXECUTE FUNCTION check_order_place();

-- Lists show orders with a number and page by (created_at, id); placed_at may be null on one.
DROP INDEX orders_list_idx, orders_status_idx, orders_customer_idx, orders_company_idx;
-- Query: admin order list.
CREATE INDEX orders_list_idx ON orders (store_id, created_at DESC, id DESC) WHERE number IS NOT NULL;
-- Query: admin order list with include=unplaced.
CREATE INDEX orders_all_idx ON orders (store_id, created_at DESC, id DESC);
-- Query: admin order list by status.
CREATE INDEX orders_status_idx ON orders (store_id, status, created_at DESC, id DESC);
-- Query: me.orders, company orders, open orders and company credit exposure.
CREATE INDEX orders_customer_idx ON orders (store_id, customer_id, created_at DESC, id DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX orders_company_idx ON orders (store_id, company_id, created_at DESC, id DESC) WHERE company_id IS NOT NULL;
-- Query: reports.sales, by the day the order was placed.
CREATE INDEX orders_placed_idx ON orders (store_id, placed_at) WHERE placed_at IS NOT NULL;

-- A custom line is one the shop's own server priced: no variant, and nothing reserved. The keys
-- of stock_movement carry variant_id, which is never null there, so none can name a custom line.
ALTER TABLE cart_line
    ADD COLUMN source text NOT NULL DEFAULT 'product' CONSTRAINT cart_line_source_check CHECK (source IN ('product', 'custom')),
    -- The shop's identifier of a custom line.
    ADD COLUMN item text,
    ADD COLUMN valid_until timestamptz,
    ADD COLUMN custom_unit_amount bigint CONSTRAINT cart_line_custom_unit_check CHECK (custom_unit_amount >= 0),
    ADD COLUMN custom_compare_at bigint CONSTRAINT cart_line_custom_compare_at_check CHECK (custom_compare_at >= 0),
    ADD COLUMN max_quantity integer,
    -- title, tax_class, ships, weight_g, image, url, options, groups, data.
    ADD COLUMN custom jsonb CONSTRAINT cart_line_custom_check CHECK (custom IS NULL OR (jsonb_typeof(custom) = 'object'
        AND coalesce(jsonb_typeof(custom -> 'title'), '') = 'string'
        AND coalesce(jsonb_typeof(custom -> 'tax_class'), '') = 'string')),
    ALTER COLUMN variant_id DROP NOT NULL,
    ADD CONSTRAINT cart_line_custom_columns_check CHECK (CASE source
        WHEN 'custom' THEN num_nonnulls(item, custom, custom_unit_amount) = 3
            AND variant_id IS NULL AND configurator_version_id IS NULL
        ELSE variant_id IS NOT NULL
            AND num_nonnulls(item, custom, custom_unit_amount, custom_compare_at, max_quantity, valid_until) = 0 END),
    ADD CONSTRAINT cart_line_max_quantity_check CHECK (max_quantity >= 1 AND quantity <= max_quantity);
CREATE UNIQUE INDEX cart_line_item_key ON cart_line (store_id, cart_id, item) WHERE item IS NOT NULL;

ALTER TABLE order_line
    ADD COLUMN source text NOT NULL DEFAULT 'product' CONSTRAINT order_line_source_check CHECK (source IN ('product', 'custom')),
    ADD COLUMN item text,
    ADD COLUMN custom jsonb CONSTRAINT order_line_custom_check CHECK (jsonb_typeof(custom) = 'object'),
    -- What the shopper read, when not in the store's language.
    ADD COLUMN shown jsonb CONSTRAINT order_line_shown_check CHECK (jsonb_typeof(shown) = 'object'),
    ALTER COLUMN variant_id DROP NOT NULL,
    ALTER COLUMN sku DROP NOT NULL,
    ALTER COLUMN handle DROP NOT NULL,
    ADD CONSTRAINT order_line_custom_columns_check CHECK (CASE source
        WHEN 'custom' THEN num_nonnulls(variant_id, sku, handle, configurator_version_id) = 0
            AND num_nonnulls(item, custom) = 2
        ELSE num_nonnulls(variant_id, sku, handle) = 3 AND num_nonnulls(item, custom) = 0 END);

-- Paying.
ALTER TABLE payment
    DROP CONSTRAINT payment_provider_check,
    ADD CONSTRAINT payment_provider_check CHECK (provider IN ('test', 'stripe', 'revolut', 'manual', 'store_credit')),
    -- What was used, as the provider reports it.
    ADD COLUMN method text,
    -- The runner's: when to read the payment next, and how long a caller's claim lasts.
    ADD COLUMN next_at timestamptz NOT NULL DEFAULT now() + interval '2 minutes',
    ADD COLUMN leased_until timestamptz,
    ADD COLUMN sent_at timestamptz,
    -- Store credit is taken in the transaction that writes the payment: it is never live.
    ADD CONSTRAINT payment_store_credit_check CHECK (provider <> 'store_credit'
        OR (status = 'paid' AND captured_amount = amount AND captured_currency = currency));
-- Query: the runner reading live payments.
CREATE INDEX payment_due_idx ON payment (next_at) WHERE status IN ('created', 'requires_action', 'authorised');

-- A store_credit payment is what was spent: nothing about its money changes.
CREATE TRIGGER payment_store_credit_fixed
    BEFORE UPDATE OF store_id, provider, order_id, amount, captured_amount, currency, captured_currency ON payment
    FOR EACH ROW WHEN ((OLD.provider = 'store_credit' OR NEW.provider = 'store_credit')
        AND (NEW.store_id, NEW.provider, NEW.order_id, NEW.amount, NEW.captured_amount, NEW.currency, NEW.captured_currency)
            IS DISTINCT FROM (OLD.store_id, OLD.provider, OLD.order_id, OLD.amount, OLD.captured_amount, OLD.currency, OLD.captured_currency))
    EXECUTE FUNCTION refuse_fixed('payment_store_credit_fixed');

-- At commit: a store_credit payment has its spend and a done refund of one its return; a done
-- refund of a manual payment was sent by hand (sent_at) or issued as credit. That it is never both
-- is held on each write: an issue needs sent_at null, and a credited refund cannot get one.
CREATE FUNCTION check_credit_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_TABLE_NAME = 'payment' THEN
        IF NOT EXISTS (SELECT 1 FROM credit_entry
            WHERE store_id = NEW.store_id AND payment_id = NEW.id AND kind = 'spend')
        THEN
            RAISE EXCEPTION 'a store_credit payment has no spend'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'payment_credit_spent';
        END IF;
    ELSIF EXISTS (SELECT 1 FROM refund r JOIN payment p ON p.store_id = r.store_id AND p.id = r.payment_id
            WHERE r.store_id = NEW.store_id AND r.id = NEW.id AND r.status = 'done' AND p.provider = 'store_credit')
        AND NOT EXISTS (SELECT 1 FROM credit_entry
            WHERE store_id = NEW.store_id AND refund_id = NEW.id AND kind = 'return')
    THEN
        RAISE EXCEPTION 'a done refund of store credit has no return'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'refund_credit_returned';
    ELSIF EXISTS (SELECT 1 FROM refund r JOIN payment p ON p.store_id = r.store_id AND p.id = r.payment_id
            WHERE r.store_id = NEW.store_id AND r.id = NEW.id AND r.status = 'done' AND r.sent_at IS NULL
                AND p.provider = 'manual')
        AND NOT EXISTS (SELECT 1 FROM credit_entry
            WHERE store_id = NEW.store_id AND refund_id = NEW.id AND kind = 'issue')
    THEN
        RAISE EXCEPTION 'a done manual refund is neither sent nor issued as credit'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'refund_manual_recorded';
    END IF;
    RETURN NULL;
END
$$;
CREATE CONSTRAINT TRIGGER payment_credit_spent AFTER INSERT ON payment DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW WHEN (NEW.provider = 'store_credit') EXECUTE FUNCTION check_credit_written();
CREATE CONSTRAINT TRIGGER refund_credit_returned AFTER INSERT OR UPDATE OF status, payment_id ON refund DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW WHEN (NEW.status = 'done') EXECUTE FUNCTION check_credit_written();

-- One request's key may refund both parts of an order: a row per payment.
ALTER TABLE refund
    DROP CONSTRAINT refund_idempotency_key_key,
    ADD CONSTRAINT refund_idempotency_key_key UNIQUE (store_id, payment_id, idempotency_key);
-- Query: the refunds of an order made under a key (a repeat of the request).
CREATE INDEX refund_order_key_idx ON refund (store_id, order_id, idempotency_key);

-- The sites registered with a provider for its wallet buttons.
CREATE TABLE provider_domain (
    store_id text NOT NULL CONSTRAINT provider_domain_store_fkey REFERENCES store (id),
    provider text NOT NULL CONSTRAINT provider_domain_provider_check CHECK (provider IN ('test', 'stripe', 'revolut')),
    host text NOT NULL,
    status text NOT NULL,
    checked_at timestamptz,
    CONSTRAINT provider_domain_pkey PRIMARY KEY (store_id, provider, host)
);

-- The step from a storefront to the hosted checkout: a code used once, then a cookie.
CREATE TABLE handoff (
    id text CONSTRAINT handoff_pkey PRIMARY KEY DEFAULT new_id('hand'),
    store_id text NOT NULL CONSTRAINT handoff_store_fkey REFERENCES store (id),
    storefront_id text NOT NULL,
    cart_id text,
    order_id text,
    customer_session_id text,
    return_url text,
    code_hash bytea NOT NULL,
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    ends_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT handoff_code_key UNIQUE (store_id, code_hash),
    CONSTRAINT handoff_target_check CHECK (num_nonnulls(cart_id, order_id) >= 1),
    -- With both, the order is that cart's.
    CONSTRAINT handoff_order_cart_fkey FOREIGN KEY (store_id, order_id, cart_id) REFERENCES orders (store_id, id, cart_id),
    CONSTRAINT handoff_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE,
    CONSTRAINT handoff_cart_fkey FOREIGN KEY (store_id, cart_id, storefront_id) REFERENCES cart (store_id, id, storefront_id) ON DELETE CASCADE,
    CONSTRAINT handoff_order_fkey FOREIGN KEY (store_id, order_id, storefront_id) REFERENCES orders (store_id, id, storefront_id),
    -- Signing out ends the checkout's cookie with the session.
    CONSTRAINT handoff_session_fkey FOREIGN KEY (store_id, customer_session_id) REFERENCES customer_session (store_id, id) ON DELETE CASCADE
);
CREATE INDEX handoff_cart_idx ON handoff (store_id, cart_id) WHERE cart_id IS NOT NULL;
CREATE INDEX handoff_order_idx ON handoff (store_id, order_id) WHERE order_id IS NOT NULL;
-- Query: clearing checkouts that have ended.
CREATE INDEX handoff_ends_idx ON handoff (ends_at) WHERE ends_at IS NOT NULL;
CREATE INDEX handoff_session_idx ON handoff (store_id, customer_session_id) WHERE customer_session_id IS NOT NULL;
-- A used code stays used, and a handoff cannot be given a new one.
CREATE TRIGGER handoff_used_once BEFORE UPDATE OF used_at, code_hash ON handoff
    FOR EACH ROW WHEN (NEW.code_hash IS DISTINCT FROM OLD.code_hash
        OR (OLD.used_at IS NOT NULL AND NEW.used_at IS DISTINCT FROM OLD.used_at))
    EXECUTE FUNCTION refuse_fixed('handoff_used_once');

-- Query: the store's uploads of the last hour.
CREATE INDEX file_store_created_idx ON file (store_id, created_at);

-- When a quote was declined or expired; the purge of its private data counts from it. Set by the
-- statement that sets the status. A late payment can revive an expired quote, which clears it; a
-- declined one does not open again.
ALTER TABLE quote ADD COLUMN ended_at timestamptz;
ALTER TABLE quote DISABLE TRIGGER quote_updated_at;
UPDATE quote SET ended_at = updated_at WHERE status IN ('declined', 'expired');
ALTER TABLE quote ENABLE TRIGGER quote_updated_at;
ALTER TABLE quote ADD CONSTRAINT quote_ended_at_check
    CHECK ((status IN ('declined', 'expired')) = (ended_at IS NOT NULL));
CREATE TRIGGER quote_ended_at_fixed BEFORE UPDATE OF ended_at, status ON quote
    FOR EACH ROW WHEN ((OLD.status = 'declined'
            AND (NEW.status, NEW.ended_at) IS DISTINCT FROM (OLD.status, OLD.ended_at))
        OR (NEW.ended_at <> OLD.ended_at))
    EXECUTE FUNCTION refuse_fixed('quote_ended_at_fixed');
-- Query: the purge of private data, so many days after a quote ended.
CREATE INDEX quote_ended_idx ON quote (ended_at) WHERE ended_at IS NOT NULL;

-- Uploads are photos and PDFs, compressed already: stored as they are.
ALTER TABLE file ALTER COLUMN content SET STORAGE EXTERNAL;

-- The shopper's answer, copied to the order at checkout.
ALTER TABLE cart ADD COLUMN marketing_consent boolean NOT NULL DEFAULT false;
ALTER TABLE orders ADD COLUMN marketing_consent boolean NOT NULL DEFAULT false;
-- Deliveries to this zone leave import duties for the buyer to pay.
ALTER TABLE shipping_zone ADD COLUMN duties_unpaid boolean NOT NULL DEFAULT false;
