-- Exports of a list and bulk changes of records, both run by the job that runs imports.
CREATE TABLE export (
    id text CONSTRAINT export_pkey PRIMARY KEY DEFAULT new_id('exp'),
    store_id text NOT NULL CONSTRAINT export_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    -- The key the list is read as. Revoked: the export fails.
    key_id text NOT NULL,
    resource text NOT NULL,
    filter text NOT NULL,
    format text NOT NULL CONSTRAINT export_format_check CHECK (format IN ('csv', 'jsonl')),
    private boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'waiting' CONSTRAINT export_status_check CHECK (status IN ('waiting', 'done', 'failed')),
    reason text,
    -- The secret part of the download link.
    token text NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    cursor text NOT NULL DEFAULT '',
    pages bigint NOT NULL DEFAULT 0,
    rows bigint NOT NULL DEFAULT 0,
    bytes bigint NOT NULL DEFAULT 0,
    claimed_until timestamptz NOT NULL DEFAULT '-infinity',
    created_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    expires_at timestamptz
);
CREATE INDEX export_store ON export (store_id, id);
CREATE UNIQUE INDEX export_token ON export (token);
CREATE INDEX export_open ON export (claimed_until) WHERE status = 'waiting';

CREATE TABLE export_part (
    export_id text NOT NULL CONSTRAINT export_part_export_fkey REFERENCES export (id) ON DELETE CASCADE,
    store_id text NOT NULL CONSTRAINT export_part_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    seq bigint NOT NULL,
    lines text NOT NULL,
    CONSTRAINT export_part_pkey PRIMARY KEY (export_id, seq)
);

CREATE TABLE bulk_change (
    id text CONSTRAINT bulk_change_pkey PRIMARY KEY DEFAULT new_id('blk'),
    store_id text NOT NULL CONSTRAINT bulk_change_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    key_id text NOT NULL,
    resource text NOT NULL,
    filter text NOT NULL DEFAULT '{}',
    -- The fields to set, a JSON object; empty for an undo, whose rows carry their own.
    changes text NOT NULL,
    undo_of text,
    status text NOT NULL DEFAULT 'preparing'
        CONSTRAINT bulk_change_status_check CHECK (status IN ('preparing', 'ready', 'running', 'done', 'cancelled', 'failed')),
    reason text,
    cursor text NOT NULL DEFAULT '',
    listed boolean NOT NULL DEFAULT false,
    claimed_until timestamptz NOT NULL DEFAULT '-infinity',
    created_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz
);
CREATE INDEX bulk_change_store ON bulk_change (store_id, id);
CREATE INDEX bulk_change_open ON bulk_change (claimed_until) WHERE status IN ('preparing', 'running');

CREATE TABLE bulk_row (
    change_id text NOT NULL CONSTRAINT bulk_row_change_fkey REFERENCES bulk_change (id) ON DELETE CASCADE,
    store_id text NOT NULL CONSTRAINT bulk_row_store_fkey REFERENCES store (id) ON DELETE CASCADE,
    seq bigint GENERATED ALWAYS AS IDENTITY,
    -- The record's ID or natural key, as its path takes it.
    ref text NOT NULL,
    checked boolean NOT NULL DEFAULT false,
    -- What the record read as at the preview, or for an undo, after the change.
    fingerprint text,
    before text,
    forecast text,
    status text CONSTRAINT bulk_row_status_check CHECK (status IN ('done', 'unchanged', 'refused', 'changed')),
    problem text,
    after_fingerprint text,
    starts integer NOT NULL DEFAULT 0,
    CONSTRAINT bulk_row_pkey PRIMARY KEY (change_id, seq),
    CONSTRAINT bulk_row_ref UNIQUE (change_id, ref)
);
CREATE INDEX bulk_row_todo ON bulk_row (change_id, seq) WHERE NOT checked OR status IS NULL;
