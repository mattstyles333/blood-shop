SET LOCAL lock_timeout = '5s';

-- Why the last attempt did not send it: a short code of the server's own.
ALTER TABLE message ADD COLUMN last_error text;

-- Query: staff's list of mail, newest first (GET /v1/admin/messages), all of it and by status.
CREATE INDEX message_list_idx ON message (store_id, created_at, id);
CREATE INDEX message_status_list_idx ON message (store_id, status, created_at, id);
