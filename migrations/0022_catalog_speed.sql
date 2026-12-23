-- What product lists read: a narrow row per product and the values its filters and facets count,
-- both kept by triggers, so that whatever writes a product or a variant keeps them in its own
-- transaction.

-- The previous release serves meanwhile. Its catalogue writes wait from here on, before they lock
-- any row, so that none can deadlock with the filling below. Reads go on, and so do the foreign key
-- checks of carts, orders and stock on `variant`. A write that takes too long to finish fails this
-- migration instead, to be run again.
SET LOCAL lock_timeout = '5s';
LOCK TABLE product IN EXCLUSIVE MODE;
LOCK TABLE variant IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE product_row (
    store_id text NOT NULL CONSTRAINT product_row_store_fkey REFERENCES store (id),
    id text NOT NULL,
    -- The small number `product_facet` names the product by. Ascends with `id` for what was here.
    n integer GENERATED ALWAYS AS IDENTITY,
    status text NOT NULL,
    kind text NOT NULL,
    all_storefronts boolean NOT NULL,
    brand text,
    rank integer NOT NULL,
    title text NOT NULL,
    title_fold text NOT NULL,
    created_at timestamptz NOT NULL,
    CONSTRAINT product_row_pkey PRIMARY KEY (store_id, id),
    CONSTRAINT product_row_n_key UNIQUE (store_id, n),
    CONSTRAINT product_row_product_fkey FOREIGN KEY (store_id, id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: products.list in its default order.
CREATE INDEX product_row_rank_idx ON product_row (store_id, rank, id);
-- Query: products.list brand=.
CREATE INDEX product_row_brand_idx ON product_row (store_id, brand);
-- Query: products.list q= that is a whole title.
CREATE INDEX product_row_title_idx ON product_row (store_id, md5(title_fold));

-- One value a filter can name. Rows nothing names any more stay; they count for nothing.
CREATE TABLE facet_value (
    n integer GENERATED ALWAYS AS IDENTITY CONSTRAINT facet_value_pkey PRIMARY KEY,
    store_id text NOT NULL CONSTRAINT facet_value_store_fkey REFERENCES store (id),
    code text NOT NULL,
    value text NOT NULL,
    -- The value as a number, when it is written as one.
    number numeric,
    CONSTRAINT facet_value_store_id_key UNIQUE (store_id, n)
);
-- A code or a value can be longer than an index entry, so both are found by their digest.
CREATE UNIQUE INDEX facet_value_code_key ON facet_value (store_id, md5(code), md5(value));

-- A product has a value: on itself or an active variant (`attr`), or as an active variant's option.
CREATE TABLE product_facet (
    -- Its two keys below start with the store, so no key of its own to `store`.
    store_id text NOT NULL,
    value_n integer NOT NULL,
    product_n integer NOT NULL,
    attr boolean NOT NULL,
    opt boolean NOT NULL,
    CONSTRAINT product_facet_pkey PRIMARY KEY (store_id, value_n, product_n) INCLUDE (attr, opt),
    CONSTRAINT product_facet_value_fkey FOREIGN KEY (store_id, value_n) REFERENCES facet_value (store_id, n),
    CONSTRAINT product_facet_product_fkey FOREIGN KEY (store_id, product_n) REFERENCES product_row (store_id, n) ON DELETE CASCADE
);
-- Query: writing one product again, and the cascade from product_row.
CREATE INDEX product_facet_product_idx ON product_facet (store_id, product_n);

-- The values of these products, from what is stored now.
CREATE FUNCTION catalog_held(p_store text, p_products text[])
RETURNS TABLE (product_id text, code text, value text, number numeric, attr boolean, opt boolean)
LANGUAGE sql STABLE AS $$
    WITH held AS (
        SELECT p.id, p.attributes FROM product p WHERE p.store_id = p_store AND p.id = ANY (p_products)
        UNION ALL
        SELECT v.product_id, v.attributes FROM variant v
        WHERE v.store_id = p_store AND v.product_id = ANY (p_products) AND v.status = 'active'
    )
    SELECT h.id, a.key, e.v #>> '{}', CASE WHEN jsonb_typeof(e.v) = 'number' THEN (e.v #>> '{}')::numeric END, true, false
    FROM held h
    CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(h.attributes) = 'object' THEN h.attributes ELSE '{}' END) a
    CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(a.value) = 'array' THEN a.value ELSE jsonb_build_array(a.value) END) e (v)
    WHERE jsonb_typeof(e.v) IN ('string', 'number', 'boolean')
    UNION ALL
    SELECT v.product_id, o.key, o.value, NULL, false, true
    FROM variant v
    CROSS JOIN LATERAL jsonb_each_text(CASE WHEN jsonb_typeof(v.options) = 'object' THEN v.options ELSE '{}' END) o
    WHERE v.store_id = p_store AND v.product_id = ANY (p_products) AND v.status = 'active' AND o.value IS NOT NULL
