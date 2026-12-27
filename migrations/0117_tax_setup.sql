-- Tax classes and where the shop is registered for tax (contract sections 34.1 and 34.5). The
-- previous release goes on writing products, rates and carts: the triggers make the class records
-- it does not know about.
SET LOCAL lock_timeout = '5s';

CREATE TABLE tax_class (
    store_id text NOT NULL CONSTRAINT tax_class_store_fkey REFERENCES store (id),
    code text NOT NULL CONSTRAINT tax_class_code_check CHECK (code <> ''),
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT tax_class_pkey PRIMARY KEY (store_id, code)
);

CREATE TABLE tax_registration (
    store_id text NOT NULL CONSTRAINT tax_registration_store_fkey REFERENCES store (id),
    country text NOT NULL CONSTRAINT tax_registration_country_check CHECK (country ~ '^[A-Z]{2}$'),
    number text NOT NULL,
    scheme text NOT NULL DEFAULT 'domestic' CONSTRAINT tax_registration_scheme_check CHECK (scheme IN ('domestic', 'oss', 'ioss')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT tax_registration_pkey PRIMARY KEY (store_id, country)
);

-- A class first named on a product, a rate or a custom line gets a record named by its code.
CREATE FUNCTION tax_class_seen() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    named text := CASE WHEN TG_TABLE_NAME = 'cart_line' THEN to_jsonb(NEW) -> 'custom' ->> 'tax_class' ELSE to_jsonb(NEW) ->> 'tax_class' END;
BEGIN
    IF coalesce(named, '') <> '' AND NOT EXISTS (SELECT 1 FROM tax_class WHERE store_id = NEW.store_id AND code = named) THEN
        INSERT INTO tax_class (store_id, code, name) VALUES (NEW.store_id, named, named) ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER product_tax_class AFTER INSERT OR UPDATE OF tax_class ON product
    FOR EACH ROW EXECUTE FUNCTION tax_class_seen();
CREATE TRIGGER tax_rate_tax_class AFTER INSERT ON tax_rate
    FOR EACH ROW EXECUTE FUNCTION tax_class_seen();
CREATE TRIGGER cart_line_tax_class AFTER INSERT OR UPDATE OF custom ON cart_line
    FOR EACH ROW WHEN (NEW.custom IS NOT NULL) EXECUTE FUNCTION tax_class_seen();

CREATE FUNCTION tax_class_built_in() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO tax_class (store_id, code, name, position)
        VALUES (NEW.id, 'standard', 'Standard', 0), (NEW.id, 'delivery', 'Delivery', 1) ON CONFLICT DO NOTHING;
    RETURN NEW;
END $$;

CREATE TRIGGER store_tax_classes AFTER INSERT ON store FOR EACH ROW EXECUTE FUNCTION tax_class_built_in();

INSERT INTO tax_class (store_id, code, name, position)
    SELECT id, b.code, b.name, b.position FROM store
    CROSS JOIN (VALUES ('standard', 'Standard', 0), ('delivery', 'Delivery', 1)) AS b (code, name, position);
INSERT INTO tax_class (store_id, code, name)
    SELECT used.store_id, used.code, used.code FROM (
        SELECT store_id, tax_class AS code FROM product
        UNION SELECT store_id, tax_class FROM tax_rate
        UNION SELECT store_id, custom ->> 'tax_class' FROM cart_line WHERE custom IS NOT NULL
        UNION SELECT store_id, custom ->> 'tax_class' FROM order_line WHERE custom IS NOT NULL
    ) AS used WHERE coalesce(used.code, '') <> ''
    ON CONFLICT DO NOTHING;
