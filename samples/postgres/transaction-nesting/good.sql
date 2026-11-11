SET lock_timeout = '2s';
SET statement_timeout = '30s';
BEGIN;
CREATE TABLE IF NOT EXISTS widget (id bigint);
COMMIT;