$$;

-- Writes the values of these products of one store again, and only the rows that changed.
CREATE FUNCTION catalog_facets(p_store text, p_products text[]) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    ids text[] := ARRAY(SELECT DISTINCT i FROM unnest(p_products) i ORDER BY i);
    part text[];
    -- Worked out once for both statements below.
    found jsonb;
BEGIN
    -- In one order, so two writers of one product's variants take turns: the second reads what the
    -- first committed. All of them before the first slice: the slices raise `catalog_version`, and a
    -- writer that held it while waiting for a product would deadlock with that product's `PUT`.
    -- Locking keeps no rows, so it costs no memory.
    PERFORM 1 FROM product p WHERE p.store_id = p_store AND p.id = ANY (ids) ORDER BY p.id FOR NO KEY UPDATE;
    -- A thousand products at a time: what is held of them stays small, whatever the write names.
    FOR at IN 0 .. (cardinality(ids) - 1) / 1000 LOOP
    part := ids[at * 1000 + 1 : (at + 1) * 1000];
    SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]') INTO found FROM catalog_held(p_store, part) c;

    INSERT INTO facet_value (store_id, code, value, number)
    SELECT p_store, h.code, h.value, max(h.number)
    FROM jsonb_to_recordset(found) AS h (code text, value text, number numeric)
    WHERE NOT EXISTS (SELECT 1 FROM facet_value f WHERE f.store_id = p_store
        AND md5(f.code) = md5(h.code) AND md5(f.value) = md5(h.value) AND (f.number IS NOT NULL OR h.number IS NULL))
    GROUP BY h.code, h.value ORDER BY h.code, h.value
    ON CONFLICT (store_id, md5(code), md5(value)) DO UPDATE SET number = excluded.number
        WHERE facet_value.number IS NULL AND excluded.number IS NOT NULL;

    -- `held` is read once: on young statistics it would be read again for each known value.
    WITH held AS MATERIALIZED (
        SELECT * FROM jsonb_to_recordset(found) AS f (product_id text, code text, value text, attr boolean, opt boolean)
    ), wanted AS (
        SELECT f.n AS value_n, r.n AS product_n, bool_or(h.attr) AS attr, bool_or(h.opt) AS opt
        FROM held h
        JOIN facet_value f ON f.store_id = p_store AND md5(f.code) = md5(h.code) AND md5(f.value) = md5(h.value)
        JOIN product_row r ON r.store_id = p_store AND r.id = h.product_id
        GROUP BY f.n, r.n
    ), gone AS (
        DELETE FROM product_facet x USING product_row r
        WHERE r.store_id = p_store AND r.id = ANY (part) AND x.store_id = p_store AND x.product_n = r.n
            -- `NOT IN` hashes the wanted rows however many they are; a join could loop over them.
            AND (x.value_n, x.product_n) NOT IN (SELECT w.value_n, w.product_n FROM wanted w)
    )
    INSERT INTO product_facet (store_id, value_n, product_n, attr, opt)
    SELECT p_store, w.value_n, w.product_n, w.attr, w.opt FROM wanted w
    -- Rows that are right already are not offered: `ON CONFLICT` would lock each before leaving it.
    WHERE NOT EXISTS (SELECT 1 FROM product_facet x WHERE x.store_id = p_store AND x.value_n = w.value_n
        AND x.product_n = w.product_n AND x.attr = w.attr AND x.opt = w.opt)
    ON CONFLICT (store_id, value_n, product_n) DO UPDATE SET attr = excluded.attr, opt = excluded.opt
        WHERE (product_facet.attr, product_facet.opt) IS DISTINCT FROM (excluded.attr, excluded.opt);
    END LOOP;
END
$$;

