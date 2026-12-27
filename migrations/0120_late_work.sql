-- Work the server owes and has not done (`GET /readyz/work`, and the checkup). New things only:
-- the release before this one runs beside them.
SET LOCAL lock_timeout = '5s';

-- When the job runner last went round. One row for the installation.
CREATE TABLE runner_tick (
    one boolean PRIMARY KEY DEFAULT true CONSTRAINT runner_tick_one_check CHECK (one),
    ran_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO runner_tick DEFAULT VALUES;

-- Queries: mail given up in the last day (next_at is when it was), and money taken with no order.
CREATE INDEX message_given_up_idx ON message (next_at) WHERE status = 'failed';
CREATE INDEX payment_session_taken_idx ON payment_session (captured_at) WHERE state IN ('captured', 'refunding');
