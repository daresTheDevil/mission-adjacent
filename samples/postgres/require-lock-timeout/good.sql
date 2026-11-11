SET lock_timeout = '2s';
SET statement_timeout = '30s';
ALTER TABLE widget ADD COLUMN IF NOT EXISTS note text;
