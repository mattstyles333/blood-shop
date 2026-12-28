-- What `sort=best_selling` reads: rebuilt hourly by the `refresh_sales` job, never at a request.
-- A new table only, so the release before runs on it unchanged. No personal data.
CREATE TABLE product_sales (
    store_id text NOT NULL CONSTRAINT product_sales_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    -- Units sold in the last 90 days, less the cancelled and returned ones. Products with none have no row.
    units bigint NOT NULL CONSTRAINT product_sales_units_check CHECK (units > 0),
    -- 1 for the store's best seller; ties go by rank, then ID.
    place bigint NOT NULL,
    CONSTRAINT product_sales_pkey PRIMARY KEY (store_id, product_id),
    CONSTRAINT product_sales_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE
);
-- Query: products.list sort=best_selling, in order.
CREATE INDEX product_sales_place_idx ON product_sales (store_id, place, product_id);
