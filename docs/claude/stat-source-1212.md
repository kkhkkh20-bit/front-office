# Displayed number sources (12-12)

Owner rule (12-07): every record on screen comes from simulated play; league baselines come from actual season results.

Legend:
- **a**: aggregate of simulated games
- **a′**: drawn plate appearance by plate appearance from ratings (02_records simBat/simPit; no game is played)
- **b**: estimate computed from ratings
- **c**: fixed constant

The player screen has no tabs literally named 기본/세부/세이버. They map to:
- 능력: overview tiles, 세부 능력, 능력 환산
- 기록: percentiles, splits, spray, trend, season table, game log
- 타구 분석
- 분석

## Player screen
| Where | Number | Src | League base | Action |
|---|---|---|---|---|
| 능력 tiles | ERA FIP WAR OPS wRC+ 타율 홈런 이닝 K | a | FIP const, wOBA/scale/rpa, WAR rpw/pos: that season's league (warLeague, lgBat) | ok |
| 능력 kbar | 현재/잠재 등급, 포지션 가치 | b (scout) | - | already labelled 현재/추정/스카우트 |
| 능력 세부 능력 | 평균 타구속도 km/h (evOf) | b | - | label → "평균 타구속도 추정" |
| 능력 trackCard | 타구속도·강한타구·헛스윙·볼스윙·1루도달·송구 / 구속 | b | - | title → "능력 환산 추정값" |
| 능력 현재 평가 근거 | 올해 리그 예상 범위 (projKBO) | b fitted on that season's real 1군 rows | real | ok (says 예상) |
| 기록 percentile, record group | OPS OBP ISO BB% K% / ERA WHIP K% BB% K/9 BB/9 HR/9 | a | pool = same season 1군 qualifiers | ok |
| 기록 percentile | 평균 타구속도, 강한 타구% | was b (trackOf), shown in a "측정값" group | - | **now a**: season qb (tracked BIP, ≥25), percentile over same-season qualifiers; season without tracking shows "타구 추적 기록 없음" |
| 기록 percentile | 헛스윙%, 볼 스윙%, 1루 도달 | b (no batter-side pitch ledger) | - | group renamed 측정값 → **추정값** with explicit "경기 기록이 아닌 능력 기반 추정" |
| 기록 좌우/스프레이/추세/경기 로그/인기 | splits, spray, rolling K%/BB%/OBP, game log | a | trend dashed line = that season league totals (lgRates) | ok |
| 기록 season table | 1군 rows from the start season on, and the season just before it (world-build games) | a | wRC+/WAR as above | ok |
| 기록 season table | two seasons before the start (h.pre=1, 56_past_seasons) | **a′** | - | **추정 tag**; totals that include them get the tag |
| 기록 season table | pre-start 퓨처스 rows (futBat while building the world) | **a′** | - | **추정 tag** (y < startY) |
| 기록 season table | foreign/overseas lines (p.prev/prev2/now, ovsStatRows) | **a′** (12_foreign, 35a/35b) | - | **추정 tag** |
| 기록 season table | amateur career row | a (amGame) / a′ (amHistory, syn rows) | - | 추정 tag when not from amateur league games |
| 기록 postseason / fielding tables | psY, fd/dz | a | - | ok |
| 타구 분석 | OAA, 기회/처리, 송구, 도루 저지, EV/LA, xBA/xSLG/xwOBA | a (46d tracked BIP) | league bucket rates from the same season G.bxLg | ok |
| 분석 (batter) | wOBA AVG SLG OBP OPS ISO K% BB% SB CS, batting runs | a | same season lgBat | ok |
| 분석 (batter) | 주루 런 밸류 | was c (SB×.2 − CS×.4) | - | **now league values from warLeague**: sbValue, csCost, stealMean, same as WAR. League average is 0 |
| 분석 (batter) | 수비 런 밸류 | a (dzSeason) | same-season league conversions | ok |
| 분석 (pitcher) | 헛스윙률, 체이스율, CSW%, 구종별 구속/회전/피안타율 | a (G.pitchY, pitch engine) | percentile over same-season pitchers | ok |

