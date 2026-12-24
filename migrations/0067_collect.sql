-- A way of delivery the shopper collects by (contract section 29).
SET LOCAL lock_timeout = '5s';

ALTER TABLE shipping_rate
    ADD COLUMN kind text NOT NULL DEFAULT 'ship' CHECK (kind IN ('ship', 'collect')),
    ADD COLUMN place jsonb,
    ADD COLUMN ready_min_days integer CHECK (ready_min_days >= 0),
    ADD COLUMN ready_max_days integer CHECK (ready_max_days >= ready_min_days),
    ADD CONSTRAINT shipping_rate_place CHECK ((kind = 'collect') = (place IS NOT NULL));

-- When a parcel to be collected was said to be waiting (orders.ready).
ALTER TABLE shipment ADD COLUMN ready_at timestamptz;

-- A day the shopper chooses (`choose_day`), and the last day the parcel may leave to keep it.
ALTER TABLE shipping_rate ADD COLUMN choose_days integer CHECK (choose_days BETWEEN 1 AND 60);
ALTER TABLE cart ADD COLUMN delivery_day text;
ALTER TABLE orders ADD COLUMN delivery_day date, ADD COLUMN dispatch_by date;
