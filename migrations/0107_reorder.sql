-- When to order a variant again, and the drafts one press of "order again" made.

CREATE TABLE reorder_rule (
    store_id text NOT NULL CONSTRAINT reorder_rule_store_fkey REFERENCES store (id),
    variant_id text NOT NULL,
    -- Null: worked out from sales.
    point integer CONSTRAINT reorder_rule_point_check CHECK (point >= 0),
    quantity integer CONSTRAINT reorder_rule_quantity_check CHECK (quantity >= 1),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT reorder_rule_pkey PRIMARY KEY (store_id, variant_id),
    CONSTRAINT reorder_rule_some_check CHECK (point IS NOT NULL OR quantity IS NOT NULL),
    CONSTRAINT reorder_rule_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE
);

-- One run, so that a repeat of the same request answers with the same drafts.
CREATE TABLE reorder_run (
    id text CONSTRAINT reorder_run_pkey PRIMARY KEY DEFAULT new_id('rorun'),
    store_id text NOT NULL CONSTRAINT reorder_run_store_fkey REFERENCES store (id),
    -- What was short and got no order: [{sku, quantity, reason, message}].
    left_out jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT reorder_run_store_id_key UNIQUE (store_id, id)
);

ALTER TABLE purchase_order
    ADD COLUMN reorder_run_id text,
    ADD CONSTRAINT purchase_order_reorder_run_fkey FOREIGN KEY (store_id, reorder_run_id) REFERENCES reorder_run (store_id, id);
CREATE INDEX purchase_order_reorder_run_idx ON purchase_order (store_id, reorder_run_id) WHERE reorder_run_id IS NOT NULL;
