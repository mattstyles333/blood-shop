-- A shop's own wording of a mail, by kind and language. The default texts stay in the release.
CREATE TABLE mail_wording (
    store_id text NOT NULL CONSTRAINT mail_wording_store_fkey REFERENCES store (id),
    kind text NOT NULL,
    locale text NOT NULL,
    subject text NOT NULL DEFAULT '',
    opening text NOT NULL DEFAULT '',
    closing text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT mail_wording_pkey PRIMARY KEY (store_id, kind, locale)
);

-- Query: events about one record (GET /v1/admin/events?subject_id=), and the check that a quote's
-- end was already written.
CREATE INDEX event_subject_idx ON event (store_id, subject_id, seq);
