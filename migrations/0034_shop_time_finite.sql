SET LOCAL lock_timeout = '5s';

-- `infinity` has no wall time: the subtraction below failed, and with it every page or list that
-- showed the row. Such a moment, stored before the door refused it, now reads as none.
CREATE OR REPLACE FUNCTION shop_time(at timestamptz, zone text) RETURNS text
    LANGUAGE sql STABLE STRICT PARALLEL SAFE
    RETURN (
        SELECT to_char(t.wall, 'YYYY-MM-DD"T"HH24:MI:SS')
            || CASE WHEN t.ahead < interval '0' THEN '-' ELSE '+' END
            || to_char(CASE WHEN t.ahead < interval '0' THEN -t.ahead ELSE t.ahead END, 'HH24:MI')
        FROM (SELECT ($1 AT TIME ZONE $2) AS wall, ($1 AT TIME ZONE $2) - ($1 AT TIME ZONE 'UTC') AS ahead) t
        WHERE isfinite($1)
    );
