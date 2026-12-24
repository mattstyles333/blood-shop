-- Prescriptions a signed-in customer keeps to use again, and the shop's rule on how old one may be.

-- Medical data, like `private_answer`: read by the person and by staff with `private`, each staff
-- read recorded in `private_access`, deleted with the person. It holds typed values or a file.
CREATE TABLE saved_prescription (
    id text CONSTRAINT saved_prescription_pkey PRIMARY KEY DEFAULT new_id('rx'),
    store_id text NOT NULL CONSTRAINT saved_prescription_store_fkey REFERENCES store (id),
    customer_id text NOT NULL,
    name text NOT NULL,
    -- The members of an `optical_rx` form.
    typed jsonb,
    filename text,
    content_type text,
    content bytea,
    tested_on date,
    expires_on date,
    created_at timestamptz NOT NULL DEFAULT now(),
    -- When it was last saved or put on a line: the purge counts from here.
    used_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT saved_prescription_one_check CHECK (num_nonnulls(typed, content) = 1),
    CONSTRAINT saved_prescription_file_check CHECK (num_nonnulls(filename, content_type, content) IN (0, 3)),
    CONSTRAINT saved_prescription_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id)
);
-- Query: a person's saved prescriptions, newest first.
CREATE INDEX saved_prescription_customer_idx ON saved_prescription (store_id, customer_id, created_at DESC);
-- Query: the runner purging what nobody used for the store's retention time.
CREATE INDEX saved_prescription_used_idx ON saved_prescription (used_at);

-- A shop without a row asks nothing of a test's age.
CREATE TABLE prescription_rule (
    store_id text CONSTRAINT prescription_rule_pkey PRIMARY KEY
        CONSTRAINT prescription_rule_store_fkey REFERENCES store (id),
    max_age_months bigint CONSTRAINT prescription_rule_age_check CHECK (max_age_months BETWEEN 1 AND 240),
    refuse boolean NOT NULL DEFAULT false
);
