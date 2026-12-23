SET LOCAL lock_timeout = '5s';

CREATE INDEX discount_use_address_idx ON discount_use (store_id, customer_email) WHERE customer_email IS NOT NULL;
