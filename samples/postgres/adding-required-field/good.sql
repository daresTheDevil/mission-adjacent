-- A constant default fills existing rows without a rewrite.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
ALTER TABLE widget
  ADD COLUMN IF NOT EXISTS sku text NOT NULL DEFAULT '';
