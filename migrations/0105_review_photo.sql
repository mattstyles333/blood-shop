SET LOCAL lock_timeout = '5s';
-- Up to three pictures of a review, written anew when they arrive, so nothing but pixels is kept.
CREATE TABLE review_photo (
    -- Also the part of the public address nobody can guess.
    id text CONSTRAINT review_photo_pkey PRIMARY KEY DEFAULT new_id('rvp'),
    store_id text NOT NULL CONSTRAINT review_photo_store_fkey REFERENCES store (id),
    review_id text NOT NULL CONSTRAINT review_photo_review_fkey REFERENCES review (id) ON DELETE CASCADE,
    -- Of the file as it was sent: the same one twice is one, and is not read again.
    sha256 bytea NOT NULL,
    content_type text NOT NULL,
    width integer NOT NULL CONSTRAINT review_photo_width_check CHECK (width > 0),
    height integer NOT NULL CONSTRAINT review_photo_height_check CHECK (height > 0),
    content bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT review_photo_sha_key UNIQUE (review_id, sha256)
);
-- Erasing a person takes them off their reviews. The release before this one does that without
-- knowing of photos, so the photos go here.
CREATE FUNCTION review_photos_leave() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM review_photo WHERE store_id = OLD.store_id AND review_id = OLD.id;
    RETURN NULL;
END
$$;
CREATE TRIGGER review_photos_leave AFTER UPDATE OF customer_id ON review
    FOR EACH ROW WHEN (OLD.customer_id IS NOT NULL AND NEW.customer_id IS NULL)
    EXECUTE FUNCTION review_photos_leave();
