-- An exchange (contract section 23i): a return with what goes out instead.
SET LOCAL lock_timeout = '5s';
-- The shopper's wish while the return is requested; what was agreed once it is approved.
ALTER TABLE return_request ADD COLUMN replace_with jsonb
    CONSTRAINT return_request_replace_check CHECK (jsonb_typeof(replace_with) = 'array');
-- Set when staff approve an exchange: the sums, worked out once, and the lines written for it.
ALTER TABLE return_request ADD COLUMN exchange jsonb
    CONSTRAINT return_request_exchange_check CHECK (jsonb_typeof(exchange) = 'object');
