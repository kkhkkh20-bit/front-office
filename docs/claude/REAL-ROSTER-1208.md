# Real-league-based roster (실제 리그 기반 로스터), phase 1 — 12-08

Branch `real-roster-1208` (from `deploy-1207b` 0a293f873). Phase 1 only: estimator, pipeline, calibration. No new-game UI yet (phase 2 waits for owner OK).

## Owner decision (12-08)
Look-alike players: real stats -> our ratings, altered names (김도영 -> 김대한 style). Mitigations: fictional clubs/logos stay,
birth month/day and uniform numbers are not real, optional new-game choice; default world, tests and old saves untouched.

## Pieces
| File | What |
|---|---|
| `src/engine/players/22g_real_est.js` | Estimator. Pure functions, no RNG, no G. `rrEstBat(lines,opts)`, `rrEstPit(lines,opts)`, `rrNormalize(list,target,s)`, `rrLgOf(totals)`. Coefficients block `RR_COEF` is generated. |
| `tools/real-roster-calibrate.cjs` | Calibration world: spectator new game, perturb every domestic club player's ratings on opening day (tool PRNG, sd 8, stamina 6), sim one season, dump ratings + 1군/퓨처스 lines. `--ratings` / `--burn` for round-trip runs. |
| `tools/real-roster-fit.cjs` | Fits the forward model, writes `RR_COEF` (`--write`), prints the rating round-trip table. |
| `tools/real-roster-roundtrip.cjs` | Stat round trip: estimate from a simulated season, re-sim the same world with the estimated ratings, compare per-player stats to a noise floor. |
| `tools/real-roster-build.cjs` | Pipeline: CSV of real lines -> roster JSON (altered names, birth dates, numbers, clubs, ratings, salary, service time, pre-game history). CSV columns documented at the top of the script. |
| `tools/check-real-roster.cjs` | Pipeline check on a synthetic CSV (fictional names/lines). |
| `tools/check-logic.js` | Rule test `[12-08 실제 기반 로스터]` (estimator direction, environment move, sample shrinkage, no RNG / no world change). |

Calibration samples live in `artifacts/real-roster/` (not committed).

## Method
- Forward model: each rate is linear in the ratings, fitted by sample-weighted least squares on simulated seasons with
  known (perturbed) ratings, separately for 1군 and 퓨처스.
  - Batters (con, pow, eye, spd): K/PA, (BB+HBP)/PA, HR/PA, BABIP, (2B+3B)/(H-HR), SB attempts per time on first.
  - Pitchers (stf, ctl): K/BF, (BB+HBP)/BF, HR/BF, BABIP against. Stamina from usage (outs per game, start share; 퓨처스 usage half weight).
  - def: from an optional 20-80 grade or fielding runs (heuristic: 10 runs = 1 prior sd), else the position prior. vit: from games share (heuristic). Neither is calibrated by the sim.
  - Pitch mix: the engine has no per-pitch repertoire yet (pitch engine is a later project), so none is produced.
- Estimate = MAP inverse: every season line is one observation of every rate with binomial noise + fitted model residual,
  plus a prior per position/role (1군 regulars when most of the sample is 1군, 퓨처스 regulars otherwise). Seasons weigh
  1 / .75 / .5 by recency. Small samples stay near the prior.
- Environment: a real rate is moved to the engine by `x * engineLeague / realLeague` for the same season and level (BABIP by difference),
  so league-average real hitters map to league-average engine hitters whatever the real run environment.
- Pool normalization (optional `--normalize`): affine per rating so the estimated domestic pool matches the default world's mean/sd.

## Round trip
12 calibration worlds (seeds 1-12, one season each, ~575 perturbed domestic players per world). Coefficients fitted on
seeds 1-4 and 7-12; seeds 5 and 6 are held out. Ratings are on the internal 20-80 scale.

