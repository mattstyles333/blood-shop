SET LOCAL lock_timeout = '5s';

-- A customer's language, where they agreed to marketing, and the customer they were merged into.
ALTER TABLE customer
    ADD COLUMN locale text,
    ADD COLUMN consent_source text,
    ADD COLUMN merged_into text,
    ADD CONSTRAINT customer_merged_fkey FOREIGN KEY (store_id, merged_into) REFERENCES customer (store_id, id),
    ADD CONSTRAINT customer_merged_check CHECK (merged_into IS NULL OR status = 'deleted');
CREATE INDEX customer_merged_idx ON customer (store_id, merged_into) WHERE merged_into IS NOT NULL;

-- A choice made without saying when (the person's own) has no source from before.
CREATE OR REPLACE FUNCTION customer_consented() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.marketing_consent IS DISTINCT FROM OLD.marketing_consent AND NEW.consented_at IS NOT DISTINCT FROM OLD.consented_at THEN
        NEW.consented_at := now();
        NEW.consent_source := NULL;
    END IF;
    RETURN NEW;
END $$;

-- A merge (bloodshop.merge = 'on') moves store credit to the customer who stays: an account with
-- its entries, or, where they hold that currency already, the entries into theirs.
CREATE OR REPLACE FUNCTION guard_credit_account() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    merging boolean := coalesce(current_setting('bloodshop.merge', true), '') = 'on';
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.balance <> 0 THEN
            RAISE EXCEPTION 'a credit account starts empty'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_balance_by_entry';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.store_id <> OLD.store_id OR NEW.kind <> OLD.kind OR NEW.currency <> OLD.currency
        OR (NEW.customer_id IS DISTINCT FROM OLD.customer_id AND NOT merging) THEN
        RAISE EXCEPTION 'a credit account keeps its customer and currency'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_account_fixed';
    END IF;
    -- Depth 1 is a statement of the application; the entry's own trigger is deeper.
    IF NEW.balance <> OLD.balance AND pg_trigger_depth() < 2 AND NOT merging THEN
        RAISE EXCEPTION 'a balance moves only by inserting a credit_entry'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_balance_by_entry';
    END IF;
    RETURN NEW;
END
$$;

CREATE FUNCTION guard_credit_entry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND coalesce(current_setting('bloodshop.merge', true), '') = 'on'
        AND to_jsonb(NEW) - 'account_id' = to_jsonb(OLD) - 'account_id' THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'credit_entry rows are never changed or removed'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_entry_immutable';
END
$$;
DROP TRIGGER credit_entry_no_change ON credit_entry;
CREATE TRIGGER credit_entry_no_change BEFORE UPDATE OR DELETE ON credit_entry
    FOR EACH ROW EXECUTE FUNCTION guard_credit_entry();
