SET LOCAL lock_timeout = '5s';

-- What search knows besides a product's own document, kept in small tables and matched when asked:
-- writing a label, a collection or a configurator writes no product.
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

-- The language whose word forms a locale's texts have.
CREATE FUNCTION search_config(locale text) RETURNS regconfig LANGUAGE sql IMMUTABLE AS $$
    SELECT (CASE split_part(locale, '-', 1)
        WHEN 'da' THEN 'danish' WHEN 'de' THEN 'german' WHEN 'en' THEN 'english' WHEN 'es' THEN 'spanish'
        WHEN 'fi' THEN 'finnish' WHEN 'fr' THEN 'french' WHEN 'it' THEN 'italian' WHEN 'nl' THEN 'dutch'
        WHEN 'nb' THEN 'norwegian' WHEN 'no' THEN 'norwegian' WHEN 'pt' THEN 'portuguese' WHEN 'sv' THEN 'swedish'
        ELSE 'simple' END)::regconfig
$$;

CREATE FUNCTION search_fold(t text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT lower(f_unaccent(t))
$$;

-- One word per row, of those the shop itself uses: what a misspelt word is compared with.
-- `says` is what to search instead: the word, or the two words a joined one stands for.
CREATE TABLE search_word (
    store_id text NOT NULL,
    -- Empty for the store's own language.
    locale text NOT NULL,
    word text NOT NULL,
    says text NOT NULL,
    CONSTRAINT search_word_pkey PRIMARY KEY (store_id, locale, word, says)
);
CREATE INDEX search_word_trgm_idx ON search_word USING gin (store_id, word gin_trgm_ops);

CREATE FUNCTION search_learn(p_store text, p_locale text, p_text text) RETURNS void LANGUAGE sql AS $$
    WITH w AS (
        SELECT t.w, t.n FROM regexp_split_to_table(search_fold(p_text), '[^[:alnum:]]+') WITH ORDINALITY t(w, n)
        WHERE t.w <> '' ORDER BY t.n LIMIT 60),
    found (word, says) AS (
        SELECT w.w, w.w FROM w WHERE length(w.w) BETWEEN 3 AND 40 AND w.w !~ '[0-9]'
        UNION
        -- Two words that are also written as one: `sunhat`.
        SELECT a.w || b.w, a.w || ' ' || b.w FROM w a JOIN w b ON b.n = a.n + 1
        WHERE length(a.w || b.w) BETWEEN 5 AND 40 AND (a.w || b.w) !~ '[0-9]')
    INSERT INTO search_word (store_id, locale, word, says)
    SELECT p_store, p_locale, word, says FROM found ORDER BY word, says ON CONFLICT DO NOTHING
$$;

-- A label search can hit. `value`: a filter value (`ref` its code); `collection`: a title (`ref`
-- the collection); `choice`: a configurator's option (`ref` the configurator).
CREATE TABLE search_term (
    store_id text NOT NULL,
    kind text NOT NULL CONSTRAINT search_term_kind_check CHECK (kind IN ('value', 'collection', 'choice')),
    ref text NOT NULL,
    -- Empty for the store's own language.
    locale text NOT NULL,
    -- Tells the rows of one `ref` apart: the value and label, or the step and choice.
    path text NOT NULL,
    value text NOT NULL DEFAULT '',
    words tsvector NOT NULL,
    step text NOT NULL DEFAULT '',
    choice text NOT NULL DEFAULT '',
    -- What a product's attributes must say for the choice to be offered: `{"a","v","not"}`.
    needs jsonb NOT NULL DEFAULT '[]',
    CONSTRAINT search_term_pkey PRIMARY KEY (store_id, kind, ref, locale, path)
);

CREATE FUNCTION search_add(p_store text, p_kind text, p_ref text, p_locale text, p_path text, p_value text,
    p_label text, p_step text DEFAULT '', p_choice text DEFAULT '', p_needs jsonb DEFAULT '[]') RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    shown text := search_fold(replace(replace(p_label, '_', ' '), '-', ' ') || ' ' || p_label);
    cfg regconfig;
BEGIN
    IF p_label IS NULL OR p_label = '' THEN
        RETURN;
    END IF;
    SELECT search_config(coalesce(nullif(p_locale, ''), s.locale)) INTO cfg FROM store s WHERE s.id = p_store;
    INSERT INTO search_term (store_id, kind, ref, locale, path, value, words, step, choice, needs)
    VALUES (p_store, p_kind, p_ref, p_locale, p_path, p_value,
        to_tsvector(cfg, shown) || to_tsvector('simple', shown), p_step, p_choice, p_needs)
    ON CONFLICT (store_id, kind, ref, locale, path) DO UPDATE SET words = excluded.words, needs = excluded.needs
    WHERE (search_term.words, search_term.needs) IS DISTINCT FROM (excluded.words, excluded.needs);
    IF FOUND THEN
        PERFORM search_learn(p_store, p_locale, replace(p_label, '_', ' '));
    END IF;
END
$$;

CREATE FUNCTION search_add_value(p_store text, p_locale text, p_code text, p_value text, p_label text) RETURNS void
LANGUAGE sql AS $$
    SELECT search_add(p_store, 'value', p_code, p_locale, md5(p_value) || md5(p_label), p_value, p_label)
$$;

CREATE FUNCTION search_value_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM search_add_value(NEW.store_id, '', NEW.code, NEW.value, NEW.value);
    RETURN NULL;
END
$$;
CREATE TRIGGER facet_value_search AFTER INSERT ON facet_value FOR EACH ROW EXECUTE FUNCTION search_value_written();

CREATE FUNCTION search_option_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM search_add_value(NEW.store_id, '', o.code, NEW.code, NEW.label)
    FROM product_option o WHERE o.store_id = NEW.store_id AND o.id = NEW.option_id;
    RETURN NULL;
END
$$;
CREATE TRIGGER product_option_value_search AFTER INSERT OR UPDATE OF label, code ON product_option_value
    FOR EACH ROW EXECUTE FUNCTION search_option_written();

CREATE FUNCTION search_product_named() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM search_learn(NEW.store_id, '', NEW.title || ' ' || coalesce(NEW.brand, ''));
    RETURN NULL;
END
$$;
CREATE TRIGGER product_row_search_insert AFTER INSERT ON product_row
    FOR EACH ROW EXECUTE FUNCTION search_product_named();
CREATE TRIGGER product_row_search_update AFTER UPDATE ON product_row FOR EACH ROW
    WHEN ((OLD.title, OLD.brand) IS DISTINCT FROM (NEW.title, NEW.brand))
    EXECUTE FUNCTION search_product_named();

CREATE FUNCTION search_collection_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM search_term WHERE store_id = OLD.store_id AND kind = 'collection' AND ref = OLD.id;
    ELSE
        PERFORM search_add(NEW.store_id, 'collection', NEW.id, '', '', '', NEW.title);
    END IF;
    RETURN NULL;
END
$$;
CREATE TRIGGER collection_search AFTER INSERT OR UPDATE OF title OR DELETE ON collection
    FOR EACH ROW EXECUTE FUNCTION search_collection_written();

-- What a product must be for a condition to hold, as far as the product alone decides it. A
-- condition on an answer stands for what the chosen option itself needs; the rest asks nothing.
CREATE FUNCTION search_needs(doc jsonb, cond jsonb, depth int) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
    IF cond IS NULL OR depth > 4 THEN
        RETURN '[]';
    ELSIF cond ? 'product' THEN
        RETURN jsonb_build_array(jsonb_build_object('a', cond->'product'->>0, 'v', cond->'product'->>1, 'not', false));
    ELSIF cond->'not' ? 'product' THEN
        RETURN jsonb_build_array(jsonb_build_object('a', cond->'not'->'product'->>0, 'v', cond->'not'->'product'->>1, 'not', true));
    ELSIF jsonb_typeof(cond->'all') = 'array' THEN
        RETURN coalesce((SELECT jsonb_agg(n) FROM jsonb_array_elements(cond->'all') c,
            jsonb_array_elements(search_needs(doc, c, depth + 1)) n), '[]');
    ELSIF cond ? 'is' THEN
        RETURN coalesce((SELECT jsonb_agg(n) FROM jsonb_array_elements(doc->'steps') s,
            jsonb_array_elements(coalesce(s->'options', '[]')) o,
            jsonb_array_elements(search_needs(doc, s->'when', depth + 1) || search_needs(doc, o->'when', depth + 1)) n
            WHERE s->>'id' = cond->'is'->>0 AND o->>'id' = cond->'is'->>1), '[]');
    END IF;
    RETURN '[]';
END
$$;

-- The choices of the live version, and their translations.
CREATE FUNCTION search_choices(p_store text, p_id text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM search_term WHERE store_id = p_store AND kind = 'choice' AND ref = p_id;
    PERFORM search_add(p_store, 'choice', p_id, t.locale, x.path, '', coalesce(t.label, x.label), x.step, x.choice, x.needs)
    FROM (
        SELECT 'steps.' || (s->>'id') || '.options.' || (o->>'id') || '.label' AS path, o->>'label' AS label,
            s->>'id' AS step, o->>'id' AS choice,
            search_needs(v.doc, s->'when', 0) || search_needs(v.doc, o->'when', 0) AS needs
        FROM configurator c
        JOIN configurator_version v ON v.store_id = c.store_id AND v.configurator_id = c.id AND v.version = c.live_version
        CROSS JOIN LATERAL jsonb_array_elements(v.doc->'steps') s
        CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s->'options') = 'array' THEN s->'options' ELSE '[]' END) o
        WHERE c.store_id = p_store AND c.id = p_id AND c.archived_at IS NULL) x
    CROSS JOIN LATERAL (
        SELECT '' AS locale, NULL::text AS label
        UNION ALL
        SELECT locale, fields->>x.path FROM translation WHERE store_id = p_store AND resource_type = 'configurator'
            AND resource_id = p_id AND fields ? x.path) t;
