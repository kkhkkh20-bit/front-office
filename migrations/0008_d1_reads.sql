-- D1 rows_read diet (12-11): shared response cache + indexes for the hottest public reads.
-- Runtime (worker/v1/apicache.js) runs the same idempotent SQL once per isolate.
CREATE TABLE IF NOT EXISTS api_cache (
  k TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  h TEXT NOT NULL,
  exp INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS api_cache_exp ON api_cache (exp);
CREATE INDEX IF NOT EXISTS decks_tier_at ON decks (tier, at);
CREATE INDEX IF NOT EXISTS players_hidden1 ON players (id) WHERE hidden = 1;
