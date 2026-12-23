SET LOCAL lock_timeout = '5s';

CREATE INDEX message_subject_idx ON message (store_id, subject_type, subject_id);
