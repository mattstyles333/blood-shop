SET LOCAL lock_timeout = '5s';
-- A store's own provider keys. One row per setting of them: a replaced row stays, so that a
-- payment keeps the keys it began with. Secrets are pgp_sym_encrypt under TOKEN_SECRET.
CREATE TABLE payment_account (
    id text PRIMARY KEY DEFAULT new_id('pacc'),
    store_id text NOT NULL REFERENCES store (id),
    provider text NOT NULL CHECK (provider IN ('stripe', 'revolut')),
    public_key text NOT NULL DEFAULT '',
    secret_key text NOT NULL,
    secret_last4 text NOT NULL,
    webhook_secret text NOT NULL DEFAULT '',
    webhook_last4 text NOT NULL DEFAULT '',
    live boolean NOT NULL DEFAULT false,
    methods text NOT NULL DEFAULT '',
    set_at timestamptz NOT NULL DEFAULT now(),
    replaced_at timestamptz
);
CREATE UNIQUE INDEX payment_account_current ON payment_account (store_id, provider) WHERE replaced_at IS NULL;
CREATE INDEX payment_account_store ON payment_account (store_id);

CREATE TABLE wallet_domain (
    store_id text NOT NULL REFERENCES store (id),
    host text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, host)
);

-- Null: the installation's keys.
ALTER TABLE payment ADD COLUMN account_id text;

ALTER TABLE api_key DROP CONSTRAINT api_key_scopes_check;
ALTER TABLE api_key ADD CONSTRAINT api_key_scopes_check CHECK (scopes <@ ARRAY['read', 'write', 'private', 'manage', 'payments']);
