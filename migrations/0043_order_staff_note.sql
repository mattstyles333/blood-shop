-- Staff's own notes on an order (`orders.note`); never shown to the shopper.
CREATE TABLE order_staff_note (
    id text CONSTRAINT order_staff_note_pkey PRIMARY KEY DEFAULT new_id('onte'),
    store_id text NOT NULL CONSTRAINT order_staff_note_store_fkey REFERENCES store (id),
    order_id text NOT NULL,
    note text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT order_staff_note_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
CREATE INDEX order_staff_note_order_idx ON order_staff_note (store_id, order_id, created_at);
