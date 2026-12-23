SET LOCAL lock_timeout = '5s';

-- Staff search by the start of an address, a last name or a phone number.
CREATE INDEX customer_email_start_idx ON customer (store_id, lower(email::text) text_pattern_ops);
CREATE INDEX customer_last_name_start_idx ON customer (store_id, lower(last_name) text_pattern_ops);
CREATE INDEX customer_phone_start_idx ON customer (store_id, regexp_replace(phone, '[^0-9+]', '', 'g') text_pattern_ops);

-- When the person last exported their data: five an hour.
ALTER TABLE customer ADD COLUMN exports timestamptz[] NOT NULL DEFAULT '{}';
