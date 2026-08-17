ALTER TABLE submissions ADD COLUMN dedupe_key varchar(64);
ALTER TABLE submissions ADD COLUMN reviewed_by varchar(200);
ALTER TABLE submissions ADD COLUMN reviewed_at timestamptz;

UPDATE submissions SET dedupe_key = encode(sha256(id::text::bytea), 'hex');
ALTER TABLE submissions ALTER COLUMN dedupe_key SET NOT NULL;

CREATE UNIQUE INDEX submissions_active_dedupe_uidx
  ON submissions(dedupe_key)
  WHERE status IN ('queued', 'indexing', 'review_required');
