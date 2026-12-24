-- Products a shop pins or hides for one search term. The term is kept cleaned as a search cleans
-- it (folded and stemmed), beside what staff typed.
CREATE TABLE search_pin (
    store_id text NOT NULL CONSTRAINT search_pin_store_fkey REFERENCES store (id),
    term text NOT NULL,
    typed text NOT NULL,
    pinned jsonb NOT NULL DEFAULT '[]',
    hidden jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT search_pin_pkey PRIMARY KEY (store_id, term)
);
