-- Indexes for the filters and sorts of the orders, customers and staff product lists.
CREATE INDEX orders_email_list_idx ON orders (store_id, email, created_at DESC, id DESC);
CREATE INDEX orders_payment_status_idx ON orders (store_id, payment_status, created_at DESC, id DESC);
CREATE INDEX orders_fulfilment_status_idx ON orders (store_id, fulfilment_status, created_at DESC, id DESC);
CREATE INDEX orders_held_idx ON orders (store_id, created_at DESC, id DESC) WHERE hold IS NOT NULL;
CREATE INDEX orders_total_idx ON orders (store_id, total, id);
CREATE INDEX orders_dispatch_idx ON orders (store_id, dispatch_by, id) WHERE dispatch_by IS NOT NULL;
CREATE INDEX orders_updated_idx ON orders (store_id, updated_at);
CREATE INDEX orders_email_start_idx ON orders (store_id, lower(email::text) text_pattern_ops);
CREATE INDEX orders_last_name_start_idx ON orders (store_id, lower(last_name) text_pattern_ops);
CREATE INDEX customer_created_idx ON customer (store_id, created_at DESC, id DESC);
CREATE INDEX customer_status_idx ON customer (store_id, status, created_at DESC, id DESC);
CREATE INDEX customer_consent_idx ON customer (store_id, created_at DESC, id DESC) WHERE marketing_consent;
CREATE INDEX customer_updated_idx ON customer (store_id, updated_at);
CREATE INDEX product_handle_bytes_idx ON product (store_id, handle COLLATE "C", id);
CREATE INDEX product_created_idx ON product (store_id, created_at DESC, id DESC);
CREATE INDEX product_updated_idx ON product (store_id, updated_at DESC, id DESC);
CREATE INDEX product_title_idx ON product (store_id, title, id);
