-- The steps of a repeated line the shopper is asked to look at again ("still the same?").
ALTER TABLE cart_line ADD COLUMN check_steps text[] NOT NULL DEFAULT '{}';
