# Injury stage 2: 의무팀 risk report, 2026-12-11

The plan file (artifacts/injury-plan-1207.md) was not reachable from the cloud session. The owner chose the "의무팀 위험 경고" option: fatigue-based risk shown before injuries, with a rest action, information only.

## Rules
- `src/engine/players/46e_inj_risk.js`: `injRiskOf(p)` multiplies the factors the real game check uses: constitution vs the league first-team median, `injMult/INJ_RATE`, pitcher `staI` and `loadMult`, the 12-11 curve `fatigueGameRisk` vs fatigue 30, `injAgeF`, `injHistMult`. Tiers 낮음/보통/높음/매우 높음 at .85 / 1.5 / 2.2. No RNG, no writes; same formula for every club.
- Weekly report `injRiskWeekly()` (07_daily, weekday 1, regular season, user club, not during buildWorld/flHist): up to 5 first-team players at 높음+, not injured and not already resting; three `medRest` buttons. `injRiskRest(p)` sets the existing `p.fatRest` (7 days, same as the game-plan toggle), on only.
- Medical page: `medRisk` now returns `injRiskOf` (it used the pre-12-11 `1+(fat-60)/50` fatigue term and a squad-median scale); risk table has a 이번 주 휴식 button for first-team players; phones get `injRiskCard()`. `fatigueTip` adds the risk word.
- Injury checks are untouched; frequency is unchanged unless the user rests players.

## Measurement (standard calendar, seeds 11/22/33, first season, tools/check-fatigue-season-1211.cjs harness)
| engine | injuries per club | days lost per club | user club injuries / days (3 seasons) |
| --- | ---: | ---: | ---: |
| main | 6.80 (0-11) | 145.3 | 23 / 512 |
| branch, report ignored | 6.80 (0-11) | 145.3 | 23 / 512 |
| branch, user rests every listed player | 5.30 (2-14) | 134.3 | 14 / 376 |
Reports: 80 in 3 seasons (about every week), 315 listed players. Following them added 335 rested starts (477 -> 812). In the follow run, other clubs also differ because changed lineups shift the main RNG sequence of later games.

## Checks
- Static pass. `ONLY="부상"` 174/175: the one failure, 올스타 12-03 축제 경기, also fails on main (known since fatigue-1211). `ONLY="12-11"` 19/19, `ONLY="11-09b"` 24/24, new `ONLY="부상 2단계"` 2/2.
- Same-output vs main engine (BASE_ENGINE): identical through opening; open+40 differs only by the report mail (same day and main RNG calls; with `injRiskWeekly` disabled: PASS). The checked-in baseline already differs from main at foundingDraft (pre-existing).
- `tools/check-inj-risk-1211-ui.cjs` passes at 1366x768 and 390x844.
