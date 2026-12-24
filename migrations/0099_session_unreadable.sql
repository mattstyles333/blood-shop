SET LOCAL lock_timeout = '5s';
-- `unreadable`: the account that made the session was replaced and its key is refused.
ALTER TABLE payment_session DROP CONSTRAINT payment_session_state_check;
ALTER TABLE payment_session ADD CONSTRAINT payment_session_state_check
    CHECK (state IN ('open', 'ending', 'closed', 'bound', 'captured', 'refunding', 'refunded', 'unreadable'));
