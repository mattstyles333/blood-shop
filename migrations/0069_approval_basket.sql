-- A refusal is of the basket as it was: with other contents it is gone (contract section 30).
-- One line per cart line, its private answers with it; only the digest is kept.
CREATE FUNCTION cart_basket_mark(of_store text, of_cart text) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT md5(coalesce(string_agg(concat_ws(':', l.id, l.variant_id, l.quantity, l.answers::text, l.configurator_version_id,
        (SELECT string_agg(concat_ws('=', p.field, p.value::text), ',' ORDER BY p.field) FROM private_answer p
            WHERE p.store_id = l.store_id AND p.cart_line_id = l.id)), '|' ORDER BY l.id), ''))
    FROM cart_line l WHERE l.store_id = of_store AND l.cart_id = of_cart
$$;

SET LOCAL lock_timeout = '5s';
-- The basket a request was declined on; NULL before this column, and while nobody has declined.
ALTER TABLE cart_approval ADD COLUMN declined_basket text;
