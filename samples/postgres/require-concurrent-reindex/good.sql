SET lock_timeout = '2s';
SET statement_timeout = '30s';
REINDEX INDEX CONCURRENTLY widget_name_idx;
