-- Indexes for the lists of `find`: each in the order it is read.
CREATE INDEX cart_changed_idx ON cart (store_id, updated_at DESC, id DESC);
CREATE INDEX cart_created_idx ON cart (store_id, created_at);
CREATE INDEX cart_email_list_idx ON cart (store_id, email);
CREATE INDEX payment_created_idx ON payment (store_id, created_at DESC, id DESC);
CREATE INDEX payment_status_list_idx ON payment (store_id, status, created_at DESC, id DESC);
CREATE INDEX refund_created_idx ON refund (store_id, created_at DESC, id DESC);
CREATE INDEX refund_status_list_idx ON refund (store_id, status, created_at DESC, id DESC);
CREATE INDEX shipment_sent_idx ON shipment (store_id, (coalesce(shipped_at, updated_at)) DESC, id DESC);
CREATE INDEX shipment_tracking_idx ON shipment (store_id, tracking_number) WHERE tracking_number IS NOT NULL;
CREATE INDEX past_order_placed_idx ON past_order (store_id, placed_at DESC, id DESC);
CREATE INDEX stock_alert_created_idx ON stock_alert (store_id, created_at DESC, id DESC);
CREATE INDEX mail_stop_created_idx ON mail_stop (store_id, created_at DESC);
CREATE INDEX discount_use_created_idx ON discount_use (store_id, created_at DESC);
CREATE INDEX price_seen_since_idx ON price_seen (store_id, since DESC);
CREATE INDEX money_entry_created_idx ON money_entry (store_id, created_at DESC, id DESC);
CREATE INDEX private_access_at_idx ON private_access (store_id, at DESC, id DESC);
