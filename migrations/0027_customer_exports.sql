SET LOCAL lock_timeout = '5s';

-- When the person last exported their data: five an hour.
ALTER TABLE customer ADD COLUMN exports timestamptz[] NOT NULL DEFAULT '{}';
