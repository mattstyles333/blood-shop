-- Tiered discounts, buy X get Y, gifts, and delivery rates by order value and by product.
SET LOCAL lock_timeout = '5s';

ALTER TABLE discount DROP CONSTRAINT discount_kind_check;
ALTER TABLE discount ADD CONSTRAINT discount_kind_check
    CHECK (kind IN ('percent', 'amount', 'free_shipping', 'quantity_free', 'tier_percent', 'tier_amount', 'gift'));
ALTER TABLE discount ADD COLUMN tiers jsonb NOT NULL DEFAULT '[]';
ALTER TABLE discount ADD COLUMN off_bp integer NOT NULL DEFAULT 10000 CONSTRAINT discount_off_check CHECK (off_bp BETWEEN 1 AND 10000);
ALTER TABLE discount ADD COLUMN gets jsonb NOT NULL DEFAULT '{}';
-- The SKU of the variant a gift discount adds.
ALTER TABLE discount ADD COLUMN gift_sku citext;
ALTER TABLE discount ADD CONSTRAINT discount_gift_check CHECK (kind <> 'gift' OR gift_sku IS NOT NULL);
ALTER TABLE discount ADD CONSTRAINT discount_tier_currency_check CHECK (kind <> 'tier_amount' OR currency IS NOT NULL);

-- Whether lines that take different prices pay the dearest of them or their sum.
ALTER TABLE shipping_zone ADD COLUMN add_up boolean NOT NULL DEFAULT false;
ALTER TABLE shipping_rate ADD COLUMN min_value bigint CONSTRAINT shipping_rate_min_value_check CHECK (min_value >= 0);
ALTER TABLE shipping_rate ADD COLUMN max_value bigint CONSTRAINT shipping_rate_max_value_check CHECK (max_value >= 0);
ALTER TABLE shipping_rate ADD COLUMN for_items jsonb NOT NULL DEFAULT '[]';
ALTER TABLE shipping_rate ADD COLUMN handling_days integer CONSTRAINT shipping_rate_handling_check CHECK (handling_days >= 0);

-- A gift's line, written at checkout; a cart read leaves it out and works the gifts out again.
ALTER TABLE cart_line ADD COLUMN gift_of text;
ALTER TABLE order_line ADD COLUMN free_gift boolean NOT NULL DEFAULT false;
