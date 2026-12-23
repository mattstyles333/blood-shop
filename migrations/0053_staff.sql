-- Staff sign in as themselves (contract section 23d).

CREATE TABLE staff (
    id text CONSTRAINT staff_pkey PRIMARY KEY DEFAULT new_id('stf'),
    store_id text NOT NULL CONSTRAINT staff_store_fkey REFERENCES store (id),
    email citext NOT NULL,
    name text NOT NULL DEFAULT '',
    role text NOT NULL CONSTRAINT staff_role_check CHECK (role IN ('owner', 'manager', 'staff', 'viewer')),
    status text NOT NULL DEFAULT 'active' CONSTRAINT staff_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT staff_store_id_key UNIQUE (store_id, id),
    CONSTRAINT staff_email_key UNIQUE (store_id, email)
);

CREATE TABLE staff_session (
    id text CONSTRAINT staff_session_pkey PRIMARY KEY DEFAULT new_id('stfs'),
    store_id text NOT NULL,
    staff_id text NOT NULL,
    token_hash bytea NOT NULL,
    expires_at timestamptz NOT NULL,
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT staff_session_staff_fkey FOREIGN KEY (store_id, staff_id) REFERENCES staff (store_id, id) ON DELETE CASCADE
);
-- Query: resolve a session token.
CREATE UNIQUE INDEX staff_session_token_key ON staff_session (token_hash);
-- Query: ending a person's sessions.
CREATE INDEX staff_session_staff_idx ON staff_session (store_id, staff_id);

-- A staff code lives beside the customers', and neither opens the other.
SET LOCAL lock_timeout = '5s';
ALTER TABLE sign_in_code DROP CONSTRAINT sign_in_code_purpose_check;
ALTER TABLE sign_in_code ADD CONSTRAINT sign_in_code_purpose_check CHECK (purpose IN ('sign_in', 'change_email', 'staff'));

-- `manage` is new; a secret key that could change things keeps doing all it did.
ALTER TABLE api_key DROP CONSTRAINT api_key_scopes_check;
ALTER TABLE api_key ADD CONSTRAINT api_key_scopes_check CHECK (scopes <@ ARRAY['read', 'write', 'private', 'manage']);
UPDATE api_key SET scopes = array_append(scopes, 'manage') WHERE kind = 'secret' AND 'write' = ANY (scopes);
