SET LOCAL lock_timeout = '5s';

-- The order view (contract section 19).

-- A moment as a storefront reply writes it: RFC 3339 to the second with the offset `zone` has at
-- that moment, such as `2026-07-01T15:04:00+01:00`. `zone` is an IANA name. Stable, not
-- immutable: the rules of a zone change with the server's time zone data.
CREATE FUNCTION shop_time(at timestamptz, zone text) RETURNS text
    LANGUAGE sql STABLE STRICT PARALLEL SAFE
    RETURN (
        SELECT to_char(t.wall, 'YYYY-MM-DD"T"HH24:MI:SS')
            || CASE WHEN t.ahead < interval '0' THEN '-' ELSE '+' END
            || to_char(CASE WHEN t.ahead < interval '0' THEN -t.ahead ELSE t.ahead END, 'HH24:MI')
        FROM (SELECT ($1 AT TIME ZONE $2) AS wall, ($1 AT TIME ZONE $2) - ($1 AT TIME ZONE 'UTC') AS ahead) t
    );

-- Why an order was cancelled. Null on an order cancelled before this column, or by the previous
-- release while this one is being deployed.
ALTER TABLE orders
    ADD COLUMN cancel_reason text
    CONSTRAINT orders_cancel_reason_check CHECK (cancel_reason IN ('expired', 'shopper', 'staff', 'reopened') AND status = 'cancelled' OR cancel_reason IS NULL);

-- A revived order has no reason any more, also when the previous release, which does not know the
-- column, revives it.
CREATE FUNCTION clear_cancel_reason() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.cancel_reason := NULL;
    RETURN NEW;
END $$;

CREATE TRIGGER orders_revived BEFORE UPDATE OF status ON orders
    FOR EACH ROW WHEN (OLD.status = 'cancelled' AND NEW.status <> 'cancelled')
    EXECUTE FUNCTION clear_cancel_reason();
