# Codex batch 2 · 2026-12-08

Branch `cx-batch2-1208`, base `b1fef04e9`. Local only. Patch notes and production were untouched.

The shared verification fixes are in `3ce7e7944`. The final code head is `bc5f6b4d4`.

## 1. Long calendar advance

Commit `74d17fbcd`.

| Stop condition found | Long-run behavior with essential decisions enabled |
| --- | --- |
| Calendar target, generic 200-day limit, progression without a date change, short weekly batches and unemployed-mode limits | Requested date or the day before the current season's FA market opens. FA mode has a 400-day target guard. Legacy short modes retain their limits. |
| Three games, end of a regular-season series, postseason game result | Continues through the result |
| First postseason game preview or automatic postseason broadcast | Continues through the game |
| Manually planned watch, simulation, or stadium visit | Still stops at the explicit reservation |
| Stopped or parked broadcast, live game, user cancellation | Still stops |
| Ordinary mail, injuries, news, calendar notices, and series or championship result alerts | Filed in the inbox while the run continues |
| New essential decision, or an essential decision's deadline reminder | Still stops |
| User roster, pitching and lineup eligibility, director, draft, expired trade or compensation, FA authorization, employment, or demo blockers | Still stops through the existing guard |

Before, the event path could stop after a series of up to three games or after one playoff game. The new controller fixture advances from opening through seven championship games to the FA target while exposing a result and ordinary alert every day. The opening-game fixture also passed against the real daily engine.

## 2. Rookie draft

Commit `e87ab4531`. Existing batch options use a scouting threshold, shortlist, or pass strategy. The new option runs the existing automatic pick selection for the user's club from the current round to the last. Stopping clears the selected automation mode. The results card and inbox report the completed draft.

The previous workflow required a manual selection or an automatic selection on each turn. The full-order regression compares every drafted player ID with `advanceDraft(false)`. It passed with zero differing picks.

## 3. Randomized starting clubs

Commit `a1f8c4ce4`. Manager takeover previously used the fixed starting strength order. The opt-in control assigns whole existing rosters, prior standings rows and market sizes to clubs through one seeded RNG stream. The cards use the same permutation as the start action. They show the new order, market values and relevant cash. The setting starts off for each new game.

The fixture checks the same player ID set and market distribution, a changed prior standings order, zero main RNG calls during the shuffle, exact repeatability with the same seed, and a JSON save round trip. It passed.

## 4. Posting frequency

Commit `a53826f8b`. Automatic new requests previously started at overall 56 for players with seven service years, up to age 32. They now require overall 62 and age 25–32 while retaining seven service years. Club-initiated applications, previous promises and the existing second attempt use their original rules. A player leaving as a true overseas FA now needs overall 61 instead of 57 and receives a 0.60 probability multiplier. The same rules apply to all clubs, and user clubs can still reject a posting request.

An initial paired winter sample used 12 seed-seasons from seeds 5, 7 and 23. Applications fell from 13 to 7. Completed postings fell from 8 to 4, and other domestic overseas moves fell from 2 to 0. The largest loss by any club in a sampled winter was one both before and after. These figures describe isolated winter markets with aged starting rosters.

The continuous comparison covered 12 compressed seasons per version across seeds 5, 7 and 23. Each season used 50 regulation games sampled across the calendar, assigned regulars a full year's registration and ran the real draft, offseason, FA close and year turn. The league had 7 → 4 applications, 6 → 4 completed postings and 4 → 0 other domestic overseas departures. Posting averaged 0.50 → 0.33 per simulated season, below the 1–3 reference in each version. The largest combined loss for one club in one season dropped from two to one. The before and after club-by-season records are in `artifacts/career-1208-before.json` and `artifacts/career-1208-after.json`.

| Club ID | Completed postings before → after | Other departures before → after |
| --- | ---: | ---: |
| 0 | 0 → 0 | 0 → 0 |
| 1 | 0 → 0 | 0 → 0 |
| 2 | 1 → 0 | 0 → 0 |
| 3 | 0 → 0 | 0 → 0 |
| 4 | 1 → 1 | 0 → 0 |
| 5 | 0 → 0 | 1 → 0 |
| 6 | 1 → 1 | 0 → 0 |
| 7 | 1 → 1 | 0 → 0 |
| 8 | 0 → 0 | 0 → 0 |
| 9 | 2 → 1 | 3 → 0 |

