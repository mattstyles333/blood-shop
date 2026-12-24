-- An exchange (contract section 23i): a return with what goes out instead.
SET LOCAL lock_timeout = '5s';
-- The shopper's wish while the return is requested; what was agreed once it is approved.
ALTER TABLE return_request ADD COLUMN replace_with jsonb
    CONSTRAINT return_request_replace_check CHECK (jsonb_typeof(replace_with) = 'array');
-- Set when staff approve an exchange: the sums, worked out once, and the lines written for it.
ALTER TABLE return_request ADD COLUMN exchange jsonb
    CONSTRAINT return_request_exchange_check CHECK (jsonb_typeof(exchange) = 'object');

-- What an order still owes in one currency: the ledger's charges less credit notes and money,
-- plus refunds done and refunds still pending, which is money already leaving (`company_owed`
-- counts them the same way). A refund that fails stops counting, so less is owed again.
CREATE FUNCTION order_owed(for_store text, for_order text, for_currency text) RETURNS bigint LANGUAGE sql STABLE AS $$
    SELECT (coalesce((SELECT sum(CASE WHEN m.kind IN ('charge', 'refund') THEN m.amount ELSE -m.amount END)
            FROM money_entry m WHERE m.store_id = for_store AND m.order_id = for_order AND m.currency = for_currency), 0)
        + coalesce((SELECT sum(r.amount) FROM refund r JOIN payment p ON p.store_id = r.store_id AND p.id = r.payment_id
            WHERE r.store_id = for_store AND r.order_id = for_order AND r.status = 'pending'
                AND p.captured_currency = for_currency), 0))::bigint
$$;
