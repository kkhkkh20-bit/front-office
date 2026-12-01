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

## 2026-12-01 — Season and postseason recovery

- Branch: codex/engine-rules. Engine commit: e2a5f16.
- Preserved retry queues across snapshot failures, assigned stable IDs to legacy retries, retried regular-season close atomically, and shared wild-card advancement rules with save recovery.
- Verification: ONLY="시즌 진행 결함 12-01" passed four new cases. #528, #546, #548, #566, PS원자정상, and PS원자재시도 passed 11 cases total. ONLY="11-09b" passed 13. Static review and full new-game state/RNG baseline passed.
- Ran the real-career spectator path using seed 1201 and advance("day"). The final engine recorded 720 regular-season games (144 per club), 18 postseason games, the same winner and series results as the original engine, season settlement, and FA close on 2027-01-25.
- The full-season run disabled pitch-by-pitch replay storage. Browser playthrough and other seeds were outside this verification. Rebuilt the tracked HTML. No merge or deployment.

## 2026-12-01 ? Three-seed rain and save/resume verification

- Branch: codex/engine-rules. Engine commit: 199addd.
- Resuming after the first game of a regular-season makeup doubleheader could drop the second game's rest adjustment and admit a third game that day. Resume now includes already committed games when allocating slots.
- Added two rule tests under ONLY="Rain resume 12-01" for the interrupted makeup doubleheader and a postseason rainout carried through reload to exactly one completed game. The doubleheader test failed on the previous engine and passed after the fix.
- Real-career spectator runs used seeds 1201, 1202, and 1203, with engine day advancement and no pitch-by-pitch replay storage. Resumed from persisted JSON immediately after the first regular rainout on the rebuilt engine. Saved and reloaded again during the postseason, after postseason rain where applicable, and during open free agency. Reloads preserved standings, schedules, rain, the FA pool and results where present, and the seeded RNG.
- In Chrome, saved a seed 1202 postseason rainout to an actual local slot, reloaded the page, verified the recovered league state, and advanced one day. No browser errors or deployment.

| Seed | Regular games | Regular rainouts | Postseason games | Postseason rainouts | FA close |
|---|---:|---:|---:|---:|---|
| 1201 | 720 | 38 | 18 | 2 | 2027-01-25 |
| 1202 | 720 | 36 | 14 | 1 | 2027-01-25 |
| 1203 | 720 | 35 | 15 | 0 | 2027-01-25 |

All clubs played 144 regular-season games. The three run summaries matched the previous engine, including postseason series results and reload checkpoints.

Checks passed: static, full new-game state and main RNG (1,511,372 draws), Rain resume 12-01 (2), season progression 12-01 (4), rain scheduling (8), #546 (1), postseason scheduling (7), and postseason atomic retry (2). Rebuilt index.html and dist/engine.js. The full rule suite was outside this run.

## 2026-12-01 ? Match replay and simulation consistency

- Branch: codex/engine-rules. Change commit: f2f6aa1.
- Give synthesized audio and visual effects private random streams, include pickoff and other runner-advance throwing or fielding errors in the replay totals, and resolve 3D scoreboard names from the game record. The end card now uses the same team error total as the box score, including pitcher errors.
- All three browser regression checks reproduced on the previous build and passed on the new build. Chrome also passed check-match.cjs at six viewport sizes with WebGL disabled. The scoreboard data was tested directly.
- The standard full build did not finish during verification. Rebuilt index.html with the four changed UI modules, verified the existing engine bundle matched dist/engine.js, and reused the unchanged embedded 3D bundle. Parsed the updated UI bundle. Static and full new-game state/main RNG baseline checks passed. No deployment.
- Rule checks passed: ONLY="감독 모드 11-25" (6), ONLY="투수 정보" (6), and ONLY="공별 기록" (6).
