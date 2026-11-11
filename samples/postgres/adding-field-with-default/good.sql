-- Add the column with no default, then set one.
-- Backfill old rows in batches.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
ALTER TABLE widget ADD COLUMN IF NOT EXISTS token uuid;
ALTER TABLE widget
  ALTER COLUMN token SET DEFAULT gen_random_uuid();
COMMIT;
