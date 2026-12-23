-- Who changed what (contract section 23d): one row for every successful admin write.

CREATE TABLE audit_entry (
    id text CONSTRAINT audit_entry_pkey PRIMARY KEY DEFAULT new_id('aud'),
    store_id text NOT NULL CONSTRAINT audit_entry_store_fkey REFERENCES store (id),
    actor_kind text NOT NULL CONSTRAINT audit_entry_actor_kind_check CHECK (actor_kind IN ('staff', 'key', 'system')),
    actor_id text NOT NULL,
    actor_name text NOT NULL,
    operation text NOT NULL,
    subject_type text NOT NULL,
    subject_id text NOT NULL,
    changed text[] NOT NULL,
    request_id text NOT NULL,
    at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Query: the record, newest first.
CREATE INDEX audit_entry_at_idx ON audit_entry (store_id, at DESC, id DESC);
-- Query: what one person or key did.
CREATE INDEX audit_entry_actor_idx ON audit_entry (store_id, actor_id, at DESC, id DESC);
-- Query: what happened to one thing.
CREATE INDEX audit_entry_subject_idx ON audit_entry (store_id, subject_id, at DESC, id DESC);

-- Rows never change, but for the one privacy erasure, which blanks the name.
CREATE FUNCTION guard_audit_entry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF current_setting('bloodshop.privacy_erasure', true) = 'on' AND NEW.actor_name = ''
            AND (to_jsonb(NEW) - 'actor_name') = (to_jsonb(OLD) - 'actor_name')
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'audit_entry rows are never changed or removed'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'audit_entry_immutable';
END $$;
CREATE TRIGGER audit_entry_no_change BEFORE UPDATE OR DELETE ON audit_entry
    FOR EACH ROW EXECUTE FUNCTION guard_audit_entry();
CREATE TRIGGER audit_entry_no_truncate BEFORE TRUNCATE ON audit_entry
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('audit_entry_immutable');
