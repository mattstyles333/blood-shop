-- Product, collection and price list changes that wait for their time.
CREATE TABLE planned_change (
    id text PRIMARY KEY,
    store_id text NOT NULL CONSTRAINT planned_change_store_fkey REFERENCES store (id),
    operation text NOT NULL,
    -- The handle or code the operation names.
    key text NOT NULL,
    -- The body as written; NULL for a delete.
    body text,
    at timestamptz NOT NULL,
    -- The API key or member of staff the change runs as.
    planned_by text NOT NULL,
    status text NOT NULL DEFAULT 'pending' CONSTRAINT planned_change_status_check CHECK (status IN ('pending', 'applied', 'refused', 'cancelled')),
    refusal text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    done_at timestamptz
);
CREATE INDEX planned_change_due_idx ON planned_change (at, id) WHERE status = 'pending';
CREATE INDEX planned_change_list_idx ON planned_change (store_id, created_at, id);
