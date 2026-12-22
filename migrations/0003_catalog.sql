-- Configurators, products, variants, media, attributes and collections.

CREATE TABLE configurator (
    id text CONSTRAINT configurator_pkey PRIMARY KEY DEFAULT new_id('cfg'),
    store_id text NOT NULL CONSTRAINT configurator_store_fkey REFERENCES store (id),
    code text NOT NULL,
    name text NOT NULL,
    live_version integer,
    -- Versions are never removed, so deleting a configurator only archives it.
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT configurator_store_id_key UNIQUE (store_id, id),
    CONSTRAINT configurator_code_key UNIQUE (store_id, code)
);

CREATE TABLE configurator_version (
    id text CONSTRAINT configurator_version_pkey PRIMARY KEY DEFAULT new_id('cfgv'),
    store_id text NOT NULL CONSTRAINT configurator_version_store_fkey REFERENCES store (id),
    configurator_id text NOT NULL,
    version integer NOT NULL CONSTRAINT configurator_version_version_check CHECK (version >= 1),
    doc jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT configurator_version_store_id_key UNIQUE (store_id, id),
    CONSTRAINT configurator_version_number_key UNIQUE (store_id, configurator_id, version),
    CONSTRAINT configurator_version_configurator_fkey FOREIGN KEY (store_id, configurator_id) REFERENCES configurator (store_id, id)
);
CREATE TRIGGER configurator_version_no_change BEFORE UPDATE OR DELETE ON configurator_version
    FOR EACH ROW EXECUTE FUNCTION refuse_change('configurator_version_immutable');
CREATE TRIGGER configurator_version_no_truncate BEFORE TRUNCATE ON configurator_version
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('configurator_version_immutable');

ALTER TABLE configurator ADD CONSTRAINT configurator_live_version_fkey
    FOREIGN KEY (store_id, id, live_version) REFERENCES configurator_version (store_id, configurator_id, version);

CREATE TABLE product (
    id text CONSTRAINT product_pkey PRIMARY KEY DEFAULT new_id('prod'),
    store_id text NOT NULL CONSTRAINT product_store_fkey REFERENCES store (id),
    handle text NOT NULL,
    title text NOT NULL,
    subtitle text,
    description text NOT NULL DEFAULT '',
    brand text,
    kind text NOT NULL DEFAULT 'goods' CONSTRAINT product_kind_check CHECK (kind IN ('goods', 'made_to_order', 'service')),
    status text NOT NULL DEFAULT 'draft' CONSTRAINT product_status_check CHECK (status IN ('draft', 'active', 'archived')),
    tax_class text NOT NULL DEFAULT 'standard',
    attributes jsonb NOT NULL DEFAULT '{}',
    content jsonb NOT NULL DEFAULT '{}',
    seo jsonb NOT NULL DEFAULT '{}',
    configurator_id text,
    configurator_limits jsonb,
    requires_configuration boolean NOT NULL DEFAULT false,
    lead_min_days integer,
    lead_max_days integer,
    intake_required boolean NOT NULL DEFAULT false,
    rank integer NOT NULL DEFAULT 0,
    revision integer NOT NULL DEFAULT 1 CONSTRAINT product_revision_check CHECK (revision >= 1),
    -- The variants' SKUs, kept by the variant_sku_text_* triggers so that search can be generated.
    sku_text text NOT NULL DEFAULT '',
    search tsvector NOT NULL GENERATED ALWAYS AS (
        setweight(to_tsvector('simple'::regconfig, f_unaccent(title)), 'A')
        || setweight(to_tsvector('simple'::regconfig, f_unaccent(coalesce(brand, ''))), 'B')
        || setweight(to_tsvector('simple'::regconfig, sku_text), 'B')
        || setweight(to_tsvector('simple'::regconfig, f_unaccent(description)), 'D')
    ) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT product_store_id_key UNIQUE (store_id, id),
    CONSTRAINT product_handle_key UNIQUE (store_id, handle),
    CONSTRAINT product_lead_days_check CHECK (
        (lead_min_days IS NULL OR lead_min_days >= 0) AND (lead_max_days IS NULL OR lead_max_days >= 0)
        AND (lead_min_days IS NULL OR lead_max_days IS NULL OR lead_min_days <= lead_max_days)),
    CONSTRAINT product_configurator_fkey FOREIGN KEY (store_id, configurator_id) REFERENCES configurator (store_id, id)
);
-- Query: products.list default order.
CREATE INDEX product_list_idx ON product (store_id, status, rank, id);
-- Query: products.list brand=.
CREATE INDEX product_brand_idx ON product (store_id, brand, rank, id);
-- Query: products.list q= (full text).
CREATE INDEX product_search_idx ON product USING gin (search);
-- Query: products.list q= typo tolerance: f_unaccent($q) <% f_unaccent(title).
CREATE INDEX product_title_trgm_idx ON product USING gin (f_unaccent(title) gin_trgm_ops);
-- Query: products.list filter[code]= on product attributes: attributes @> $json.
CREATE INDEX product_attributes_idx ON product USING gin (attributes jsonb_path_ops);

