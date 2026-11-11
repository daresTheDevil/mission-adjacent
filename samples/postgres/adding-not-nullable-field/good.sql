-- A validated CHECK lets SET NOT NULL skip the scan.
-- Validate it in a later migration, then SET NOT NULL.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_name_not_null
  CHECK (name IS NOT NULL) NOT VALID;
COMMIT;
