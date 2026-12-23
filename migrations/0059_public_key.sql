-- A publishable key is public: kept so that the hosted checkout can give it to the parts it loads.
SET LOCAL lock_timeout = '5s';
ALTER TABLE api_key ADD COLUMN public_token text;
ALTER TABLE api_key ADD CONSTRAINT api_key_public_token_check CHECK (public_token IS NULL OR kind = 'publishable');
