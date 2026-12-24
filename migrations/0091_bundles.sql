-- Bundles: several variants sold together at one price.
SET LOCAL lock_timeout = '5s';

CREATE TABLE bundle (
    store_id text NOT NULL REFERENCES store (id) ON DELETE CASCADE,
    key text NOT NULL,
    title text NOT NULL,
    prices jsonb NOT NULL DEFAULT '[]',
    percent_off_bp integer CONSTRAINT bundle_percent_check CHECK (percent_off_bp BETWEEN 1 AND 10000),
    parts jsonb NOT NULL,
    status text NOT NULL DEFAULT 'active' CONSTRAINT bundle_status_check CHECK (status IN ('active', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (store_id, key)
);

-- A part line of a bundle: which bundle, which of those in the cart, and its units in one.
ALTER TABLE cart_line ADD COLUMN bundle_key text;
ALTER TABLE cart_line ADD COLUMN bundle_group text;
ALTER TABLE cart_line ADD COLUMN bundle_per integer CONSTRAINT cart_line_bundle_per_check CHECK (bundle_per >= 1);
