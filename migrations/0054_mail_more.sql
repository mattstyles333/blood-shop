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