END
$$;

CREATE FUNCTION search_configurator_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM search_choices(NEW.store_id, NEW.id);
    RETURN NULL;
END
$$;
CREATE TRIGGER configurator_search AFTER UPDATE OF live_version, archived_at ON configurator
    FOR EACH ROW EXECUTE FUNCTION search_configurator_written();

-- The terms and words of one translation, after it was written or removed.
CREATE FUNCTION search_translated(p_store text, p_type text, p_id text, p_locale text, p_fields jsonb) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF p_type = 'collection' THEN
        DELETE FROM search_term WHERE store_id = p_store AND kind = 'collection' AND ref = p_id AND locale = p_locale;
        PERFORM search_add(p_store, 'collection', p_id, p_locale, '', '', p_fields->>'title');
    ELSIF p_type = 'configurator' THEN
        PERFORM search_choices(p_store, p_id);
    ELSIF p_type = 'product' THEN
        PERFORM search_learn(p_store, p_locale, coalesce(p_fields->>'title', ''));
        PERFORM search_add_value(p_store, p_locale, split_part(f.key, '.', 2), split_part(f.key, '.', 4), f.value)
        FROM jsonb_each_text(p_fields) f WHERE f.key ~ '^options\.[^.]+\.values\.[^.]+\.label$';
    ELSIF p_type = 'attribute' THEN
        PERFORM search_add_value(p_store, p_locale, a.code, substr(f.key, 8), f.value)
        FROM attribute a, jsonb_each_text(p_fields) f
        WHERE a.store_id = p_store AND a.id = p_id AND f.key LIKE 'values.%';
    END IF;
