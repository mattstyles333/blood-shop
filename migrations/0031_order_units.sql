SET LOCAL lock_timeout = '5s';

-- The discounts an order used, as `rules.count_uses` takes them: expiry gives the uses back and
-- deletes their rows, and a late payment that revives the order counts them again.
ALTER TABLE orders ADD COLUMN rule_uses jsonb NOT NULL DEFAULT '[]';

-- Units staff took off an order (`orders.refund {lines}`); never shipped ones.
ALTER TABLE order_line
    ADD COLUMN cancelled_quantity integer NOT NULL DEFAULT 0,
    ADD CONSTRAINT order_line_cancelled_check CHECK (cancelled_quantity >= 0 AND cancelled_quantity + shipped_quantity <= quantity);
