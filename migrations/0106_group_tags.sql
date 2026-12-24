-- A customer group filled by a tag, and discounts for named groups only.
SET LOCAL lock_timeout = '5s';

-- Every customer and every company with this tag is in the group, beside those named one by one.
ALTER TABLE customer_group ADD COLUMN tag text CONSTRAINT customer_group_tag_check CHECK (length(tag) BETWEEN 1 AND 64);
CREATE INDEX customer_group_tag_idx ON customer_group (store_id, tag) WHERE tag IS NOT NULL;

-- The groups it is for; empty for everyone. A group a discount names cannot be deleted.
ALTER TABLE discount ADD COLUMN groups text[] NOT NULL DEFAULT '{}';

-- Who is in a group, named or through its tag. Everything that asks reads it here. A company counts
-- only while approved, which the reader checks.
CREATE VIEW group_buyer AS
    SELECT store_id, group_id, 'company' AS kind, company_id AS buyer, false AS by_tag
        FROM customer_group_member WHERE company_id IS NOT NULL
    UNION ALL
    SELECT store_id, group_id, 'customer', customer_id, false
        FROM customer_group_member WHERE customer_id IS NOT NULL
    UNION ALL
    SELECT g.store_id, g.id, t.record_kind, t.record_id, true
        FROM customer_group g JOIN tag t ON t.store_id = g.store_id AND t.tag = g.tag
        WHERE t.record_kind IN ('customer', 'company');

-- Whether one of these buyers (an approved company, or a customer) is in one of these groups.
CREATE FUNCTION in_group(p_store text, p_groups text[], p_buyers text[]) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM group_buyer b
        WHERE b.store_id = p_store AND b.group_id = ANY (p_groups) AND b.buyer = ANY (p_buyers)
            AND (b.kind = 'customer' OR EXISTS (SELECT 1 FROM company c
                WHERE c.store_id = p_store AND c.id = b.buyer AND c.status = 'approved')))
$$;

-- As in 0088, with the members by tag.
CREATE OR REPLACE FUNCTION range_names(p_store text, p_companies text[], p_groups text[], p_company text, p_customer text) RETURNS boolean
LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM company c WHERE c.store_id = p_store AND c.id = p_company AND c.status = 'approved'
            AND c.id = ANY (p_companies))
        OR in_group(p_store, p_groups, ARRAY[p_company, p_customer])
$$;

CREATE OR REPLACE FUNCTION price_book(p_store text, p_market text, p_company text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT coalesce(string_agg(l.id, ',' ORDER BY l.id), '')
    FROM price_list l
    WHERE l.store_id = p_store AND l.market_id = p_market AND l.status = 'active' AND l.audience = 'companies'
        AND l.id IN (
            SELECT c.price_list_id FROM price_list_company c
            JOIN company co ON co.store_id = c.store_id AND co.id = c.company_id AND co.status = 'approved'
            WHERE c.store_id = p_store AND c.company_id = p_company
            UNION ALL
            SELECT g.price_list_id FROM price_list_group g
            JOIN group_buyer b ON b.store_id = g.store_id AND b.group_id = g.group_id
            WHERE g.store_id = p_store AND b.buyer = p_company AND (b.kind = 'customer' OR EXISTS (
                SELECT 1 FROM company co WHERE co.store_id = p_store AND co.id = p_company AND co.status = 'approved')))
$$;

-- Whether setting or removing this tag puts somebody in or out of a group a price list names.
CREATE FUNCTION tag_moves_prices(p_store text, p_kind text, p_tag text) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT p_kind IN ('customer', 'company') AND EXISTS (SELECT 1 FROM customer_group g
        JOIN price_list_group l ON l.store_id = g.store_id AND l.group_id = g.id
        WHERE g.store_id = p_store AND g.tag = p_tag)
$$;

-- Marks every list for named buyers, with the price lock held first, as every price write takes it.
CREATE FUNCTION price_mark_groups(p_store text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    v_before text := current_setting('lock_timeout');
BEGIN
    PERFORM set_config('lock_timeout', '30s', true);
    PERFORM pg_advisory_xact_lock(hashtextextended('price:' || p_store, 0));
    PERFORM set_config('lock_timeout', v_before, true);
    PERFORM price_mark_lists(p_store, ARRAY(
        SELECT l.id FROM price_list l WHERE l.store_id = p_store AND l.audience = 'companies'));
END
$$;

-- Once per statement, whoever writes the tag.
CREATE FUNCTION price_tag_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM price_mark_groups(s.store_id) FROM (SELECT DISTINCT c.store_id FROM changed_rows c
        WHERE c.record_kind IN ('customer', 'company') AND tag_moves_prices(c.store_id, c.record_kind, c.tag)) s;
    RETURN NULL;
END
$$;
CREATE TRIGGER tag_price_stale_insert AFTER INSERT ON tag
    REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_tag_changed();
-- A record merged into another hands its tags on.
CREATE TRIGGER tag_price_stale_update AFTER UPDATE ON tag
    REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_tag_changed();
CREATE TRIGGER tag_price_stale_delete AFTER DELETE ON tag
    REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION price_tag_changed();

-- A group that takes another tag, or none.
CREATE FUNCTION price_group_tag_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM price_list_group l WHERE l.store_id = NEW.store_id AND l.group_id = NEW.id) THEN
        PERFORM price_mark_groups(NEW.store_id);
    END IF;
    RETURN NULL;
END
$$;
CREATE TRIGGER group_tag_price_stale AFTER UPDATE OF tag ON customer_group
    FOR EACH ROW WHEN (OLD.tag IS DISTINCT FROM NEW.tag) EXECUTE FUNCTION price_group_tag_changed();
