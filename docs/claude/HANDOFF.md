# Handoff

## 2026-12-01 — Engine substitutions and bunt rulings

- Branch: codex/engine-rules, based on engine-1201 at e36db4a. Engine commit: b5f8b62.
- Fixed manual pitcher eligibility, false emergency substitution reports, empty-base bunt outs, bunt-hit advancement in reconstructed innings, squeeze earned-run reconstruction, and home-plate squeeze fielding and scoring.
- Verification: all six new cases failed against the original engine and passed with ONLY="엔진 결함 12-01". ONLY="감독 모드 11-25" passed 6 cases, ONLY="승계" passed 16, and the pitch and commentary tests passed 17.
- Static check passed. Full new-game state and main RNG matched the e36db4a engine (1,511,372 draws and the same next value). Rebuilt index.html and dist/engine.js.
- Browser playthrough and a full-season simulation were outside this verification. No merge or deployment.

## 2026-12-01 — Season and postseason recovery

- Branch: codex/engine-rules. Engine commit: e2a5f16.
- Preserved retry queues across snapshot failures, assigned stable IDs to legacy retries, retried regular-season close atomically, and shared wild-card advancement rules with save recovery.
- Verification: ONLY="시즌 진행 결함 12-01" passed four new cases. #528, #546, #548, #566, PS원자정상, and PS원자재시도 passed 11 cases total. ONLY="11-09b" passed 13. Static review and full new-game state/RNG baseline passed.
- Ran the real-career spectator path using seed 1201 and advance("day"). The final engine recorded 720 regular-season games (144 per club), 18 postseason games, the same winner and series results as the original engine, season settlement, and FA close on 2027-01-25.
- The full-season run disabled pitch-by-pitch replay storage. Browser playthrough and other seeds were outside this verification. Rebuilt the tracked HTML. No merge or deployment.
