SET LOCAL lock_timeout = '5s';
-- The stored "from" price of each product, and what has to be worked out again.
--
-- A book is what one kind of buyer sees: '' for everyone, else the sorted IDs of the active company
-- lists a company is on, joined by ','. Companies on the same lists share a book. A company's book
-- holds only the products those lists price; every other product is read from ''.
--
-- Rows are stretches of time: a sale that starts at midnight is already written, so nobody has to
-- write anything then. The server writes them in the transaction that changes a price.

CREATE TABLE price_from (
    store_id text NOT NULL CONSTRAINT price_from_store_fkey REFERENCES store (id),
    market_id text NOT NULL,
    currency text NOT NULL,
    book text NOT NULL,
    product_id text NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    status text NOT NULL CONSTRAINT price_from_status_check CHECK (status IN ('priced', 'from', 'on_request', 'unpriced')),
    amount bigint,
    compare_at bigint,
    min_quantity integer NOT NULL,
    CONSTRAINT price_from_pkey PRIMARY KEY (store_id, market_id, currency, book, product_id, starts_at),
    CONSTRAINT price_from_amount_check CHECK ((amount IS NOT NULL) = (status IN ('priced', 'from'))),
    CONSTRAINT price_from_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id) ON DELETE CASCADE,
    CONSTRAINT price_from_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: a list sorted or filtered by price.
CREATE INDEX price_from_sort_idx ON price_from (store_id, market_id, currency, book, amount, product_id);
-- Query: writing one product again.
CREATE INDEX price_from_product_idx ON price_from (store_id, product_id);

-- Products whose rows in price_from are out of date. They are hidden from price_listed until the
-- server has worked them out again. A row may name a product that no longer exists. One that could
-- not be worked out keeps its row with the cause, and is tried again at retry_at.
CREATE TABLE price_stale (
    store_id text NOT NULL CONSTRAINT price_stale_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    cause text,
    failed_at timestamptz,
    retry_at timestamptz NOT NULL DEFAULT '-infinity',
    CONSTRAINT price_stale_pkey PRIMARY KEY (store_id, product_id)
);

-- Marking locks an existing mark too, so that the server, which deletes marks before it reads
-- prices, waits for a writer that has not committed.
CREATE FUNCTION price_mark(p_stores text[], p_products text[]) RETURNS void LANGUAGE sql AS $$
    INSERT INTO price_stale (store_id, product_id)
    SELECT DISTINCT t.s, t.p FROM unnest(p_stores, p_products) AS t(s, p) ORDER BY 1, 2
    ON CONFLICT (store_id, product_id) DO UPDATE SET cause = NULL, failed_at = NULL, retry_at = '-infinity'
$$;

-- Price rows: the products of their variants.
CREATE FUNCTION price_rows_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark(array_agg(v.store_id), array_agg(v.product_id))
    FROM (SELECT DISTINCT store_id, variant_id FROM changed_rows) c
    JOIN variant v ON v.store_id = c.store_id AND v.id = c.variant_id;
    RETURN NULL;
END
$$;
CREATE TRIGGER price_stale_insert AFTER INSERT ON price REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_rows_changed();
CREATE TRIGGER price_stale_update AFTER UPDATE ON price REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_rows_changed();
CREATE TRIGGER price_stale_delete AFTER DELETE ON price REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_rows_changed();

-- Configurator price rows: every product using the configurator.
CREATE FUNCTION config_price_rows_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark(array_agg(p.store_id), array_agg(p.id))
    FROM (SELECT DISTINCT store_id, configurator_id FROM changed_rows) c
    JOIN product p ON p.store_id = c.store_id AND p.configurator_id = c.configurator_id;
    RETURN NULL;
END
$$;
CREATE TRIGGER config_price_stale_insert AFTER INSERT ON config_price REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION config_price_rows_changed();
CREATE TRIGGER config_price_stale_update AFTER UPDATE ON config_price REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION config_price_rows_changed();
CREATE TRIGGER config_price_stale_delete AFTER DELETE ON config_price REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION config_price_rows_changed();

-- Every product any of these lists prices, each marked once.
CREATE FUNCTION price_mark_lists(p_store text, p_lists text[]) RETURNS void LANGUAGE sql AS $$
    SELECT price_mark(array_agg(t.s), array_agg(t.p)) FROM (
        SELECT v.store_id AS s, v.product_id AS p FROM price x
            JOIN variant v ON v.store_id = x.store_id AND v.id = x.variant_id
            WHERE x.store_id = p_store AND x.price_list_id = ANY (p_lists)
        UNION
        SELECT pr.store_id, pr.id FROM config_price x
            JOIN product pr ON pr.store_id = x.store_id AND pr.configurator_id = x.configurator_id
            WHERE x.store_id = p_store AND x.price_list_id = ANY (p_lists)
    ) t
