SET LOCAL lock_timeout = '5s';
-- The account a session's provider order was made with. Null: the installation's keys.
ALTER TABLE payment_session ADD COLUMN account_id text;
-- A store's own choice of Revolut card form; empty follows the installation.
ALTER TABLE payment_account ADD COLUMN card_form text NOT NULL DEFAULT '' CHECK (card_form IN ('', 'widget', 'field'));
