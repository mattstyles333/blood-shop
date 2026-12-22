-- Price lists, prices, stock locations, levels and movements.

CREATE TABLE price_list (
    id text CONSTRAINT price_list_pkey PRIMARY KEY DEFAULT new_id('plist'),
    store_id text NOT NULL CONSTRAINT price_list_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    market_id text NOT NULL,
    priority integer NOT NULL DEFAULT 0,
    audience text NOT NULL DEFAULT 'everyone' CONSTRAINT price_list_audience_check CHECK (audience IN ('everyone', 'companies')),
    starts_at timestamptz,
    ends_at timestamptz,
    status text NOT NULL DEFAULT 'active' CONSTRAINT price_list_status_check CHECK (status IN ('draft', 'active', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT price_list_store_id_key UNIQUE (store_id, id),
    CONSTRAINT price_list_code_key UNIQUE (store_id, code),
    CONSTRAINT price_list_window_check CHECK (ends_at > starts_at),
    CONSTRAINT price_list_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id)
);
-- Query: the eligible lists of a market, highest priority first.
CREATE INDEX price_list_eligible_idx ON price_list (store_id, market_id, status, priority DESC);

CREATE TABLE price_list_company (
    store_id text NOT NULL CONSTRAINT price_list_company_store_fkey REFERENCES store (id),
    price_list_id text NOT NULL,
    company_id text NOT NULL,
    CONSTRAINT price_list_company_pkey PRIMARY KEY (store_id, price_list_id, company_id),
    CONSTRAINT price_list_company_list_fkey FOREIGN KEY (store_id, price_list_id) REFERENCES price_list (store_id, id) ON DELETE CASCADE,
    CONSTRAINT price_list_company_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE
);
-- Query: the lists a signed-in company may use.
CREATE INDEX price_list_company_company_idx ON price_list_company (store_id, company_id);

CREATE TABLE price (
    store_id text NOT NULL CONSTRAINT price_store_fkey REFERENCES store (id),
    price_list_id text NOT NULL,
    variant_id text NOT NULL,
    min_quantity integer NOT NULL DEFAULT 1 CONSTRAINT price_min_quantity_check CHECK (min_quantity >= 1),
    amount bigint CONSTRAINT price_amount_check CHECK (amount >= 0),
    compare_at bigint CONSTRAINT price_compare_at_check CHECK (compare_at >= 0),
    on_request boolean NOT NULL DEFAULT false,
    CONSTRAINT price_pkey PRIMARY KEY (store_id, price_list_id, variant_id, min_quantity),
    CONSTRAINT price_amount_or_request_check CHECK (on_request = (amount IS NULL)),
    CONSTRAINT price_list_fkey FOREIGN KEY (store_id, price_list_id) REFERENCES price_list (store_id, id) ON DELETE CASCADE,
    CONSTRAINT price_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE
);
-- Query: price lookup for a set of variants across lists.
CREATE INDEX price_variant_idx ON price (store_id, variant_id, price_list_id, min_quantity);

CREATE TABLE config_price (
    store_id text NOT NULL CONSTRAINT config_price_store_fkey REFERENCES store (id),
    price_list_id text NOT NULL,
    configurator_id text NOT NULL,
    price_key text NOT NULL,
    amount bigint CONSTRAINT config_price_amount_check CHECK (amount >= 0),
    on_request boolean NOT NULL DEFAULT false,
    CONSTRAINT config_price_pkey PRIMARY KEY (store_id, price_list_id, configurator_id, price_key),
    CONSTRAINT config_price_amount_or_request_check CHECK (on_request = (amount IS NULL)),
    CONSTRAINT config_price_list_fkey FOREIGN KEY (store_id, price_list_id) REFERENCES price_list (store_id, id) ON DELETE CASCADE,
    CONSTRAINT config_price_configurator_fkey FOREIGN KEY (store_id, configurator_id) REFERENCES configurator (store_id, id) ON DELETE CASCADE
);
-- Query: all of one configurator's prices (products.configurator, configure).
CREATE INDEX config_price_configurator_idx ON config_price (store_id, configurator_id, price_list_id);

CREATE TABLE location (
    id text CONSTRAINT location_pkey PRIMARY KEY DEFAULT new_id('loc'),
    store_id text NOT NULL CONSTRAINT location_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT location_store_id_key UNIQUE (store_id, id),
    CONSTRAINT location_code_key UNIQUE (store_id, code)
);

-- on_hand may be below reserved, and below 0 after shipping a backorder: the shelf is the truth.
CREATE TABLE stock (
    store_id text NOT NULL CONSTRAINT stock_store_fkey REFERENCES store (id),
    variant_id text NOT NULL,
    location_id text NOT NULL,
    on_hand integer NOT NULL DEFAULT 0,
    reserved integer NOT NULL DEFAULT 0 CONSTRAINT stock_reserved_check CHECK (reserved >= 0),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT stock_pkey PRIMARY KEY (store_id, variant_id, location_id),
    CONSTRAINT stock_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE,
    CONSTRAINT stock_location_fkey FOREIGN KEY (store_id, location_id) REFERENCES location (store_id, id)
);

-- The foreign key to the order line is added in 0007.
CREATE TABLE stock_movement (
    id text CONSTRAINT stock_movement_pkey PRIMARY KEY DEFAULT new_id('smov'),
    store_id text NOT NULL CONSTRAINT stock_movement_store_fkey REFERENCES store (id),
    variant_id text NOT NULL,
    location_id text NOT NULL,
    kind text NOT NULL CONSTRAINT stock_movement_kind_check CHECK (kind IN ('receive', 'adjust', 'reserve', 'release', 'ship', 'return')),
    quantity integer NOT NULL,
    reason text,
    order_id text,
    order_line_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT stock_movement_quantity_check CHECK (CASE WHEN kind = 'adjust' THEN quantity <> 0 ELSE quantity > 0 END),
    CONSTRAINT stock_movement_order_pair_check CHECK ((order_id IS NULL) = (order_line_id IS NULL)),
    CONSTRAINT stock_movement_order_needed_check CHECK (kind NOT IN ('reserve', 'release', 'ship') OR order_line_id IS NOT NULL),
    CONSTRAINT stock_movement_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id),
    CONSTRAINT stock_movement_location_fkey FOREIGN KEY (store_id, location_id) REFERENCES location (store_id, id)
);
CREATE TRIGGER stock_movement_no_change BEFORE UPDATE OR DELETE ON stock_movement
    FOR EACH ROW EXECUTE FUNCTION refuse_change('stock_movement_immutable');
CREATE TRIGGER stock_movement_no_truncate BEFORE TRUNCATE ON stock_movement
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('stock_movement_immutable');
-- Query: what an order line still holds (release, ship, and the hold check).
CREATE INDEX stock_movement_line_idx ON stock_movement (store_id, order_line_id) WHERE order_line_id IS NOT NULL;
-- Query: admin movement history of a variant.
CREATE INDEX stock_movement_variant_idx ON stock_movement (store_id, variant_id, created_at DESC);
