-- Roster threads. Existing uploads without a detail row display their original description.
CREATE TABLE IF NOT EXISTS roster_details (
  roster_id TEXT PRIMARY KEY REFERENCES roster_hub(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  parent_id TEXT,
  edited INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS roster_details_source ON roster_details(parent_id);
CREATE TABLE IF NOT EXISTS roster_comments (
  id TEXT PRIMARY KEY,
  roster_id TEXT NOT NULL REFERENCES roster_hub(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  edited INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS roster_comments_thread ON roster_comments(roster_id, hidden, created, id);
CREATE INDEX IF NOT EXISTS roster_comments_author ON roster_comments(player_id);
CREATE TABLE IF NOT EXISTS roster_comment_reports (
  comment_id TEXT NOT NULL REFERENCES roster_comments(id) ON DELETE CASCADE,
  reporter TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, reporter)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS roster_comment_reporter ON roster_comment_reports(reporter);
