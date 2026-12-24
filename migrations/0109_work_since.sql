-- Since when a shop works with stages, and whether an order's readiness was told.

-- The same on every stage of a shop. Orders placed earlier get no jobs by themselves.
ALTER TABLE work_stage ADD COLUMN since timestamptz NOT NULL DEFAULT now();
-- `order.ready_to_send` went out for this job and it has not gone back since.
ALTER TABLE work_job ADD COLUMN told boolean NOT NULL DEFAULT false;
