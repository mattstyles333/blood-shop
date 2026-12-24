-- The reply of a PATCH, PUT or DELETE under an Idempotency-Key, encrypted, for a repeat within
-- 24 hours. The rows are purged with the key.
alter table idempotency add column reply text;
