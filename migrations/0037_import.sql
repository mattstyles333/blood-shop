-- Imports (`POST /v1/admin/imports`): the file is kept line by line, run by a job, and the line
-- texts are emptied when the import ends.
CREATE TABLE import (
    id text CONSTRAINT import_pkey PRIMARY KEY DEFAULT new_id('imp'),
    store_id text NOT NULL CONSTRAINT import_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    -- The key the lines run as. Revoked: the import stops.
    key_id text NOT NULL,
    dry_run boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'waiting'
        CONSTRAINT import_status_check CHECK (status IN ('waiting', 'running', 'done', 'cancelled')),
    reason text,
    lines bigint NOT NULL DEFAULT 0,
    written bigint NOT NULL DEFAULT 0,
    unchanged bigint NOT NULL DEFAULT 0,
    warned bigint NOT NULL DEFAULT 0,
    failed bigint NOT NULL DEFAULT 0,
    -- A dry run is one transaction: how often it was begun.
    starts integer NOT NULL DEFAULT 0,
    -- The runner that holds it, until when, and when it last had a turn.
    claimed_by text,
    claimed_until timestamptz NOT NULL DEFAULT '-infinity',
    served_at timestamptz NOT NULL DEFAULT '-infinity',
    created_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz
);
CREATE INDEX import_store ON import (store_id, id);
CREATE INDEX import_open ON import (store_id, created_at, id) WHERE finished_at IS NULL;

CREATE TABLE import_row (
    import_id text NOT NULL CONSTRAINT import_row_import_fkey REFERENCES import (id) ON DELETE CASCADE,
    store_id text NOT NULL CONSTRAINT import_row_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    line bigint NOT NULL,
    resource text NOT NULL,
    key text NOT NULL,
    -- What a later line for the same thing shares with it: the key, or the body's natural key.
    ident text NOT NULL,
    storefront text NOT NULL,
    locale text NOT NULL,
    -- The `body` member as JSON text; gone when the import ends.
    body text,
    rank integer NOT NULL,
    -- The pass it last stood in line for: what failed gets another while a pass writes anything.
    pass integer NOT NULL DEFAULT 0,
    starts integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'pending'
        CONSTRAINT import_row_status_check CHECK (status IN ('pending', 'written', 'unchanged', 'failed')),
    -- Failed for a reason another line may remove.
    again boolean NOT NULL DEFAULT false,
    -- The problem body, as its own PUT answered it.
    problem text,
    -- The `warnings` of the line's reply, a JSON array.
    warnings text,
    needs_line bigint,
    CONSTRAINT import_row_pkey PRIMARY KEY (import_id, line)
);
CREATE INDEX import_row_next ON import_row (import_id, rank, line) WHERE status = 'pending';
CREATE INDEX import_row_store ON import_row (store_id);
