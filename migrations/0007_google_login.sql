-- Google web login: short-lived, one-time challenge bound to an existing player/device.
-- No Google tokens, email addresses or raw nonces are stored. Runtime uses the same idempotent SQL.
CREATE TABLE IF NOT EXISTS google_nonces (
  nonce_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  secret_hash TEXT NOT NULL UNIQUE,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS google_nonces_player ON google_nonces (player_id);
CREATE INDEX IF NOT EXISTS google_nonces_expires ON google_nonces (expires);
