# fence-effect-1212: fence construction "예상 효과"

Display only. No main R() call, no state write, no gameplay change. No AI fence logic exists, so the estimator is used by the UI only.

## Model (engine/finance/37_stadium.js)
- `parkRawD(D,side)`: parkRaw on explicit dims (parkRaw now calls it; same arithmetic).
- `fencePF(tid,D)`: our home pm by side and the away average under the league normalisation, for current dims and candidate dims. Pure (no stadOf mutation via fenceIdx).
- `fenceEffCore(X)`: follows 06_game outcome(): HR band = base*pm*hrK, wall-double band = base*max(0,1-pm). Each player's recorded HR (hitters) / HR allowed (pitchers) is split home/away by the park factors he played under (equal PA), then scaled by new/old pm (home) and new/old away average. Wall doubles from the same base. Runs = dHR*rHR + d2B*r2B; wins = (bat runs - pitch runs)/rpw. sd = Poisson on the HR counts.
- `fenceEffData(tid)`: real records. 1군 regular-season lines, current season first, last season added when a player has <150 PA/BF; <30 skipped. Per-season rate via the league PA fraction of the season. Team totals capped at one team-season of PA/BF. Switch hitters split by the league RHP BF share; pitchers' opponent side mix = league HR by batter side vs pitcher hand. Run values from the base season: (wOBA weight - average non-HR BIP weight)/wOBA scale; rpw = rpg*4/1.83 (WAR formula). Fallback 1.4 / .75 / 10. Coverage <30% -> "표본 부족".
- Pull/centre/oppo spray (qb) is NOT used: the engine's HR chance uses the fixed .6/.28/.12 direction mix by batter side only, so a hitter's own spray does not change his park effect. Using it would show effects the sim does not produce.

## UI (ui/matches/26_results.js)
- `fenceLeanTxt`: one line above the rows, from home HR hit vs allowed by batter side.
- `fenceEffTxt`: under the HR index/cost line once a change is picked. Cached per (year, day, games, dims). Classes `.fence-eff` (not p.small, so markHints does not fold it).

## Real numbers (seed 11, played season 2026, park 99/121/99 m, 3 m walls)
LF -5: our HR +4.9, allowed +4.7, +0.02 wins (±0.19). RF -5: +3.5/+4.2, -0.12. All -5: +11.7/+12.4, -0.14. All +5: -10.1/-10.7, wall 2B +10.7/+11.3, +0.05. rHR 1.82, r2B 0.98, 10.2 runs/win. 4 ms per call.
Fence changes mostly cancel (both teams hit in the same park); the gain comes from the side imbalance the hint line names.

## Checks / captures
Tests `[담장효과 12-12]` x2. Captures: `node tools/capture-fence-effect-1212.cjs` -> docs/claude/fence-effect-1212/ (synthetic lines, layout only).
