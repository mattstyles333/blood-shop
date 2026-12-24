-- Stores and their settings by API: installation keys and closed stores.

-- A key of the installation, not of a store: it manages stores and nothing inside them.
CREATE TABLE installation_key (
    id text CONSTRAINT installation_key_pkey PRIMARY KEY DEFAULT new_id('ikey'),
    name text NOT NULL,
    token_hash bytea NOT NULL CONSTRAINT installation_key_token_hash_key UNIQUE,
    last4 text NOT NULL,
    last_used_at timestamptz,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- A closed store refuses every key and staff session; its rows stay.
ALTER TABLE store ADD COLUMN closed_at timestamptz;
