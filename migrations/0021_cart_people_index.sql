SET LOCAL lock_timeout = '5s';

-- What `me.export` and `me.delete` read for one person, so that neither scans a whole table.
-- One table a file: each table's indexes commit on their own.

-- Carts of an address that have no account.
CREATE INDEX cart_unowned_email_idx ON cart (store_id, email) WHERE customer_id IS NULL AND email IS NOT NULL;
