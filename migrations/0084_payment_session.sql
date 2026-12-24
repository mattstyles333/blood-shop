SET LOCAL lock_timeout = '5s';

-- A provider's order made for a basket before there is a shop order, so that the page can draw a
-- card field (contract section 33c). No order number, no stock. No key to the cart: a row that
-- took money outlives it.
CREATE TABLE payment_session (
    id text CONSTRAINT payment_session_pkey PRIMARY KEY DEFAULT new_id('pss'),
    store_id text NOT NULL CONSTRAINT payment_session_store_fkey REFERENCES store (id),
    cart_id text NOT NULL,
    provider text NOT NULL CONSTRAINT payment_session_provider_check CHECK (provider IN ('test', 'revolut')),
    state text NOT NULL DEFAULT 'open' CONSTRAINT payment_session_state_check
        CHECK (state IN ('open', 'ending', 'closed', 'bound', 'captured', 'refunding', 'refunded')),
    amount bigint NOT NULL CONSTRAINT payment_session_amount_check CHECK (amount > 0),
    currency text NOT NULL CONSTRAINT payment_session_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    provider_ref text,
    expires_at timestamptz NOT NULL DEFAULT now() + interval '1 hour',
    -- The payment of the order it was bound to.
    payment_id text,
    -- Money taken while no order stood for it.
    captured_amount bigint,
    captured_at timestamptz,
    leased_until timestamptz,
    next_at timestamptz NOT NULL DEFAULT now() + interval '1 minute',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
-- One per basket.
CREATE UNIQUE INDEX payment_session_one_open ON payment_session (store_id, cart_id) WHERE state = 'open';
CREATE INDEX payment_session_cart_idx ON payment_session (store_id, cart_id);
CREATE INDEX payment_session_ref_idx ON payment_session (provider, provider_ref) WHERE provider_ref IS NOT NULL;
-- Query: the runner reading sessions that could still be paid.
CREATE INDEX payment_session_due_idx ON payment_session (next_at) WHERE state IN ('open', 'ending');

-- The test provider's order that waits for the page's Pay button.
ALTER TABLE test_order ADD COLUMN field boolean NOT NULL DEFAULT false;
