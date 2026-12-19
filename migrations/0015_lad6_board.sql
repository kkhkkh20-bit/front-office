-- 12-19 ladder weekly table: every registered deck in board order (score desc, older row, id), paged 50 at a time.
-- The worker also creates it lazily (ensureL5, CREATE IF NOT EXISTS).
CREATE INDEX IF NOT EXISTS l5_rate_order ON l5_rate (week, score DESC, created, player_id);
