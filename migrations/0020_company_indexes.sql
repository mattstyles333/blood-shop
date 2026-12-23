SET LOCAL lock_timeout = '5s';

-- Company invites are kept once closed, so what is read per company, address or sender has its
-- own index.

-- Query: invites a company's people made in the last day (the invite limit).
CREATE INDEX company_invite_made_idx ON company_invite (store_id, company_id, created_at);
-- Query: me.delete closes and blanks every invite to the leaver's address.
CREATE INDEX company_invite_address_idx ON company_invite (store_id, email);
-- Query: me.delete closes the open invites the leaver sent.
CREATE INDEX company_invite_sender_idx ON company_invite (store_id, invited_by)
    WHERE accepted_at IS NULL AND revoked_at IS NULL;

-- The storefront a company applied on, which mail about it names. Null when staff made it. On the
-- row because events are kept for ever.
ALTER TABLE company ADD COLUMN storefront_id text,
    ADD CONSTRAINT company_storefront_fkey FOREIGN KEY (store_id, storefront_id) REFERENCES storefront (store_id, id);
