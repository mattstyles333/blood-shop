-- The test provider's own books (`src/payment`). Nothing of ours points at them and they point
-- at nothing of ours, so that the provider can be right while we are wrong.

CREATE TABLE test_order (
    id text CONSTRAINT test_order_pkey PRIMARY KEY DEFAULT new_id('tpo'),
    store_id text NOT NULL CONSTRAINT test_order_store_fkey REFERENCES store (id),
    payment_id text NOT NULL,
    -- Our key, when honoured; null when a proof tells the provider to ignore it.
    key text,
    amount bigint NOT NULL,
    currency text NOT NULL,
    state text NOT NULL CONSTRAINT test_order_state_check CHECK (state IN ('waiting', 'authorised', 'paid', 'declined', 'closed')),
    error text,
    page boolean NOT NULL DEFAULT false,
    return_url text,
    visible_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT test_order_key_key UNIQUE (store_id, key)
);
-- Query: the lookup by our ID, and the test page.
CREATE INDEX test_order_payment_idx ON test_order (payment_id);
-- Query: the lookup within a store.
CREATE INDEX test_order_store_idx ON test_order (store_id, payment_id);

CREATE TABLE test_refund (
    id text CONSTRAINT test_refund_pkey PRIMARY KEY DEFAULT new_id('tpr'),
    store_id text NOT NULL CONSTRAINT test_refund_store_fkey REFERENCES store (id),
    order_ref text NOT NULL,
    refund_id text NOT NULL,
    key text,
    amount bigint NOT NULL CONSTRAINT test_refund_amount_check CHECK (amount > 0),
    currency text NOT NULL,
    state text NOT NULL CONSTRAINT test_refund_state_check CHECK (state IN ('pending', 'done', 'failed')),
    visible_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT test_refund_key_key UNIQUE (store_id, key)
);
-- Query: lookups and the sum already refunded.
CREATE INDEX test_refund_order_idx ON test_refund (store_id, order_ref);

-- One row, written by proof scripts only; read with PAYMENTS_PROOF (never with real providers).
CREATE TABLE test_proof (
    one boolean PRIMARY KEY DEFAULT true CHECK (one),
    create_ms bigint NOT NULL DEFAULT 0,
    read_ms bigint NOT NULL DEFAULT 0,
    close_ms bigint NOT NULL DEFAULT 0,
    refund_ms bigint NOT NULL DEFAULT 0,
    overrun boolean NOT NULL DEFAULT false,
    ignore_key boolean NOT NULL DEFAULT false,
    lag_s bigint NOT NULL DEFAULT 0,
    create_fault text NOT NULL DEFAULT '',
    refund_fault text NOT NULL DEFAULT '',
    read_fault text NOT NULL DEFAULT '',
    close_fault text NOT NULL DEFAULT ''
);

-- How many times a create was about to be sent. Above one, the provider may hold two orders, and
-- they are looked up by our ID, not only by the stored reference. (`attempt` is the order's
-- payment number, not this.) A payment sent before this column counts as sent once.
ALTER TABLE payment ADD COLUMN sends integer NOT NULL DEFAULT 0 CONSTRAINT payment_sends_check CHECK (sends >= 0);
UPDATE payment SET sends = 1 WHERE sent_at IS NOT NULL;
-- Query: the runner's lookups of payments sent more than once, whatever their status.
CREATE INDEX payment_resent_idx ON payment (next_at) WHERE sends > 1;

-- One payment row for each order at a provider. No code before this migration could reach a
-- provider, so a filled database holds no reference twice. Should one do, building the index
-- fails, the whole migration is rolled back and names it: nothing is changed.
-- `provider_ref` comes first for the webhook, which does not know the store yet.
CREATE UNIQUE INDEX payment_provider_ref_key ON payment (provider_ref, provider, store_id) WHERE provider_ref IS NOT NULL;
DROP INDEX payment_provider_ref_idx;
