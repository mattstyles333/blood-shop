-- Named order lists: a buyer's own, or shared in a company. A line says what and how many, never a price.
CREATE TABLE order_list (
    id text CONSTRAINT order_list_pkey PRIMARY KEY DEFAULT new_id('olst'),
    store_id text NOT NULL CONSTRAINT order_list_store_fkey REFERENCES store (id),
    -- Set: shared in this company. Null: the customer's own.
    company_id text,
    -- Who made it. Null on a shared list once that person is erased.
    customer_id text,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT order_list_owner_check CHECK (company_id IS NOT NULL OR customer_id IS NOT NULL),
    CONSTRAINT order_list_store_id_key UNIQUE (store_id, id),
    CONSTRAINT order_list_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE,
    CONSTRAINT order_list_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id)
);
-- Query: GET /v1/me/order_lists, the person's own.
CREATE INDEX order_list_customer_idx ON order_list (store_id, customer_id);
-- Query: the shared lists of a company, newest first.
CREATE INDEX order_list_company_idx ON order_list (store_id, company_id, created_at DESC, id DESC) WHERE company_id IS NOT NULL;

CREATE TABLE order_list_line (
    store_id text NOT NULL CONSTRAINT order_list_line_store_fkey REFERENCES store (id),
    list_id text NOT NULL,
    position integer NOT NULL,
    -- No foreign key: a line whose variant has gone stays, and is named.
    variant_id text NOT NULL,
    quantity integer NOT NULL CONSTRAINT order_list_line_quantity_check CHECK (quantity BETWEEN 1 AND 9999),
    reference text,
    CONSTRAINT order_list_line_pkey PRIMARY KEY (store_id, list_id, position),
    CONSTRAINT order_list_line_list_fkey FOREIGN KEY (store_id, list_id) REFERENCES order_list (store_id, id) ON DELETE CASCADE
);
