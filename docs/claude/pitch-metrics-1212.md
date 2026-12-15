# Pitch metrics 12-12

**Historical measurements.** The [December 14 audit](pitch-audit-1214.md) covers the new defaults, plate appearance coverage and changes to the percentile pools. Every ordinary plate appearance now uses the pitch engine through Futures. The season pitch ledgers still cover first-team regular games only.

## What is recorded
In every 1군 regular-season plate appearance resolved by the pitch engine, each pitch is counted once on both sides. Only per-game totals are committed in applyGame (46f). The pitch list is not saved.
- Pitcher (`G.pitchY[y][id]`): the original keys, plus `zone`, `zswings`, `zwhiffs`, `fouls`, `inplay`.
- Pitcher, per pitch type: the original keys, plus `swings`, `whiffs`, `outside`, `chases`, `zone`.
- Batter (`G.batPY[y][id]`, new): the same counts as the pitcher row, without types.

Pitch classes:
- In zone: x and y both in 0..1.
- Swing: 헛스윙, 헛스윙 삼진, 파울, 타격.
- Contact: 파울 or 타격.
- In play: 타격.

New keys come after the original ones. Old saves add from 0. Every ratio divides counts of the same key generation, so a season begun on an old save never divides new counts by old ones.

## Screens (Savant card, 기록 tab percentiles)
- **Batter.** 헛스윙% (50 swings), 볼 스윙% (100 out-of-zone pitches) and 존 안 컨택% (50 zone swings) come from real pitches.
  - The rating estimate row of the same item is then hidden.
  - Below the minimum the estimate stays, as before. 존 안 컨택% has no estimate, so it shows "표본 부족".
  - Percentiles are taken among batters with a real value in the same season (at least 15).
- **Pitcher.** A "구종별 투구" table: usage (200 pitches total), average velocity (50 of that type), whiff% (40 swings), chase induced (60 out-of-zone), zone% (100).
  - Each value carries its percentile among pitchers who threw that type (at least 15).
  - Below a minimum the cell shows "표본 부족". With no pitch-engine PA the table says there is no record.
- The monthly data report still lists box-score items only, so its text is unchanged.

Default setting: the global pitch engine is off. Only batters with a plate preference use it (existing behaviour), so other batters and most pitchers stay on "표본 부족" or the estimate until the engine is on.

## League level (tools/measure-pitch-metrics-1212.cjs, engine on, 1 regular season per seed, sums of the new ledgers)
| | seed 11 | seed 22 | seed 33 | 3 seeds | reference |
|---|---|---|---|---|---|
| pitches (pitcher = batter ledger) | 221,250 | 223,784 | 224,174 | 669,208 | |
| Zone% | 50.6 | 50.3 | 50.0 | 50.3 | ~49-50 |
| Swing% | 45.7 | 45.5 | 45.4 | 45.5 | 47.1 (league, Howell 2021) |
| Whiff% per swing | 21.0 | 20.8 | 21.0 | 21.0 | ~23-25 |
| Chase% (O-Swing) | 25.3 | 25.6 | 25.7 | 25.5 | ~28-31 |
| Z-Swing% | 65.6 | 65.2 | 65.1 | 65.3 | ~65-67 |
| Z-Contact% | 86.3 | 86.5 | 86.3 | 86.4 | ~85 |
| Foul% of contact | 51.4 | 51.5 | 51.5 | 51.5 | ~50 |
| batters with ≥50 swings | 160 | 158 | 166 | | |

- References are the PITCH-ENGINE.md 5b list. Only Swing% is a league-specific figure; the others are public pitch-tracking references.
- The ledger matches the calib harness's pbp count exactly: zone 50.3, whiff 21.0.
- Zone%, Z-Swing% and Z-Contact% are on target.
- Whiff% and chase% are 2-5 points below the references. The engine was not retuned here, since this change only counts.

## Checks (one at a time)
- build + check-static: OK (14,079 declarations).
- New rule tests ONLY="투구 지표 12-12": 4/4.
- ONLY="세이번트 투구": 3/3. ONLY="기록 출처 12-12": 3/3.
- ONLY="선수 분석": 7/7.
  - On main this group has 1 failure: the 12-12 stat-source test update was lost in the 3ca4ca25b deploy merge (the code kept the new formula, the test the old .2).
  - Restored here with a comment.
- ONLY="12-11": 129/131. The 2 failures fail identically on main:
  - "post-review 12-11 미국직행 설득"
  - "postreview3 12-12 #1"
- ONLY="11-09b": 28/28.
- check-same-output against the main engine (BASE_ENGINE):
  - Raw: differs from "opening" on, with identical main RNG call counts in every stage. Only saved fields differ.
  - With only the added fields removed: PASS, 3 seeds, 5 stages (`STRIP=tools/same-output-strip-pitch-1212.cjs`, new generic option of check-same-output).
  - New world and stages before opening are identical.
- Save size at open+45 (lite world): about 7.47 MB in total. G.batPY holds one row of 11 numbers per batter per season.

Screenshots: docs/claude/pitch-metrics-1212-ui/ (pitcher and batter, 1366×768 and 390×844; `tools/capture-pitch-metrics-1212.cjs`).
