SET LOCAL lock_timeout = '5s';
-- A storefront's notes are translated like other texts, and an order keeps those shown at pay.
ALTER TABLE translation DROP CONSTRAINT translation_resource_type_check,
    ADD CONSTRAINT translation_resource_type_check CHECK (resource_type IN
        ('product', 'collection', 'attribute', 'configurator', 'page', 'menu', 'discount', 'shipping_rate', 'storefront', 'note'));
ALTER TABLE orders ADD COLUMN notes jsonb NOT NULL DEFAULT '[]';