### A. Ratings: true rating -> simulated season -> estimate (one season of data per player)
1군: batters >= 300 PA, pitchers >= 250 BF; 퓨처스: half of that. Last column = error if we ignored the stats and used the prior mean.

| 표본 | 구분 | 리그 | 선수 수 | 추정 RMSE (평균 편향) | 성적 없이 사전값만 쓸 때 RMSE |
|---|---|---|---:|---|---|
| 맞춤 1,2,3,4,7,8,9,10,11,12 | 타자 | 1군 | 797 | con 6.4 (-0.2) · pow 6.8 (+0.0) · eye 6.2 (-0.1) · spd 5.8 (-0.1) | 10.1 · 10.6 · 11.1 · 11.1 |
| 맞춤 1,2,3,4,7,8,9,10,11,12 | 타자 | 퓨처스 | 1372 | con 7.4 (-0.1) · pow 7.4 (-0.2) · eye 6.2 (-0.2) · spd 7.9 (-0.1) | 10.3 · 10.5 · 10.6 · 11.5 |
| 맞춤 1,2,3,4,7,8,9,10,11,12 | 투수 | 1군 | 666 | stf 6.6 (+0.0) · ctl 6.8 (-0.0) · sta 10.2 (-1.1) | 9.4 · 9.9 · 11.0 |
| 맞춤 1,2,3,4,7,8,9,10,11,12 | 투수 | 퓨처스 | 1526 | stf 7.0 (-0.4) · ctl 8.3 (-0.5) · sta 10.5 (-0.1) | 9.6 · 9.8 · 12.8 |
| 검증 5,6 | 타자 | 1군 | 160 | con 6.1 (+0.2) · pow 6.1 (-0.0) · eye 6.5 (+0.2) · spd 6.0 (+0.5) | 10.2 · 10.2 · 11.3 · 11.8 |
| 검증 5,6 | 타자 | 퓨처스 | 265 | con 7.5 (-0.1) · pow 7.1 (+0.2) · eye 6.1 (-1.6) · spd 7.1 (+0.1) | 10.2 · 10.1 · 10.5 · 10.4 |
| 검증 5,6 | 투수 | 1군 | 132 | stf 6.3 (+1.7) · ctl 6.5 (-0.2) · sta 10.0 (+0.1) | 9.3 · 9.5 · 10.9 |
| 검증 5,6 | 투수 | 퓨처스 | 304 | stf 6.8 (+0.6) · ctl 7.9 (-0.3) · sta 10.4 (-0.1) | 9.2 · 9.2 · 12.8 |

Reading: one season recovers each rating to about 6-7 points (vs 9-11 with no stats). Stamina is weak (~10) because usage, not
results, carries it. Real data gives up to three seasons per player (less sampling noise), but adds an error this table cannot
measure: real baseball is not this engine (park, defense, scoring rules), and the league-ratio move only removes the average gap.

### B. Stats: true ratings -> season -> estimate -> re-sim the same world with the estimates (held-out seeds 5, 6)
Noise floor = the same true ratings re-simmed with the game stream shifted by one draw: how far a season differs from itself by luck.

