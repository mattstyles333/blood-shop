-- What a charge or credit note of the money ledger bears in tax, part by part, when that is known
-- as it is written. Nothing has to say it: an entry from before, or of the release before this one,
-- is reported as it was.
SET LOCAL lock_timeout = '5s';

ALTER TABLE money_entry ADD COLUMN tax_parts jsonb;
