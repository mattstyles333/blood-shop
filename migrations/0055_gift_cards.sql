-- Gift cards (contract 23f): a gift card is a credit account without a customer. Spending it is a
-- `store_credit` payment like any other, so refunds, expiry and the ledger hold for it too.
SET LOCAL lock_timeout = '5s';

ALTER TABLE product DROP CONSTRAINT product_kind_check,
    ADD CONSTRAINT product_kind_check CHECK (kind IN ('goods', 'made_to_order', 'service', 'gift_card')),
    -- A free amount, per currency: [{currency, min, max}]. Empty: the variants' prices only.
    ADD COLUMN gift_amounts jsonb NOT NULL DEFAULT '[]';
ALTER TABLE order_line DROP CONSTRAINT order_line_kind_check,
    ADD CONSTRAINT order_line_kind_check CHECK (kind IN ('goods', 'made_to_order', 'service', 'gift_card')),
    -- Who gets the card: {amount?, to_email?, to_name?, message?, send_on?}.
    ADD COLUMN gift jsonb;
ALTER TABLE cart_line ADD COLUMN gift jsonb;
-- The accounts of the gift cards put in, never their codes.
ALTER TABLE cart ADD COLUMN gift_cards jsonb NOT NULL DEFAULT '[]';

ALTER TABLE credit_account
    ALTER COLUMN customer_id DROP NOT NULL,
    ADD COLUMN kind text NOT NULL DEFAULT 'customer' CONSTRAINT credit_account_kind_check CHECK (kind IN ('customer', 'gift_card')),
    -- SHA-256 of the code. The code itself is never stored.
    ADD COLUMN code_hash bytea,
    -- A new code is the next generation: the one before stops working.
    ADD COLUMN generation int NOT NULL DEFAULT 1,
    ADD COLUMN last4 text,
    ADD COLUMN expires_at timestamptz,
    ADD COLUMN status text NOT NULL DEFAULT 'active' CONSTRAINT credit_account_status_check CHECK (status IN ('active', 'blocked')),
    -- The order line and unit that sold it; none for one staff made.
    ADD COLUMN order_id text,
    ADD COLUMN order_line_id text,
    ADD COLUMN unit int,
    ADD COLUMN face bigint,
    ADD COLUMN to_email citext,
    ADD COLUMN to_name text,
    ADD COLUMN message text,
    ADD COLUMN send_on date,
    ADD COLUMN locale text,
    ADD COLUMN storefront_id text,
    -- Why staff made it.
    ADD COLUMN reason text,
    ADD CONSTRAINT credit_account_owner_check CHECK (CASE kind
        WHEN 'customer' THEN customer_id IS NOT NULL AND code_hash IS NULL
        ELSE customer_id IS NULL AND code_hash IS NOT NULL AND face IS NOT NULL END),
    ADD CONSTRAINT credit_account_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id);
CREATE UNIQUE INDEX credit_account_code_key ON credit_account (store_id, code_hash) WHERE code_hash IS NOT NULL;
-- One card for each unit sold, however often the order is looked at.
CREATE UNIQUE INDEX credit_account_sold_key ON credit_account (store_id, order_line_id, unit) WHERE order_line_id IS NOT NULL;
CREATE INDEX credit_account_order_idx ON credit_account (store_id, order_id) WHERE order_id IS NOT NULL;
-- Query: staff looking a card up.
CREATE INDEX credit_account_last4_idx ON credit_account (store_id, last4) WHERE kind = 'gift_card';

CREATE OR REPLACE FUNCTION guard_credit_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.balance <> 0 THEN
            RAISE EXCEPTION 'a credit account starts empty'
                USING ERRCODE = 'check_violation', CONSTRAINT = 'credit_balance_by_entry';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.store_id <> OLD.store_id OR NEW.customer_id IS DISTINCT FROM OLD.customer_id OR NEW.kind <> OLD.kind OR NEW.currency <> OLD.currency THEN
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

CREATE OR REPLACE FUNCTION apply_credit_entry() RETURNS trigger LANGUAGE plpgsql AS $$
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
                AND (account.kind = 'gift_card' OR (o.customer_id = account.customer_id AND o.company_id IS NULL)))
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
                AND (account.kind = 'gift_card' OR (o.customer_id = account.customer_id AND o.company_id IS NULL))
                -- A gift card takes only its own money back: nothing is turned into one.
                AND (account.kind = 'customer' OR NEW.kind = 'return')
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
