-- Payments, provider events, refunds, the money ledger and quotes.

CREATE TABLE payment (
    id text CONSTRAINT payment_pkey PRIMARY KEY DEFAULT new_id('pay'),
    store_id text NOT NULL CONSTRAINT payment_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    provider text NOT NULL CONSTRAINT payment_provider_check CHECK (provider IN ('test', 'stripe', 'revolut', 'manual')),
    status text NOT NULL DEFAULT 'created' CONSTRAINT payment_status_check CHECK (status IN ('created', 'requires_action', 'authorised', 'paid', 'failed', 'cancelled')),
    amount bigint NOT NULL CONSTRAINT payment_amount_check CHECK (amount >= 0),
    captured_amount bigint NOT NULL DEFAULT 0 CONSTRAINT payment_captured_check CHECK (captured_amount >= 0),
    currency text NOT NULL CONSTRAINT payment_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    -- What the provider says it captured in; differs from currency only on an amount_mismatch.
    -- Required once paid.
    captured_currency text CONSTRAINT payment_captured_currency_check CHECK (captured_currency ~ '^[A-Z]{3}$'),
    provider_ref text,
    action jsonb,
    attempt integer NOT NULL DEFAULT 1 CONSTRAINT payment_attempt_check CHECK (attempt >= 1),
    error_code text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT payment_store_id_key UNIQUE (store_id, id),
    CONSTRAINT payment_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT payment_captured_currency_paid_check CHECK (status <> 'paid' OR captured_currency IS NOT NULL),
    CONSTRAINT payment_order_fkey FOREIGN KEY (store_id, order_id, currency) REFERENCES orders (store_id, id, currency)
);
CREATE UNIQUE INDEX payment_one_live_per_order ON payment (store_id, order_id) WHERE status IN ('created', 'requires_action', 'authorised');
-- Query: an order's payments.
CREATE INDEX payment_order_idx ON payment (store_id, order_id, attempt);
-- Query: a webhook that names the provider's reference (the store is not yet known).
CREATE INDEX payment_provider_ref_idx ON payment (provider, provider_ref) WHERE provider_ref IS NOT NULL;

CREATE TABLE provider_event (
    store_id text NOT NULL CONSTRAINT provider_event_store_fkey REFERENCES store (id),
    provider text NOT NULL CONSTRAINT provider_event_provider_check CHECK (provider IN ('test', 'stripe', 'revolut')),
    event_id text NOT NULL,
    payment_id text,
    payload_kind text NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    leased_until timestamptz,
    next_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT provider_event_pkey PRIMARY KEY (store_id, provider, event_id),
    CONSTRAINT provider_event_payment_fkey FOREIGN KEY (store_id, payment_id) REFERENCES payment (store_id, id)
);
-- Query: the runner retrying unprocessed events.
CREATE INDEX provider_event_due_idx ON provider_event (next_at) WHERE processed_at IS NULL;

CREATE TABLE refund (
    id text CONSTRAINT refund_pkey PRIMARY KEY DEFAULT new_id('rfd'),
    store_id text NOT NULL CONSTRAINT refund_store_fkey REFERENCES store (id),
    payment_id text NOT NULL,
    order_id text NOT NULL,
    amount bigint NOT NULL CONSTRAINT refund_amount_check CHECK (amount > 0),
    reason text,
    status text NOT NULL DEFAULT 'pending' CONSTRAINT refund_status_check CHECK (status IN ('pending', 'done', 'failed')),
    provider_ref text,
    idempotency_key text NOT NULL,
    -- The runner's: when to look the refund up next, and how long its claim lasts.
    next_at timestamptz NOT NULL DEFAULT now(),
    leased_until timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT refund_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT refund_idempotency_key_key UNIQUE (store_id, order_id, idempotency_key),
    CONSTRAINT refund_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id),
    CONSTRAINT refund_payment_fkey FOREIGN KEY (store_id, payment_id, order_id) REFERENCES payment (store_id, id, order_id)
);
-- Query: what is already refunded of a payment.
CREATE INDEX refund_payment_idx ON refund (store_id, payment_id);
-- Query: the runner looking up uncertain refunds.
CREATE INDEX refund_pending_idx ON refund (next_at) WHERE status = 'pending';

-- Pending and done refunds of a payment never exceed what it captured.
CREATE FUNCTION check_refund_total() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    captured bigint;
    others bigint;
BEGIN
    -- Locks the payment, so two refunds of it cannot both read the same sum.
    SELECT captured_amount INTO captured FROM payment
        WHERE store_id = NEW.store_id AND id = NEW.payment_id FOR NO KEY UPDATE;
    SELECT coalesce(sum(amount), 0) INTO others FROM refund
        WHERE store_id = NEW.store_id AND payment_id = NEW.payment_id AND status <> 'failed' AND id <> NEW.id;
    IF others + NEW.amount > captured THEN
        RAISE EXCEPTION 'refunds would exceed the captured amount'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'refund_within_captured';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER refund_total BEFORE INSERT OR UPDATE OF amount, status, payment_id ON refund
    FOR EACH ROW WHEN (NEW.status <> 'failed') EXECUTE FUNCTION check_refund_total();

