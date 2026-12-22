SET LOCAL lock_timeout = '5s';

-- Many codes per discount, the codes a cart holds, and store credit.

CREATE TABLE discount_code (
    id text CONSTRAINT discount_code_pkey PRIMARY KEY DEFAULT new_id('dcode'),
    store_id text NOT NULL CONSTRAINT discount_code_store_fkey REFERENCES store (id),
    discount_id text NOT NULL,
    code citext NOT NULL,
    usage_limit integer CONSTRAINT discount_code_usage_limit_value_check CHECK (usage_limit >= 0),
    used integer NOT NULL DEFAULT 0 CONSTRAINT discount_code_used_check CHECK (used >= 0),
    status text NOT NULL DEFAULT 'active' CONSTRAINT discount_code_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT discount_code_pair_key UNIQUE (store_id, id, discount_id),
    CONSTRAINT discount_code_discount_fkey FOREIGN KEY (store_id, discount_id) REFERENCES discount (store_id, id) ON DELETE CASCADE
);
INSERT INTO discount_code (store_id, discount_id, code, used, created_at)
    SELECT store_id, id, code, used, created_at FROM discount WHERE code IS NOT NULL;
-- Dropping the column drops its unique constraint and the automatic-discount index.
ALTER TABLE discount DROP COLUMN code;
-- Unique over the store. Query: a code typed or linked.
ALTER TABLE discount_code ADD CONSTRAINT discount_code_key UNIQUE (store_id, code);
-- Query: a discount's codes, and whether it has any.
CREATE INDEX discount_code_discount_idx ON discount_code (store_id, discount_id);
-- Query: the discounts in force on every cart read; those without a code apply by themselves.
CREATE INDEX discount_active_idx ON discount (store_id) WHERE status = 'active';

CREATE FUNCTION check_discount_code_usage() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.used > OLD.used AND NEW.used > NEW.usage_limit THEN
        RAISE EXCEPTION 'discount code usage limit reached'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'discount_code_usage_limit';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER discount_code_usage BEFORE UPDATE OF used ON discount_code
    FOR EACH ROW EXECUTE FUNCTION check_discount_code_usage();

-- The code a use came through, so that both counts can be given back.
ALTER TABLE discount_use ADD COLUMN discount_code_id text;
UPDATE discount_use u SET discount_code_id = c.id FROM discount_code c
    WHERE c.store_id = u.store_id AND c.discount_id = u.discount_id;
ALTER TABLE discount_use ADD CONSTRAINT discount_use_code_fkey FOREIGN KEY (store_id, discount_code_id, discount_id)
    REFERENCES discount_code (store_id, id, discount_id);
-- Query: the foreign key check when a code is deleted.
CREATE INDEX discount_use_code_idx ON discount_use (store_id, discount_code_id) WHERE discount_code_id IS NOT NULL;

CREATE TABLE cart_discount (
    store_id text NOT NULL CONSTRAINT cart_discount_store_fkey REFERENCES store (id),
    cart_id text NOT NULL,
    -- As entered; it need not name a discount.
    code citext NOT NULL,
    source text NOT NULL CONSTRAINT cart_discount_source_check CHECK (source IN ('typed', 'link')),
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT cart_discount_pkey PRIMARY KEY (store_id, cart_id, code),
    CONSTRAINT cart_discount_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id) ON DELETE CASCADE
);
-- The last link wins: one code from a link at a time.
CREATE UNIQUE INDEX cart_discount_one_link ON cart_discount (store_id, cart_id) WHERE source = 'link';
-- A code entered twice in different cases keeps its first spelling and place.
INSERT INTO cart_discount (store_id, cart_id, code, source, position)
    SELECT DISTINCT ON (c.store_id, c.id, t.code::citext) c.store_id, c.id, t.code, 'typed', t.n
    FROM cart c, unnest(c.discount_codes) WITH ORDINALITY AS t(code, n)
    WHERE t.code IS NOT NULL
    ORDER BY c.store_id, c.id, t.code::citext, t.n;
ALTER TABLE cart DROP COLUMN discount_codes;

-- A credit entry names its refund. sent_at says a refund was sent to the provider; it is here
-- because credit is refused for one that was.
ALTER TABLE refund
    ADD COLUMN sent_at timestamptz,
    ADD CONSTRAINT refund_store_id_key UNIQUE (store_id, id);

-- A done refund of money received by hand was sent by staff, so it says so: no credit can be
-- issued for it again.
ALTER TABLE refund DISABLE TRIGGER refund_updated_at;
UPDATE refund r SET sent_at = r.created_at FROM payment p
    WHERE p.store_id = r.store_id AND p.id = r.payment_id AND p.provider = 'manual' AND r.status = 'done';