CREATE FUNCTION catalog_product_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO product_row (store_id, id, status, kind, all_storefronts, brand, rank, title, title_fold, created_at)
    VALUES (NEW.store_id, NEW.id, NEW.status, NEW.kind, NEW.all_storefronts, NEW.brand, NEW.rank, NEW.title,
        lower(f_unaccent(NEW.title)), NEW.created_at)
    ON CONFLICT (store_id, id) DO UPDATE SET status = excluded.status, kind = excluded.kind,
        all_storefronts = excluded.all_storefronts, brand = excluded.brand, rank = excluded.rank,
        title = excluded.title, title_fold = excluded.title_fold, created_at = excluded.created_at
    WHERE (product_row.status, product_row.kind, product_row.all_storefronts, product_row.brand, product_row.rank,
            product_row.title, product_row.created_at)
        IS DISTINCT FROM (excluded.status, excluded.kind, excluded.all_storefronts, excluded.brand, excluded.rank,
            excluded.title, excluded.created_at);
    IF TG_OP = 'INSERT' THEN
        PERFORM catalog_facets(NEW.store_id, ARRAY[NEW.id]);
    ELSIF OLD.attributes IS DISTINCT FROM NEW.attributes THEN
        PERFORM catalog_facets(NEW.store_id, ARRAY[NEW.id]);
    END IF;
    RETURN NULL;
END
$$;

-- Once per statement and store.
CREATE FUNCTION catalog_variants_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM catalog_facets(t.store_id, t.ids) FROM (
            SELECT store_id, array_agg(DISTINCT product_id) AS ids FROM new_rows GROUP BY store_id) t;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM catalog_facets(t.store_id, t.ids) FROM (
            SELECT store_id, array_agg(DISTINCT product_id) AS ids FROM old_rows GROUP BY store_id) t;
    ELSE
        PERFORM catalog_facets(t.store_id, t.ids) FROM (
            SELECT store_id, array_agg(DISTINCT product_id) AS ids FROM (
                (SELECT store_id, product_id, id, status, options, attributes FROM old_rows
                    EXCEPT SELECT store_id, product_id, id, status, options, attributes FROM new_rows)
                UNION ALL
                (SELECT store_id, product_id, id, status, options, attributes FROM new_rows
                    EXCEPT SELECT store_id, product_id, id, status, options, attributes FROM old_rows)
            ) changed GROUP BY store_id) t;
    END IF;
    RETURN NULL;
END
$$;

-- Search reads the SKUs of active variants only: a draft or archived one is not for shoppers.
CREATE OR REPLACE FUNCTION refresh_sku_text() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    stores text[];
    products text[];
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM new_rows) AS touched;
    ELSIF TG_OP = 'DELETE' THEN
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM old_rows) AS touched;
    ELSE
        -- A variant that moved counts for the product it left and the one it joined.
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM (
            (SELECT store_id, product_id, id, sku, status FROM old_rows EXCEPT SELECT store_id, product_id, id, sku, status FROM new_rows)
            UNION ALL
            (SELECT store_id, product_id, id, sku, status FROM new_rows EXCEPT SELECT store_id, product_id, id, sku, status FROM old_rows)
        ) AS changed) AS touched;
    END IF;
    -- Lock first, in one order, so the update sees SKUs committed by a writer that held a lock.
    PERFORM 1 FROM product p JOIN unnest(stores, products) AS t(store_id, id)
        ON p.store_id = t.store_id AND p.id = t.id
        ORDER BY p.store_id, p.id FOR NO KEY UPDATE OF p;
    UPDATE product p SET sku_text = coalesce((
        SELECT string_agg(v.sku, ' ' ORDER BY v.sku) FROM variant v
        WHERE v.store_id = p.store_id AND v.product_id = p.id AND v.status = 'active'), '')
    FROM unnest(stores, products) AS t(store_id, id)
    WHERE p.store_id = t.store_id AND p.id = t.id;
    RETURN NULL;
END
$$;

-- What is here before this migration.
INSERT INTO product_row (store_id, id, status, kind, all_storefronts, brand, rank, title, title_fold, created_at)
SELECT store_id, id, status, kind, all_storefronts, brand, rank, title, lower(f_unaccent(title)), created_at
FROM product ORDER BY id;

SELECT catalog_facets(store_id, array_agg(id)) FROM product GROUP BY store_id;

