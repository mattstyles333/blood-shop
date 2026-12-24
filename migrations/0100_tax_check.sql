-- What HMRC and VIES said about the tax ID of a company or of one of its branches, and the queue
-- of checks still to make.
SET LOCAL lock_timeout = '5s';

CREATE TABLE tax_check (
    store_id text NOT NULL CONSTRAINT tax_check_store_fkey REFERENCES store (id),
    company_id text NOT NULL,
    -- The company or the branch whose number this is.
    subject_id text NOT NULL,
    tax_id text NOT NULL,
    result text NOT NULL DEFAULT 'unknown' CONSTRAINT tax_check_result_check CHECK (result IN ('valid', 'invalid', 'unknown')),
    checked_at timestamptz,
    name text,
    address text,
    source text,
    reference text,
    reason text,
    attempts integer NOT NULL DEFAULT 0,
    -- Goes up each time the check is asked for again, so an older answer is not kept.
    round bigint NOT NULL DEFAULT 0,
    -- When the next call is due; null when there is none to make.
    next_at timestamptz DEFAULT now(),
    CONSTRAINT tax_check_pkey PRIMARY KEY (store_id, subject_id),
    CONSTRAINT tax_check_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE
);
-- Query: the job's next due check.
CREATE INDEX tax_check_due_idx ON tax_check (next_at) WHERE next_at IS NOT NULL;

-- Queues a check of one number, or forgets the answer when the number is removed.
CREATE FUNCTION tax_check_ask(p_store text, p_company text, p_subject text, p_tax_id text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF coalesce(btrim(p_tax_id), '') = '' THEN
        DELETE FROM tax_check WHERE store_id = p_store AND subject_id = p_subject;
    ELSE
        INSERT INTO tax_check (store_id, company_id, subject_id, tax_id) VALUES (p_store, p_company, p_subject, p_tax_id)
        ON CONFLICT (store_id, subject_id) DO UPDATE SET tax_id = excluded.tax_id, result = 'unknown', checked_at = NULL,
            name = NULL, address = NULL, source = NULL, reference = NULL, reason = NULL, attempts = 0,
            round = tax_check.round + 1, next_at = now();
    END IF;
END $$;

-- For both tables: a branch names its company, a company is its own.
CREATE FUNCTION tax_check_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM tax_check_ask(NEW.store_id, coalesce(to_jsonb(NEW) ->> 'company_id', NEW.id), NEW.id, NEW.vat_number);
    RETURN NULL;
END $$;

CREATE TRIGGER company_tax_check_insert AFTER INSERT ON company
    FOR EACH ROW WHEN (NEW.vat_number IS NOT NULL) EXECUTE FUNCTION tax_check_changed();
CREATE TRIGGER company_tax_check_update AFTER UPDATE OF vat_number ON company
    FOR EACH ROW WHEN (OLD.vat_number IS DISTINCT FROM NEW.vat_number) EXECUTE FUNCTION tax_check_changed();
CREATE TRIGGER company_location_tax_check_insert AFTER INSERT ON company_location
    FOR EACH ROW WHEN (NEW.vat_number IS NOT NULL) EXECUTE FUNCTION tax_check_changed();
CREATE TRIGGER company_location_tax_check_update AFTER UPDATE OF vat_number ON company_location
    FOR EACH ROW WHEN (OLD.vat_number IS DISTINCT FROM NEW.vat_number) EXECUTE FUNCTION tax_check_changed();

-- A check as the API shows it; null without one.
CREATE FUNCTION tax_check_json(p_store text, p_subject text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT jsonb_build_object('result', result, 'checked_at', checked_at, 'name', name, 'address', address,
        'source', source, 'reference', reference, 'reason', reason)::text
    FROM tax_check WHERE store_id = p_store AND subject_id = p_subject
$$;
