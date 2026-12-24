-- Suppliers, what each sells, and purchase orders.

CREATE TABLE supplier (
    id text CONSTRAINT supplier_pkey PRIMARY KEY DEFAULT new_id('supp'),
    store_id text NOT NULL CONSTRAINT supplier_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    contacts jsonb NOT NULL DEFAULT '[]',
    address jsonb,
    currency text NOT NULL,
    payment_terms text NOT NULL DEFAULT '',
    lead_min integer,
    lead_max integer,
    min_order_amount bigint,
    notes text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'active' CONSTRAINT supplier_status_check CHECK (status IN ('active', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT supplier_store_id_key UNIQUE (store_id, id),
    CONSTRAINT supplier_code_key UNIQUE (store_id, code)
);
-- Query: the supplier list, newest first.
CREATE INDEX supplier_created_idx ON supplier (store_id, created_at DESC, id DESC);

CREATE TABLE supplier_item (
    store_id text NOT NULL CONSTRAINT supplier_item_store_fkey REFERENCES store (id),
    supplier_id text NOT NULL,
    variant_id text NOT NULL,
    supplier_sku text NOT NULL DEFAULT '',
    -- Ten-thousandths of a minor unit of the supplier's currency.
    unit_cost_e4 bigint NOT NULL CONSTRAINT supplier_item_cost_check CHECK (unit_cost_e4 >= 0),
    pack_size integer NOT NULL DEFAULT 1,
    min_quantity integer NOT NULL DEFAULT 1,
    preferred boolean NOT NULL DEFAULT false,
    CONSTRAINT supplier_item_pkey PRIMARY KEY (store_id, supplier_id, variant_id),
    CONSTRAINT supplier_item_supplier_fkey FOREIGN KEY (store_id, supplier_id) REFERENCES supplier (store_id, id) ON DELETE CASCADE,
    CONSTRAINT supplier_item_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX supplier_item_preferred_key ON supplier_item (store_id, variant_id) WHERE preferred;

CREATE TABLE purchase_order (
    id text CONSTRAINT purchase_order_pkey PRIMARY KEY DEFAULT new_id('po'),
    store_id text NOT NULL CONSTRAINT purchase_order_store_fkey REFERENCES store (id),
    number bigint NOT NULL,
    supplier_id text NOT NULL,
    location_id text NOT NULL,
    status text NOT NULL DEFAULT 'draft' CONSTRAINT purchase_order_status_check CHECK (status IN ('draft', 'ordered', 'part_received', 'received', 'cancelled')),
    currency text NOT NULL,
    delivery_cost bigint NOT NULL DEFAULT 0,
    expected_on date,
    reference text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    arrivals jsonb NOT NULL DEFAULT '[]',
    ordered_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT purchase_order_store_id_key UNIQUE (store_id, id),
    CONSTRAINT purchase_order_number_key UNIQUE (store_id, number),
    CONSTRAINT purchase_order_supplier_fkey FOREIGN KEY (store_id, supplier_id) REFERENCES supplier (store_id, id),
    CONSTRAINT purchase_order_location_fkey FOREIGN KEY (store_id, location_id) REFERENCES location (store_id, id)
);
CREATE INDEX purchase_order_created_idx ON purchase_order (store_id, created_at DESC, id DESC);
CREATE INDEX purchase_order_status_idx ON purchase_order (store_id, status);
CREATE INDEX purchase_order_supplier_idx ON purchase_order (store_id, supplier_id);

CREATE TABLE purchase_order_line (
    id text CONSTRAINT purchase_order_line_pkey PRIMARY KEY DEFAULT new_id('poline'),
    store_id text NOT NULL CONSTRAINT purchase_order_line_store_fkey REFERENCES store (id),
    purchase_order_id text NOT NULL,
    position integer NOT NULL,
    variant_id text,
    sku text NOT NULL DEFAULT '',
    description text NOT NULL,
    supplier_sku text NOT NULL DEFAULT '',
    quantity integer NOT NULL CONSTRAINT purchase_order_line_quantity_check CHECK (quantity >= 0),
    unit_cost_e4 bigint NOT NULL CONSTRAINT purchase_order_line_cost_check CHECK (unit_cost_e4 >= 0),
    received integer NOT NULL DEFAULT 0,
    damaged integer NOT NULL DEFAULT 0,
    CONSTRAINT purchase_order_line_order_fkey FOREIGN KEY (store_id, purchase_order_id) REFERENCES purchase_order (store_id, id) ON DELETE CASCADE,
    CONSTRAINT purchase_order_line_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE SET NULL (variant_id)
);
CREATE INDEX purchase_order_line_order_idx ON purchase_order_line (store_id, purchase_order_id, position);
CREATE INDEX purchase_order_line_variant_idx ON purchase_order_line (store_id, variant_id);
