ALTER TABLE publishers
  ADD COLUMN github_id varchar(32),
  ADD COLUMN github_login varchar(120),
  ADD COLUMN avatar_url text,
  ADD COLUMN role varchar(30) NOT NULL DEFAULT 'publisher',
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX publishers_github_id_uidx ON publishers(github_id);
CREATE UNIQUE INDEX publishers_github_login_uidx ON publishers(github_login);

CREATE TABLE web_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publisher_id uuid NOT NULL REFERENCES publishers(id) ON DELETE CASCADE,
  token_hash varchar(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX web_sessions_expiry_idx ON web_sessions(expires_at);