CREATE TABLE product_option (
    id text CONSTRAINT product_option_pkey PRIMARY KEY DEFAULT new_id('opt'),
    store_id text NOT NULL CONSTRAINT product_option_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    code text NOT NULL,
    label text NOT NULL,
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT product_option_store_id_key UNIQUE (store_id, id),
    CONSTRAINT product_option_code_key UNIQUE (store_id, product_id, code),
    CONSTRAINT product_option_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);

CREATE TABLE product_option_value (
    id text CONSTRAINT product_option_value_pkey PRIMARY KEY DEFAULT new_id('optv'),
    store_id text NOT NULL CONSTRAINT product_option_value_store_fkey REFERENCES store (id),
    option_id text NOT NULL,
    code text NOT NULL,
    label text NOT NULL,
    swatch text,
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT product_option_value_code_key UNIQUE (store_id, option_id, code),
    CONSTRAINT product_option_value_option_fkey FOREIGN KEY (store_id, option_id) REFERENCES product_option (store_id, id) ON DELETE CASCADE
);

CREATE TABLE variant (
    id text CONSTRAINT variant_pkey PRIMARY KEY DEFAULT new_id('var'),
    store_id text NOT NULL CONSTRAINT variant_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    sku text NOT NULL,
    gtin text,
    title text NOT NULL,
    options jsonb NOT NULL DEFAULT '{}',
    attributes jsonb NOT NULL DEFAULT '{}',
    weight_g integer CONSTRAINT variant_weight_check CHECK (weight_g >= 0),
    stock_policy text NOT NULL DEFAULT 'tracked' CONSTRAINT variant_stock_policy_check CHECK (stock_policy IN ('tracked', 'untracked', 'backorder')),
    status text NOT NULL DEFAULT 'active' CONSTRAINT variant_status_check CHECK (status IN ('draft', 'active', 'archived')),
    position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT variant_store_id_key UNIQUE (store_id, id),
    CONSTRAINT variant_product_id_key UNIQUE (store_id, id, product_id),
    CONSTRAINT variant_sku_key UNIQUE (store_id, sku),
    CONSTRAINT variant_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: a product's variants (products.get, products.list).
CREATE INDEX variant_product_idx ON variant (store_id, product_id, position);
-- Query: admin lookup by barcode (GTIN is not unique).
CREATE INDEX variant_gtin_idx ON variant (store_id, gtin) WHERE gtin IS NOT NULL;
-- Query: products.list filter[code]= on options and on variant attributes.
CREATE INDEX variant_options_idx ON variant USING gin (options jsonb_path_ops);
CREATE INDEX variant_attributes_idx ON variant USING gin (attributes jsonb_path_ops);

-- Once per statement: each product that gained, lost or renamed a SKU is rewritten once.
CREATE FUNCTION refresh_sku_text() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    stores text[];
    products text[];
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM new_rows) AS touched;
    ELSIF TG_OP = 'DELETE' THEN
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM old_rows) AS touched;
    ELSE
        -- A variant that moved counts for the product it left and the one it joined.
        SELECT array_agg(store_id), array_agg(product_id) INTO stores, products
        FROM (SELECT DISTINCT store_id, product_id FROM (
            (SELECT store_id, product_id, id, sku FROM old_rows EXCEPT SELECT store_id, product_id, id, sku FROM new_rows)
            UNION ALL
            (SELECT store_id, product_id, id, sku FROM new_rows EXCEPT SELECT store_id, product_id, id, sku FROM old_rows)
        ) AS changed) AS touched;
    END IF;
    -- Lock first, in one order, so the update sees SKUs committed by a writer that held a lock.
    PERFORM 1 FROM product p JOIN unnest(stores, products) AS t(store_id, id)
        ON p.store_id = t.store_id AND p.id = t.id
        ORDER BY p.store_id, p.id FOR NO KEY UPDATE OF p;
    UPDATE product p SET sku_text = coalesce((
        SELECT string_agg(v.sku, ' ' ORDER BY v.sku) FROM variant v
        WHERE v.store_id = p.store_id AND v.product_id = p.id), '')
    FROM unnest(stores, products) AS t(store_id, id)
    WHERE p.store_id = t.store_id AND p.id = t.id;
    RETURN NULL;
