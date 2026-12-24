-- A shop's own words about its records: tags, its own fields, and the IDs other systems know them by.
CREATE TABLE tag (
    store_id text NOT NULL CONSTRAINT tag_store_fkey REFERENCES store (id),
    record_kind text NOT NULL CONSTRAINT tag_kind_check CHECK (record_kind IN ('product', 'variant', 'customer', 'company', 'order', 'quote', 'collection')),
    record_id text NOT NULL,
    tag text NOT NULL CONSTRAINT tag_text_check CHECK (length(tag) BETWEEN 1 AND 64),
    CONSTRAINT tag_pkey PRIMARY KEY (store_id, record_kind, record_id, tag)
);
CREATE INDEX tag_find_idx ON tag (store_id, record_kind, tag, record_id);

CREATE TABLE field_definition (
    store_id text NOT NULL CONSTRAINT field_definition_store_fkey REFERENCES store (id),
    record_kind text NOT NULL CONSTRAINT field_definition_record_check CHECK (record_kind IN ('product', 'variant', 'customer', 'company', 'order', 'quote', 'collection')),
    name text NOT NULL,
    kind text NOT NULL CONSTRAINT field_definition_kind_check CHECK (kind IN ('text', 'number', 'date', 'boolean', 'json', 'reference')),
    label text NOT NULL,
    storefront boolean NOT NULL DEFAULT false,
    CONSTRAINT field_definition_pkey PRIMARY KEY (store_id, record_kind, name)
);

CREATE TABLE field_value (
    store_id text NOT NULL,
    record_kind text NOT NULL,
    record_id text NOT NULL,
    name text NOT NULL,
    value jsonb NOT NULL,
    CONSTRAINT field_value_pkey PRIMARY KEY (store_id, record_kind, record_id, name),
    CONSTRAINT field_value_definition_fkey FOREIGN KEY (store_id, record_kind, name) REFERENCES field_definition (store_id, record_kind, name)
);

CREATE TABLE external_id (
    store_id text NOT NULL CONSTRAINT external_id_store_fkey REFERENCES store (id),
    record_kind text NOT NULL CONSTRAINT external_id_kind_check CHECK (record_kind IN ('product', 'variant', 'customer', 'company', 'order', 'quote', 'collection', 'location', 'price_list')),
    record_id text NOT NULL,
    system text NOT NULL CONSTRAINT external_id_system_check CHECK (system ~ '^[a-z][a-z0-9_-]{0,31}$'),
    external_id text NOT NULL CONSTRAINT external_id_value_check CHECK (length(external_id) BETWEEN 1 AND 128),
    CONSTRAINT external_id_pkey PRIMARY KEY (store_id, record_kind, record_id, system),
    CONSTRAINT external_id_unique_key UNIQUE (store_id, record_kind, system, external_id)
);

-- Whether a record has a tag: for anything that picks records by one, such as a group.
CREATE FUNCTION has_tag(store text, of_kind text, record text, wanted text) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM tag WHERE store_id = store AND record_kind = of_kind AND record_id = record AND tag = wanted)
$$;

-- A write's labels apart from the rest of it. A product's variants carry their own, named by SKU.
CREATE FUNCTION label_rest(body jsonb, with_variants boolean) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT (CASE WHEN with_variants AND jsonb_typeof(body -> 'variants') = 'array' THEN
            jsonb_set(body, '{variants}', coalesce((SELECT jsonb_agg(
                    CASE WHEN jsonb_typeof(v) = 'object' THEN v - 'tags' - 'fields' - 'external_ids' ELSE v END ORDER BY n)
                FROM jsonb_array_elements(body -> 'variants') WITH ORDINALITY AS x(v, n)), '[]'::jsonb))
        ELSE body END) - 'tags' - 'fields' - 'external_ids'
$$;

CREATE FUNCTION label_members(body jsonb, with_variants boolean) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce((SELECT jsonb_object_agg(key, value) FROM jsonb_each(body) WHERE key IN ('tags', 'fields', 'external_ids')), '{}'::jsonb)
        || coalesce((SELECT jsonb_build_object('variants', jsonb_agg(v ORDER BY n))
            FROM jsonb_array_elements(CASE WHEN with_variants AND jsonb_typeof(body -> 'variants') = 'array'
                THEN body -> 'variants' ELSE '[]'::jsonb END) WITH ORDINALITY AS x(v, n)
            WHERE jsonb_typeof(v) = 'object' AND v ?| array['tags', 'fields', 'external_ids']
            HAVING count(*) > 0), '{}'::jsonb)
$$;

-- A record that is removed takes its labels with it.
CREATE FUNCTION remove_labels() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM tag WHERE store_id = OLD.store_id AND record_kind = TG_ARGV[0] AND record_id = OLD.id;
    DELETE FROM field_value WHERE store_id = OLD.store_id AND record_kind = TG_ARGV[0] AND record_id = OLD.id;
    DELETE FROM external_id WHERE store_id = OLD.store_id AND record_kind = TG_ARGV[0] AND record_id = OLD.id;
    RETURN OLD;
