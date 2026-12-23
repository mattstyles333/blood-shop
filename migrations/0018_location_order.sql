SET LOCAL lock_timeout = '5s';

-- Reserving takes from active locations, lowest position first. A disabled location is not
-- reserved from; what it already holds still ships and releases.
ALTER TABLE location
    ADD COLUMN position integer NOT NULL DEFAULT 0,
    ADD COLUMN status text NOT NULL DEFAULT 'active' CONSTRAINT location_status_check CHECK (status IN ('active', 'disabled'));

-- A discount applies by itself only when it says so, not because it has no code.
ALTER TABLE discount ADD COLUMN automatic boolean NOT NULL DEFAULT false;
