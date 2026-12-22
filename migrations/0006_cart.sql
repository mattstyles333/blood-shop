-- Carts, private answers, files, discounts and delivery.
-- Foreign keys to orders are added in 0007.

CREATE TABLE cart (
    id text CONSTRAINT cart_pkey PRIMARY KEY DEFAULT new_id('cart'),
    store_id text NOT NULL CONSTRAINT cart_store_fkey REFERENCES store (id),
    market_id text NOT NULL,
    customer_id text,
    company_id text,
    status text NOT NULL DEFAULT 'open' CONSTRAINT cart_status_check CHECK (status IN ('open', 'quoted', 'completed', 'expired')),
    version integer NOT NULL DEFAULT 1 CONSTRAINT cart_version_check CHECK (version >= 1),
    email citext,
    phone text,
    first_name text,
    last_name text,
    shipping_address jsonb,
    billing_address jsonb,
    shipping_rate_code text,
    discount_codes text[] NOT NULL DEFAULT '{}',
    po_number text,
    note text,
    attribution jsonb,
    order_id text,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT cart_store_id_key UNIQUE (store_id, id),
    CONSTRAINT cart_completed_order_check CHECK ((status = 'completed') = (order_id IS NOT NULL)),
    CONSTRAINT cart_market_fkey FOREIGN KEY (store_id, market_id) REFERENCES market (store_id, id),
    CONSTRAINT cart_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id),
    CONSTRAINT cart_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id)
);
-- Query: the runner expiring idle carts.
CREATE INDEX cart_expiry_idx ON cart (expires_at) WHERE status = 'open';
-- Query: a signed-in customer's carts.
CREATE INDEX cart_customer_idx ON cart (store_id, customer_id) WHERE customer_id IS NOT NULL;

CREATE TABLE cart_line (
    id text CONSTRAINT cart_line_pkey PRIMARY KEY DEFAULT new_id('line'),
    store_id text NOT NULL CONSTRAINT cart_line_store_fkey REFERENCES store (id),
    cart_id text NOT NULL,
    variant_id text NOT NULL,
    quantity integer NOT NULL CONSTRAINT cart_line_quantity_check CHECK (quantity > 0),
    -- Never private values: those are in private_answer.
    answers jsonb,
    configurator_version_id text,
    seen_unit_amount bigint CONSTRAINT cart_line_seen_unit_check CHECK (seen_unit_amount >= 0),
    seen_line_charge bigint CONSTRAINT cart_line_seen_charge_check CHECK (seen_line_charge >= 0),
    fixed_unit_amount bigint CONSTRAINT cart_line_fixed_unit_check CHECK (fixed_unit_amount >= 0),
    fixed_line_charge bigint CONSTRAINT cart_line_fixed_charge_check CHECK (fixed_line_charge >= 0),
    reference text,
    position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT cart_line_store_id_key UNIQUE (store_id, id),
    CONSTRAINT cart_line_cart_id_key UNIQUE (store_id, id, cart_id),
    CONSTRAINT cart_line_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id) ON DELETE CASCADE,
    CONSTRAINT cart_line_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id),
    CONSTRAINT cart_line_version_fkey FOREIGN KEY (store_id, configurator_version_id) REFERENCES configurator_version (store_id, id)
);
-- Query: carts.get lines.
CREATE INDEX cart_line_cart_idx ON cart_line (store_id, cart_id, position);
-- Query: the foreign key check when a variant is deleted.
CREATE INDEX cart_line_variant_idx ON cart_line (store_id, variant_id);

