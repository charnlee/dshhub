CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE publishers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(120) NOT NULL UNIQUE,
  display_name varchar(200) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE plugins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(160) NOT NULL UNIQUE,
  package_name varchar(240) NOT NULL UNIQUE,
  display_name varchar(240) NOT NULL,
  summary text NOT NULL,
  description text NOT NULL,
  publisher_name varchar(200) NOT NULL,
  icon varchar(80) NOT NULL DEFAULT 'shapes',
  categories jsonb NOT NULL DEFAULT '[]'::jsonb,
  trust_level varchar(40) NOT NULL DEFAULT 'community',
  featured boolean NOT NULL DEFAULT false,
  repository text NOT NULL,
  homepage text,
  license varchar(120) NOT NULL DEFAULT 'UNLICENSED',
  downloads integer NOT NULL DEFAULT 0,
  latest_release_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plugin_id uuid NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  version varchar(120) NOT NULL,
  integrity text NOT NULL,
  tarball_url text,
  package_manifest jsonb NOT NULL,
  hub_manifest jsonb NOT NULL,
  capabilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  verification jsonb NOT NULL,
  readme jsonb NOT NULL DEFAULT '[]'::jsonb,
  published_at timestamptz NOT NULL,
  indexed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plugin_id, version)
);

ALTER TABLE plugins
  ADD CONSTRAINT plugins_latest_release_fk
  FOREIGN KEY (latest_release_id) REFERENCES releases(id) ON DELETE SET NULL;

CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source varchar(20) NOT NULL,
  package_name varchar(240),
  version varchar(120),
  repository text,
  ref varchar(240),
  status varchar(30) NOT NULL DEFAULT 'queued',
  error text,
  plugin_slug varchar(160),
  requested_by varchar(200) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE index_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  kind varchar(40) NOT NULL DEFAULT 'index_plugin',
  payload jsonb NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'queued',
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  run_after timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  locked_by varchar(200),
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX plugins_search_trgm_idx ON plugins USING gin (
  (display_name || ' ' || package_name || ' ' || summary) gin_trgm_ops
);
CREATE INDEX plugins_updated_at_idx ON plugins(updated_at DESC);
CREATE INDEX releases_plugin_idx ON releases(plugin_id);
CREATE INDEX submissions_status_idx ON submissions(status, created_at);
CREATE INDEX index_jobs_claim_idx ON index_jobs(status, run_after);