END $$;
CREATE TRIGGER product_labels AFTER DELETE ON product FOR EACH ROW EXECUTE FUNCTION remove_labels('product');
CREATE TRIGGER variant_labels AFTER DELETE ON variant FOR EACH ROW EXECUTE FUNCTION remove_labels('variant');
CREATE TRIGGER customer_labels AFTER DELETE ON customer FOR EACH ROW EXECUTE FUNCTION remove_labels('customer');
CREATE TRIGGER company_labels AFTER DELETE ON company FOR EACH ROW EXECUTE FUNCTION remove_labels('company');
CREATE TRIGGER orders_labels AFTER DELETE ON orders FOR EACH ROW EXECUTE FUNCTION remove_labels('order');
CREATE TRIGGER quote_labels AFTER DELETE ON quote FOR EACH ROW EXECUTE FUNCTION remove_labels('quote');
CREATE TRIGGER collection_labels AFTER DELETE ON collection FOR EACH ROW EXECUTE FUNCTION remove_labels('collection');
CREATE TRIGGER location_labels AFTER DELETE ON location FOR EACH ROW EXECUTE FUNCTION remove_labels('location');
CREATE TRIGGER price_list_labels AFTER DELETE ON price_list FOR EACH ROW EXECUTE FUNCTION remove_labels('price_list');

-- The record a shop means: by its ID, or by the handle, SKU, email, number or code it has.
CREATE FUNCTION label_record(store text, kind text, key text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT CASE kind
        WHEN 'product' THEN (SELECT id FROM product WHERE store_id = store AND (id = key OR handle = key) LIMIT 1)
        WHEN 'variant' THEN (SELECT id FROM variant WHERE store_id = store AND (id = key OR sku = key) LIMIT 1)
        WHEN 'customer' THEN (SELECT id FROM customer WHERE store_id = store AND status <> 'deleted' AND (id = key OR email = key::citext) LIMIT 1)
        WHEN 'company' THEN (SELECT id FROM company WHERE store_id = store AND id = key)
        WHEN 'order' THEN (SELECT id FROM orders WHERE store_id = store AND (id = key OR number::text = key) LIMIT 1)
        WHEN 'quote' THEN (SELECT id FROM quote WHERE store_id = store AND (id = key OR number::text = key) LIMIT 1)
        WHEN 'collection' THEN (SELECT id FROM collection WHERE store_id = store AND (id = key OR handle = key) LIMIT 1)
        WHEN 'location' THEN (SELECT id FROM location WHERE store_id = store AND (id = key OR code = key) LIMIT 1)
        WHEN 'price_list' THEN (SELECT id FROM price_list WHERE store_id = store AND (id = key OR code = key) LIMIT 1)
    END
$$;

-- What a single read takes in its path: the handle or code where it reads by one.
CREATE FUNCTION label_key(store text, of_kind text, record text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT coalesce(CASE of_kind
        WHEN 'product' THEN (SELECT handle FROM product WHERE store_id = store AND id = record)
        WHEN 'collection' THEN (SELECT handle FROM collection WHERE store_id = store AND id = record)
        WHEN 'location' THEN (SELECT code FROM location WHERE store_id = store AND id = record)
        WHEN 'price_list' THEN (SELECT code FROM price_list WHERE store_id = store AND id = record)
    END, record)
$$;

-- A record's labels. A storefront reads only the fields the shop opened to it.
CREATE FUNCTION labels_of(store text, of_kind text, record text, shown_only boolean) RETURNS jsonb LANGUAGE sql STABLE AS $$
    SELECT jsonb_build_object('fields', coalesce((SELECT jsonb_object_agg(v.name, v.value) FROM field_value v
            JOIN field_definition d ON d.store_id = v.store_id AND d.record_kind = v.record_kind AND d.name = v.name
            WHERE v.store_id = store AND v.record_kind = of_kind AND v.record_id = record AND (d.storefront OR NOT shown_only)), '{}'::jsonb))
        || CASE WHEN shown_only THEN '{}'::jsonb ELSE jsonb_build_object(
            'tags', coalesce((SELECT jsonb_agg(tag ORDER BY tag) FROM tag WHERE store_id = store AND record_kind = of_kind AND record_id = record), '[]'::jsonb),
            'external_ids', coalesce((SELECT jsonb_object_agg(system, external_id) FROM external_id WHERE store_id = store AND record_kind = of_kind AND record_id = record), '{}'::jsonb)) END
$$;

-- The record a reply is about: its `id`, the wrapped one's, or what its `code` names.
CREATE FUNCTION label_of_reply(store text, of_kind text, body jsonb) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT coalesce(body ->> 'id', body -> of_kind ->> 'id', label_record(store, of_kind, body ->> 'code'))
$$;

-- A reply with its record's labels, and a product's variants with theirs.
CREATE FUNCTION labelled(store text, kind text, body jsonb, shown_only boolean) RETURNS jsonb LANGUAGE sql STABLE AS $$
    -- Some replies wrap the record: `{"order": {..}, "notes": [..]}`.
    SELECT CASE WHEN record IS NULL THEN body
        WHEN kind = 'product' AND jsonb_typeof(body -> 'variants') = 'array' THEN
            body || labels_of(store, kind, record, shown_only) || jsonb_build_object('variants', coalesce((
                SELECT jsonb_agg(v || labels_of(store, 'variant', v ->> 'id', shown_only) ORDER BY n)
                FROM jsonb_array_elements(body -> 'variants') WITH ORDINALITY AS x(v, n)), '[]'::jsonb))
        ELSE body || labels_of(store, kind, record, shown_only) END
    FROM (SELECT label_of_reply(store, kind, body) AS record) AS found
$$;
