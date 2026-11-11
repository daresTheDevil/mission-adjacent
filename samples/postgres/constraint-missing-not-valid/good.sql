-- Validate it in a later migration.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_qty_check CHECK (qty >= 0)
  NOT VALID;
COMMIT;
