SET LOCAL lock_timeout = '5s';

-- Money that arrived late and that staff have not yet refunded or kept is marked on its payment,
-- not read from the order's hold: another hold may already be set, and refunds of other payments
-- go on while it is held. `release_hold` clears the mark.
ALTER TABLE payment ADD COLUMN late boolean NOT NULL DEFAULT false;
