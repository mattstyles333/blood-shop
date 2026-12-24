-- The delivery charge refunded with a return, so it is never offered twice.
SET LOCAL lock_timeout = '5s';
ALTER TABLE return_request ADD COLUMN delivery bigint NOT NULL DEFAULT 0
    CONSTRAINT return_request_delivery_check CHECK (delivery >= 0);
