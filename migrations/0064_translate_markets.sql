SET LOCAL lock_timeout = '5s';
-- Market names are translatable too. Wider than before, so the previous release runs on it.
ALTER TABLE translation DROP CONSTRAINT translation_resource_type_check,
    ADD CONSTRAINT translation_resource_type_check CHECK (resource_type IN
        ('product', 'collection', 'attribute', 'configurator', 'page', 'menu', 'discount', 'shipping_rate', 'storefront', 'note', 'market'));
