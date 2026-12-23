-- Invoices and credit notes (contract section 23b). A row explains money the ledger already says:
-- it never moves any, never changes and is never removed, a person's erasure included.
CREATE TABLE invoice (
    id text CONSTRAINT invoice_pkey PRIMARY KEY DEFAULT new_id('inv'),
    store_id text NOT NULL CONSTRAINT invoice_store_fkey REFERENCES store (id),
    storefront_id text NOT NULL,
    order_id text NOT NULL,
    kind text NOT NULL CONSTRAINT invoice_kind_check CHECK (kind IN ('invoice', 'credit_note')),
    -- The prefix it was issued with.
    series text NOT NULL,
    -- From counter, taken last in the transaction, so there are no gaps.
    number bigint NOT NULL,
    corrects_id text,
    refund_id text,
    shipment_id text,
    issued_at timestamptz NOT NULL DEFAULT now(),
    supplied_at timestamptz NOT NULL,
    due_at timestamptz,
    currency text NOT NULL,
    net bigint NOT NULL,
    tax bigint NOT NULL,
    gross bigint NOT NULL,
    taxes jsonb NOT NULL,
    lines jsonb NOT NULL,
    seller jsonb NOT NULL,
    buyer jsonb NOT NULL,
    tax_note text,
    locale text NOT NULL,
    CONSTRAINT invoice_sums_check CHECK (net + tax = gross),
    CONSTRAINT invoice_store_id_key UNIQUE (store_id, id),
    CONSTRAINT invoice_number_key UNIQUE (store_id, kind, number),
    CONSTRAINT invoice_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id),
    CONSTRAINT invoice_corrects_fkey FOREIGN KEY (store_id, corrects_id) REFERENCES invoice (store_id, id)
);
-- One invoice for an order, or one for each of its shipments.
CREATE UNIQUE INDEX invoice_once_idx ON invoice (store_id, order_id, shipment_id) NULLS NOT DISTINCT
    WHERE kind = 'invoice';
-- Query: an order's documents (orders.get, issuing).
CREATE INDEX invoice_order_idx ON invoice (store_id, order_id, issued_at, number);
-- Query: documents.list, newest first.
CREATE INDEX invoice_issued_idx ON invoice (store_id, issued_at DESC, id DESC);
CREATE TRIGGER invoice_no_change BEFORE UPDATE OR DELETE ON invoice
    FOR EACH ROW EXECUTE FUNCTION refuse_change('invoice_immutable');
CREATE TRIGGER invoice_no_truncate BEFORE TRUNCATE ON invoice
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('invoice_immutable');

-- Orders that were confirmed before invoices were switched on: they get none by themselves.
CREATE TABLE invoice_skip (
    store_id text NOT NULL,
    order_id text NOT NULL,
    CONSTRAINT invoice_skip_pkey PRIMARY KEY (store_id, order_id),
    CONSTRAINT invoice_skip_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
