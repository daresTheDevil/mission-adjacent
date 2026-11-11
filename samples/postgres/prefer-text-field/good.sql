SET lock_timeout = '2s';
SET statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS widget (
  name text CHECK (char_length(name) <= 100)
);
