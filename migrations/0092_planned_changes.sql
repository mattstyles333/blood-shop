-- Product, collection and price list changes that wait for their time.
CREATE TABLE planned_change (
    id text CONSTRAINT planned_change_pkey PRIMARY KEY DEFAULT new_id('plan'),
    store_id text NOT NULL CONSTRAINT planned_change_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    operation text NOT NULL,
    -- The operation's path parameters, a JSON object.
    params text NOT NULL,
    -- The body as written; NULL for a delete.
    body text,
    note text NOT NULL DEFAULT '',
    at timestamptz NOT NULL,
    -- The API key or member of staff the change runs as.
    planned_by text NOT NULL,
    status text NOT NULL DEFAULT 'planned'
        CONSTRAINT planned_change_status_check CHECK (status IN ('planned', 'done', 'refused', 'cancelled')),
    -- The problem the operation answered at its time.
    refusal text,
    starts integer NOT NULL DEFAULT 0,
    claimed_until timestamptz NOT NULL DEFAULT '-infinity',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz
);
CREATE INDEX planned_change_due ON planned_change (at, id) WHERE status = 'planned';
CREATE INDEX planned_change_store ON planned_change (store_id, created_at, id);
