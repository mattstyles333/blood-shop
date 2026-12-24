SET LOCAL lock_timeout = '5s';
-- Up to three pictures of a review, written anew when they arrive, so nothing but pixels is kept.
CREATE TABLE review_photo (
    -- Also the part of the public address nobody can guess.
    id text CONSTRAINT review_photo_pkey PRIMARY KEY DEFAULT new_id('rvp'),
    store_id text NOT NULL CONSTRAINT review_photo_store_fkey REFERENCES store (id),
    review_id text NOT NULL CONSTRAINT review_photo_review_fkey REFERENCES review (id) ON DELETE CASCADE,
    -- Of the picture as it is kept: the same one twice is one.
    sha256 bytea NOT NULL,
    content_type text NOT NULL,
    width integer NOT NULL CONSTRAINT review_photo_width_check CHECK (width > 0),
    height integer NOT NULL CONSTRAINT review_photo_height_check CHECK (height > 0),
    content bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT review_photo_sha_key UNIQUE (review_id, sha256)
);
