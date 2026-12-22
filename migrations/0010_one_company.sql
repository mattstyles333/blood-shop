-- A customer belongs to at most one company, so me.company and every price have one answer.
DROP INDEX company_member_customer_idx;
-- Also serves me.company (the company of a customer).
ALTER TABLE company_member ADD CONSTRAINT company_member_customer_key UNIQUE (store_id, customer_id);
