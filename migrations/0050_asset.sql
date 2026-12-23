-- Uploaded pictures and the smaller sizes made of them.

CREATE TABLE asset (
    id text CONSTRAINT asset_pkey PRIMARY KEY DEFAULT new_id('ast'),
    store_id text NOT NULL CONSTRAINT asset_store_fkey REFERENCES store (id),
    -- Of the file as it was sent, so that the same picture is not read twice.
    sha256 bytea NOT NULL,
    -- The first 16 hex characters of sha256: the part of the address.
    key text NOT NULL,
    name text NOT NULL,
    -- `/media/<store>/<key>/<name>`.
    path text NOT NULL,
    content_type text NOT NULL,
    width integer NOT NULL CONSTRAINT asset_width_check CHECK (width > 0),
    height integer NOT NULL CONSTRAINT asset_height_check CHECK (height > 0),
    size bigint NOT NULL,
    content bytea NOT NULL,
    -- How often the sizes were begun, and when they were finished.
    tries integer NOT NULL DEFAULT 0,
    sized_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT asset_sha_key UNIQUE (store_id, sha256),
    CONSTRAINT asset_key_key UNIQUE (store_id, key),
    CONSTRAINT asset_store_id_key UNIQUE (store_id, id)
);
-- Query: the job's next picture.
CREATE INDEX asset_unsized_idx ON asset (created_at) WHERE sized_at IS NULL;

CREATE TABLE asset_size (
    store_id text NOT NULL,
    asset_id text NOT NULL,
    width integer NOT NULL,
    content_type text NOT NULL,
    -- Null when the smaller picture was no smaller in bytes: the original answers for it.
    content bytea,
    size bigint NOT NULL,
    CONSTRAINT asset_size_pkey PRIMARY KEY (asset_id, width),
    CONSTRAINT asset_size_asset_fkey FOREIGN KEY (store_id, asset_id) REFERENCES asset (store_id, id) ON DELETE CASCADE
);

SET LOCAL lock_timeout = '5s';
ALTER TABLE media ADD COLUMN asset_id text;
ALTER TABLE media ADD CONSTRAINT media_asset_fkey FOREIGN KEY (store_id, asset_id) REFERENCES asset (store_id, id);
CREATE INDEX media_asset_idx ON media (store_id, asset_id) WHERE asset_id IS NOT NULL;

-- `body` with the pixel size of every picture of its `media` that is ours.
CREATE FUNCTION asset_fill(p_store text, p_body jsonb) RETURNS jsonb LANGUAGE sql STABLE AS $$
    SELECT CASE WHEN jsonb_typeof(p_body -> 'media') IS DISTINCT FROM 'array' OR jsonb_array_length(p_body -> 'media') = 0 THEN p_body
        ELSE jsonb_set(p_body, '{media}', (
            SELECT jsonb_agg(CASE WHEN a.id IS NULL THEN e.v ELSE e.v || jsonb_build_object('width', a.width, 'height', a.height) END ORDER BY e.n)
            FROM jsonb_array_elements(p_body -> 'media') WITH ORDINALITY e (v, n)
            LEFT JOIN asset a ON a.store_id = p_store AND right(e.v ->> 'url', length(a.path)) = a.path))
        END
$$;
