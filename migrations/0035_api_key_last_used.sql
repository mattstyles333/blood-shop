SET LOCAL lock_timeout = '5s';

-- When a key was last used, to the minute; null until it is. `bloodshop keys list` shows it.
ALTER TABLE api_key ADD COLUMN last_used_at timestamptz;