$$;

-- A book is a set of lists, so a change in who is on what moves every product of the changed lists,
-- of every list that shares a company with one, and of the other lists of a company that joined or
-- left.
CREATE FUNCTION price_mark_books(p_store text, p_lists text[], p_companies text[]) RETURNS void LANGUAGE sql AS $$
    SELECT price_mark_lists(p_store, ARRAY(
        SELECT unnest(p_lists)
        UNION
        SELECT b.price_list_id FROM price_list_company b
            WHERE b.store_id = p_store AND (b.company_id = ANY (p_companies) OR b.company_id IN
                (SELECT a.company_id FROM price_list_company a WHERE a.store_id = p_store AND a.price_list_id = ANY (p_lists)))))
$$;

-- A list's market, priority, audience, dates or status. Its rows mark for themselves.
CREATE FUNCTION price_list_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark_books(NEW.store_id, ARRAY[NEW.id], '{}');
    RETURN NULL;
END
$$;
CREATE TRIGGER price_list_stale AFTER UPDATE ON price_list FOR EACH ROW
    WHEN ((OLD.market_id, OLD.priority, OLD.audience, OLD.starts_at, OLD.ends_at, OLD.status, OLD.code)
        IS DISTINCT FROM (NEW.market_id, NEW.priority, NEW.audience, NEW.starts_at, NEW.ends_at, NEW.status, NEW.code))
    EXECUTE FUNCTION price_list_changed();

-- Companies joining and leaving: once per statement, however many there are.
CREATE FUNCTION price_list_company_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark_books(c.store_id, array_agg(DISTINCT c.price_list_id), array_agg(DISTINCT c.company_id))
    FROM changed_rows c GROUP BY c.store_id;
    RETURN NULL;
END
$$;
CREATE TRIGGER price_list_company_stale_insert AFTER INSERT ON price_list_company
    REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_list_company_changed();
CREATE TRIGGER price_list_company_stale_delete AFTER DELETE ON price_list_company
    REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_list_company_changed();

-- A market's currency or a rate: any product of the store may move.
CREATE FUNCTION price_currency_changed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    store text;
BEGIN
    IF TG_OP = 'DELETE' THEN store := OLD.store_id; ELSE store := NEW.store_id; END IF;
    PERFORM price_mark(array_agg(store_id), array_agg(id)) FROM product WHERE store_id = store;
    RETURN NULL;
END
$$;
CREATE TRIGGER market_currency_stale_change AFTER INSERT OR DELETE ON market_currency
    FOR EACH ROW EXECUTE FUNCTION price_currency_changed();
CREATE TRIGGER market_currency_stale_update AFTER UPDATE ON market_currency FOR EACH ROW
    WHEN ((OLD.rate, OLD.round_to, OLD.ending, OLD.status) IS DISTINCT FROM (NEW.rate, NEW.round_to, NEW.ending, NEW.status))
    EXECUTE FUNCTION price_currency_changed();
CREATE TRIGGER market_stale AFTER UPDATE ON market FOR EACH ROW
    WHEN (OLD.currency IS DISTINCT FROM NEW.currency) EXECUTE FUNCTION price_currency_changed();

CREATE FUNCTION price_product_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark(ARRAY[NEW.store_id], ARRAY[NEW.id]);
    RETURN NULL;
END
$$;
CREATE TRIGGER product_price_stale_insert AFTER INSERT ON product FOR EACH ROW EXECUTE FUNCTION price_product_changed();
CREATE TRIGGER product_price_stale_update AFTER UPDATE ON product FOR EACH ROW
    WHEN ((OLD.configurator_id, OLD.configurator_limits, OLD.requires_configuration, OLD.attributes)
        IS DISTINCT FROM (NEW.configurator_id, NEW.configurator_limits, NEW.requires_configuration, NEW.attributes))
    EXECUTE FUNCTION price_product_changed();

CREATE FUNCTION price_variant_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM price_mark(ARRAY[NEW.store_id], ARRAY[NEW.product_id]);
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM price_mark(ARRAY[OLD.store_id], ARRAY[OLD.product_id]);
    ELSE
        PERFORM price_mark(ARRAY[OLD.store_id, NEW.store_id], ARRAY[OLD.product_id, NEW.product_id]);
    END IF;
    RETURN NULL;
