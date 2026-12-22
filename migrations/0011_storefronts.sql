SET LOCAL lock_timeout = '5s';

-- Storefronts: one site or channel of a store. Every store gets `main`, which has all its markets.

-- For columns that are set when a row is made and never after. The argument is the constraint
-- name reported; each trigger says in its WHEN clause which change it refuses.
CREATE FUNCTION refuse_fixed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION '% of % never changes once set', TG_ARGV[0], TG_TABLE_NAME
        USING ERRCODE = 'check_violation', CONSTRAINT = TG_ARGV[0];
END
$$;

-- The language the catalogue is written in (BCP 47).
ALTER TABLE store ADD COLUMN locale text NOT NULL DEFAULT 'en';
ALTER TABLE store DISABLE TRIGGER store_updated_at;
UPDATE store s SET locale = m.locale FROM market m WHERE m.store_id = s.id AND m.is_default;
ALTER TABLE store ENABLE TRIGGER store_updated_at;

CREATE TABLE storefront (
    id text CONSTRAINT storefront_pkey PRIMARY KEY DEFAULT new_id('sf'),
    store_id text NOT NULL CONSTRAINT storefront_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    kind text NOT NULL DEFAULT 'both' CONSTRAINT storefront_kind_check CHECK (kind IN ('retail', 'trade', 'both')),
    status text NOT NULL DEFAULT 'active' CONSTRAINT storefront_status_check CHECK (status IN ('active', 'disabled')),
    -- The origins it is served from, the main one first.
    urls text[] NOT NULL DEFAULT '{}',
    -- One of this storefront's own markets; null until it has one. So it is written last: the
    -- storefront, its storefront_market rows, then this.
    default_market_id text,
    locales text[] NOT NULL DEFAULT '{}',
    sign_up text NOT NULL DEFAULT 'open' CONSTRAINT storefront_sign_up_check CHECK (sign_up IN ('open', 'invite_only')),
    profile_fields jsonb NOT NULL DEFAULT '[]' CONSTRAINT storefront_profile_fields_check CHECK (jsonb_typeof(profile_fields) = 'array'),
    -- Lies over store.settings field by field.
    settings jsonb NOT NULL DEFAULT '{}' CONSTRAINT storefront_settings_check CHECK (jsonb_typeof(settings) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT storefront_store_id_key UNIQUE (store_id, id),
    CONSTRAINT storefront_code_key UNIQUE (store_id, code)
);
CREATE TRIGGER storefront_updated_at BEFORE UPDATE ON storefront FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE storefront_market (
    store_id text NOT NULL CONSTRAINT storefront_market_store_fkey REFERENCES store (id),
    storefront_id text NOT NULL,
    market_id text NOT NULL,
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT storefront_market_pkey PRIMARY KEY (store_id, storefront_id, market_id),
    CONSTRAINT storefront_market_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE,
    CONSTRAINT storefront_market_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id) ON DELETE CASCADE
);
-- Query: the storefronts of a market, and the market's deletion.
CREATE INDEX storefront_market_market_idx ON storefront_market (store_id, market_id);

ALTER TABLE storefront ADD CONSTRAINT storefront_default_market_fkey FOREIGN KEY (store_id, id, default_market_id)
    REFERENCES storefront_market (store_id, storefront_id, market_id) ON DELETE SET NULL (default_market_id);

INSERT INTO storefront (store_id, code, name, locales)
SELECT s.id, 'main', s.name,
    ARRAY(SELECT DISTINCT m.locale FROM market m WHERE m.store_id = s.id ORDER BY 1)
FROM store s;

INSERT INTO storefront_market (store_id, storefront_id, market_id, position)
SELECT m.store_id, f.id, m.id, row_number() OVER (PARTITION BY m.store_id ORDER BY m.is_default DESC, m.code)
FROM market m JOIN storefront f ON f.store_id = m.store_id AND f.code = 'main';
UPDATE storefront f SET default_market_id = (SELECT m.id FROM market m WHERE m.store_id = f.store_id
    ORDER BY m.is_default DESC, m.status = 'active' DESC, m.code LIMIT 1);

-- A publishable key belongs to one storefront; a secret key covers the store.
ALTER TABLE api_key ADD COLUMN storefront_id text;
ALTER TABLE api_key DISABLE TRIGGER api_key_updated_at;
UPDATE api_key k SET storefront_id = f.id FROM storefront f
    WHERE k.kind = 'publishable' AND f.store_id = k.store_id AND f.code = 'main';
ALTER TABLE api_key ENABLE TRIGGER api_key_updated_at;
ALTER TABLE api_key
    ADD CONSTRAINT api_key_storefront_check CHECK ((kind = 'publishable') = (storefront_id IS NOT NULL)),
    ADD CONSTRAINT api_key_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id);

-- What a storefront sells: everything with all_storefronts, else its rows below.
ALTER TABLE product ADD COLUMN all_storefronts boolean NOT NULL DEFAULT true;
ALTER TABLE collection ADD COLUMN all_storefronts boolean NOT NULL DEFAULT true;

CREATE TABLE product_storefront (
    store_id text NOT NULL CONSTRAINT product_storefront_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    storefront_id text NOT NULL,
    CONSTRAINT product_storefront_pkey PRIMARY KEY (store_id, product_id, storefront_id),
    CONSTRAINT product_storefront_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE,
    CONSTRAINT product_storefront_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE
);
-- Query: products.list of a storefront, the products limited to it.
CREATE INDEX product_storefront_storefront_idx ON product_storefront (store_id, storefront_id, product_id);

CREATE TABLE collection_storefront (
    store_id text NOT NULL CONSTRAINT collection_storefront_store_fkey REFERENCES store (id),
    collection_id text NOT NULL,
    storefront_id text NOT NULL,
    CONSTRAINT collection_storefront_pkey PRIMARY KEY (store_id, collection_id, storefront_id),
    CONSTRAINT collection_storefront_collection_fkey FOREIGN KEY (store_id, collection_id) REFERENCES collection (store_id, id) ON DELETE CASCADE,
    CONSTRAINT collection_storefront_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE
);
-- Query: collections.list of a storefront, the collections limited to it.
CREATE INDEX collection_storefront_storefront_idx ON collection_storefront (store_id, storefront_id, collection_id);

-- Null is every storefront. The storefront's own row wins over a shared one.
ALTER TABLE page ADD COLUMN storefront_id text,
    ADD CONSTRAINT page_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE,
    DROP CONSTRAINT page_handle_key,
    ADD CONSTRAINT page_handle_key UNIQUE NULLS NOT DISTINCT (store_id, handle, storefront_id);
ALTER TABLE menu ADD COLUMN storefront_id text,
    ADD CONSTRAINT menu_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE,
    DROP CONSTRAINT menu_handle_key,
    ADD CONSTRAINT menu_handle_key UNIQUE NULLS NOT DISTINCT (store_id, handle, storefront_id);
ALTER TABLE redirect ADD COLUMN storefront_id text,
    ADD CONSTRAINT redirect_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE,
    DROP CONSTRAINT redirect_from_path_key,
    ADD CONSTRAINT redirect_from_path_key UNIQUE NULLS NOT DISTINCT (store_id, from_path, storefront_id);
-- No cascade: a discount of a removed storefront must not become a discount of all of them.
ALTER TABLE discount ADD COLUMN storefront_id text,
    ADD CONSTRAINT discount_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id);
