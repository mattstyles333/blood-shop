SET LOCAL lock_timeout = '5s';
-- Where an imported review comes from, the purchase proof it brought, and the shop's one reply.
ALTER TABLE review ADD COLUMN source text;
ALTER TABLE review ADD COLUMN source_id text;
ALTER TABLE review ADD COLUMN imported_verified boolean NOT NULL DEFAULT false;
ALTER TABLE review ADD COLUMN reply_text text;
ALTER TABLE review ADD COLUMN reply_by text;
ALTER TABLE review ADD COLUMN reply_at timestamptz;
-- One row per review of another system: sending it again changes nothing.
CREATE UNIQUE INDEX review_source_key ON review (store_id, source, source_id) WHERE source IS NOT NULL;
