SET LOCAL lock_timeout = '5s';
-- Lines sold before the facts had a level `attributes` are written in the shape the server reads:
-- otherwise an order that still waits for an answer cannot be opened.
UPDATE order_line l
    SET product_facts = jsonb_build_object('attributes', coalesce((
        SELECT jsonb_object_agg(e.key, CASE jsonb_typeof(e.value) WHEN 'array' THEN e.value ELSE jsonb_build_array(e.value #>> '{}') END)
            FILTER (WHERE jsonb_typeof(e.value) <> 'null')
        FROM jsonb_each(l.product_facts) e), '{}'::jsonb))
    WHERE jsonb_typeof(l.product_facts) = 'object' AND NOT l.product_facts ? 'attributes';
