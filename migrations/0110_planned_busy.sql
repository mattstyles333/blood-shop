-- Tries of a planned change that the database did not finish in time. They do not count as `starts`.
ALTER TABLE planned_change ADD COLUMN busy_tries integer NOT NULL DEFAULT 0;