CREATE TABLE money_entry (
    id text CONSTRAINT money_entry_pkey PRIMARY KEY DEFAULT new_id('mny'),
    store_id text NOT NULL CONSTRAINT money_entry_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    payment_id text,
    refund_id text,
    kind text NOT NULL CONSTRAINT money_entry_kind_check CHECK (kind IN ('charge', 'payment', 'refund', 'credit_note')),
    amount bigint NOT NULL CONSTRAINT money_entry_amount_check CHECK (amount >= 0),
    currency text NOT NULL CONSTRAINT money_entry_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    created_at timestamptz NOT NULL DEFAULT now(),
    -- Without these a null id would slip past the once-only indexes.
    CONSTRAINT money_entry_payment_named_check CHECK (kind <> 'payment' OR payment_id IS NOT NULL),
    CONSTRAINT money_entry_refund_named_check CHECK (kind <> 'refund' OR refund_id IS NOT NULL),
    CONSTRAINT money_entry_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id),
    CONSTRAINT money_entry_payment_fkey FOREIGN KEY (store_id, payment_id, order_id) REFERENCES payment (store_id, id, order_id),
    CONSTRAINT money_entry_refund_fkey FOREIGN KEY (store_id, refund_id, order_id) REFERENCES refund (store_id, id, order_id)
);
CREATE TRIGGER money_entry_no_change BEFORE UPDATE OR DELETE ON money_entry
    FOR EACH ROW EXECUTE FUNCTION refuse_change('money_entry_immutable');
CREATE TRIGGER money_entry_no_truncate BEFORE TRUNCATE ON money_entry
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('money_entry_immutable');
-- Query: an order's balance, and company exposure through orders_company_idx.
CREATE INDEX money_entry_order_idx ON money_entry (store_id, order_id);
CREATE UNIQUE INDEX money_entry_one_per_payment ON money_entry (store_id, payment_id) WHERE kind = 'payment';
CREATE UNIQUE INDEX money_entry_one_per_refund ON money_entry (store_id, refund_id) WHERE kind = 'refund';

CREATE TABLE quote (
    id text CONSTRAINT quote_pkey PRIMARY KEY DEFAULT new_id('quo'),
    store_id text NOT NULL CONSTRAINT quote_store_fkey REFERENCES store (id),
    number bigint NOT NULL,
    cart_id text NOT NULL,
    source_cart_id text,
    company_id text,
    customer_id text,
    email citext NOT NULL,
    status text NOT NULL DEFAULT 'requested' CONSTRAINT quote_status_check CHECK (status IN ('requested', 'offered', 'accepted', 'declined', 'expired')),
    note text,
    offered_total bigint CONSTRAINT quote_offered_total_check CHECK (offered_total >= 0),
    expires_at timestamptz,
    order_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT quote_store_id_key UNIQUE (store_id, id),
    CONSTRAINT quote_cart_id_pair_key UNIQUE (store_id, id, cart_id),
    CONSTRAINT quote_number_key UNIQUE (store_id, number),
    CONSTRAINT quote_cart_key UNIQUE (store_id, cart_id),
    CONSTRAINT quote_offered_check CHECK (status <> 'offered' OR (expires_at IS NOT NULL AND offered_total IS NOT NULL)),
    CONSTRAINT quote_accepted_order_check CHECK ((status = 'accepted') = (order_id IS NOT NULL)),
    CONSTRAINT quote_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id),
    CONSTRAINT quote_source_cart_fkey FOREIGN KEY (store_id, source_cart_id) REFERENCES cart (store_id, id) ON DELETE SET NULL (source_cart_id),
    CONSTRAINT quote_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id),
    CONSTRAINT quote_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id),
    CONSTRAINT quote_order_fkey FOREIGN KEY (store_id, order_id, cart_id) REFERENCES orders (store_id, id, cart_id)
);
ALTER TABLE orders ADD CONSTRAINT orders_quote_fkey FOREIGN KEY (store_id, quote_id, cart_id) REFERENCES quote (store_id, id, cart_id);
-- Query: admin quote list, and quotes of a customer or company.
CREATE INDEX quote_list_idx ON quote (store_id, status, created_at DESC, id);
CREATE INDEX quote_customer_idx ON quote (store_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX quote_company_idx ON quote (store_id, company_id) WHERE company_id IS NOT NULL;
-- Query: quotes copied from a cart.
CREATE INDEX quote_source_cart_idx ON quote (store_id, source_cart_id) WHERE source_cart_id IS NOT NULL;
-- Query: the runner expiring offers.
CREATE INDEX quote_expiry_idx ON quote (expires_at) WHERE status = 'offered';

-- cart_id is repeated so that the line must be of the quote's cart.
CREATE TABLE quote_line (
    store_id text NOT NULL CONSTRAINT quote_line_store_fkey REFERENCES store (id),
    quote_id text NOT NULL,
    cart_id text NOT NULL,
    cart_line_id text NOT NULL,
    unit_amount bigint CONSTRAINT quote_line_unit_check CHECK (unit_amount >= 0),
    line_charge_amount bigint CONSTRAINT quote_line_charge_check CHECK (line_charge_amount >= 0),
    note text,
    CONSTRAINT quote_line_pkey PRIMARY KEY (store_id, quote_id, cart_line_id),
    CONSTRAINT quote_line_quote_fkey FOREIGN KEY (store_id, quote_id, cart_id) REFERENCES quote (store_id, id, cart_id) ON DELETE CASCADE,
    CONSTRAINT quote_line_line_fkey FOREIGN KEY (store_id, cart_line_id, cart_id) REFERENCES cart_line (store_id, id, cart_id)
);
-- Query: the foreign key check when a cart line is deleted.
CREATE INDEX quote_line_cart_line_idx ON quote_line (store_id, cart_line_id);
