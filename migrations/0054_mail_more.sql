-- Words staff write for the buyer when they answer a return; `note` stays staff only.
ALTER TABLE return_request ADD COLUMN message text CONSTRAINT return_request_message_check CHECK (char_length(message) <= 600);

-- A shopper who asked to be told when a variant can be bought again.
CREATE TABLE stock_alert (
    id text CONSTRAINT stock_alert_pkey PRIMARY KEY DEFAULT new_id('sal'),
    store_id text NOT NULL CONSTRAINT stock_alert_store_fkey REFERENCES store (id),
    storefront_id text NOT NULL,
    variant_id text NOT NULL,
    email citext NOT NULL,
    locale text NOT NULL,
    status text NOT NULL DEFAULT 'waiting' CONSTRAINT stock_alert_status_check CHECK (status IN ('waiting', 'sent', 'cancelled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    queued_at timestamptz,
    CONSTRAINT stock_alert_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE,
    CONSTRAINT stock_alert_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX stock_alert_waiting_key ON stock_alert (store_id, variant_id, email) WHERE status = 'waiting';
-- Query: the job matching waiting alerts to stock.
CREATE INDEX stock_alert_waiting_idx ON stock_alert (store_id, variant_id, created_at) WHERE status = 'waiting';
-- Query: erase and export a person's alerts.
CREATE INDEX stock_alert_email_idx ON stock_alert (store_id, email);

-- Who asked for no more of one kind of mail. Only a digest of the address is kept.
CREATE TABLE mail_stop (
    store_id text NOT NULL CONSTRAINT mail_stop_store_fkey REFERENCES store (id),
    email_hash bytea NOT NULL,
    kind text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT mail_stop_pkey PRIMARY KEY (store_id, email_hash, kind)
);

-- One reminder a basket, one review request an order.
CREATE UNIQUE INDEX message_once_idx ON message (store_id, kind, subject_id) WHERE kind IN ('cart_reminder', 'review_request');

-- Whether `address` agrees to marketing mail about a basket or order made at `made`, with the box
-- `ticked` or not. The newer choice wins, and a press of unsubscribe since then is a no, for a
-- guest too. PL/pgSQL: `customer.consented_at` comes with a later migration.
CREATE FUNCTION mail_consents(shop text, address citext, ticked boolean, made timestamptz) RETURNS boolean LANGUAGE plpgsql STABLE AS $$
DECLARE
    chosen boolean;
    chosen_at timestamptz;
BEGIN
    IF EXISTS (SELECT 1 FROM mail_stop x WHERE x.store_id = shop AND x.email_hash = digest(lower(address::text), 'sha256')
            AND x.created_at >= made) THEN
        RETURN false;
    END IF;
    SELECT c.marketing_consent, c.consented_at INTO chosen, chosen_at FROM customer c
        WHERE c.store_id = shop AND c.email = address AND c.status = 'active';
    IF chosen_at >= made THEN
        RETURN chosen;
    END IF;
    RETURN ticked OR coalesce(chosen, false);
END $$;
