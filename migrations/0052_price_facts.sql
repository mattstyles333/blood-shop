SET LOCAL lock_timeout = '5s';
-- The two price facts EU and UK law asks for: the price per unit of measure, and the lowest price
-- of the 30 days before a reduction.

ALTER TABLE variant
    ADD COLUMN measure_amount numeric(12, 3),
    ADD COLUMN measure_unit text,
    ADD COLUMN measure_per integer,
    ADD CONSTRAINT variant_measure_check CHECK (
        (measure_amount IS NULL) = (measure_unit IS NULL)
        AND (measure_per IS NULL OR measure_unit IS NOT NULL)
        AND measure_amount > 0 AND measure_amount <= 1000000
        AND measure_unit IN ('ml', 'l', 'g', 'kg', 'cm', 'm', 'm2', 'piece')
        AND measure_per BETWEEN 1 AND 100000);

-- Null: shown when the market has a country of the EU.
ALTER TABLE market ADD COLUMN show_lowest_price boolean;

CREATE FUNCTION price_shows_lowest(p_countries text[], p_said boolean) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(p_said, p_countries && ARRAY['AT','BE','BG','CY','CZ','DE','DK','EE','ES','FI','FR','GR','HR','HU',
        'IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK'])
$$;

-- What everyone could buy one of a variant for, over time. `amount` is null while it could not be
-- bought; `reduced` while a former price stood beside it. Periods of one variant, market and
-- currency follow each other without overlap; later ones are prices already scheduled.
CREATE TABLE price_seen (
    store_id text NOT NULL CONSTRAINT price_seen_store_fkey REFERENCES store (id),
    market_id text NOT NULL,
    currency text NOT NULL,
    variant_id text NOT NULL,
    since timestamptz NOT NULL,
    until timestamptz,
    amount bigint,
    reduced boolean NOT NULL,
    CONSTRAINT price_seen_pkey PRIMARY KEY (store_id, variant_id, market_id, currency, since),
    CONSTRAINT price_seen_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id) ON DELETE CASCADE,
    CONSTRAINT price_seen_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE
);

-- Puts the periods of `p_rows` in place of what was expected from their first moment on, for each
-- variant, market and currency in them. A period that goes on as before keeps its start, and only
-- what differs is written. Periods ended more than a year ago go.
CREATE FUNCTION price_see(p_store text, p_rows jsonb) RETURNS void LANGUAGE sql AS $$
    WITH new AS MATERIALIZED (
        SELECT x.market_id, x.currency, x.variant_id,
            'epoch'::timestamptz + x.starts_us * interval '1 microsecond' AS since,
            'epoch'::timestamptz + x.ends_us * interval '1 microsecond' AS until,
            x.amount, x.reduced,
            x.starts_us = min(x.starts_us) OVER (PARTITION BY x.market_id, x.currency, x.variant_id) AS first
        FROM jsonb_to_recordset(p_rows) AS x(market_id text, currency text, variant_id text, starts_us bigint,
            ends_us bigint, amount bigint, reduced boolean)
        WHERE EXISTS (SELECT 1 FROM variant v WHERE v.store_id = p_store AND v.id = x.variant_id)
    ), desired AS MATERIALIZED (
        SELECT n.market_id, n.currency, n.variant_id, coalesce(c.since, n.since) AS since, n.until, n.amount, n.reduced
        FROM new n LEFT JOIN price_seen c ON n.first AND c.store_id = p_store AND c.variant_id = n.variant_id
            AND c.market_id = n.market_id AND c.currency = n.currency AND c.since < n.since
            AND (c.until IS NULL OR c.until > n.since) AND c.amount IS NOT DISTINCT FROM n.amount AND c.reduced = n.reduced
    ), gone AS (
        DELETE FROM price_seen s USING new f
        WHERE f.first AND s.store_id = p_store AND s.variant_id = f.variant_id AND s.market_id = f.market_id
            AND s.currency = f.currency AND (s.since >= f.since OR s.until < f.since - interval '1 year')
            AND NOT EXISTS (SELECT 1 FROM desired d WHERE d.variant_id = s.variant_id AND d.market_id = s.market_id
                AND d.currency = s.currency AND d.since = s.since)
    ), cut AS (
        UPDATE price_seen s SET until = f.since FROM new f
        WHERE f.first AND s.store_id = p_store AND s.variant_id = f.variant_id AND s.market_id = f.market_id
            AND s.currency = f.currency AND s.since < f.since AND (s.until IS NULL OR s.until > f.since)
            AND NOT EXISTS (SELECT 1 FROM desired d WHERE d.variant_id = s.variant_id AND d.market_id = s.market_id
                AND d.currency = s.currency AND d.since = s.since)
    )
    INSERT INTO price_seen AS s (store_id, market_id, currency, variant_id, since, until, amount, reduced)
    SELECT p_store, market_id, currency, variant_id, since, until, amount, reduced FROM desired
    ON CONFLICT (store_id, variant_id, market_id, currency, since)
    DO UPDATE SET until = excluded.until, amount = excluded.amount, reduced = excluded.reduced
    WHERE (s.until, s.amount, s.reduced) IS DISTINCT FROM (excluded.until, excluded.amount, excluded.reduced)
$$;

-- A product that is not active is not for sale: its history has to hear of it.
DROP TRIGGER product_price_stale_update ON product;
CREATE TRIGGER product_price_stale_update AFTER UPDATE ON product FOR EACH ROW
    WHEN ((OLD.configurator_id, OLD.configurator_limits, OLD.requires_configuration, OLD.attributes, OLD.status)
        IS DISTINCT FROM (NEW.configurator_id, NEW.configurator_limits, NEW.requires_configuration, NEW.attributes, NEW.status))
    EXECUTE FUNCTION price_product_changed();

-- The history starts now: every product is worked out once.
SELECT price_mark_later(id, ARRAY['']) FROM store;
