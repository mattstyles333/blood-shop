SET LOCAL lock_timeout = '5s';

-- What the provider says of a dispute on this payment; null: none. A mark for staff only: no sum
-- and no flow reads it.
ALTER TABLE payment
    ADD COLUMN dispute text,
    ADD CONSTRAINT payment_dispute_check CHECK (dispute IN ('needs_response', 'under_review', 'won', 'lost'));