ALTER TABLE refund ENABLE TRIGGER refund_updated_at;
CREATE FUNCTION check_manual_refund_sent() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM payment
        WHERE store_id = NEW.store_id AND id = NEW.payment_id AND provider = 'manual')
    THEN
        RAISE EXCEPTION 'a done refund of a manual payment has no sent_at'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'refund_manual_sent';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER refund_manual_sent BEFORE INSERT OR UPDATE OF status, payment_id, sent_at ON refund
    FOR EACH ROW WHEN (NEW.status = 'done' AND NEW.sent_at IS NULL)
    EXECUTE FUNCTION check_manual_refund_sent();

-- Store credit: money the shop owes a customer. The balance is the sum of the entries, and only
-- inserting an entry moves it.
CREATE TABLE credit_account (
    id text CONSTRAINT credit_account_pkey PRIMARY KEY DEFAULT new_id('cred'),
    store_id text NOT NULL CONSTRAINT credit_account_store_fkey REFERENCES store (id),
    customer_id text NOT NULL,
    currency text NOT NULL CONSTRAINT credit_account_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    balance bigint NOT NULL DEFAULT 0 CONSTRAINT credit_account_balance_check CHECK (balance >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT credit_account_store_id_key UNIQUE (store_id, id),
    CONSTRAINT credit_account_customer_key UNIQUE (store_id, customer_id, currency),
    CONSTRAINT credit_account_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id)
);
CREATE TRIGGER credit_account_updated_at BEFORE UPDATE ON credit_account FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION guard_credit_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.balance <> 0 THEN
            RAISE EXCEPTION 'a credit account starts empty'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_balance_by_entry';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.store_id <> OLD.store_id OR NEW.customer_id <> OLD.customer_id OR NEW.currency <> OLD.currency THEN
        RAISE EXCEPTION 'a credit account keeps its customer and currency'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_account_fixed';
    END IF;
    -- Depth 1 is a statement of the application; the entry's own trigger is deeper.
    IF NEW.balance <> OLD.balance AND pg_trigger_depth() < 2 THEN
        RAISE EXCEPTION 'a balance moves only by inserting a credit_entry'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_balance_by_entry';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER credit_account_guard BEFORE INSERT OR UPDATE ON credit_account
    FOR EACH ROW EXECUTE FUNCTION guard_credit_account();

CREATE TABLE credit_entry (
    id text CONSTRAINT credit_entry_pkey PRIMARY KEY DEFAULT new_id('cent'),
    store_id text NOT NULL CONSTRAINT credit_entry_store_fkey REFERENCES store (id),
    account_id text NOT NULL,
    kind text NOT NULL CONSTRAINT credit_entry_kind_check CHECK (kind IN ('issue', 'spend', 'return', 'remove')),
    amount bigint NOT NULL CONSTRAINT credit_entry_amount_check CHECK (amount > 0),
    payment_id text,
    refund_id text,
    actor text NOT NULL,
    reason text,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    CONSTRAINT credit_entry_named_check CHECK (CASE kind
        WHEN 'spend' THEN payment_id IS NOT NULL AND refund_id IS NULL
        WHEN 'return' THEN refund_id IS NOT NULL
        WHEN 'remove' THEN payment_id IS NULL AND refund_id IS NULL
        -- An issue names a payment only as its refund's.
        ELSE refund_id IS NOT NULL OR payment_id IS NULL END),
    CONSTRAINT credit_entry_account_fkey FOREIGN KEY (store_id, account_id) REFERENCES credit_account (store_id, id),
    CONSTRAINT credit_entry_payment_fkey FOREIGN KEY (store_id, payment_id) REFERENCES payment (store_id, id),
    CONSTRAINT credit_entry_refund_fkey FOREIGN KEY (store_id, refund_id) REFERENCES refund (store_id, id)
);
-- Query: an account's history.
CREATE INDEX credit_entry_account_idx ON credit_entry (store_id, account_id, created_at, id);
CREATE UNIQUE INDEX credit_entry_one_spend_per_payment ON credit_entry (store_id, payment_id) WHERE kind = 'spend';
CREATE UNIQUE INDEX credit_entry_one_per_refund ON credit_entry (store_id, refund_id) WHERE kind IN ('return', 'issue');
CREATE TRIGGER credit_entry_no_change BEFORE UPDATE OR DELETE ON credit_entry
    FOR EACH ROW EXECUTE FUNCTION refuse_change('credit_entry_immutable');
CREATE TRIGGER credit_entry_no_truncate BEFORE TRUNCATE ON credit_entry
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('credit_entry_immutable');

-- After the insert, so that a skipped ON CONFLICT row moves nothing.
CREATE FUNCTION apply_credit_entry() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    account credit_account;
    paid record;
    given bigint;
