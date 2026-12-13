-- Roster hub (owner 12-13): rows for shared .fopatch rosters; bodies live in R2. worker/v1/rosterhub.js creates the same tables on first use.
CREATE TABLE IF NOT EXISTS roster_hub (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  title TEXT NOT NULL,
  title_key TEXT NOT NULL,
  descr TEXT NOT NULL DEFAULT '',
  season INTEGER,
  tag TEXT NOT NULL,
  clubs INTEGER NOT NULL DEFAULT 0,
  players INTEGER NOT NULL DEFAULT 0,
  photos INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0,
  cover TEXT,
  ver TEXT,
  bal TEXT,
  downloads INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  reviewed INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS roster_hub_new ON roster_hub (hidden, created);
CREATE INDEX IF NOT EXISTS roster_hub_pop ON roster_hub (hidden, downloads);
CREATE INDEX IF NOT EXISTS roster_hub_player ON roster_hub (player_id, created);
CREATE TABLE IF NOT EXISTS roster_reports (
  roster_id TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reason TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (roster_id, reporter)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS roster_reports_by ON roster_reports (reporter);