| 구분 | 지표 | 선수 수 | 원래 평균 | 추정 능력 재시뮬 평균 | 같은 능력 재시뮬 평균 | 평균 차이 (추정−원래) | 선수별 차이 RMSE: 추정 능력 | 같은 능력·다른 난수 (잡음 바닥) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 타자 | AVG | 129 | 0.288 | 0.281 | 0.286 | -0.006 | 0.031 | 0.029 |
| 타자 | OBP | 129 | 0.357 | 0.351 | 0.356 | -0.006 | 0.032 | 0.030 |
| 타자 | SLG | 129 | 0.441 | 0.424 | 0.437 | -0.017 | 0.056 | 0.053 |
| 타자 | HR% | 129 | 2.70 | 2.51 | 2.73 | -0.19 | 0.95 | 0.95 |
| 타자 | K% | 129 | 18.83 | 19.31 | 18.79 | +0.48 | 2.78 | 2.11 |
| 타자 | BB% | 129 | 10.30 | 10.31 | 10.44 | +0.02 | 2.21 | 2.03 |
| 타자 | SB/600 | 129 | 9.42 | 9.90 | 9.88 | +0.48 | 5.25 | 4.87 |
| 투수 | ERA | 123 | 4.96 | 5.07 | 5.14 | +0.10 | 1.45 | 1.49 |
| 투수 | FIP | 123 | 4.48 | 4.39 | 4.49 | -0.09 | 0.90 | 0.81 |
| 투수 | K9 | 123 | 7.88 | 7.90 | 7.74 | +0.02 | 1.15 | 1.07 |
| 투수 | BB9 | 123 | 3.70 | 3.61 | 3.70 | -0.09 | 0.90 | 1.01 |
| 투수 | HR9 | 123 | 1.13 | 1.09 | 1.11 | -0.04 | 0.51 | 0.48 |
| 투수 | IP | 123 | 107.51 | 103.70 | 99.34 | -3.81 | 25.30 | 26.73 |

Reading: per-player gaps with estimated ratings are at the noise floor for every stat (the estimator adds almost nothing
beyond one season's luck). Hitters come out slightly low on power/contact (SLG -0.017, K% +0.5 vs the original season,
of which about -0.004 SLG is ordinary regression to the mean): the prior pulls one-season samples in. IP differences are
manager usage, not ratings.

### C. Scale check (made-up lines in a KBO-like environment)
| Line | Result |
|---|---|
| SS .340/.417/.619, 35 HR, 30 SB (2 seasons) | con 56 · pow 74 · eye 53 · spd 68 · def 60 |
| LF .277/.350/.406, 11 HR | con 53 · pow 55 · eye 50 · spd 53 |
| 2B backup .231 in 1군 + .300 in 퓨처스 | con 40 · pow 34 · eye 39 · spd 44 |
| SP 190 IP, ERA 2.61, 200 K, 40 BB | stf 69 · ctl 65 · sta 72 |
| SP 150 IP, ERA 4.50, 110 K, 55 BB | stf 51 · ctl 56 · sta 65 |
| Closer 65 IP, 80 K, 20 BB | stf 61 · ctl 52 · sta 43 |


## Data sources (step 3: stopped, per brief)
- koreabaseball.com: robots.txt `User-agent: * Disallow: /` with the note "본 사이트의 데이터를 사전 승인 없이 자동 수집·크롤링·복제하는 행위를 금지합니다".
- statiz (statiz.co.kr / statiz.sporki.com): HTTP 403 to non-browser clients (bot wall).
- mykbostats.com: HTTP 403 to automated fetches.
No real data was collected. The pipeline takes an owner-supplied CSV (approved source, licensed data, or hand entry).
The raw CSV must stay out of the repo/build (keep it under `artifacts/` or outside the repo).

## Phase 2 (not started)
New-game choice "실제 리그 기반 로스터" at 구단 선택; roster JSON replaces generated club rosters after the default world is built,
gated so the default world stays byte-identical (check-same-output PASS, `ONLY="11-09b"`). Ladder allowed (ratings come only from the estimator).

## Verification (12-08)
- Build (`bash build.sh && bash build.sh --engine-out dist/engine.js`), `node tools/check-static.js`: pass.
- `ONLY="12-08 실제"` 1/1 pass; `ONLY="11-09b"` 20/20 pass; `node tools/check-real-roster.cjs`: pass.
- Same output: `BASE_ENGINE=<engine built from this tree without 22g_real_est.js> node tools/check-same-output.cjs` -> PASS (3 seeds, 5 stages).
  The plain baseline run fails at `foundingDraft` for all seeds, the same with or without this change: `tools/data/same-output-baseline.json`
  was last written on deploy-1206d and is stale on deploy-1207b. Not rewritten here.
