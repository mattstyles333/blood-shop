-- Stores, keys, markets, tax rates, number counters and the private-read log.

CREATE TABLE store (
    id text CONSTRAINT store_pkey PRIMARY KEY DEFAULT new_id('store'),
    -- A store is its own tenant: present so that every table carries store_id.
    store_id text NOT NULL GENERATED ALWAYS AS (id) STORED,
    handle text NOT NULL CONSTRAINT store_handle_key UNIQUE,
    name text NOT NULL,
    settings jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE api_key (
    id text CONSTRAINT api_key_pkey PRIMARY KEY DEFAULT new_id('key'),
    store_id text NOT NULL CONSTRAINT api_key_store_fkey REFERENCES store (id),
    kind text NOT NULL CONSTRAINT api_key_kind_check CHECK (kind IN ('publishable', 'secret')),
    name text NOT NULL,
    token_hash bytea NOT NULL CONSTRAINT api_key_token_hash_key UNIQUE,
    last4 text NOT NULL,
    scopes text[] NOT NULL DEFAULT '{}' CONSTRAINT api_key_scopes_check CHECK (scopes <@ ARRAY['read', 'write', 'private']),
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
-- Query: admin list of a store's keys.
CREATE INDEX api_key_list_idx ON api_key (store_id, created_at);

CREATE TABLE market (
    id text CONSTRAINT market_pkey PRIMARY KEY DEFAULT new_id('mkt'),
    store_id text NOT NULL CONSTRAINT market_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    currency text NOT NULL CONSTRAINT market_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    locale text NOT NULL,
    countries text[] NOT NULL CONSTRAINT market_countries_check CHECK (cardinality(countries) > 0 AND all_countries(countries)),
    tax_inclusive boolean NOT NULL,
    price_access text NOT NULL DEFAULT 'public' CONSTRAINT market_price_access_check CHECK (price_access IN ('public', 'signed_in', 'approved_company')),
    is_default boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'active' CONSTRAINT market_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT market_store_id_key UNIQUE (store_id, id),
    CONSTRAINT market_code_key UNIQUE (store_id, code)
);

CREATE TABLE tax_rate (
    id text CONSTRAINT tax_rate_pkey PRIMARY KEY DEFAULT new_id('tax'),
    store_id text NOT NULL CONSTRAINT tax_rate_store_fkey REFERENCES store (id),
    country text NOT NULL CONSTRAINT tax_rate_country_check CHECK (country ~ '^[A-Z]{2}$'),
    region text,
    tax_class text NOT NULL,
    rate_ppm integer NOT NULL CONSTRAINT tax_rate_rate_check CHECK (rate_ppm BETWEEN 0 AND 1000000),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    -- A null region is the country's own row, and there is only one.
    -- Also serves the rate lookup by country (carts.get, checkout).
    CONSTRAINT tax_rate_place_key UNIQUE NULLS NOT DISTINCT (store_id, country, tax_class, region)
);

CREATE TABLE counter (
    store_id text NOT NULL CONSTRAINT counter_store_fkey REFERENCES store (id),
    name text NOT NULL,
    value bigint NOT NULL DEFAULT 0 CONSTRAINT counter_value_check CHECK (value >= 0),
    CONSTRAINT counter_pkey PRIMARY KEY (store_id, name)
);

CREATE TABLE private_access (
    id text CONSTRAINT private_access_pkey PRIMARY KEY DEFAULT new_id('pacc'),
    store_id text NOT NULL CONSTRAINT private_access_store_fkey REFERENCES store (id),
    actor text NOT NULL,
    subject text NOT NULL,
    reason text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
);
-- Query: who read this subject's private data, newest first.
CREATE INDEX private_access_subject_idx ON private_access (store_id, subject, at DESC);
