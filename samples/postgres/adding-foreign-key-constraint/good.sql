-- NOT VALID skips the scan. VALIDATE in a later
-- migration takes a weaker lock.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget
  ADD CONSTRAINT widget_owner_fk
  FOREIGN KEY (owner_id) REFERENCES owner (id)
  NOT VALID;
COMMIT;
