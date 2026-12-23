SET LOCAL lock_timeout = '5s';
-- Both at once and first, the marks before the rows as the server takes them: a lock is never
-- raised later, where it could deadlock with the job of the server still running. Lists wait until
-- this file is done.
LOCK TABLE price_stale, price_from IN ACCESS EXCLUSIVE MODE;
-- Big price writes no longer work everything out before they answer.
--
-- A stored "from" stays listed while its product waits to be worked out. Each row names the lists
-- it was worked out from, and gives no amount once one of them no longer counts for the reader. A
-- company book keeps only the stretches that differ from the public price.
--
-- Marking tens of thousands of products costs seconds, so a big write marks what changed (a list,
-- or the whole store) and the server marks the products in chunks afterwards.

-- Rows already here stay listed until their product is done again, but for those of products that
-- are waiting now: those were hidden, and stay so.
DELETE FROM price_from f USING price_stale s WHERE s.store_id = f.store_id AND s.product_id = f.product_id;
-- '{old}' is a row of the release before, which does not say which lists it came from. It counts
-- until a list of its market changes in a way that could end it.
ALTER TABLE price_from ADD COLUMN lists text[] NOT NULL DEFAULT '{old}';
CREATE INDEX price_from_old_idx ON price_from (store_id, market_id) WHERE lists = '{old}';
CREATE FUNCTION price_drop_old() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- Marked first, or nothing would ever work them out again (after a rollback these are all the
    -- release before writes). One mark each, not `price_stale_list`, which that release never
    -- reads. And marks before rows, the order the job locks them in.
    PERFORM price_mark(array_agg(OLD.store_id), array_agg(t.product_id))
    FROM (SELECT DISTINCT product_id FROM price_from
        WHERE store_id = OLD.store_id AND market_id = OLD.market_id AND lists = '{old}') t;
    DELETE FROM price_from WHERE store_id = OLD.store_id AND market_id = OLD.market_id AND lists = '{old}';
    RETURN NULL;
END
$$;
CREATE TRIGGER price_list_drop_old AFTER UPDATE ON price_list FOR EACH ROW
    WHEN ((OLD.market_id, OLD.audience, OLD.starts_at, OLD.ends_at, OLD.status)
        IS DISTINCT FROM (NEW.market_id, NEW.audience, NEW.starts_at, NEW.ends_at, NEW.status))
    EXECUTE FUNCTION price_drop_old();
CREATE TRIGGER price_list_drop_old_delete AFTER DELETE ON price_list
    FOR EACH ROW EXECUTE FUNCTION price_drop_old();
-- A server can end while working a product out (a fault is not caught). `tries` counts the claims
-- that brought no result since the product last changed; at 3 it is left alone and reported.
ALTER TABLE price_stale ADD COLUMN tries integer NOT NULL DEFAULT 0;

-- Products a server was working out and may not have come back from. A write leaves these to the
-- job, and the job takes them one at a time. No foreign keys: the product may not be committed yet.
CREATE TABLE price_try (
    store_id text NOT NULL,
    product_id text NOT NULL,
    CONSTRAINT price_try_pkey PRIMARY KEY (store_id, product_id)
);

-- The product a write is working out, by hash; 0 when none. A sequence, because `setval` stays when
-- the write is rolled back. One per store bucket, so stores rarely overwrite each other's note.
DO $$ BEGIN
    FOR i IN 0..63 LOOP
        EXECUTE format('CREATE SEQUENCE price_in_write_%s MINVALUE -9223372036854775808 START 0', i);
    END LOOP;
END $$;
CREATE FUNCTION price_in_write(p_store text) RETURNS regclass LANGUAGE sql STABLE AS $$
    SELECT ('price_in_write_' || (hashtext(p_store) & 63))::regclass
$$;

CREATE OR REPLACE FUNCTION price_mark(p_stores text[], p_products text[]) RETURNS void LANGUAGE sql AS $$
    INSERT INTO price_stale (store_id, product_id)
    SELECT DISTINCT t.s, t.p FROM unnest(p_stores, p_products) AS t(s, p) ORDER BY 1, 2
    ON CONFLICT (store_id, product_id) DO UPDATE SET cause = NULL, failed_at = NULL, retry_at = '-infinity', tries = 0
$$;

