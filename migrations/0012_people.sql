SET LOCAL lock_timeout = '5s';

-- Sign-up, acting for a company, invites, outgoing mail.

-- The answers to storefront.profile_fields: one object per person. Never health data.
ALTER TABLE customer ADD COLUMN profile jsonb NOT NULL DEFAULT '{}'
    CONSTRAINT customer_profile_check CHECK (jsonb_typeof(profile) = 'object');

-- A deleted customer keeps the row, for the orders that tax law keeps, and loses the email.
ALTER TABLE customer
    ALTER COLUMN email DROP NOT NULL,
    DROP CONSTRAINT customer_status_check,
    ADD CONSTRAINT customer_status_check CHECK (status IN ('active', 'disabled', 'deleted')),
    ADD CONSTRAINT customer_deleted_email_check CHECK ((status = 'deleted') = (email IS NULL));
ALTER TABLE discount_use ALTER COLUMN customer_email DROP NOT NULL;

ALTER TABLE sign_in_code
    ADD COLUMN purpose text NOT NULL DEFAULT 'sign_in' CONSTRAINT sign_in_code_purpose_check CHECK (purpose IN ('sign_in', 'change_email')),
    ADD COLUMN customer_id text,
    -- The sign-up form, kept with the code and gone with it.
    ADD COLUMN sign_up jsonb CONSTRAINT sign_in_code_sign_up_check CHECK (jsonb_typeof(sign_up) = 'object'),
    ADD COLUMN link_hash bytea,
    ADD COLUMN request_id text,
    ADD CONSTRAINT sign_in_code_change_email_check CHECK (purpose <> 'change_email' OR customer_id IS NOT NULL),
    ADD CONSTRAINT sign_in_code_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE;
-- Query: auth.sign_in by link.
CREATE UNIQUE INDEX sign_in_code_link_key ON sign_in_code (store_id, link_hash) WHERE link_hash IS NOT NULL;

-- The company a session acts for, always one the person belongs to. Removing the membership
-- clears it.
ALTER TABLE customer_session
    ADD COLUMN company_id text,
    ADD CONSTRAINT customer_session_store_id_key UNIQUE (store_id, id),
    ADD CONSTRAINT customer_session_member_fkey FOREIGN KEY (store_id, company_id, customer_id)
        REFERENCES company_member (store_id, company_id, customer_id) ON DELETE SET NULL (company_id);
-- Query: the sessions a removed membership clears.
CREATE INDEX customer_session_company_idx ON customer_session (store_id, company_id, customer_id) WHERE company_id IS NOT NULL;
-- Query: end a customer's sessions (me.delete, me.confirm_email).
CREATE INDEX customer_session_customer_idx ON customer_session (store_id, customer_id);

CREATE TABLE company_invite (
    id text CONSTRAINT company_invite_pkey PRIMARY KEY DEFAULT new_id('inv'),
    store_id text NOT NULL CONSTRAINT company_invite_store_fkey REFERENCES store (id),
    company_id text NOT NULL,
    -- Blanked only once the invite is closed.
    email citext,
    role text NOT NULL CONSTRAINT company_invite_role_check CHECK (role IN ('admin', 'buyer', 'viewer')),
    order_limit bigint CONSTRAINT company_invite_order_limit_check CHECK (order_limit >= 0),
    invited_by text NOT NULL,
    expires_at timestamptz NOT NULL,
    accepted_at timestamptz,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT company_invite_closed_check CHECK (num_nonnulls(accepted_at, revoked_at) <= 1),
    CONSTRAINT company_invite_email_check CHECK (email IS NOT NULL OR num_nonnulls(accepted_at, revoked_at) = 1),
    CONSTRAINT company_invite_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE
);
-- One open invite per company and email. An expired one is still open until it is revoked.
CREATE UNIQUE INDEX company_invite_open_key ON company_invite (store_id, company_id, email)
    WHERE accepted_at IS NULL AND revoked_at IS NULL;
-- Query: the invites waiting for an email (auth.sign_in, me.company).
CREATE INDEX company_invite_email_idx ON company_invite (store_id, email) WHERE accepted_at IS NULL AND revoked_at IS NULL;

-- Outgoing mail, written with what it tells. IDs only: never a code, link or private answer.
CREATE TABLE message (
    id text CONSTRAINT message_pkey PRIMARY KEY DEFAULT new_id('msg'),
    store_id text NOT NULL CONSTRAINT message_store_fkey REFERENCES store (id),
    storefront_id text,
    kind text NOT NULL,
    -- Blanked when the person leaves.
    to_email citext,
    locale text NOT NULL,
    subject_type text NOT NULL,
    subject_id text NOT NULL,
    status text NOT NULL DEFAULT 'queued' CONSTRAINT message_status_check CHECK (status IN ('queued', 'sent', 'failed', 'skipped')),
    attempt integer NOT NULL DEFAULT 0 CONSTRAINT message_attempt_check CHECK (attempt >= 0),
    next_at timestamptz NOT NULL DEFAULT now(),
    leased_until timestamptz,
    sent_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT message_to_check CHECK (status <> 'queued' OR to_email IS NOT NULL),
    CONSTRAINT message_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id) ON DELETE SET NULL (storefront_id)
);
-- Query: the runner claiming mail that is due.
CREATE INDEX message_due_idx ON message (next_at) WHERE status = 'queued';
-- Query: blank a leaving person's address (me.delete) and export it (me.export).
CREATE INDEX message_to_idx ON message (store_id, to_email) WHERE to_email IS NOT NULL;

-- Query: join the orders and quotes made with an email when its owner first signs in.
CREATE INDEX orders_unowned_email_idx ON orders (store_id, email) WHERE customer_id IS NULL;
CREATE INDEX quote_unowned_email_idx ON quote (store_id, email) WHERE customer_id IS NULL;
