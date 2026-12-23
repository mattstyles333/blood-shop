SET LOCAL lock_timeout = '5s';
-- Apart from 0029, which has much to do: this locks `store`, which every request reads, and so
-- does nothing else while it holds it. The price locks come first, as in 0029.
SELECT pg_advisory_xact_lock(hashtextextended('price:' || s.id, 0)) FROM (SELECT id FROM store ORDER BY id) s;
-- The product's key already names the store, and checking both for every row is slow.
ALTER TABLE price_from DROP CONSTRAINT price_from_store_fkey;
ALTER TABLE price_stale_list ADD CONSTRAINT price_stale_list_store_fkey FOREIGN KEY (store_id) REFERENCES store (id);
