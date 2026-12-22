-- Extensions and the shared functions every later file uses.
-- Every constraint is named: the server maps constraint names to error codes.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- prefix_ + 26 lowercase Crockford base32 characters: 10 of millisecond time, 16 random (80 bits).
CREATE FUNCTION new_id(prefix text) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE
    alphabet constant text := '0123456789abcdefghjkmnpqrstvwxyz';
    ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000);
    noise bytea := gen_random_bytes(16);
    out text := '';
BEGIN
    FOR i IN REVERSE 9..0 LOOP
        out := out || substr(alphabet, ((ms >> (i * 5)) & 31)::int + 1, 1);
    END LOOP;
    FOR i IN 0..15 LOOP
        out := out || substr(alphabet, (get_byte(noise, i) & 31) + 1, 1);
    END LOOP;
    RETURN prefix || '_' || out;
END
$$;

-- unaccent() is only STABLE; indexes and generated columns need an immutable form.
CREATE FUNCTION f_unaccent(value text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT AS $$
    SELECT public.unaccent('public.unaccent'::regdictionary, value)
$$;

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END
$$;

-- For append-only tables. The trigger argument is the constraint name reported.
CREATE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION '% rows are never changed or removed', TG_TABLE_NAME
        USING ERRCODE = 'check_violation', CONSTRAINT = TG_ARGV[0];
END
$$;

-- True when every element is an ISO-3166 alpha-2 code.
CREATE FUNCTION all_countries(codes text[]) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(bool_and(c IS NOT NULL AND c ~ '^[A-Z]{2}$'), true) FROM unnest(codes) AS c
$$;