END
$$;
CREATE TRIGGER variant_price_stale_change AFTER INSERT OR DELETE ON variant FOR EACH ROW EXECUTE FUNCTION price_variant_changed();
CREATE TRIGGER variant_price_stale_update AFTER UPDATE ON variant FOR EACH ROW
    WHEN ((OLD.status, OLD.attributes, OLD.product_id) IS DISTINCT FROM (NEW.status, NEW.attributes, NEW.product_id))
    EXECUTE FUNCTION price_variant_changed();

CREATE FUNCTION price_configurator_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark(array_agg(store_id), array_agg(id)) FROM product
    WHERE store_id = NEW.store_id AND configurator_id = NEW.id;
    RETURN NULL;
END
$$;
CREATE TRIGGER configurator_price_stale AFTER UPDATE ON configurator FOR EACH ROW
    WHEN (OLD.live_version IS DISTINCT FROM NEW.live_version) EXECUTE FUNCTION price_configurator_changed();

-- The book of a company in a market: '' for none, or for a company that is not approved.
CREATE FUNCTION price_book(p_store text, p_market text, p_company text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT coalesce(string_agg(l.id, ',' ORDER BY l.id), '')
    FROM price_list_company c
    JOIN price_list l ON l.store_id = c.store_id AND l.id = c.price_list_id
    JOIN company co ON co.store_id = c.store_id AND co.id = c.company_id
    WHERE c.store_id = p_store AND c.company_id = p_company AND co.status = 'approved'
        AND l.market_id = p_market AND l.status = 'active' AND l.audience = 'companies'
$$;

-- THE price a list is sorted and filtered by: one row per product that has one, for this market,
-- currency, buyer and moment. A caller who may not see prices gets no amount, so no order and no
-- filter can give one away.
CREATE FUNCTION price_listed(p_store text, p_market text, p_currency text, p_company text, p_see boolean, p_now timestamptz)
RETURNS TABLE (product_id text, status text, amount bigint, compare_at bigint, min_quantity integer)
LANGUAGE sql STABLE AS $$
    SELECT f.product_id,
        CASE WHEN p_see THEN f.status ELSE 'sign_in' END,
        CASE WHEN p_see THEN f.amount END,
        CASE WHEN p_see THEN f.compare_at END,
        CASE WHEN p_see THEN f.min_quantity ELSE 1 END
    FROM price_from f
    WHERE f.store_id = p_store AND f.market_id = p_market AND f.currency = p_currency AND f.book = ''
        AND f.starts_at <= p_now AND p_now < f.ends_at
        AND NOT EXISTS (SELECT 1 FROM price_stale s WHERE s.store_id = p_store AND s.product_id = f.product_id)
        AND NOT EXISTS (SELECT 1 FROM price_from g
            WHERE g.store_id = p_store AND g.market_id = p_market AND g.currency = p_currency
                AND g.book = (SELECT nullif(price_book(p_store, p_market, p_company), '')) AND g.product_id = f.product_id)
    UNION ALL
    SELECT f.product_id,
        CASE WHEN p_see THEN f.status ELSE 'sign_in' END,
        CASE WHEN p_see THEN f.amount END,
        CASE WHEN p_see THEN f.compare_at END,
        CASE WHEN p_see THEN f.min_quantity ELSE 1 END
    FROM price_from f
    WHERE f.store_id = p_store AND f.market_id = p_market AND f.currency = p_currency
        AND f.book = (SELECT nullif(price_book(p_store, p_market, p_company), ''))
        AND f.starts_at <= p_now AND p_now < f.ends_at
        AND NOT EXISTS (SELECT 1 FROM price_stale s WHERE s.store_id = p_store AND s.product_id = f.product_id)
$$;

-- What `product` conditions of a configurator read: a variant's attributes over its product's, each
-- as a list of texts. The product page and the stored price build their facts from this.
CREATE FUNCTION price_attributes(p_product jsonb, p_variant jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(jsonb_object_agg(a.key, CASE WHEN jsonb_typeof(a.value) = 'array'
            THEN (SELECT coalesce(jsonb_agg(x), '[]') FROM jsonb_array_elements_text(a.value) x WHERE x IS NOT NULL)
            ELSE jsonb_build_array(a.value #>> '{}') END), '{}')
    FROM jsonb_each(coalesce(p_product, '{}') || coalesce(p_variant, '{}')) a
    WHERE jsonb_typeof(a.value) <> 'null'
$$;

-- What is here before this migration has to be worked out once.
INSERT INTO price_stale (store_id, product_id) SELECT store_id, id FROM product;
