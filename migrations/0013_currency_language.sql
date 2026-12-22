SET LOCAL lock_timeout = '5s';

-- Currencies a market offers beside its own, currencies on prices, and translations.

CREATE TABLE market_currency (
    store_id text NOT NULL CONSTRAINT market_currency_store_fkey REFERENCES store (id),
    market_id text NOT NULL,
    currency text NOT NULL CONSTRAINT market_currency_code_check CHECK (currency ~ '^[A-Z]{3}$'),
    rate numeric(20, 10) NOT NULL CONSTRAINT market_currency_rate_check CHECK (rate > 0),
    -- A converted price goes to the nearest multiple of round_to, less ending.
    round_to integer NOT NULL DEFAULT 1 CONSTRAINT market_currency_round_to_check CHECK (round_to >= 1),
    ending integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'active' CONSTRAINT market_currency_status_check CHECK (status IN ('active', 'disabled')),
    rate_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT market_currency_pkey PRIMARY KEY (store_id, market_id, currency),
    CONSTRAINT market_currency_ending_check CHECK (ending >= 0 AND ending < round_to),
    CONSTRAINT market_currency_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id) ON DELETE CASCADE
);

-- A price row is in its own currency. Existing rows are in their list's market currency.
ALTER TABLE price ADD COLUMN currency text CONSTRAINT price_currency_check CHECK (currency ~ '^[A-Z]{3}$');
UPDATE price p SET currency = m.currency FROM price_list l JOIN market m ON m.store_id = l.store_id AND m.id = l.market_id
    WHERE l.store_id = p.store_id AND l.id = p.price_list_id;
ALTER TABLE price ALTER COLUMN currency SET NOT NULL,
    DROP CONSTRAINT price_pkey,
    ADD CONSTRAINT price_pkey PRIMARY KEY (store_id, price_list_id, variant_id, currency, min_quantity);

ALTER TABLE config_price ADD COLUMN currency text CONSTRAINT config_price_currency_check CHECK (currency ~ '^[A-Z]{3}$');
UPDATE config_price p SET currency = m.currency FROM price_list l JOIN market m ON m.store_id = l.store_id AND m.id = l.market_id
    WHERE l.store_id = p.store_id AND l.id = p.price_list_id;
ALTER TABLE config_price ALTER COLUMN currency SET NOT NULL,
    DROP CONSTRAINT config_price_pkey,
    ADD CONSTRAINT config_price_pkey PRIMARY KEY (store_id, price_list_id, configurator_id, price_key, currency);

-- A rate code may have a row per currency.
ALTER TABLE shipping_rate
    DROP CONSTRAINT shipping_rate_code_key,
    ADD CONSTRAINT shipping_rate_code_key UNIQUE (store_id, zone_id, code, currency);

-- An amount without a currency means nothing. A free-standing minimum takes the store's default.
ALTER TABLE discount DISABLE TRIGGER discount_updated_at;
UPDATE discount d SET currency = coalesce((SELECT m.currency FROM market m WHERE m.store_id = d.store_id
        ORDER BY m.is_default DESC, m.code LIMIT 1), 'XXX')
    WHERE d.currency IS NULL AND d.min_subtotal IS NOT NULL;
ALTER TABLE discount ENABLE TRIGGER discount_updated_at;
ALTER TABLE discount
    DROP CONSTRAINT discount_amount_currency_check,
    ADD CONSTRAINT discount_amount_currency_check CHECK (currency IS NOT NULL OR (kind <> 'amount' AND min_subtotal IS NULL));

