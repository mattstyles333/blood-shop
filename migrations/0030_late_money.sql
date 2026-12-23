SET LOCAL lock_timeout = '5s';

-- What failed to be sent back and nobody has dealt with since. On terms an excess is the company's
-- credit, so this alone is the need `refund_due` there.
-- `orders` is altered first: the flows lock it before payment and refund.
ALTER TABLE orders
    ADD COLUMN refund_unsent bigint NOT NULL DEFAULT 0,
    ADD CONSTRAINT orders_refund_unsent_check CHECK (refund_unsent >= 0);

-- Money that arrived late and that staff have not yet refunded or kept is marked on its payment,
-- not read from the order's hold: another hold may already be set, and refunds of other payments
-- go on while it is held. `release_hold` clears the mark.
ALTER TABLE payment ADD COLUMN late boolean NOT NULL DEFAULT false;

-- `note`: how much of this refund was noted as less to pay when it was asked for. A record only:
-- no sum is worked out from it. `by_hand`: staff sent the money themselves (`to: manual`).
ALTER TABLE refund
    ADD COLUMN note bigint NOT NULL DEFAULT 0,
    ADD COLUMN by_hand boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT refund_note_check CHECK (note BETWEEN 0 AND amount);

-- What a company owes on its orders placed on account, the cancelled ones included, in its own
-- currency: the ledger's `owed`, plus the refunds still pending. Negative when the shop owes it.
CREATE FUNCTION company_owed(for_store text, for_company text) RETURNS bigint LANGUAGE sql STABLE AS $$
    WITH theirs AS (
        SELECT o.store_id, o.id, o.currency FROM orders o
        JOIN company co ON co.store_id = o.store_id AND co.id = o.company_id AND co.currency = o.currency
        WHERE o.store_id = for_store AND o.company_id = for_company
            AND (o.terms_due_at IS NOT NULL OR o.payment_status = 'on_account'))
    SELECT (coalesce((SELECT sum(CASE WHEN m.kind IN ('charge', 'refund') THEN m.amount ELSE -m.amount END)
            FROM theirs o JOIN money_entry m ON m.store_id = o.store_id AND m.order_id = o.id AND m.currency = o.currency), 0)
        + coalesce((SELECT sum(r.amount) FROM theirs o
            JOIN refund r ON r.store_id = o.store_id AND r.order_id = o.id AND r.status = 'pending'
            JOIN payment p ON p.store_id = r.store_id AND p.id = r.payment_id AND p.captured_currency = o.currency), 0))::bigint
$$;
