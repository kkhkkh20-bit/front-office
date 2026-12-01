# Balance harness handoff

- Worktree branch: `codex-balance`, based on local `main` at `7fca2e7`.
- Run the default three worlds for twenty seasons with `node tools/balance-harness.cjs`. Pass a comma-separated `--seeds` list and `--seasons` to change the run. An optional `--label` keeps test files separate.
- The harness starts an existing-club career and resigns before the first game. It uses the engine's spectator path and fixed random seeds. It disables pitch-by-pitch replay storage for the measurement.
- Finance is sampled after season settlement and before winter roster turnover. Cap ratios use the engine's cap charges and the nominal league cap. The top-40 sums use players' contracted annual salaries, including imports. Cash of exactly KRW 10 billion is flagged. Exactly 70% of cap is within the requested cutoff.
- Retirement counts use the retirement record hook. Stars are the top 40 by recorded career first-team WAR among rostered players at year-end and players who retired that year. An empty star cohort is reported as unavailable.
- Winter FA markets can stay open into January. End-of-year metrics are captured separately, and a season row is only published after its corresponding FA market has closed. The tool also rejects stalled dates, overdue settlement, and invalid financial values.

## Verification

- `node tools/balance-harness.cjs --seeds 1 --seasons 2 --label smoke` completed for 2026–2027. The two raw rows matched the corresponding rows of the twenty-season run exactly.
- Multi-seed aggregation was checked with two input worlds, including the 70% and KRW 10 billion boundaries and empty star cohorts.
- The complete sample belongs in `artifacts/balance/2026-12-01.json` and `artifacts/balance/2026-12-01.md`. The harness updates those two files at each completed season. Result files stay local as directed by the repository status notes.

## Sample result

- Seed 1 completed all 20 seasons (2026–2045). JSON and Markdown were validated against the raw rows, retirement distributions, and anomaly cutoffs.
- The cap ratio averaged 44.8% in 2026 and 65.0% in 2045.
- Payroll below 70% of the cap was observed in 93 of 200 club-seasons. Cash of KRW 10 billion or more was observed in 4 club-seasons.
- Peak cash was KRW 10.99 billion at 고양 스톰 in 2044.
- The sample logged 2390 retirements, including 59 top-40 career-WAR retirees, and 916 contracts among 1037 FA market entrants.
- This is a single-seed sample. No gameplay source, deployment configuration, or release was changed.
# Handoff

## 2026-12-01 — Engine substitutions and bunt rulings

- Branch: codex/engine-rules, based on engine-1201 at e36db4a. Engine commit: b5f8b62.
- Fixed manual pitcher eligibility, false emergency substitution reports, empty-base bunt outs, bunt-hit advancement in reconstructed innings, squeeze earned-run reconstruction, and home-plate squeeze fielding and scoring.
- Verification: all six new cases failed against the original engine and passed with ONLY="엔진 결함 12-01". ONLY="감독 모드 11-25" passed 6 cases, ONLY="승계" passed 16, and the pitch and commentary tests passed 17.
- Static check passed. Full new-game state and main RNG matched the e36db4a engine (1,511,372 draws and the same next value). Rebuilt index.html and dist/engine.js.
- Browser playthrough and a full-season simulation were outside this verification. No merge or deployment.