-- `what` is a price list's ID, or '' for every product. `after` is the last product ID done;
-- `again` says it was marked once more on the way, so one more pass follows this one.
CREATE TABLE price_stale_list (
    store_id text NOT NULL,
    what text NOT NULL,
    after text NOT NULL DEFAULT '',
    again boolean NOT NULL DEFAULT false,
    CONSTRAINT price_stale_list_pkey PRIMARY KEY (store_id, what)
);
-- Every product, in the table the release before reads too: a rollback fills the prices again.
INSERT INTO price_stale (store_id, product_id) SELECT store_id, id FROM product
    ON CONFLICT (store_id, product_id) DO UPDATE SET cause = NULL, failed_at = NULL, retry_at = '-infinity';

-- Marking again does not start over, or writes in a row would keep the last products from ever
-- being reached. The server locks the row before it reads `after`, so one of the two waits.
CREATE FUNCTION price_mark_later(p_store text, p_what text[]) RETURNS void LANGUAGE sql AS $$
    INSERT INTO price_stale_list (store_id, what)
    SELECT DISTINCT p_store, w FROM unnest(p_what) w ORDER BY 1, 2
    ON CONFLICT (store_id, what) DO UPDATE SET again = price_stale_list.again OR price_stale_list.after <> ''
$$;

-- More products than this and a write marks the list or the store instead of each product.
CREATE FUNCTION price_marks_at_once() RETURNS integer LANGUAGE sql IMMUTABLE AS $$ SELECT 2000 $$;

CREATE OR REPLACE FUNCTION price_mark_lists(p_store text, p_lists text[]) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    products text[];
BEGIN
    SELECT coalesce(array_agg(t.p), '{}') INTO products FROM (
        SELECT v.product_id AS p FROM price x
            JOIN variant v ON v.store_id = x.store_id AND v.id = x.variant_id
            WHERE x.store_id = p_store AND x.price_list_id = ANY (p_lists)
        UNION
        SELECT pr.id FROM config_price x
            JOIN product pr ON pr.store_id = x.store_id AND pr.configurator_id = x.configurator_id
            WHERE x.store_id = p_store AND x.price_list_id = ANY (p_lists)
        LIMIT price_marks_at_once() + 1
    ) t;
    IF cardinality(products) > price_marks_at_once() THEN
        PERFORM price_mark_later(p_store, p_lists);
    ELSE
        PERFORM price_mark(array_fill(p_store, ARRAY[cardinality(products)]), products);
    END IF;
END
$$;

-- Price rows. Taking many away marks the store: a product that lost its price in a list can no
-- longer be found through that list.
CREATE OR REPLACE FUNCTION price_rows_changed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    one record;
BEGIN
    FOR one IN SELECT store_id, count(*) AS n, array_agg(DISTINCT price_list_id) AS lists FROM changed_rows GROUP BY store_id LOOP
        IF one.n <= price_marks_at_once() THEN
            PERFORM price_mark(array_agg(v.store_id), array_agg(v.product_id))
            FROM (SELECT DISTINCT variant_id FROM changed_rows WHERE store_id = one.store_id) c
            JOIN variant v ON v.store_id = one.store_id AND v.id = c.variant_id;
        ELSIF TG_OP = 'DELETE' THEN
            PERFORM price_mark_later(one.store_id, ARRAY['']);
        ELSE
            PERFORM price_mark_later(one.store_id, one.lists);
        END IF;
    END LOOP;
    RETURN NULL;
END
$$;

CREATE OR REPLACE FUNCTION config_price_rows_changed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    one record;
    products text[];
BEGIN
    FOR one IN SELECT store_id, array_agg(DISTINCT price_list_id) AS lists, array_agg(DISTINCT configurator_id) AS configurators
            FROM changed_rows GROUP BY store_id LOOP
        SELECT coalesce(array_agg(t.id), '{}') INTO products FROM (SELECT id FROM product
            WHERE store_id = one.store_id AND configurator_id = ANY (one.configurators)
            LIMIT price_marks_at_once() + 1) t;
        IF cardinality(products) <= price_marks_at_once() THEN
            PERFORM price_mark(array_fill(one.store_id, ARRAY[cardinality(products)]), products);
        ELSIF TG_OP = 'DELETE' THEN
            PERFORM price_mark_later(one.store_id, ARRAY['']);
        ELSE
            PERFORM price_mark_later(one.store_id, one.lists);
        END IF;
    END LOOP;
    RETURN NULL;
END
$$;

