CREATE TABLE worker_heartbeats (
  worker_id varchar(200) PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX worker_heartbeats_seen_idx ON worker_heartbeats(last_seen_at);
