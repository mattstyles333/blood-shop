-- Customer groups, and a range only some buyers may see and buy.
CREATE TABLE customer_group (
    store_id text NOT NULL REFERENCES store (id),
    id text NOT NULL DEFAULT new_id('cgrp'),
    code text NOT NULL CHECK (code <> ''),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, id),
    UNIQUE (store_id, code)
);

CREATE TABLE customer_group_member (
    store_id text NOT NULL,
    group_id text NOT NULL,
    company_id text,
    customer_id text,
    CHECK ((company_id IS NULL) <> (customer_id IS NULL)),
    UNIQUE NULLS NOT DISTINCT (store_id, group_id, company_id, customer_id),
    FOREIGN KEY (store_id, group_id) REFERENCES customer_group (store_id, id) ON DELETE CASCADE,
    FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE,
    FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE
);

-- A product or a collection in any range is shown only to those a range that holds it names.
CREATE TABLE own_range (
    store_id text NOT NULL REFERENCES store (id),
    key text NOT NULL CHECK (key <> ''),
    name text NOT NULL,
    products text[] NOT NULL DEFAULT '{}',
    collections text[] NOT NULL DEFAULT '{}',
    companies text[] NOT NULL DEFAULT '{}',
    groups text[] NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, key)
);

-- Whether a range names this buyer: their approved company, or a group their company or they are in.
CREATE FUNCTION range_names(p_store text, p_companies text[], p_groups text[], p_company text, p_customer text) RETURNS boolean
LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM company c WHERE c.store_id = p_store AND c.id = p_company AND c.status = 'approved'
            AND c.id = ANY (p_companies))
        OR EXISTS (SELECT 1 FROM customer_group_member m
            WHERE m.store_id = p_store AND m.group_id = ANY (p_groups)
                AND (m.customer_id = p_customer OR EXISTS (SELECT 1 FROM company c WHERE c.store_id = p_store
                    AND c.id = p_company AND c.id = m.company_id AND c.status = 'approved')))
$$;
