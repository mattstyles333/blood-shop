-- What goes with a product (contract section 23h).
CREATE TABLE product_link (
    store_id text NOT NULL CONSTRAINT product_link_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    to_product_id text NOT NULL,
    kind text NOT NULL CONSTRAINT product_link_kind_check CHECK (kind IN ('related', 'goes_with', 'replaces')),
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT product_link_pkey PRIMARY KEY (store_id, product_id, kind, to_product_id),
    CONSTRAINT product_link_other_check CHECK (product_id <> to_product_id),
    CONSTRAINT product_link_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE,
    CONSTRAINT product_link_to_fkey FOREIGN KEY (store_id, to_product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
CREATE INDEX product_link_to_idx ON product_link (store_id, to_product_id, kind);
