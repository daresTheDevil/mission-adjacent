SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
);
