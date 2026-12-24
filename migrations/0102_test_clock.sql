-- How far a test shop's time has been moved on, and the function that moves it: everything the
-- store holds becomes that much older. Which tables and columns stay is `src/clock/logic.blood`.
CREATE TABLE test_clock (
    store_id text PRIMARY KEY REFERENCES store (id),
    moved_hours bigint NOT NULL DEFAULT 0 CONSTRAINT test_clock_moved_check CHECK (moved_hours >= 0)
);

-- Moves every `timestamptz` of the store's rows back by `hours`, and every `date` by `days`; says
-- how many rows changed. A table is the store's when it has `store_id`, or by its first foreign key
-- to one that has. `kept` holds `table` and `table.column` names left alone. The caller switches
-- triggers off around it, so that `updated_at` and append-only rows keep the moved times.
CREATE FUNCTION move_store_time(store text, hours bigint, days bigint, kept text[]) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
    t record;
    c record;
    own text;
    far text;
    near text;
    shared boolean;
    n bigint;
    total bigint := 0;
BEGIN
    FOR t IN
        SELECT r.oid, r.relname, EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = r.oid AND a.attname = 'store_id' AND NOT a.attisdropped) AS has_store
        FROM pg_class r
        WHERE r.relnamespace = current_schema()::regnamespace AND r.relkind IN ('r', 'p') AND NOT r.relispartition AND r.relname <> ALL (kept)
        ORDER BY r.relname
    LOOP
        IF t.has_store THEN
            own := format('x.store_id = %L', store);
        ELSE
            own := NULL;
            SELECT format('EXISTS (SELECT 1 FROM %s p WHERE p.store_id = %L AND %s)', f.confrelid::regclass, store,
                    (SELECT string_agg(format('p.%I = x.%I', pa.attname, ca.attname), ' AND ')
                     FROM unnest(f.conkey, f.confkey) AS k(here, there)
                     JOIN pg_attribute ca ON ca.attrelid = f.conrelid AND ca.attnum = k.here
                     JOIN pg_attribute pa ON pa.attrelid = f.confrelid AND pa.attnum = k.there))
                INTO own
                FROM pg_constraint f
                WHERE f.conrelid = t.oid AND f.contype = 'f'
                    AND EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = f.confrelid AND a.attname = 'store_id')
                ORDER BY f.conname LIMIT 1;
            CONTINUE WHEN own IS NULL;
        END IF;
        far := NULL;
        near := NULL;
        shared := false;
        FOR c IN
            SELECT a.attname, a.atttypid = 'date'::regtype AS is_date,
                EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = t.oid AND i.indisunique AND a.attnum = ANY (i.indkey)) AS in_unique
            FROM pg_attribute a
            WHERE a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = ''
                AND a.atttypid IN ('timestamptz'::regtype, 'timestamp'::regtype, 'date'::regtype)
                AND (t.relname || '.' || a.attname) <> ALL (kept)
            ORDER BY a.attnum
        LOOP
            CONTINUE WHEN c.is_date AND days = 0;
            shared := shared OR c.in_unique;
            IF c.is_date THEN
                far := concat_ws(', ', far, format('%I = x.%I - 1000000', c.attname, c.attname));
                near := concat_ws(', ', near, format('%I = x.%I + %s', c.attname, c.attname, 1000000 - days));
            ELSE
                far := concat_ws(', ', far, format('%I = x.%I - interval ''1000000 days''', c.attname, c.attname));
                near := concat_ws(', ', near, format('%I = x.%I + interval ''1000000 days'' - make_interval(hours => %s)', c.attname, c.attname, hours));
            END IF;
        END LOOP;
        CONTINUE WHEN far IS NULL;
        -- A moment that is part of a unique key would meet the not yet moved row beside it: such a
        -- table goes far away first, then back to where it belongs.
        IF shared THEN
            EXECUTE format('UPDATE %I AS x SET %s WHERE %s', t.relname, far, own);
            EXECUTE format('UPDATE %I AS x SET %s WHERE %s', t.relname, near, own);
        ELSE
            EXECUTE format('UPDATE %I AS x SET %s WHERE %s', t.relname,
                (SELECT string_agg(
                    CASE WHEN a.atttypid = 'date'::regtype THEN format('%I = x.%I - %s', a.attname, a.attname, days)
                    ELSE format('%I = x.%I - make_interval(hours => %s)', a.attname, a.attname, hours) END, ', ')
                 FROM pg_attribute a
                 WHERE a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = ''
                    AND a.atttypid IN ('timestamptz'::regtype, 'timestamp'::regtype, 'date'::regtype)
                    AND NOT (a.atttypid = 'date'::regtype AND days = 0)
                    AND (t.relname || '.' || a.attname) <> ALL (kept)), own);
        END IF;
        GET DIAGNOSTICS n = ROW_COUNT;
        total := total + n;
    END LOOP;
    RETURN total;
END
$$;