The focused service, age, quality and refusal regression passed. The game text and test distinguish eligibility to receive a request from a player's personal interest. [MLB history of posted Korean players](https://www.mlb.com/news/korean-born-players-top-moments-in-mlb)

## 5. Championship upsets

Initial commit `6c0c087f2`, final adjustment `bc5f6b4d4`. The prior postseason selector treated a long relief outing like a short appearance when considering an upcoming start. A starter who threw 25 or 40 pitches in relief requires two or three full days off, respectively, under the new rule. The final rule retains the previous starting rotation intervals and existing pitch-load decay. The same rule applies to every club.

The focused rate test plays 12 championship series with a tolerant lower bound and checks that a 45-pitch relief outing blocks a start after only one day off. In 45 brackets seeded by projected strength, the base round results were 33–29–22–28 higher-seed wins from the wild card through the championship. Trials with longer mandatory rest and stronger carryover yielded 27, 24 and 22 top-seed titles.

The standings-based comparison played all 720 scheduled regular-season games for each of seeds 5, 7 and 23. Both engine versions replayed the exact same three seed orders, team rosters and end-of-season pitching histories 12 times apiece with paired replay seeds and daily injury recovery.

| Round | Base higher-seed wins | Final higher-seed wins |
| --- | ---: | ---: |
| Wild card | 28/36 (77.8%) | 28/36 (77.8%) |
| Semi-playoff | 19/36 (52.8%) | 20/36 (55.6%) |
| Playoff | 19/36 (52.8%) | 19/36 (52.8%) |
| Championship | 22/36 (61.1%) | 23/36 (63.9%) |

Blanket stricter rest yielded 14/36 first-place championships. A short-rest pitch cap combined with the relief rule yielded 22/36. The relief-only variant retained for production yielded 23/36, one more than the base and below the supplied 70–80% reference. The small number of independent regular-season standings limits the precision of the estimate. [KBO historical postseason report](https://koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=559178)

The game already schedules the first-place club at home in games 1, 2, 6 and 7. The requested historical reference includes years when the first-place club also hosted game 5. The newer 2–3–2 schedule was retained in the simulation. [2020 home schedule](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=7651), [2026 postseason rules](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=12183)

## Shared verification

- Static check passed on the final code with 12,720 top-level declarations.
- The new rule filters passed. `12-08 자동 진행` 2/2, `12-08 드래프트 자동 지명` 1/1, `12-08 순위 무작위` 1/1, `12-08 포스팅 빈도` 1/1 and `12-08 포스트시즌 업셋` 1/1. The postseason result was rechecked after the final relief adjustment.
- `해외 활성화 2-1` passed 2/2. The posting-retry case also passed within the broader `해외 활성화 5` filter.
- `대졸 의무 지명`, `[진행 멈춤]` and `worldForPick` each passed 1/1.
- `PS원자` passed 5/8 on both engines. The #949 box and walk-off recovery cases and the normal final-game box/call-count case produced identical failures on `b1fef04e9` and the final engine. The cases retain their existing expectations.
- Chromium at 1366×768 and 390×844 passed the club shuffle and start, long-run controls, two automatically simulated championship games, draft cancellation and completion summary. The tested game screens fit the viewports.
- The full starting save matched the base with 1,511,372 main RNG draws and the same next value.
- `node tools/check-same-output.cjs` passed all five checkpoints for seeds 11, 22 and 33 through opening plus 40 days. The reference engine was extracted from `b1fef04e9`, the task base, because the repository's default comparison file comes from an earlier release.
- `ONLY="11-09b" node tools/check-logic.js` passed 20/20 on the final engine.
- Standalone artifacts were regenerated from the committed core and match3d bundles with current source. The normal esbuild command failed while reading a sandboxed ancestor directory.
- The default linked-worktree Git index could not be locked. Commits were written using a workspace index and the target ref in the common Git directory.
