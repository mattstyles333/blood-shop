-- A picture of every variant that has these option values, such as the black one for each size.
-- Null: none. The release before this one neither reads nor writes it, and keeps it on a picture
-- it leaves in place.
SET LOCAL lock_timeout = '5s';

ALTER TABLE media ADD COLUMN options jsonb;