-- Texts in other languages, over the catalogue's own. `fields` maps a path to text.
CREATE TABLE translation (
    store_id text NOT NULL CONSTRAINT translation_store_fkey REFERENCES store (id),
    resource_type text NOT NULL CONSTRAINT translation_resource_type_check CHECK (resource_type IN
        ('product', 'collection', 'attribute', 'configurator', 'page', 'menu', 'discount', 'shipping_rate', 'storefront')),
    resource_id text NOT NULL,
    locale text NOT NULL,
    fields jsonb NOT NULL DEFAULT '{}' CONSTRAINT translation_fields_check CHECK (jsonb_typeof(fields) = 'object'),
    -- Per path, the hash of the source text it was made from: a changed source is stale.
    source_hashes jsonb NOT NULL DEFAULT '{}' CONSTRAINT translation_source_hashes_check CHECK (jsonb_typeof(source_hashes) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now(),
    -- Also the lookup for the texts of a page of resources in a locale and its fallback.
    CONSTRAINT translation_pkey PRIMARY KEY (store_id, resource_type, resource_id, locale)
);
CREATE TRIGGER translation_updated_at BEFORE UPDATE ON translation FOR EACH ROW EXECUTE FUNCTION set_updated_at();
-- Query: GET /v1/admin/translations of one locale.
CREATE INDEX translation_locale_idx ON translation (store_id, locale, resource_type, resource_id);

-- One search document per product and locale that has a translation, written by the server.
CREATE TABLE product_search (
    store_id text NOT NULL CONSTRAINT product_search_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    locale text NOT NULL,
    document tsvector NOT NULL,
    CONSTRAINT product_search_pkey PRIMARY KEY (store_id, product_id, locale),
    CONSTRAINT product_search_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: products.list q= in a locale. The index carries store and locale, so that other stores'
-- matches are never read. Ranking still costs by the number of matches: cap them first.
CREATE EXTENSION IF NOT EXISTS btree_gin;
CREATE INDEX product_search_document_idx ON product_search USING gin (store_id, locale, document);

-- A cart's storefront, market and currency. Existing carts are on `main`, in their market's
-- currency and language.
ALTER TABLE cart
    ADD COLUMN storefront_id text,
    ADD COLUMN currency text CONSTRAINT cart_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    ADD COLUMN locale text,
    ADD COLUMN use_credit boolean NOT NULL DEFAULT false,
    -- A one-product cart made for an express wallet. Set at insert.
    ADD COLUMN express boolean NOT NULL DEFAULT false;
ALTER TABLE cart DISABLE TRIGGER cart_updated_at;
UPDATE cart c SET storefront_id = f.id, currency = m.currency, locale = m.locale
    FROM storefront f, market m
    WHERE f.store_id = c.store_id AND f.code = 'main' AND m.store_id = c.store_id AND m.id = c.market_id;
ALTER TABLE cart ENABLE TRIGGER cart_updated_at;
ALTER TABLE cart
    ALTER COLUMN storefront_id SET NOT NULL,
    ALTER COLUMN currency SET NOT NULL,
    ALTER COLUMN locale SET NOT NULL,
    ADD CONSTRAINT cart_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id),
    ADD CONSTRAINT cart_storefront_pair_key UNIQUE (store_id, id, storefront_id);
CREATE TRIGGER cart_storefront_fixed BEFORE UPDATE OF storefront_id ON cart
    FOR EACH ROW WHEN (NEW.storefront_id IS DISTINCT FROM OLD.storefront_id) EXECUTE FUNCTION refuse_fixed('cart_storefront_fixed');
CREATE TRIGGER cart_express_fixed BEFORE UPDATE OF express ON cart
    FOR EACH ROW WHEN (NEW.express IS DISTINCT FROM OLD.express) EXECUTE FUNCTION refuse_fixed('cart_express_fixed');
-- Query: a person's newest open cart for a storefront (and a company). Express carts are left out.
CREATE INDEX cart_newest_open_idx ON cart (store_id, customer_id, storefront_id, updated_at DESC)
    WHERE status = 'open' AND NOT express AND customer_id IS NOT NULL;

-- Checked when a cart takes a market or currency. A market or currency withdrawn later stays on
-- the carts that have it: the server blocks their checkout.
CREATE FUNCTION check_cart_place() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.market_id = OLD.market_id AND NEW.currency = OLD.currency THEN
            RETURN NEW;
        END IF;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM storefront_market
        WHERE store_id = NEW.store_id AND storefront_id = NEW.storefront_id AND market_id = NEW.market_id)
    THEN
        RAISE EXCEPTION 'the market is not on this storefront'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'cart_market_on_storefront';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM market WHERE store_id = NEW.store_id AND id = NEW.market_id AND currency = NEW.currency)
        AND NOT EXISTS (SELECT 1 FROM market_currency
            WHERE store_id = NEW.store_id AND market_id = NEW.market_id AND currency = NEW.currency AND status = 'active')
    THEN
        RAISE EXCEPTION 'the market does not offer this currency'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'cart_currency_offered';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER cart_place BEFORE INSERT OR UPDATE OF market_id, currency ON cart
    FOR EACH ROW EXECUTE FUNCTION check_cart_place();
