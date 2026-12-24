-- Money held at checkout and taken later (`capture: later`).
SET LOCAL lock_timeout = '5s';

-- `held`: the provider holds the sum and nothing is taken yet. It is no live payment: nothing
-- closes it, reads it again or counts it as money.
ALTER TABLE payment DROP CONSTRAINT payment_status_check;
ALTER TABLE payment ADD CONSTRAINT payment_status_check
    CHECK (status IN ('created', 'requires_action', 'authorised', 'held', 'paid', 'failed', 'cancelled'));

CREATE TABLE payment_capture_setting (
    store_id text NOT NULL CONSTRAINT payment_capture_setting_store_fkey REFERENCES store (id),
    provider text NOT NULL,
    capture text NOT NULL CONSTRAINT payment_capture_setting_capture_check CHECK (capture IN ('automatic', 'later')),
    capture_when_sent boolean NOT NULL,
    CONSTRAINT payment_capture_setting_pkey PRIMARY KEY (store_id, provider)
);

-- One row for each payment that is to be held. `ends_at` is set once the provider holds the money.
CREATE TABLE payment_hold (
    store_id text NOT NULL CONSTRAINT payment_hold_store_fkey REFERENCES store (id),
    payment_id text NOT NULL,
    order_id text NOT NULL,
    amount bigint NOT NULL CONSTRAINT payment_hold_amount_check CHECK (amount > 0),
    captured bigint NOT NULL DEFAULT 0 CONSTRAINT payment_hold_captured_check CHECK (captured >= 0),
    released bigint NOT NULL DEFAULT 0 CONSTRAINT payment_hold_released_check CHECK (released >= 0),
    capture_when_sent boolean NOT NULL,
    ends_at timestamptz,
    warned_at timestamptz,
    CONSTRAINT payment_hold_pkey PRIMARY KEY (store_id, payment_id),
    CONSTRAINT payment_hold_sum_check CHECK (captured + released <= amount),
    CONSTRAINT payment_hold_payment_fkey FOREIGN KEY (store_id, payment_id, order_id) REFERENCES payment (store_id, id, order_id)
);
CREATE INDEX payment_hold_order_idx ON payment_hold (store_id, order_id);
-- Query: the runner looking for holds that end soon.
CREATE INDEX payment_hold_ends_idx ON payment_hold (ends_at) WHERE captured + released < amount;

-- A capture or a release asked of a provider. `id` is our key there.
CREATE TABLE payment_capture (
    id text CONSTRAINT payment_capture_pkey PRIMARY KEY DEFAULT new_id('cpt'),
    store_id text NOT NULL CONSTRAINT payment_capture_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    payment_id text NOT NULL,
    kind text NOT NULL CONSTRAINT payment_capture_kind_check CHECK (kind IN ('capture', 'release')),
    amount bigint NOT NULL CONSTRAINT payment_capture_amount_check CHECK (amount > 0),
    status text NOT NULL DEFAULT 'pending' CONSTRAINT payment_capture_status_check CHECK (status IN ('pending', 'done', 'failed')),
    key text,
    next_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT payment_capture_key_key UNIQUE (store_id, key),
    CONSTRAINT payment_capture_hold_fkey FOREIGN KEY (store_id, payment_id) REFERENCES payment_hold (store_id, payment_id)
);
CREATE INDEX payment_capture_order_idx ON payment_capture (store_id, order_id, created_at);
CREATE INDEX payment_capture_due_idx ON payment_capture (next_at) WHERE status = 'pending';

-- Each capture is money of its own: once per capture, no longer once per payment.
ALTER TABLE money_entry ADD COLUMN capture_id text;
DROP INDEX money_entry_one_per_payment;
CREATE UNIQUE INDEX money_entry_one_per_payment ON money_entry (store_id, payment_id) WHERE kind = 'payment' AND capture_id IS NULL;
CREATE UNIQUE INDEX money_entry_one_per_capture ON money_entry (store_id, capture_id) WHERE kind = 'payment';

-- The test provider's side of a hold.
ALTER TABLE test_order ADD COLUMN later boolean NOT NULL DEFAULT false;
ALTER TABLE test_order ADD COLUMN captured bigint NOT NULL DEFAULT 0;
ALTER TABLE test_order ADD COLUMN capture_fails boolean NOT NULL DEFAULT false;
CREATE TABLE test_capture (
    store_id text NOT NULL CONSTRAINT test_capture_store_fkey REFERENCES store (id),
    key text NOT NULL,
    order_ref text NOT NULL,
    CONSTRAINT test_capture_pkey PRIMARY KEY (store_id, key)
);
