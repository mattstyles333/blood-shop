-- How one store sends: its own sender, its own mail receiver and its switches. No row, or an
-- empty value, leaves the installation's setting. The secret is pgp_sym_encrypt under TOKEN_SECRET.
CREATE TABLE store_sending (
    store_id text PRIMARY KEY REFERENCES store (id),
    from_address text NOT NULL DEFAULT '',
    reply_to text NOT NULL DEFAULT '',
    webhook_url text NOT NULL DEFAULT '',
    webhook_secret text NOT NULL DEFAULT '',
    codes_an_hour integer CHECK (codes_an_hour BETWEEN 1 AND 60),
    webhooks boolean,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX store_sending_from ON store_sending (lower(from_address)) WHERE from_address <> '';
