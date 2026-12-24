-- When a hold is next read at its provider: it may be taken or let go there.
SET LOCAL lock_timeout = '5s';
ALTER TABLE payment_hold ADD COLUMN look_at timestamptz NOT NULL DEFAULT now();
-- Query: the runner looking for holds to read.
CREATE INDEX payment_hold_look_idx ON payment_hold (look_at) WHERE captured + released < amount AND ends_at IS NOT NULL;
