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