## Other screens
| Screen | Numbers | Src | Action |
|---|---|---|---|
| 리그 기록 (16_league leaders/table) | all batting/pitching columns, wRC+ | a; league base = same season | ok |
| 구단 기록·차트 (89c) | wOBA wRC+ OPS+ BABIP K% EV HH% ERA FIP xFIP LOB DER 수비율 | a; FIP/xFIP constants and league averages from that season's totals | ok |
| Team report / data report (19c, 89) | 득실, 피타고리안, 백분위 상하위 | a (record items only) | the monthly report still lists box-score items only. qb items are excluded, so mail text is unchanged |
| 수상 / 시상 레이스 (45, 45b) | WAR, records | a | ok |
| 선수 카드 (24_cards statCells: prospects, foreign candidates) | ERA/K9/BB9/OPS/wRC+ from p.prev or p.am | a′ for foreign/overseas and non-league amateur rows | **추정 tag** on the card. 타구속도 cell → "추정 타구속도" (b) |
| 창단 드래프트 데이터 (18) | 헛스윙%, CSW%, 회전수, 타구속도, 강한타구%, 볼 스윙%, 1루 도달 | b. The tooltip said "트래킹 측정(지난해)", but pre-start seasons ran with ball physics off, so nothing was tracked | headers "… 추정" plus an estimate tooltip. 기대 홈런 → "기대 홈런 추정" |
| 창단 드래프트 기록 | 3-year K%, BB%, FIP, BABIP, ISO | a′ for the two older seasons, a for the latest | pre-start rows are tagged in the player sheet; the board keeps its 3-year columns |
| 드래프트 / 아마 보기 | 학년별 기록 | a (amateur league games) | ok. syn rows are already excluded there |
| FA / 외국인 시장 | prior-league lines, 스카우트 평가 | a′ / b | lines tagged in the player sheet; the scout panel already says 추정·신뢰도 |

## Not changed
- Engine behaviour is unchanged. No R() calls were touched and nothing new is stored in G.
- simBat/simPit generation is kept. Replacing it with simulated games would change the world and RNG, so those rows are labelled instead.
- There is no batter-side whiff/chase ledger. Adding one would change saves and same-output, so batter 헛스윙%/볼 스윙%/1루 도달 stay as labelled estimates.
- WAR keeps its replacement constants: 2 wins/600 PA for batters, FanGraphs .03 + .09 × starting share per 9 innings for pitchers. These are definition constants, not league baselines.
- With 퓨처스리그 switched off (G.flOn===false), farm rows of a live season are a′. They are not tagged, because a row does not record which path made it.

## Checks (run one at a time)
- build: OK.
- check-static: OK (13,971 declarations).
- ONLY="기록 출처 12-12": 3/3 (new).
- ONLY="[선수 분석]": 6/6. The run-value test was updated from the old fixed .2/.4 to warLeague, with an old→new comment.
- ONLY="12-11": 128/128.
- ONLY="11-09b": 28/28.
- check-same-output:
  - Against the committed baseline, the branch fails at "opening". Main 0b3ae2c9b fails at the same place with identical hashes and call counts, so the baseline is stale against main.
  - Direct engine comparison, `BASE_ENGINE=<main dist/engine.js>`: PASS (3 seeds, 5 stages). New world and RNG are identical to main.
- Screenshots: docs/claude/stat-source-1212-ui/, 1366×768 and 390×844, from a lite world at open+45.
  - rec: record tab percentiles.
  - ana: analysis tab, including baserunning runs.
  - foreign: a foreign candidate's season table with 추정 tags.
  - PC has no page scroll; 390px has no horizontal overflow.
  - The lite world has no pre-start seasons; tagging of those rows is covered by the rule test.
