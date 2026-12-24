-- After the sale: carriers, corrected and cancelled shipments, tracking events, edited notes.

-- A shop's own carriers, and its own wording of the ones the release brings (same code).
CREATE TABLE carrier (
    store_id text NOT NULL CONSTRAINT carrier_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    url_pattern text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT carrier_pkey PRIMARY KEY (store_id, code)
);

ALTER TABLE shipment DROP CONSTRAINT shipment_status_check;
ALTER TABLE shipment ADD CONSTRAINT shipment_status_check CHECK (status IN ('shipped', 'delivered', 'cancelled'));
ALTER TABLE shipment ADD COLUMN carrier_code text;
ALTER TABLE shipment ADD COLUMN cancelled_at timestamptz;

-- What a carrier, or an adapter outside, said about a parcel.
CREATE TABLE shipment_event (
    id text CONSTRAINT shipment_event_pkey PRIMARY KEY DEFAULT new_id('tev'),
    store_id text NOT NULL CONSTRAINT shipment_event_store_fkey REFERENCES store (id),
    shipment_id text NOT NULL,
    order_id text NOT NULL,
    -- The sender's own ID: sent again, nothing is added.
    external_id text,
    state text NOT NULL CONSTRAINT shipment_event_state_check CHECK (state IN ('in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned')),
    words text,
    place text,
    at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT shipment_event_shipment_fkey FOREIGN KEY (store_id, shipment_id, order_id) REFERENCES shipment (store_id, id, order_id),
    CONSTRAINT shipment_event_external_key UNIQUE (store_id, shipment_id, external_id)
);
-- Query: orders.get shipments[].events.
CREATE INDEX shipment_event_shipment_idx ON shipment_event (store_id, shipment_id, at);

-- A shipment taken back returns its units to the order's hold.
ALTER TABLE stock_movement DROP CONSTRAINT stock_movement_kind_check;
ALTER TABLE stock_movement ADD CONSTRAINT stock_movement_kind_check CHECK (kind IN ('receive', 'adjust', 'reserve', 'release', 'ship', 'return', 'unship'));
ALTER TABLE stock_movement DROP CONSTRAINT stock_movement_order_needed_check;
ALTER TABLE stock_movement ADD CONSTRAINT stock_movement_order_needed_check CHECK (kind NOT IN ('reserve', 'release', 'ship', 'unship') OR order_line_id IS NOT NULL);

ALTER TABLE order_staff_note ADD COLUMN edited_at timestamptz;

-- The hold's own guard has to count what a taken-back shipment gives back.
CREATE OR REPLACE FUNCTION check_stock_hold() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    held bigint;
BEGIN
    -- Serialises writers of one line; the sum below then sees what they committed.
    PERFORM 1 FROM order_line WHERE store_id = NEW.store_id AND id = NEW.order_line_id FOR NO KEY UPDATE;
    SELECT coalesce(sum(CASE kind WHEN 'reserve' THEN quantity WHEN 'release' THEN -quantity WHEN 'ship' THEN -quantity WHEN 'unship' THEN quantity ELSE 0 END), 0)
        INTO held FROM stock_movement
        WHERE store_id = NEW.store_id AND order_line_id = NEW.order_line_id AND location_id = NEW.location_id;
    IF NEW.quantity > held THEN
        RAISE EXCEPTION '% of % exceeds the % held', NEW.kind, NEW.quantity, held
            USING ERRCODE = 'check_violation', CONSTRAINT = 'stock_movement_within_hold';
    END IF;
    RETURN NEW;
END
$$;
