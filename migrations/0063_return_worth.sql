-- What a return is worth and what was paid back for it (contract section 27).

-- The units of the line that had come back before these. Set when the return is received, so a
-- later return never moves this one's figure. Null until then.
ALTER TABLE return_line ADD COLUMN units_before integer
    CONSTRAINT return_line_units_before_check CHECK (units_before >= 0);

-- Returns received before this column, in the order they were last moved. A closed return may
-- never have been received: only one that put units back on the shelf is known to have been.
UPDATE return_line l SET units_before = b.before
FROM (
    SELECT x.store_id, x.return_id, x.order_line_id,
        coalesce(sum(x.quantity) OVER (PARTITION BY x.store_id, x.order_line_id ORDER BY r.updated_at, r.id
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS before,
        sum(x.quantity) OVER (PARTITION BY x.store_id, x.order_line_id ORDER BY r.updated_at, r.id) AS through,
        o.returned_quantity AS returned
    FROM return_line x
    JOIN return_request r ON r.store_id = x.store_id AND r.id = x.return_id
    JOIN order_line o ON o.store_id = x.store_id AND o.id = x.order_line_id
    WHERE r.status = 'received' OR (r.status = 'closed' AND x.restock)
) b
WHERE l.store_id = b.store_id AND l.return_id = b.return_id AND l.order_line_id = b.order_line_id AND b.through <= b.returned;

-- A credit on account has no refund row: its amount is counted here.
ALTER TABLE return_request ADD COLUMN noted_on_account bigint NOT NULL DEFAULT 0
    CONSTRAINT return_request_noted_check CHECK (noted_on_account >= 0);

ALTER TABLE refund ADD COLUMN return_id text,
    ADD CONSTRAINT refund_return_fkey FOREIGN KEY (store_id, return_id, order_id) REFERENCES return_request (store_id, id, order_id);
-- Query: what a return was paid back.
CREATE INDEX refund_return_idx ON refund (store_id, return_id) WHERE return_id IS NOT NULL;
