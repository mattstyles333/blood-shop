-- A stock location may name the countries it serves (contract section 7: stock).
SET LOCAL lock_timeout = '5s';

-- The defaults change nothing: every location serves every country.
ALTER TABLE location
    ADD COLUMN countries text[] NOT NULL DEFAULT '{}',
    ADD COLUMN also_elsewhere boolean NOT NULL DEFAULT true;

-- The country a back-in-stock alert was asked for; null asked before this.
ALTER TABLE stock_alert ADD COLUMN country text;
