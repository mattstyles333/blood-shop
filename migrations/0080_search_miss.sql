-- Words a storefront search found nothing for, counted by day. No person is named.
CREATE TABLE search_miss (
    store_id text NOT NULL CONSTRAINT search_miss_store_fkey REFERENCES store (id),
    day date NOT NULL,
    locale text NOT NULL,
    word text NOT NULL,
    times bigint NOT NULL DEFAULT 1,
    CONSTRAINT search_miss_pkey PRIMARY KEY (store_id, day, locale, word)
);
