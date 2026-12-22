SET LOCAL lock_timeout = '5s';

-- A rate staff price after the order has no amount: it is listed as unknown, never as free.
ALTER TABLE shipping_rate
    ADD COLUMN on_request boolean NOT NULL DEFAULT false,
    ALTER COLUMN amount DROP NOT NULL,
    ADD CONSTRAINT shipping_rate_on_request_check CHECK (on_request = (amount IS NULL)),
    ADD CONSTRAINT shipping_rate_on_request_free_check CHECK (NOT on_request OR free_from IS NULL);
