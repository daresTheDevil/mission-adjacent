-- Build the index without blocking writes. Attach it
-- as the constraint in a later migration.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS
  widget_sku_key ON widget (sku);
