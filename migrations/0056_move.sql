SET LOCAL lock_timeout = '5s';

-- When the shopper's choice about marketing was made, so that an import never undoes a later one.
ALTER TABLE customer ADD COLUMN consented_at timestamptz;
UPDATE customer SET consented_at = updated_at;

CREATE FUNCTION customer_consented() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.marketing_consent IS DISTINCT FROM OLD.marketing_consent AND NEW.consented_at IS NOT DISTINCT FROM OLD.consented_at THEN
        NEW.consented_at := now();
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER customer_consented BEFORE UPDATE OF marketing_consent ON customer
    FOR EACH ROW EXECUTE FUNCTION customer_consented();

-- Orders from the shop's earlier system: to read and to order again. Never in the ledger, the
-- stock or the reports.
CREATE TABLE past_order (
    id text CONSTRAINT past_order_pkey PRIMARY KEY DEFAULT new_id('past'),
    store_id text NOT NULL CONSTRAINT past_order_store_fkey REFERENCES store (id),
    source text NOT NULL,
    number text NOT NULL,
    email citext NOT NULL,
    placed_at timestamptz NOT NULL,
    currency text NOT NULL CONSTRAINT past_order_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    total bigint NOT NULL,
    status text NOT NULL,
    lines jsonb NOT NULL,
    CONSTRAINT past_order_number_key UNIQUE (store_id, source, number)
);
-- Query: me.orders?past=true and the customer in admin.
CREATE INDEX past_order_email_idx ON past_order (store_id, email, placed_at DESC, id DESC);