-- Products whose SKUs shrink, and the translated search documents that carry them.
WITH hidden AS (
    SELECT DISTINCT store_id, product_id FROM variant WHERE status <> 'active'
), shrunk AS (
    UPDATE product p SET sku_text = coalesce((
        SELECT string_agg(v.sku, ' ' ORDER BY v.sku) FROM variant v
        WHERE v.store_id = p.store_id AND v.product_id = p.id AND v.status = 'active'), '')
    FROM hidden h WHERE p.store_id = h.store_id AND p.id = h.product_id
    RETURNING p.store_id, p.id, p.title, p.brand, p.description, p.sku_text
)
UPDATE product_search s SET document =
    setweight(to_tsvector(c.cfg, f_unaccent(coalesce(t.fields->>'title', p.title))), 'A')
    || setweight(to_tsvector('simple'::regconfig, f_unaccent(coalesce(p.brand, ''))), 'B')
    || setweight(to_tsvector('simple'::regconfig, p.sku_text), 'B')
    || setweight(to_tsvector(c.cfg, f_unaccent(coalesce(t.fields->>'description', p.description))), 'D')
FROM shrunk p, translation t, LATERAL (SELECT (CASE split_part(t.locale, '-', 1)
    WHEN 'da' THEN 'danish' WHEN 'de' THEN 'german' WHEN 'en' THEN 'english' WHEN 'es' THEN 'spanish'
    WHEN 'fi' THEN 'finnish' WHEN 'fr' THEN 'french' WHEN 'it' THEN 'italian' WHEN 'nl' THEN 'dutch'
    WHEN 'nb' THEN 'norwegian' WHEN 'no' THEN 'norwegian' WHEN 'pt' THEN 'portuguese' WHEN 'sv' THEN 'swedish'
    ELSE 'simple' END)::regconfig AS cfg) c
WHERE s.store_id = p.store_id AND s.product_id = p.id AND t.store_id = s.store_id AND t.resource_type = 'product'
    AND t.resource_id = s.product_id AND t.locale = s.locale;

CREATE TRIGGER product_catalog_insert AFTER INSERT ON product FOR EACH ROW EXECUTE FUNCTION catalog_product_written();
-- Only what `product_row` and the facets copy: a variant write updates its product's SKUs too.
CREATE TRIGGER product_catalog_update AFTER UPDATE ON product FOR EACH ROW
    WHEN ((OLD.status, OLD.kind, OLD.all_storefronts, OLD.brand, OLD.rank, OLD.title, OLD.created_at, OLD.attributes)
        IS DISTINCT FROM (NEW.status, NEW.kind, NEW.all_storefronts, NEW.brand, NEW.rank, NEW.title, NEW.created_at, NEW.attributes))
    EXECUTE FUNCTION catalog_product_written();
CREATE TRIGGER variant_catalog_insert AFTER INSERT ON variant
    REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_variants_written();
CREATE TRIGGER variant_catalog_update AFTER UPDATE ON variant
    REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_variants_written();
CREATE TRIGGER variant_catalog_delete AFTER DELETE ON variant
    REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_variants_written();

-- A number every write to what an unfiltered list counts raises, in its own transaction, and the
-- counts last made, each with the number it was made at. A row that is behind is made again.
CREATE TABLE catalog_version (
    store_id text CONSTRAINT catalog_version_pkey PRIMARY KEY CONSTRAINT catalog_version_store_fkey REFERENCES store (id),
    n bigint NOT NULL,
    -- The transaction that raised it last: one raise is enough for all a transaction writes.
    xid xid8 NOT NULL DEFAULT pg_current_xact_id()
);
CREATE TABLE catalog_counts (
    store_id text NOT NULL CONSTRAINT catalog_counts_store_fkey REFERENCES store (id),
    storefront_id text NOT NULL,
    n bigint NOT NULL,
    facets text NOT NULL,
    CONSTRAINT catalog_counts_pkey PRIMARY KEY (store_id, storefront_id)
);
CREATE FUNCTION catalog_counted_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO catalog_version (store_id, n)
    SELECT DISTINCT store_id, 1 FROM changed_rows ORDER BY store_id
    ON CONFLICT (store_id) DO UPDATE SET n = catalog_version.n + 1, xid = excluded.xid
        WHERE catalog_version.xid <> excluded.xid;
    RETURN NULL;
END
$$;
DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['product_row', 'product_facet', 'product_storefront', 'attribute'] LOOP
        EXECUTE format('CREATE TRIGGER %I AFTER INSERT ON %I REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_counted_changed()', t || '_counted_insert', t);
        EXECUTE format('CREATE TRIGGER %I AFTER UPDATE ON %I REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_counted_changed()', t || '_counted_update', t);
        EXECUTE format('CREATE TRIGGER %I AFTER DELETE ON %I REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION catalog_counted_changed()', t || '_counted_delete', t);
    END LOOP;
END
$$;

ANALYZE product_row;
ANALYZE facet_value;
ANALYZE product_facet;
