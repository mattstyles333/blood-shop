-- Stock moved between places, and what a movement of stock says about itself.
CREATE TABLE transfer (
    id text CONSTRAINT transfer_pkey PRIMARY KEY DEFAULT new_id('trf'),
    store_id text NOT NULL CONSTRAINT transfer_store_fkey REFERENCES store (id),
    from_location_id text NOT NULL,
    to_location_id text NOT NULL,
    status text NOT NULL DEFAULT 'draft'
        CONSTRAINT transfer_status_check CHECK (status IN ('draft', 'on_the_way', 'part_arrived', 'arrived', 'cancelled')),
    reference text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz,
    arrived_at timestamptz,
    CONSTRAINT transfer_store_id_key UNIQUE (store_id, id),
    CONSTRAINT transfer_places_check CHECK (from_location_id <> to_location_id),
    CONSTRAINT transfer_from_fkey FOREIGN KEY (store_id, from_location_id) REFERENCES location (store_id, id),
    CONSTRAINT transfer_to_fkey FOREIGN KEY (store_id, to_location_id) REFERENCES location (store_id, id)
);
CREATE INDEX transfer_created_idx ON transfer (store_id, created_at DESC, id DESC);
CREATE INDEX transfer_status_idx ON transfer (store_id, status, created_at DESC);
CREATE INDEX transfer_from_idx ON transfer (store_id, from_location_id);
CREATE INDEX transfer_to_idx ON transfer (store_id, to_location_id);

CREATE TABLE transfer_line (
    store_id text NOT NULL CONSTRAINT transfer_line_store_fkey REFERENCES store (id),
    transfer_id text NOT NULL,
    variant_id text NOT NULL,
    position integer NOT NULL,
    quantity integer NOT NULL CONSTRAINT transfer_line_quantity_check CHECK (quantity > 0),
    arrived integer NOT NULL DEFAULT 0,
    damaged integer NOT NULL DEFAULT 0,
    missing integer NOT NULL DEFAULT 0,
    CONSTRAINT transfer_line_pkey PRIMARY KEY (store_id, transfer_id, variant_id),
    CONSTRAINT transfer_line_accounted_check CHECK (arrived >= 0 AND damaged >= 0 AND missing >= 0 AND arrived + damaged + missing <= quantity),
    CONSTRAINT transfer_line_transfer_fkey FOREIGN KEY (store_id, transfer_id) REFERENCES transfer (store_id, id) ON DELETE CASCADE,
    -- A variant that ever moved has movements and cannot be deleted; a draft line goes with it.
    CONSTRAINT transfer_line_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE
);
CREATE INDEX transfer_line_variant_idx ON transfer_line (store_id, variant_id);

-- Who: taken from the transaction's own settings, which the server sets for a write with a secret
-- key or by staff. Empty for what a shopper or the server itself did.
ALTER TABLE stock_movement
    ADD COLUMN actor_id text DEFAULT nullif(current_setting('shop.actor_id', true), ''),
    ADD COLUMN actor_name text DEFAULT nullif(current_setting('shop.actor_name', true), ''),
    ADD COLUMN reason_code text CONSTRAINT stock_movement_reason_code_check CHECK (reason_code IN ('count', 'damaged', 'lost', 'found', 'other')),
    ADD COLUMN document_type text,
    ADD COLUMN document_id text;
ALTER TABLE stock_movement DROP CONSTRAINT stock_movement_kind_check;
ALTER TABLE stock_movement ADD CONSTRAINT stock_movement_kind_check CHECK (kind IN ('receive', 'adjust', 'reserve', 'release', 'ship', 'return', 'unship', 'transfer_out', 'transfer_in', 'write_off'));
CREATE INDEX stock_movement_newest_idx ON stock_movement (store_id, created_at DESC, id DESC);
CREATE INDEX stock_movement_location_idx ON stock_movement (store_id, location_id, created_at DESC);
CREATE INDEX stock_movement_document_idx ON stock_movement (store_id, document_id) WHERE document_id IS NOT NULL;
CREATE INDEX stock_movement_order_idx ON stock_movement (store_id, order_id) WHERE order_id IS NOT NULL;
