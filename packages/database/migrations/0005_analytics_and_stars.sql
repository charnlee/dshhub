ALTER TABLE plugins
ADD COLUMN github_stars integer NOT NULL DEFAULT 0;

CREATE TABLE page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  view_key varchar(64) NOT NULL,
  visitor_hash varchar(64) NOT NULL,
  path varchar(500) NOT NULL,
  referrer_host varchar(255),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX page_views_view_key_uidx ON page_views(view_key);
CREATE INDEX page_views_created_at_idx ON page_views(created_at);
CREATE INDEX page_views_path_created_at_idx ON page_views(path, created_at);
CREATE INDEX page_views_visitor_created_at_idx
ON page_views(visitor_hash, created_at);
