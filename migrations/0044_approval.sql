-- A company cart sent to an admin, and who the order came from.
CREATE TABLE cart_approval (
    id text CONSTRAINT cart_approval_pkey PRIMARY KEY DEFAULT new_id('apr'),
    store_id text NOT NULL CONSTRAINT cart_approval_store_fkey REFERENCES store (id),
    cart_id text NOT NULL,
    company_id text NOT NULL,
    requested_by text NOT NULL,
    note text,
    status text NOT NULL DEFAULT 'requested'
        CONSTRAINT cart_approval_status_check CHECK (status IN ('requested', 'placed', 'declined', 'withdrawn')),
    cart_version bigint NOT NULL,
    -- The cart's total when asked, for the mail and the list.
    total bigint NOT NULL,
    items bigint NOT NULL,
    currency text NOT NULL,
    decided_by text,
    message text,
    order_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz,
    CONSTRAINT cart_approval_store_id_key UNIQUE (store_id, id),
    CONSTRAINT cart_approval_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id) ON DELETE CASCADE,
    CONSTRAINT cart_approval_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id),
    CONSTRAINT cart_approval_requester_fkey FOREIGN KEY (store_id, requested_by) REFERENCES customer (store_id, id),
    CONSTRAINT cart_approval_decider_fkey FOREIGN KEY (store_id, decided_by) REFERENCES customer (store_id, id),
    CONSTRAINT cart_approval_order_fkey FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id)
);
CREATE UNIQUE INDEX cart_approval_open_key ON cart_approval (store_id, cart_id) WHERE status = 'requested';
-- Query: the last request of a cart.
CREATE INDEX cart_approval_cart_idx ON cart_approval (store_id, cart_id, id);
-- Query: me.approvals.
CREATE INDEX cart_approval_company_idx ON cart_approval (store_id, company_id, id);
CREATE INDEX cart_approval_requester_idx ON cart_approval (store_id, requested_by, id);
CREATE INDEX cart_approval_order_idx ON cart_approval (store_id, order_id) WHERE order_id IS NOT NULL;
CREATE INDEX cart_approval_decider_idx ON cart_approval (store_id, decided_by) WHERE decided_by IS NOT NULL;

-- The lines of the cart a quote was asked from, each with what it held: {line id: md5}.
ALTER TABLE quote ADD COLUMN source_lines jsonb;

-- What a cart line holds, its private answers included, to tell whether it changed.
CREATE FUNCTION cart_line_mark(shop text, line text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT md5(jsonb_build_array(l.variant_id, l.quantity, l.answers, l.configurator_version_id, l.reference, l.item, l.custom,
        (SELECT jsonb_agg(jsonb_build_array(a.field, a.value) ORDER BY a.field) FROM private_answer a
            WHERE a.store_id = l.store_id AND a.owner_type = 'cart_line' AND a.owner_id = l.id))::text)
    FROM cart_line l WHERE l.store_id = shop AND l.id = line
$$;
