SET LOCAL lock_timeout = '5s';

-- What `me.export` and `me.delete` read for one person, so that neither scans a whole table.

-- Carts of an address that have no account.
CREATE INDEX cart_unowned_email_idx ON cart (store_id, email) WHERE customer_id IS NULL AND email IS NOT NULL;
CREATE INDEX message_subject_idx ON message (store_id, subject_type, subject_id);
CREATE INDEX sign_in_code_customer_idx ON sign_in_code (store_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX discount_use_address_idx ON discount_use (store_id, customer_email) WHERE customer_email IS NOT NULL;
CREATE INDEX review_customer_idx ON review (store_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX review_line_idx ON review (store_id, order_line_id) WHERE order_line_id IS NOT NULL;

-- The job that empties sign-up forms and drops old codes.
CREATE INDEX sign_in_code_form_idx ON sign_in_code (expires_at) WHERE sign_up IS NOT NULL;
CREATE INDEX sign_in_code_age_idx ON sign_in_code (created_at);

-- Staff search by the start of an address, a last name or a phone number.
CREATE INDEX customer_email_start_idx ON customer (store_id, lower(email::text) text_pattern_ops);
CREATE INDEX customer_last_name_start_idx ON customer (store_id, lower(last_name) text_pattern_ops);
CREATE INDEX customer_phone_start_idx ON customer (store_id, regexp_replace(phone, '[^0-9+]', '', 'g') text_pattern_ops);

-- When the person last exported their data: five an hour.
ALTER TABLE customer ADD COLUMN exports timestamptz[] NOT NULL DEFAULT '{}';
