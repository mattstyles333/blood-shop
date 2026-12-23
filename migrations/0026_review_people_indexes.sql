SET LOCAL lock_timeout = '5s';

CREATE INDEX review_customer_idx ON review (store_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX review_line_idx ON review (store_id, order_line_id) WHERE order_line_id IS NOT NULL;
