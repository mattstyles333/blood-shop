-- A store's address search and the lookups it paid for. The key is pgp_sym_encrypt under
-- TOKEN_SECRET. What a shopper types and what is suggested are stored nowhere.
CREATE TABLE address_provider (
    store_id text PRIMARY KEY REFERENCES store (id),
    provider text NOT NULL CHECK (provider IN ('ideal_postcodes', 'test', 'none')),
    api_key text NOT NULL DEFAULT '',
    key_last4 text NOT NULL DEFAULT '',
    daily_cap bigint NOT NULL DEFAULT 500 CHECK (daily_cap >= 0),
    countries text NOT NULL DEFAULT '',
    set_at timestamptz NOT NULL DEFAULT now()
);

-- Addresses picked from a provider on one day (UTC), against `daily_cap`.
CREATE TABLE address_usage (
    store_id text NOT NULL REFERENCES store (id),
    day date NOT NULL,
    picks bigint NOT NULL,
    PRIMARY KEY (store_id, day)
);
