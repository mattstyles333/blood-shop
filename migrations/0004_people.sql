-- Customers, sign-in, addresses and companies. No passwords anywhere.

CREATE TABLE customer (
    id text CONSTRAINT customer_pkey PRIMARY KEY DEFAULT new_id('cus'),
    store_id text NOT NULL CONSTRAINT customer_store_fkey REFERENCES store (id),
    email citext NOT NULL,
    first_name text,
    last_name text,
    phone text,
    marketing_consent boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'active' CONSTRAINT customer_status_check CHECK (status IN ('active', 'disabled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT customer_store_id_key UNIQUE (store_id, id),
    CONSTRAINT customer_email_key UNIQUE (store_id, email)
);
-- Query: admin customer list, newest first.
CREATE INDEX customer_list_idx ON customer (store_id, created_at DESC, id);

CREATE TABLE sign_in_code (
    id text CONSTRAINT sign_in_code_pkey PRIMARY KEY DEFAULT new_id('code'),
    store_id text NOT NULL CONSTRAINT sign_in_code_store_fkey REFERENCES store (id),
    email citext NOT NULL,
    code_hash bytea NOT NULL,
    expires_at timestamptz NOT NULL,
    attempts integer NOT NULL DEFAULT 0 CONSTRAINT sign_in_code_attempts_check CHECK (attempts BETWEEN 0 AND 5),
    used_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
-- Query: auth.sign_in reads the newest code for an email.
CREATE INDEX sign_in_code_email_idx ON sign_in_code (store_id, email, created_at DESC);

CREATE TABLE customer_session (
    id text CONSTRAINT customer_session_pkey PRIMARY KEY DEFAULT new_id('sess'),
    store_id text NOT NULL CONSTRAINT customer_session_store_fkey REFERENCES store (id),
    customer_id text NOT NULL,
    token_hash bytea NOT NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT customer_session_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE
);
-- Query: resolve a Customer-Token.
CREATE INDEX customer_session_token_idx ON customer_session (store_id, token_hash);

CREATE TABLE company (
    id text CONSTRAINT company_pkey PRIMARY KEY DEFAULT new_id('comp'),
    store_id text NOT NULL CONSTRAINT company_store_fkey REFERENCES store (id),
    name text NOT NULL,
    vat_number text,
    registration_number text,
    website text,
    status text NOT NULL DEFAULT 'applied' CONSTRAINT company_status_check CHECK (status IN ('applied', 'approved', 'suspended', 'rejected')),
    terms_days integer CONSTRAINT company_terms_days_check CHECK (terms_days >= 0),
    credit_limit bigint CONSTRAINT company_credit_limit_check CHECK (credit_limit >= 0),
    currency text CONSTRAINT company_currency_check CHECK (currency ~ '^[A-Z]{3}$'),
    tax_exempt boolean NOT NULL DEFAULT false,
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT company_store_id_key UNIQUE (store_id, id),
    CONSTRAINT company_credit_currency_check CHECK (credit_limit IS NULL OR currency IS NOT NULL)
);
-- Query: admin company list by status.
CREATE INDEX company_list_idx ON company (store_id, status, created_at DESC, id);

CREATE TABLE company_member (
    store_id text NOT NULL CONSTRAINT company_member_store_fkey REFERENCES store (id),
    company_id text NOT NULL,
    customer_id text NOT NULL,
    role text NOT NULL CONSTRAINT company_member_role_check CHECK (role IN ('admin', 'buyer', 'viewer')),
    order_limit bigint CONSTRAINT company_member_order_limit_check CHECK (order_limit >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT company_member_pkey PRIMARY KEY (store_id, company_id, customer_id),
    CONSTRAINT company_member_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE,
    CONSTRAINT company_member_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE
);
-- Query: me.company (the companies of a customer).
CREATE INDEX company_member_customer_idx ON company_member (store_id, customer_id);

CREATE TABLE address (
    id text CONSTRAINT address_pkey PRIMARY KEY DEFAULT new_id('addr'),
    store_id text NOT NULL CONSTRAINT address_store_fkey REFERENCES store (id),
    customer_id text,
    company_id text,
    label text,
    first_name text NOT NULL,
    last_name text NOT NULL,
    company text,
    line1 text NOT NULL,
    line2 text,
    city text NOT NULL,
    region text,
    postcode text,
    country text NOT NULL CONSTRAINT address_country_check CHECK (country ~ '^[A-Z]{2}$'),
    phone text,
    is_default_shipping boolean NOT NULL DEFAULT false,
    is_default_billing boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT address_one_owner_check CHECK (num_nonnulls(customer_id, company_id) = 1),
    CONSTRAINT address_customer_fkey FOREIGN KEY (store_id, customer_id) REFERENCES customer (store_id, id) ON DELETE CASCADE,
    CONSTRAINT address_company_fkey FOREIGN KEY (store_id, company_id) REFERENCES company (store_id, id) ON DELETE CASCADE
);
-- Query: me.addresses and company addresses.
CREATE INDEX address_customer_idx ON address (store_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX address_company_idx ON address (store_id, company_id) WHERE company_id IS NOT NULL;
