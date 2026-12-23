-- Where this shopper's pages are on a storefront with addresses per market or language (`/eu/fr`).
SET LOCAL lock_timeout = '5s';
ALTER TABLE cart ADD COLUMN page_base text NOT NULL DEFAULT ''
    CONSTRAINT cart_page_base_check CHECK (page_base ~ '^(/[a-z0-9-]+){0,3}$');
ALTER TABLE orders ADD COLUMN page_base text NOT NULL DEFAULT ''
    CONSTRAINT orders_page_base_check CHECK (page_base ~ '^(/[a-z0-9-]+){0,3}$');
