-- Content, reviews, events, webhooks and idempotency.

CREATE TABLE page (
    id text CONSTRAINT page_pkey PRIMARY KEY DEFAULT new_id('page'),
    store_id text NOT NULL CONSTRAINT page_store_fkey REFERENCES store (id),
    handle text NOT NULL,
    kind text NOT NULL DEFAULT 'page' CONSTRAINT page_kind_check CHECK (kind IN ('page', 'guide', 'faq', 'policy')),
    title text NOT NULL,
    summary text,
    body_markdown text NOT NULL DEFAULT '',
    sections jsonb NOT NULL DEFAULT '[]',
    seo jsonb NOT NULL DEFAULT '{}',
    status text NOT NULL DEFAULT 'draft' CONSTRAINT page_status_check CHECK (status IN ('draft', 'published')),
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT page_handle_key UNIQUE (store_id, handle)
);
-- Query: pages.list by kind.
CREATE INDEX page_list_idx ON page (store_id, status, kind, handle);

CREATE TABLE menu (
    id text CONSTRAINT menu_pkey PRIMARY KEY DEFAULT new_id('menu'),
    store_id text NOT NULL CONSTRAINT menu_store_fkey REFERENCES store (id),
    handle text NOT NULL,
    items jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT menu_handle_key UNIQUE (store_id, handle)
);

CREATE TABLE redirect (
    id text CONSTRAINT redirect_pkey PRIMARY KEY DEFAULT new_id('rdr'),
    store_id text NOT NULL CONSTRAINT redirect_store_fkey REFERENCES store (id),
    from_path text NOT NULL,
    to_path text NOT NULL,
    code integer NOT NULL DEFAULT 301 CONSTRAINT redirect_code_check CHECK (code IN (301, 302, 307, 308)),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT redirect_from_path_key UNIQUE (store_id, from_path)
);

CREATE TABLE review (
    id text CONSTRAINT review_pkey PRIMARY KEY DEFAULT new_id('rev'),
    store_id text NOT NULL CONSTRAINT review_store_fkey REFERENCES store (id),
    product_id text NOT NULL,
    order_line_id text,
    customer_id text,
    author text NOT NULL,
    rating integer NOT NULL CONSTRAINT review_rating_check CHECK (rating BETWEEN 1 AND 5),
    title text,
    body text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'pending' CONSTRAINT review_status_check CHECK (status IN ('pending', 'published', 'hidden')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT review_product_fkey FOREIGN KEY (store_id, product_id) REFERENCES product (store_id, id) ON DELETE CASCADE,
    CONSTRAINT review_line_fkey FOREIGN KEY (store_id, order_line_id) REFERENCES order_line (store_id, id),
    CONSTRAINT review_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE SET NULL (customer_id)
);
-- Query: products.reviews and the rating of a product.
CREATE INDEX review_product_idx ON review (store_id, product_id, status, created_at DESC);
-- Query: admin moderation queue.
CREATE INDEX review_status_idx ON review (store_id, status, created_at);

-- Readers order by (xid, id) and stay below pg_snapshot_xmin(pg_current_snapshot()).
-- Ordering by id alone would skip an event: a later transaction can take the lower id.
CREATE TABLE event (
    id bigserial CONSTRAINT event_pkey PRIMARY KEY,
    store_id text NOT NULL CONSTRAINT event_store_fkey REFERENCES store (id),
    type text NOT NULL,
    subject_type text NOT NULL,
    subject_id text NOT NULL,
    -- IDs and statuses only.
    data jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    xid xid8 NOT NULL DEFAULT pg_current_xact_id(),
    CONSTRAINT event_store_id_key UNIQUE (store_id, id)
);
CREATE TRIGGER event_no_change BEFORE UPDATE OR DELETE ON event
    FOR EACH ROW EXECUTE FUNCTION refuse_change('event_immutable');
CREATE TRIGGER event_no_truncate BEFORE TRUNCATE ON event
    FOR EACH STATEMENT EXECUTE FUNCTION refuse_change('event_immutable');
-- Query: GET /v1/admin/events.
CREATE INDEX event_feed_idx ON event (store_id, xid, id);

CREATE TABLE webhook_endpoint (
    id text CONSTRAINT webhook_endpoint_pkey PRIMARY KEY DEFAULT new_id('whk'),
    store_id text NOT NULL CONSTRAINT webhook_endpoint_store_fkey REFERENCES store (id),
    url text NOT NULL,
    -- Kept readable: it signs every delivery.
    secret text NOT NULL,
    types text[] NOT NULL DEFAULT '{}',
    status text NOT NULL DEFAULT 'active' CONSTRAINT webhook_endpoint_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT webhook_endpoint_store_id_key UNIQUE (store_id, id)
);
-- Query: the endpoints an event goes to.
CREATE INDEX webhook_endpoint_active_idx ON webhook_endpoint (store_id) WHERE status = 'active';

CREATE TABLE webhook_delivery (
    store_id text NOT NULL CONSTRAINT webhook_delivery_store_fkey REFERENCES store (id),
    event_id bigint NOT NULL,
    endpoint_id text NOT NULL,
    attempt integer NOT NULL DEFAULT 0 CONSTRAINT webhook_delivery_attempt_check CHECK (attempt >= 0),
    status text NOT NULL DEFAULT 'pending' CONSTRAINT webhook_delivery_status_check CHECK (status IN ('pending', 'delivered', 'failed')),
    next_at timestamptz NOT NULL DEFAULT now(),
    leased_until timestamptz,
    response_code integer,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT webhook_delivery_pkey PRIMARY KEY (store_id, event_id, endpoint_id),
    CONSTRAINT webhook_delivery_event_fkey FOREIGN KEY (store_id, event_id) REFERENCES event (store_id, id),
    CONSTRAINT webhook_delivery_endpoint_fkey FOREIGN KEY (store_id, endpoint_id) REFERENCES webhook_endpoint (store_id, id) ON DELETE CASCADE
);
-- Query: the runner claiming due deliveries.
CREATE INDEX webhook_delivery_due_idx ON webhook_delivery (next_at) WHERE status = 'pending';
-- Query: an endpoint's delivery history, and its deletion.
CREATE INDEX webhook_delivery_endpoint_idx ON webhook_delivery (store_id, endpoint_id, event_id DESC);

-- resource_id is the ID of what was made: never a body or a token.
CREATE TABLE idempotency (
    store_id text NOT NULL CONSTRAINT idempotency_store_fkey REFERENCES store (id),
    operation text NOT NULL,
    holder_hash bytea NOT NULL,
    key text NOT NULL,
    request_hash bytea NOT NULL,
    state text NOT NULL DEFAULT 'in_flight' CONSTRAINT idempotency_state_check CHECK (state IN ('in_flight', 'done')),
    status integer CONSTRAINT idempotency_status_check CHECK (status BETWEEN 200 AND 299),
    resource_id text,
    leased_until timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT idempotency_pkey PRIMARY KEY (store_id, operation, holder_hash, key)
);
-- Query: the runner dropping keys older than 24 hours.
CREATE INDEX idempotency_age_idx ON idempotency (created_at);

-- updated_at, by one trigger function, on every table that has the column.
DO $$
DECLARE
    target text;
BEGIN
    FOR target IN SELECT table_name FROM information_schema.columns
        WHERE table_schema = current_schema() AND column_name = 'updated_at'
    LOOP
        EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
            target || '_updated_at', target);
    END LOOP;
END
$$;
