SET LOCAL lock_timeout = '5s';

CREATE INDEX sign_in_code_customer_idx ON sign_in_code (store_id, customer_id) WHERE customer_id IS NOT NULL;

-- The job that empties sign-up forms and drops old codes.
CREATE INDEX sign_in_code_form_idx ON sign_in_code (expires_at) WHERE sign_up IS NOT NULL;
CREATE INDEX sign_in_code_age_idx ON sign_in_code (created_at);
