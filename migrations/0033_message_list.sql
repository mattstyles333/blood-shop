SET LOCAL lock_timeout = '5s';

-- Query: staff's list of mail, newest first (GET /v1/admin/messages), all of it and by status.
CREATE INDEX message_list_idx ON message (store_id, created_at, id);
CREATE INDEX message_status_list_idx ON message (store_id, status, created_at, id);
