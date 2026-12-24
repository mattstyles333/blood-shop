-- Customer groups, and a range only some buyers may see and buy.
CREATE TABLE customer_group (
    store_id text NOT NULL REFERENCES store (id),
    id text NOT NULL DEFAULT new_id('cgrp'),
    code text NOT NULL CHECK (code <> ''),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, id),
    UNIQUE (store_id, code)
);

CREATE TABLE customer_group_member (
    store_id text NOT NULL,
    group_id text NOT NULL,
    company_id text,
    customer_id text,
    CHECK ((company_id IS NULL) <> (customer_id IS NULL)),
    UNIQUE NULLS NOT DISTINCT (store_id, group_id, company_id, customer_id),
    FOREIGN KEY (store_id, group_id) REFERENCES customer_group (store_id, id) ON DELETE CASCADE,
    FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE,
    FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE
);

-- A product or a collection in any range is shown only to those a range that holds it names.
CREATE TABLE own_range (
    store_id text NOT NULL REFERENCES store (id),
    key text NOT NULL CHECK (key <> ''),
    name text NOT NULL,
    products text[] NOT NULL DEFAULT '{}',
    collections text[] NOT NULL DEFAULT '{}',
    companies text[] NOT NULL DEFAULT '{}',
    groups text[] NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, key)
);

-- Whether a range names this buyer: their approved company, or a group their company or they are in.
CREATE FUNCTION range_names(p_store text, p_companies text[], p_groups text[], p_company text, p_customer text) RETURNS boolean
LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM company c WHERE c.store_id = p_store AND c.id = p_company AND c.status = 'approved'
            AND c.id = ANY (p_companies))
        OR EXISTS (SELECT 1 FROM customer_group_member m
            WHERE m.store_id = p_store AND m.group_id = ANY (p_groups)
                AND (m.customer_id = p_customer OR EXISTS (SELECT 1 FROM company c WHERE c.store_id = p_store
                    AND c.id = p_company AND c.id = m.company_id AND c.status = 'approved')))
$$;

-- A price list names groups beside companies.
CREATE TABLE price_list_group (
    store_id text NOT NULL,
    price_list_id text NOT NULL,
    group_id text NOT NULL,
    PRIMARY KEY (store_id, price_list_id, group_id),
    FOREIGN KEY (store_id, price_list_id) REFERENCES price_list (store_id, id) ON DELETE CASCADE,
    FOREIGN KEY (store_id, group_id) REFERENCES customer_group (store_id, id) ON DELETE CASCADE
);

-- The book of a buyer: an approved company, or a customer acting for themselves. Their IDs never meet.
CREATE OR REPLACE FUNCTION price_book(p_store text, p_market text, p_company text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT coalesce(string_agg(l.id, ',' ORDER BY l.id), '')
    FROM price_list l
    WHERE l.store_id = p_store AND l.market_id = p_market AND l.status = 'active' AND l.audience = 'companies'
        AND l.id IN (
            SELECT c.price_list_id FROM price_list_company c
            JOIN company co ON co.store_id = c.store_id AND co.id = c.company_id AND co.status = 'approved'
            WHERE c.store_id = p_store AND c.company_id = p_company
            UNION ALL
            SELECT g.price_list_id FROM customer_group_member m
            JOIN price_list_group g ON g.store_id = m.store_id AND g.group_id = m.group_id
            WHERE m.store_id = p_store AND (m.customer_id = p_company OR (m.company_id = p_company AND EXISTS (
                SELECT 1 FROM company co WHERE co.store_id = p_store AND co.id = p_company AND co.status = 'approved'))))
$$;

-- With groups on lists a book crosses the two tables: every list for named buyers is marked.
CREATE OR REPLACE FUNCTION price_mark_books(p_store text, p_lists text[], p_companies text[]) RETURNS void LANGUAGE sql AS $$
    SELECT price_mark_lists(p_store, ARRAY(
        SELECT unnest(p_lists)
        UNION
        SELECT b.price_list_id FROM price_list_company b
            WHERE b.store_id = p_store AND (b.company_id = ANY (p_companies) OR b.company_id IN
                (SELECT a.company_id FROM price_list_company a WHERE a.store_id = p_store AND a.price_list_id = ANY (p_lists)))
        UNION
        SELECT l.id FROM price_list l
            WHERE l.store_id = p_store AND l.audience = 'companies'
                AND EXISTS (SELECT 1 FROM price_list_group g WHERE g.store_id = p_store)))
$$;

-- Once per statement: a list joining or leaving a group, or a member of a group that holds one.
CREATE FUNCTION price_group_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark_lists(s.store_id, ARRAY(
        SELECT l.id FROM price_list l WHERE l.store_id = s.store_id AND l.audience = 'companies'))
    FROM (SELECT DISTINCT c.store_id FROM changed_rows c
        WHERE TG_TABLE_NAME = 'price_list_group'
            OR EXISTS (SELECT 1 FROM price_list_group g WHERE g.store_id = c.store_id)) s;
    RETURN NULL;
END
$$;
CREATE TRIGGER price_list_group_stale_insert AFTER INSERT ON price_list_group
    REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_group_changed();
CREATE TRIGGER price_list_group_stale_delete AFTER DELETE ON price_list_group
    REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_group_changed();
CREATE TRIGGER group_member_price_stale_insert AFTER INSERT ON customer_group_member
    REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_group_changed();
CREATE TRIGGER group_member_price_stale_delete AFTER DELETE ON customer_group_member
    REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_group_changed();