END
$$;
CREATE TRIGGER variant_sku_text_insert AFTER INSERT ON variant
    REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION refresh_sku_text();
CREATE TRIGGER variant_sku_text_update AFTER UPDATE ON variant
    REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION refresh_sku_text();
CREATE TRIGGER variant_sku_text_delete AFTER DELETE ON variant
    REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION refresh_sku_text();

CREATE TABLE media (
    id text CONSTRAINT media_pkey PRIMARY KEY DEFAULT new_id('med'),
    store_id text NOT NULL CONSTRAINT media_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    variant_id text,
    url text NOT NULL,
    alt text NOT NULL DEFAULT '',
    kind text NOT NULL DEFAULT 'image' CONSTRAINT media_kind_check CHECK (kind IN ('image', 'video', 'model')),
    role text,
    width integer CONSTRAINT media_width_check CHECK (width > 0),
    height integer CONSTRAINT media_height_check CHECK (height > 0),
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT media_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE,
    CONSTRAINT media_variant_fkey FOREIGN KEY (store_id, variant_id, product_id) REFERENCES variant (store_id, id, product_id) ON DELETE CASCADE
);
-- Query: a product's media (products.get, list images, cart line image).
CREATE INDEX media_product_idx ON media (store_id, product_id, position);
-- Query: the foreign key check when a variant is deleted or moved.
CREATE INDEX media_variant_idx ON media (store_id, variant_id) WHERE variant_id IS NOT NULL;

CREATE TABLE attribute (
    id text CONSTRAINT attribute_pkey PRIMARY KEY DEFAULT new_id('attr'),
    store_id text NOT NULL CONSTRAINT attribute_store_fkey REFERENCES store (id),
    code text NOT NULL,
    label text NOT NULL,
    type text NOT NULL CONSTRAINT attribute_type_check CHECK (type IN ('text', 'number', 'boolean', 'choice', 'multi_choice')),
    unit text,
    is_facet boolean NOT NULL DEFAULT false,
    position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT attribute_code_key UNIQUE (store_id, code)
);

CREATE TABLE collection (
    id text CONSTRAINT collection_pkey PRIMARY KEY DEFAULT new_id('col'),
    store_id text NOT NULL CONSTRAINT collection_store_fkey REFERENCES store (id),
    handle text NOT NULL,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    content jsonb NOT NULL DEFAULT '{}',
    seo jsonb NOT NULL DEFAULT '{}',
    media jsonb NOT NULL DEFAULT '[]',
    parent_id text,
    rule jsonb,
    position integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'draft' CONSTRAINT collection_status_check CHECK (status IN ('draft', 'active', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT collection_store_id_key UNIQUE (store_id, id),
    CONSTRAINT collection_handle_key UNIQUE (store_id, handle),
    CONSTRAINT collection_parent_check CHECK (parent_id <> id),
    CONSTRAINT collection_parent_fkey FOREIGN KEY (store_id, parent_id) REFERENCES collection (store_id, id)
);
-- Query: collections.list tree.
CREATE INDEX collection_tree_idx ON collection (store_id, parent_id, position);

CREATE TABLE collection_product (
    store_id text NOT NULL CONSTRAINT collection_product_store_fkey REFERENCES store (id),
    collection_id text NOT NULL,
    product_id text NOT NULL,
    position integer NOT NULL DEFAULT 0,
    CONSTRAINT collection_product_pkey PRIMARY KEY (store_id, collection_id, product_id),
    CONSTRAINT collection_product_collection_fkey FOREIGN KEY (store_id, collection_id) REFERENCES collection (store_id, id) ON DELETE CASCADE,
    CONSTRAINT collection_product_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: products.list collection= in collection order.
CREATE INDEX collection_product_order_idx ON collection_product (store_id, collection_id, position, product_id);
-- Query: the collections of one product (discounts, products.get).
CREATE INDEX collection_product_product_idx ON collection_product (store_id, product_id);
