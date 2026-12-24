-- Branches of a company, and how many of a thing may be ordered.
SET LOCAL lock_timeout = '5s';

CREATE TABLE company_location (
    id text CONSTRAINT company_location_pkey PRIMARY KEY DEFAULT new_id('cloc'),
    store_id text NOT NULL CONSTRAINT company_location_store_fkey REFERENCES store (id),
    company_id text NOT NULL,
    name text NOT NULL,
    shipping_address jsonb NOT NULL,
    invoice_address jsonb,
    -- Null: the company's.
    terms_days integer CONSTRAINT company_location_terms_days_check CHECK (terms_days >= 0),
    vat_number text,
    status text NOT NULL DEFAULT 'active' CONSTRAINT company_location_status_check CHECK (status IN ('active', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT company_location_store_id_key UNIQUE (store_id, id),
    CONSTRAINT company_location_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE
);
-- Query: a company's branches, newest first.
CREATE INDEX company_location_company_idx ON company_location (store_id, company_id, created_at DESC, id DESC);

-- A member with rows here buys for those branches only; one with none, for any.
CREATE TABLE company_member_location (
    store_id text NOT NULL CONSTRAINT company_member_location_store_fkey REFERENCES store (id),
    company_id text NOT NULL,
    customer_id text NOT NULL,
    location_id text NOT NULL,
    CONSTRAINT company_member_location_pkey PRIMARY KEY (store_id, company_id, customer_id, location_id),
    CONSTRAINT company_member_location_member_fkey FOREIGN KEY (store_id, company_id, customer_id)
        REFERENCES company_member (store_id, company_id, customer_id) ON DELETE CASCADE,
    CONSTRAINT company_member_location_location_fkey FOREIGN KEY (store_id, location_id)
        REFERENCES company_location (store_id, id) ON DELETE CASCADE
);
-- Query: who buys for a branch.
CREATE INDEX company_member_location_location_idx ON company_member_location (store_id, location_id);

ALTER TABLE cart ADD COLUMN company_location_id text;
ALTER TABLE orders ADD COLUMN company_location_id text;
-- Query: GET /v1/admin/orders?company_location=.
CREATE INDEX orders_company_location_idx ON orders (store_id, company_location_id, created_at DESC, id DESC) WHERE company_location_id IS NOT NULL;

-- The branch a purchase is for: the chosen one where this buyer may use it, else the first of the
-- buyer's own, else none. Null without branches.
CREATE FUNCTION company_location_of(p_store text, p_company text, p_customer text, p_chosen text) RETURNS text
LANGUAGE sql STABLE AS $$
    SELECT l.id FROM company_location l
    WHERE p_company IS NOT NULL AND l.store_id = p_store AND l.company_id = p_company AND l.status = 'active'
        AND (EXISTS (SELECT 1 FROM company_member_location t WHERE t.store_id = p_store AND t.company_id = p_company
                AND t.customer_id = p_customer AND t.location_id = l.id)
            OR (l.id = p_chosen AND NOT EXISTS (SELECT 1 FROM company_member_location t
                JOIN company_location a ON a.store_id = t.store_id AND a.id = t.location_id AND a.status = 'active'
                WHERE t.store_id = p_store AND t.company_id = p_company AND t.customer_id = p_customer)))
    ORDER BY (l.id = p_chosen) DESC NULLS LAST, lower(l.name), l.id
    LIMIT 1
$$;

-- How many may be ordered: of a variant or of a whole product, for everyone or on one price list.
CREATE TABLE quantity_rule (
    store_id text NOT NULL CONSTRAINT quantity_rule_store_fkey REFERENCES store (id),
    key text NOT NULL,
    product_id text,
    variant_id text,
    price_list_id text,
    min_quantity integer CONSTRAINT quantity_rule_min_check CHECK (min_quantity >= 1),
    max_quantity integer CONSTRAINT quantity_rule_max_check CHECK (max_quantity >= 1),
    step integer NOT NULL DEFAULT 1 CONSTRAINT quantity_rule_step_check CHECK (step >= 1),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT quantity_rule_pkey PRIMARY KEY (store_id, key),
    CONSTRAINT quantity_rule_one_check CHECK ((product_id IS NULL) <> (variant_id IS NULL)),
    CONSTRAINT quantity_rule_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE,
    CONSTRAINT quantity_rule_variant_fkey FOREIGN KEY (store_id, variant_id) REFERENCES variant (store_id, id) ON DELETE CASCADE,
    CONSTRAINT quantity_rule_list_fkey FOREIGN KEY (store_id, price_list_id) REFERENCES price_list (store_id, id) ON DELETE CASCADE
);
-- Query: the rules of the things in a basket.
CREATE UNIQUE INDEX quantity_rule_product_key ON quantity_rule (store_id, product_id, coalesce(price_list_id, '')) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX quantity_rule_variant_key ON quantity_rule (store_id, variant_id, coalesce(price_list_id, '')) WHERE variant_id IS NOT NULL;
