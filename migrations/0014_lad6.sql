-- Ladder v6 (owner 12-19): decks kept by hash for replays and a short summary per game. Also created on first use (worker/v1/lad5.js L5_SQL) and by admin migrate.
CREATE TABLE IF NOT EXISTS l5_decks (h TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS l5_gx (id INTEGER PRIMARY KEY, sum TEXT);