BEGIN
    -- The account's lock comes first, so the sums below see what other writers committed.
    SELECT * INTO account FROM credit_account
        WHERE store_id = NEW.store_id AND id = NEW.account_id FOR NO KEY UPDATE;

    IF NEW.kind = 'spend' THEN
        IF NOT EXISTS (SELECT 1 FROM payment p JOIN orders o ON o.store_id = p.store_id AND o.id = p.order_id
            WHERE p.store_id = NEW.store_id AND p.id = NEW.payment_id AND p.provider = 'store_credit'
                AND p.amount = NEW.amount AND p.currency = account.currency
                AND o.customer_id = account.customer_id AND o.company_id IS NULL)
        THEN
            RAISE EXCEPTION 'a spend pays a store_credit payment of the account''s own order, amount and currency'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_spend_matches_payment';
        END IF;
    ELSIF NEW.refund_id IS NOT NULL THEN
        -- The refund is locked, so it cannot be sent or changed while this entry is written.
        SELECT p.id, p.provider, p.captured_amount INTO paid
            FROM refund r
            JOIN payment p ON p.store_id = r.store_id AND p.id = r.payment_id
            JOIN orders o ON o.store_id = p.store_id AND o.id = p.order_id
            WHERE r.store_id = NEW.store_id AND r.id = NEW.refund_id AND r.status = 'done' AND r.amount = NEW.amount
                AND (NEW.kind <> 'issue' OR (r.sent_at IS NULL AND r.provider_ref IS NULL))
                AND coalesce(p.captured_currency, p.currency) = account.currency
                AND o.customer_id = account.customer_id AND o.company_id IS NULL
            FOR NO KEY UPDATE OF r;
        -- A return gives back credit that was spent; an issue turns a provider's money into credit.
        IF NOT FOUND OR (NEW.kind = 'return') <> (paid.provider = 'store_credit')
            OR (NEW.kind = 'return' AND NOT EXISTS (SELECT 1 FROM credit_entry
                WHERE store_id = NEW.store_id AND payment_id = paid.id AND kind = 'spend' AND account_id = account.id))
        THEN
            RAISE EXCEPTION 'the entry does not match its refund'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_entry_matches_refund';
        END IF;
        IF NEW.payment_id <> paid.id THEN
            RAISE EXCEPTION 'the entry names another payment than its refund''s'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_entry_payment_of_refund';
        END IF;
        IF NEW.kind = 'return' AND NEW.amount + (SELECT coalesce(sum(e.amount), 0)
                FROM refund r JOIN credit_entry e ON e.store_id = r.store_id AND e.refund_id = r.id AND e.kind = 'return'
                WHERE r.store_id = NEW.store_id AND r.payment_id = paid.id AND e.id <> NEW.id)
            > (SELECT amount FROM credit_entry WHERE store_id = NEW.store_id AND payment_id = paid.id AND kind = 'spend')
        THEN
            RAISE EXCEPTION 'more would be returned than was spent'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_return_within_spent';
        END IF;
        SELECT coalesce(sum(e.amount), 0) INTO given
            FROM refund r JOIN credit_entry e
                ON e.store_id = r.store_id AND e.refund_id = r.id AND e.kind IN ('return', 'issue')
            WHERE r.store_id = NEW.store_id AND r.payment_id = paid.id;
        IF given > paid.captured_amount THEN
            RAISE EXCEPTION 'more would be given back than was taken'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_return_within_taken';
        END IF;
    END IF;

    UPDATE credit_account
        SET balance = balance + CASE WHEN NEW.kind IN ('issue', 'return') THEN NEW.amount ELSE -NEW.amount END
        WHERE store_id = NEW.store_id AND id = NEW.account_id;
    RETURN NULL;
END
$$;
CREATE TRIGGER credit_entry_apply AFTER INSERT ON credit_entry
    FOR EACH ROW EXECUTE FUNCTION apply_credit_entry();

-- A refund that credit was given for stays as it is: sending, failing or changing it would pay
-- the same money twice.
CREATE FUNCTION guard_credited_refund() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM credit_entry
        WHERE store_id = OLD.store_id AND refund_id = OLD.id AND kind IN ('return', 'issue'))
    THEN
        RAISE EXCEPTION 'credit was given for this refund'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'refund_credited_fixed';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER refund_credited_fixed BEFORE UPDATE OF amount, status, payment_id, sent_at, provider_ref ON refund
    FOR EACH ROW WHEN ((NEW.amount, NEW.status, NEW.payment_id, NEW.sent_at, NEW.provider_ref)
        IS DISTINCT FROM (OLD.amount, OLD.status, OLD.payment_id, OLD.sent_at, OLD.provider_ref))
    EXECUTE FUNCTION guard_credited_refund();

-- What was sent to a provider stays recorded as sent.
CREATE TRIGGER refund_sent_kept BEFORE UPDATE OF sent_at ON refund
    FOR EACH ROW WHEN (OLD.sent_at IS NOT NULL AND NEW.sent_at IS NULL) EXECUTE FUNCTION refuse_fixed('refund_sent_kept');
CREATE TRIGGER refund_sent_undeletable BEFORE DELETE ON refund
    FOR EACH ROW WHEN (OLD.sent_at IS NOT NULL) EXECUTE FUNCTION refuse_fixed('refund_sent_undeletable');
