-- No BEGIN. CONCURRENTLY can't run inside a transaction.
SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE INDEX CONCURRENTLY IF NOT EXISTS widget_name_idx
  ON widget (name);
