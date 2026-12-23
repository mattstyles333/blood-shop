SET LOCAL lock_timeout = '5s';

-- Whether a redirect carries the visitor's query on to its target.
ALTER TABLE redirect ADD COLUMN query text NOT NULL DEFAULT 'keep'
    CONSTRAINT redirect_query_check CHECK (query IN ('keep', 'drop'));