-- The owner is (owner_type, owner_id). The two generated columns let foreign keys hold it.
CREATE TABLE private_answer (
    id text CONSTRAINT private_answer_pkey PRIMARY KEY DEFAULT new_id('ans'),
    store_id text NOT NULL CONSTRAINT private_answer_store_fkey REFERENCES store (id),
    owner_type text NOT NULL CONSTRAINT private_answer_owner_type_check CHECK (owner_type IN ('cart_line', 'order_line')),
    owner_id text NOT NULL,
    cart_line_id text GENERATED ALWAYS AS (CASE WHEN owner_type = 'cart_line' THEN owner_id END) STORED,
    order_line_id text GENERATED ALWAYS AS (CASE WHEN owner_type = 'order_line' THEN owner_id END) STORED,
    field text NOT NULL,
    -- NULL once purged.
    value jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    purge_at timestamptz,
    CONSTRAINT private_answer_field_key UNIQUE (store_id, owner_type, owner_id, field),
    CONSTRAINT private_answer_cart_line_fkey FOREIGN KEY (store_id, cart_line_id) REFERENCES cart_line (store_id, id) ON DELETE CASCADE
);
-- Query: the runner purging answers that are due.
CREATE INDEX private_answer_purge_idx ON private_answer (purge_at) WHERE value IS NOT NULL;
-- Query: answers of a cart line (move at checkout, delete with the line).
CREATE INDEX private_answer_cart_line_idx ON private_answer (store_id, cart_line_id) WHERE cart_line_id IS NOT NULL;

CREATE TABLE file (
    id text CONSTRAINT file_pkey PRIMARY KEY DEFAULT new_id('file'),
    store_id text NOT NULL CONSTRAINT file_store_fkey REFERENCES store (id),
    cart_id text,
    order_id text,
    purpose text NOT NULL,
    filename text NOT NULL,
    content_type text NOT NULL,
    size bigint NOT NULL CONSTRAINT file_size_check CHECK (size >= 0),
    sha256 bytea NOT NULL CONSTRAINT file_sha256_check CHECK (octet_length(sha256) = 32),
    -- NULL once purged.
    content bytea,
    private boolean NOT NULL DEFAULT true,
    purge_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT file_one_owner_check CHECK (num_nonnulls(cart_id, order_id) = 1),
    CONSTRAINT file_cart_fkey FOREIGN KEY (store_id, cart_id) REFERENCES cart (store_id, id) ON DELETE CASCADE
);
-- Query: the files of a cart or an order (move at checkout, admin order view).
CREATE INDEX file_cart_idx ON file (store_id, cart_id) WHERE cart_id IS NOT NULL;
CREATE INDEX file_order_idx ON file (store_id, order_id) WHERE order_id IS NOT NULL;
-- Query: the runner purging files that are due.
CREATE INDEX file_purge_idx ON file (purge_at) WHERE content IS NOT NULL;

CREATE TABLE discount (
    id text CONSTRAINT discount_pkey PRIMARY KEY DEFAULT new_id('disc'),
    store_id text NOT NULL CONSTRAINT discount_store_fkey REFERENCES store (id),
    -- The discount's name in the admin API (PUT /discounts/{key}); code is what a shopper types.
    key citext NOT NULL,
    code citext,
    title text NOT NULL,
    kind text NOT NULL CONSTRAINT discount_kind_check CHECK (kind IN ('percent', 'amount', 'free_shipping', 'quantity_free')),
    -- percent: basis points. amount: minor units. quantity_free: free units. free_shipping: 0.
    value bigint NOT NULL DEFAULT 0 CONSTRAINT discount_value_check CHECK (value >= 0),
    currency text CONSTRAINT discount_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    applies_to jsonb NOT NULL DEFAULT '{}',
    min_subtotal bigint CONSTRAINT discount_min_subtotal_check CHECK (min_subtotal >= 0),
    min_quantity integer CONSTRAINT discount_min_quantity_check CHECK (min_quantity >= 1),
    starts_at timestamptz,
    ends_at timestamptz,
    usage_limit integer CONSTRAINT discount_usage_limit_value_check CHECK (usage_limit >= 0),
    per_customer_limit integer CONSTRAINT discount_per_customer_limit_check CHECK (per_customer_limit >= 0),
    used integer NOT NULL DEFAULT 0 CONSTRAINT discount_used_check CHECK (used >= 0),
    combines boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'active' CONSTRAINT discount_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT discount_store_id_key UNIQUE (store_id, id),
    CONSTRAINT discount_key_key UNIQUE (store_id, key),
    CONSTRAINT discount_code_key UNIQUE (store_id, code),
    CONSTRAINT discount_percent_check CHECK (kind <> 'percent' OR value <= 10000),
    CONSTRAINT discount_amount_currency_check CHECK (kind <> 'amount' OR currency IS NOT NULL),
    CONSTRAINT discount_quantity_free_check CHECK (kind <> 'quantity_free' OR min_quantity IS NOT NULL),
    CONSTRAINT discount_window_check CHECK (ends_at > starts_at)
);
-- Query: the automatic discounts (no code) on every cart read.
CREATE INDEX discount_automatic_idx ON discount (store_id) WHERE code IS NULL AND status = 'active';