END
$$;

CREATE FUNCTION search_translation_written() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM search_translated(OLD.store_id, OLD.resource_type, OLD.resource_id, OLD.locale, '{}');
    ELSE
        PERFORM search_translated(NEW.store_id, NEW.resource_type, NEW.resource_id, NEW.locale, NEW.fields);
    END IF;
    RETURN NULL;
END
$$;
CREATE TRIGGER translation_search AFTER INSERT OR UPDATE OF fields OR DELETE ON translation
    FOR EACH ROW EXECUTE FUNCTION search_translation_written();

-- What is there already. Each reads distinct texts, never a row per product per value.
SELECT search_learn(store_id, '', string_agg(w, ' '))
FROM (SELECT store_id, w, row_number() OVER (PARTITION BY store_id ORDER BY w) / 20 AS part
    FROM (SELECT DISTINCT store_id, title || ' ' || coalesce(brand, '') AS w FROM product_row) d) p
GROUP BY store_id, part;
SELECT search_add_value(store_id, '', code, value, value) FROM facet_value;
SELECT search_add_value(x.store_id, '', x.code, x.value, x.label) FROM (
    SELECT DISTINCT o.store_id, o.code, v.code AS value, v.label FROM product_option o
    JOIN product_option_value v ON v.store_id = o.store_id AND v.option_id = o.id) x;
SELECT search_add(store_id, 'collection', id, '', '', '', title) FROM collection;
SELECT search_choices(store_id, id) FROM configurator;
SELECT search_translated(store_id, resource_type, resource_id, locale, fields) FROM translation
WHERE resource_type IN ('collection', 'product', 'attribute');
