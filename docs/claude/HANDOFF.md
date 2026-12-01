# Handoff

## 2026-12-01 — Engine substitutions and bunt rulings

- Branch: codex/engine-rules, based on engine-1201 at e36db4a. Engine commit: b5f8b62.
- Fixed manual pitcher eligibility, false emergency substitution reports, empty-base bunt outs, bunt-hit advancement in reconstructed innings, squeeze earned-run reconstruction, and home-plate squeeze fielding and scoring.
- Verification: all six new cases failed against the original engine and passed with ONLY="엔진 결함 12-01". ONLY="감독 모드 11-25" passed 6 cases, ONLY="승계" passed 16, and the pitch and commentary tests passed 17.
- Static check passed. Full new-game state and main RNG matched the e36db4a engine (1,511,372 draws and the same next value). Rebuilt index.html and dist/engine.js.
- Browser playthrough and a full-season simulation were outside this verification. No merge or deployment.
