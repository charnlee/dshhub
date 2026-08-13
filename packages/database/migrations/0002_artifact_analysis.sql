ALTER TABLE releases
  ADD COLUMN analysis jsonb NOT NULL DEFAULT '{}'::jsonb;
