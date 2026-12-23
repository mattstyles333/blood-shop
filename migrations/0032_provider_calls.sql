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
    close_fault text NOT NULL DEFAULT '',
    -- A list by our ID longer than this cannot be read whole; 0 is no limit.
    page bigint NOT NULL DEFAULT 0
);

-- How many times a create was about to be sent. Above one, the provider may hold two orders, and
-- they are looked up by our ID, not only by the stored reference. (`attempt` is the order's
-- payment number, not this.) A payment sent before this column counts as sent once.
ALTER TABLE payment ADD COLUMN sends integer NOT NULL DEFAULT 0 CONSTRAINT payment_sends_check CHECK (sends >= 0);
UPDATE payment SET sends = 1 WHERE sent_at IS NOT NULL;
-- When the provider was last asked by a reader, so that a polling page asks at most every 3 s.
ALTER TABLE payment ADD COLUMN read_at timestamptz;
-- Money the provider took that could not be written yet; the runner tries until it is.
ALTER TABLE payment ADD COLUMN unrecorded_at timestamptz;
-- What was heard of that money, `[{ref, amount, currency}]`, for the event should the provider take
-- it back; since when readings say it has, and how many.
ALTER TABLE payment ADD COLUMN heard jsonb NOT NULL DEFAULT '[]';
ALTER TABLE payment ADD COLUMN gone_at timestamptz;
ALTER TABLE payment ADD COLUMN gone_reads integer NOT NULL DEFAULT 0;
-- Another order at the provider for this payment has not ended.
ALTER TABLE payment ADD COLUMN extra_open boolean NOT NULL DEFAULT false;
-- What a create was asked with, so that a resume from elsewhere asks the same (`method` too).
ALTER TABLE payment ADD COLUMN return_url text;
ALTER TABLE payment ADD COLUMN test_outcome text;
-- The provider takes back what is recorded. Staff settle it; it is read for a day.
ALTER TABLE payment ADD COLUMN contradicts_at timestamptz;
-- Query: what `payment.due` finds beyond the live ones.
CREATE INDEX payment_search_idx ON payment (next_at)
    WHERE unrecorded_at IS NOT NULL OR extra_open OR contradicts_at IS NOT NULL OR sends > 1
        OR (sends > 0 AND provider_ref IS NULL);

-- A refund's first send, and two marks staff see: it was refused when sent again, and the
-- provider holds more than one.
ALTER TABLE refund ADD COLUMN first_sent_at timestamptz;
ALTER TABLE refund ADD COLUMN refused_at timestamptz;
ALTER TABLE refund ADD COLUMN extra_at timestamptz;
UPDATE refund SET first_sent_at = sent_at WHERE sent_at IS NOT NULL;
-- Done at the provider and not yet booked; and the same as on a payment.
ALTER TABLE refund ADD COLUMN unrecorded_at timestamptz;
ALTER TABLE refund ADD COLUMN contradicts_at timestamptz;
-- Query: what `payment.due` finds beyond the pending ones: contradicted, or sent twice.
CREATE INDEX refund_search_idx ON refund (next_at) WHERE contradicts_at IS NOT NULL OR first_sent_at < sent_at;

-- One payment row for each order at a provider (`manual` references are what staff typed). No code before this migration could reach a
-- provider, so a filled database holds no reference twice. Should one do, building the index
-- fails, the whole migration is rolled back and names it: nothing is changed.
-- `provider_ref` comes first for the webhook, which does not know the store yet.
CREATE UNIQUE INDEX payment_provider_ref_key ON payment (provider_ref, provider, store_id)
    WHERE provider_ref IS NOT NULL AND provider <> 'manual';
DROP INDEX payment_provider_ref_idx;