-- Every product of the store, or of one of its configurators.
CREATE FUNCTION price_mark_all(p_store text, p_configurator text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    products text[];
BEGIN
    SELECT coalesce(array_agg(t.id), '{}') INTO products FROM (SELECT id FROM product
        WHERE store_id = p_store AND (p_configurator IS NULL OR configurator_id = p_configurator)
        LIMIT price_marks_at_once() + 1) t;
    IF cardinality(products) > price_marks_at_once() THEN
        PERFORM price_mark_later(p_store, ARRAY['']);
    ELSE
        PERFORM price_mark(array_fill(p_store, ARRAY[cardinality(products)]), products);
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION price_currency_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM price_mark_all(OLD.store_id, NULL);
    ELSE
        PERFORM price_mark_all(NEW.store_id, NULL);
    END IF;
    RETURN NULL;
END
$$;

CREATE OR REPLACE FUNCTION price_configurator_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark_all(NEW.store_id, NEW.id);
    RETURN NULL;
END
$$;

-- How many products are still to be worked out; at most, while a list or the store is marked.
CREATE FUNCTION price_waiting(p_store text) RETURNS bigint LANGUAGE sql STABLE AS $$
    SELECT least(
        (SELECT count(*) FROM price_stale WHERE store_id = p_store AND cause IS NULL AND tries < 3)
            + coalesce((SELECT max((SELECT count(*) FROM product p WHERE p.store_id = l.store_id AND (l.again OR p.id > l.after)))
                FROM price_stale_list l WHERE l.store_id = p_store), 0),
        (SELECT count(*) FROM product WHERE store_id = p_store))
$$;

-- The same signature and columns as before. The lists that count now for this market and buyer
-- are found once per call; a row worked out from any other gives no amount. The public row stands
-- in only where the buyer's book has no row at all for this moment.
CREATE OR REPLACE FUNCTION price_listed(p_store text, p_market text, p_currency text, p_company text, p_see boolean, p_now timestamptz)
RETURNS TABLE (product_id text, status text, amount bigint, compare_at bigint, min_quantity integer)
LANGUAGE sql STABLE AS $$
    WITH buyer AS MATERIALIZED (SELECT price_book(p_store, p_market, p_company) AS book),
    counting AS MATERIALIZED (
        SELECT coalesce(array_agg(l.id), '{}') || '{old}'::text[] AS ids FROM price_list l
        WHERE l.store_id = p_store AND l.market_id = p_market AND l.status = 'active'
            AND (l.starts_at IS NULL OR l.starts_at <= p_now) AND (l.ends_at IS NULL OR p_now < l.ends_at)
            AND (l.audience = 'everyone' OR l.id = ANY (string_to_array((SELECT book FROM buyer), ',')))
    )
    SELECT f.product_id,
        CASE WHEN NOT p_see THEN 'sign_in' WHEN f.lists <@ (SELECT ids FROM counting) THEN f.status ELSE 'unpriced' END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.amount END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.compare_at END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.min_quantity ELSE 1 END
    FROM price_from f
    WHERE f.store_id = p_store AND f.market_id = p_market AND f.currency = p_currency AND f.book = ''
        AND f.starts_at <= p_now AND p_now < f.ends_at
        AND NOT EXISTS (SELECT 1 FROM price_from g
            WHERE g.store_id = p_store AND g.market_id = p_market AND g.currency = p_currency
                AND g.book = (SELECT nullif(book, '') FROM buyer) AND g.product_id = f.product_id
                AND g.starts_at <= p_now AND p_now < g.ends_at)
    UNION ALL
    SELECT f.product_id,
        CASE WHEN NOT p_see THEN 'sign_in' WHEN f.lists <@ (SELECT ids FROM counting) THEN f.status ELSE 'unpriced' END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.amount END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.compare_at END,
        CASE WHEN p_see AND f.lists <@ (SELECT ids FROM counting) THEN f.min_quantity ELSE 1 END
    FROM price_from f
    WHERE f.store_id = p_store AND f.market_id = p_market AND f.currency = p_currency
        AND f.book = (SELECT nullif(book, '') FROM buyer)
        AND f.starts_at <= p_now AND p_now < f.ends_at
$$;

-- Last, because both lock `store`, which every request reads: held only until the commit.
-- A mark per store, which only this release reads: the release before keeps working the marks
-- above while the new server starts, and writes rows that name no lists. Those are done again.
INSERT INTO price_stale_list (store_id, what) SELECT id, '' FROM store;
ALTER TABLE price_stale_list ADD CONSTRAINT price_stale_list_store_fkey FOREIGN KEY (store_id) REFERENCES store (id);
-- The product's key already names the store, and checking both for every row is slow.
ALTER TABLE price_from DROP CONSTRAINT price_from_store_fkey;
