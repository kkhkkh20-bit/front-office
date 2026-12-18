-- Play insight (admin tab '플레이 분석'): anonymous play records folded into daily totals. Raw events are not stored.
-- The server creates these on first use (same statements, IF NOT EXISTS). To add them ahead: admin POST /api/v1/admin/migrate or wrangler d1 migrations apply.
-- k: f funnel step (devices) · sess session starts · end last screen · back returned after that screen · yr/yb game-year stage ended/returned
--    dw dwell bucket per screen · stuck long stay then leave · tr last 3 screens/actions · err error (s = devices first hit) · boot loading · dev unique devices
--    w row writes (s = batches) · drop refused batches · pct sample rate of the day
CREATE TABLE IF NOT EXISTS tele_daily (
  day TEXT NOT NULL,
  ver TEXT NOT NULL,
  k TEXT NOT NULL,
  a TEXT NOT NULL DEFAULT '',
  b TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  s INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, ver, k, a, b)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS tele_daily_k ON tele_daily (k, day);
-- Daily unique devices: first 16 hex of SHA-256(salt | KST day | device number). The number itself is never stored. Deleted after 2 days.
CREATE TABLE IF NOT EXISTS tele_dev (
  day TEXT NOT NULL,
  h TEXT NOT NULL,
  PRIMARY KEY (day, h)
) WITHOUT ROWID;