-- A limit lowered below what is already used is allowed; using one more is not.
CREATE FUNCTION check_discount_usage() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.used > OLD.used AND NEW.used > NEW.usage_limit THEN
        RAISE EXCEPTION 'discount usage limit reached'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'discount_usage_limit';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER discount_usage BEFORE UPDATE OF used ON discount FOR EACH ROW EXECUTE FUNCTION check_discount_usage();

CREATE TABLE shipping_zone (
    id text CONSTRAINT shipping_zone_pkey PRIMARY KEY DEFAULT new_id('zone'),
    store_id text NOT NULL CONSTRAINT shipping_zone_store_fkey REFERENCES store (id),
    name text NOT NULL,
    countries text[] NOT NULL CONSTRAINT shipping_zone_countries_check CHECK (all_countries(countries)),
    postcode_include text[] NOT NULL DEFAULT '{}',
    postcode_exclude text[] NOT NULL DEFAULT '{}',
    position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT shipping_zone_store_id_key UNIQUE (store_id, id),
    CONSTRAINT shipping_zone_name_key UNIQUE (store_id, name)
);

CREATE TABLE shipping_rate (
    id text CONSTRAINT shipping_rate_pkey PRIMARY KEY DEFAULT new_id('rate'),
    store_id text NOT NULL CONSTRAINT shipping_rate_store_fkey REFERENCES store (id),
    zone_id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    currency text NOT NULL CONSTRAINT shipping_rate_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    amount bigint NOT NULL CONSTRAINT shipping_rate_amount_check CHECK (amount >= 0),
    free_from bigint CONSTRAINT shipping_rate_free_from_check CHECK (free_from >= 0),
    min_weight_g integer CONSTRAINT shipping_rate_min_weight_check CHECK (min_weight_g >= 0),
    max_weight_g integer CONSTRAINT shipping_rate_max_weight_check CHECK (max_weight_g >= 0),
    min_days integer CONSTRAINT shipping_rate_min_days_check CHECK (min_days >= 0),
    max_days integer CONSTRAINT shipping_rate_max_days_check CHECK (max_days >= 0),
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT shipping_rate_code_key UNIQUE (store_id, zone_id, code),
    CONSTRAINT shipping_rate_weight_range_check CHECK (min_weight_g <= max_weight_g),
    CONSTRAINT shipping_rate_days_range_check CHECK (min_days <= max_days),
    CONSTRAINT shipping_rate_zone_fkey FOREIGN KEY (store_id, zone_id) REFERENCES shipping_zone (store_id, id) ON DELETE CASCADE
);

-- A line's private answers hang off its id, so a line that changed cart would take them with it.
CREATE FUNCTION refuse_cart_line_move() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'a cart line never changes cart'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'cart_line_cart_fixed';
END
$$;
CREATE TRIGGER cart_line_cart_fixed BEFORE UPDATE OF cart_id ON cart_line
    FOR EACH ROW WHEN (NEW.cart_id IS DISTINCT FROM OLD.cart_id) EXECUTE FUNCTION refuse_cart_line_move();
