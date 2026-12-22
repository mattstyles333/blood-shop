-- Webhooks: one send in flight per endpoint with its own backoff, IDs per store, a deletion that
-- can be resumed, and bounded work for every claim, purge and numbering.

-- next_at: when the endpoint may be sent to again. failures and failing_since are of the run of
-- unanswered sends it is in; leased_until is held by the one sender talking to it.
ALTER TABLE webhook_endpoint
    ADD COLUMN leased_until timestamptz,
    ADD COLUMN next_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN failures integer NOT NULL DEFAULT 0 CONSTRAINT webhook_endpoint_failures_check CHECK (failures >= 0),
    ADD COLUMN failing_since timestamptz,
    ADD COLUMN last_response_code integer,
    ADD COLUMN deleting boolean NOT NULL DEFAULT false;

-- An ID is the store's own.
ALTER TABLE webhook_delivery DROP CONSTRAINT webhook_delivery_endpoint_fkey;
ALTER TABLE webhook_endpoint DROP CONSTRAINT webhook_endpoint_pkey;
ALTER TABLE webhook_endpoint DROP CONSTRAINT webhook_endpoint_store_id_key;
ALTER TABLE webhook_endpoint ADD CONSTRAINT webhook_endpoint_pkey PRIMARY KEY (store_id, id);
ALTER TABLE webhook_delivery ADD CONSTRAINT webhook_delivery_endpoint_fkey
    FOREIGN KEY (store_id, endpoint_id) REFERENCES webhook_endpoint (store_id, id) ON DELETE CASCADE;

-- Query: a sender claiming an endpoint.
CREATE INDEX webhook_endpoint_turn_idx ON webhook_endpoint (next_at) WHERE status = 'active';

-- Query: the oldest due delivery of one endpoint, and how many wait.
DROP INDEX webhook_delivery_due_idx;
CREATE INDEX webhook_delivery_waiting_idx ON webhook_delivery (store_id, endpoint_id, next_at) WHERE status = 'pending';
-- Query: how many failed.
CREATE INDEX webhook_delivery_failed_idx ON webhook_delivery (store_id, endpoint_id) WHERE status = 'failed';
-- Query: the runner dropping finished deliveries after 30 days.
CREATE INDEX webhook_delivery_done_idx ON webhook_delivery (updated_at) WHERE status <> 'pending';

-- As in 0009, at most 10,000 a call; the caller repeats while it returns more than 0.
CREATE OR REPLACE FUNCTION number_events() RETURNS bigint LANGUAGE plpgsql VOLATILE AS $$
DECLARE
    numbered bigint;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended('bloodshop.number_events', 0));
    -- A new statement, so it sees what the previous holder of the lock committed.
    UPDATE event e SET seq = n.seq
    FROM (SELECT id, nextval('event_seq') AS seq
          FROM (SELECT id FROM event WHERE seq IS NULL ORDER BY id LIMIT 10000) AS waiting) AS n
    WHERE e.id = n.id;
    GET DIAGNOSTICS numbered = ROW_COUNT;
    RETURN numbered;
END
$$;
