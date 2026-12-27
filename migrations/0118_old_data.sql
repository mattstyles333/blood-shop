SET LOCAL lock_timeout = '5s';

-- What the report of baskets left still counts of a basket that was deleted with its age: when it
-- was last changed, to the quarter hour, and its amounts. Nothing of the person.
CREATE TABLE basket_purged (
    store_id text NOT NULL CONSTRAINT basket_purged_store_fkey REFERENCES store (id),
    at timestamptz NOT NULL,
    currency text NOT NULL,
    units bigint NOT NULL,
    worth bigint NOT NULL,
    with_contact boolean NOT NULL
);
CREATE INDEX basket_purged_at_idx ON basket_purged (store_id, at);

-- When the server last deleted old personal data, for the checkup. One row for the installation.
CREATE TABLE purge_run (
    one boolean PRIMARY KEY DEFAULT true CONSTRAINT purge_run_one_check CHECK (one),
    ran_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO purge_run DEFAULT VALUES;

-- Queries: the hourly job looking for what is due.
CREATE INDEX cart_purge_idx ON cart (updated_at) WHERE order_id IS NULL;
CREATE INDEX customer_session_expiry_idx ON customer_session (expires_at);
CREATE INDEX staff_session_expiry_idx ON staff_session (expires_at);
