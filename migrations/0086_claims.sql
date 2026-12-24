-- Claims: something arrived damaged, wrong or faulty, or did not arrive.
SET LOCAL lock_timeout = '5s';

-- What came back, as inspected: only what can be sold again goes on the shelf.
ALTER TABLE return_line ADD COLUMN condition text CONSTRAINT return_line_condition_check CHECK (condition IN ('resellable', 'damaged', 'missing'));

-- A replacement at no charge: an order of its own, which is never a sale.
ALTER TABLE orders ADD COLUMN replaces_order_id text;
ALTER TABLE orders ADD CONSTRAINT orders_replaces_fkey FOREIGN KEY (store_id, replaces_order_id) REFERENCES orders (store_id, id);

-- A shop's own reasons, and its own wording of the ones the release brings (same code).
CREATE TABLE claim_reason (
    store_id text NOT NULL CONSTRAINT claim_reason_store_fkey REFERENCES store (id),
    code text NOT NULL,
    words text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT claim_reason_pkey PRIMARY KEY (store_id, code)
);

CREATE TABLE claim (
    id text CONSTRAINT claim_pkey PRIMARY KEY DEFAULT new_id('clm'),
    store_id text NOT NULL CONSTRAINT claim_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    status text NOT NULL DEFAULT 'open' CONSTRAINT claim_status_check CHECK (status IN ('open', 'answered')),
    reason text NOT NULL,
    words text,
    opened_by text NOT NULL CONSTRAINT claim_opened_by_check CHECK (opened_by IN ('shopper', 'staff')),
    answer text CONSTRAINT claim_answer_check CHECK (answer IN ('replacement', 'refund', 'return', 'refused')),
    -- For the buyer.
    message text,
    replacement_order_id text,
    return_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT claim_order_id_key UNIQUE (store_id, id, order_id),
    CONSTRAINT claim_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id),
    CONSTRAINT claim_answered_check CHECK ((status = 'answered') = (answer IS NOT NULL))
);
CREATE INDEX claim_order_idx ON claim (store_id, order_id);
CREATE INDEX claim_status_idx ON claim (store_id, status, created_at);

CREATE TABLE claim_line (
    store_id text NOT NULL CONSTRAINT claim_line_store_fkey REFERENCES store (id),
    claim_id text NOT NULL,
    order_id text NOT NULL,
    order_line_id text NOT NULL,
    quantity integer NOT NULL CONSTRAINT claim_line_quantity_check CHECK (quantity > 0),
    CONSTRAINT claim_line_pkey PRIMARY KEY (store_id, claim_id, order_line_id),
    CONSTRAINT claim_line_claim_fkey FOREIGN KEY (store_id, claim_id, order_id) REFERENCES claim (store_id, id, order_id),
    CONSTRAINT claim_line_line_fkey FOREIGN KEY (store_id, order_line_id, order_id) REFERENCES order_line (store_id, id, order_id)
);

-- Photos, uploaded for the order.
CREATE TABLE claim_file (
    store_id text NOT NULL CONSTRAINT claim_file_store_fkey REFERENCES store (id),
    claim_id text NOT NULL,
    order_id text NOT NULL,
    file_id text NOT NULL,
    CONSTRAINT claim_file_pkey PRIMARY KEY (store_id, claim_id, file_id),
    CONSTRAINT claim_file_claim_fkey FOREIGN KEY (store_id, claim_id, order_id) REFERENCES claim (store_id, id, order_id)
);
