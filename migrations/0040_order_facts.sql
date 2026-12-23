SET LOCAL lock_timeout = '5s';

-- What the order view shows as it was at checkout and no other column holds.
ALTER TABLE orders
    ADD COLUMN tax_exempt boolean NOT NULL DEFAULT false,
    ADD COLUMN duties_unpaid boolean NOT NULL DEFAULT false;
