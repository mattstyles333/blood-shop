-- Tax in parts (contract section 34). The defaults leave every shop as it is, and the previous
-- release goes on inserting rows without these columns.
SET LOCAL lock_timeout = '5s';

ALTER TABLE tax_rate
    ADD COLUMN taxable_ppm integer NOT NULL DEFAULT 1000000
        CONSTRAINT tax_rate_taxable_check CHECK (taxable_ppm BETWEEN 1 AND 1000000),
    ADD COLUMN taxable_of text NOT NULL DEFAULT 'paid'
        CONSTRAINT tax_rate_taxable_of_check CHECK (taxable_of IN ('paid', 'net')),
    ADD COLUMN untaxed_as text NOT NULL DEFAULT 'exempt'
        CONSTRAINT tax_rate_untaxed_check CHECK (untaxed_as IN ('exempt', 'zero_rated', 'outside_scope')),
    ADD COLUMN components jsonb NOT NULL DEFAULT '[]';

-- The parts of the line's tax as it was sold. Empty for a line from before: one part from its rate.
ALTER TABLE order_line ADD COLUMN tax_parts jsonb NOT NULL DEFAULT '[]';

-- The same for the delivery.
ALTER TABLE orders ADD COLUMN shipping_tax_parts jsonb NOT NULL DEFAULT '[]';
