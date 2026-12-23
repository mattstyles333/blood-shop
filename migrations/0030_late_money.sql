SET LOCAL lock_timeout = '5s';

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

-- What failed to be sent back and nobody has dealt with since. On terms an excess is the company's
-- credit, so this alone says whether the need `refund_due` is open there.
ALTER TABLE orders
    ADD COLUMN refund_unsent bigint NOT NULL DEFAULT 0,
    ADD CONSTRAINT orders_refund_unsent_check CHECK (refund_unsent >= 0);
