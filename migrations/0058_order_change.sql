-- Staff change an order before it is sent (contract section 23i): one row for each change made.
CREATE TABLE order_change (
    id text CONSTRAINT order_change_pkey PRIMARY KEY DEFAULT new_id('ochg'),
    store_id text NOT NULL CONSTRAINT order_change_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    note text NOT NULL,
    -- What the change did to the money and the lines, as the call answered it.
    summary jsonb NOT NULL CONSTRAINT order_change_summary_check CHECK (jsonb_typeof(summary) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT order_change_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
CREATE INDEX order_change_order_idx ON order_change (store_id, order_id);

-- A changed order is invoiced a second time for what was added. Still one first invoice for an
-- order, or for each shipment; the second kind is written under the order's lock.
ALTER TABLE invoice ADD COLUMN supplement boolean NOT NULL DEFAULT false;
DROP INDEX invoice_once_idx;
CREATE UNIQUE INDEX invoice_once_idx ON invoice (store_id, order_id, shipment_id) NULLS NOT DISTINCT
    WHERE kind = 'invoice' AND NOT supplement;
