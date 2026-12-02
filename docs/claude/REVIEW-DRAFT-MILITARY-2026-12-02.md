# Draft, military, postseason and scouting review — 2026-12-02

Branch: `codex/engine-rules`; reviewed revision: `347894c`. Review only: six additional reproduced defects, numbered 35–40 (40 open findings across review batches). No game-source fixes or deployment.

## Evidence and limits

`node artifacts/review-draft-military-repro.cjs` loads the complete production `dist/engine.js`, seeds a new world with 20261202, completes the founding draft and hires a manager. Its `.json` contains exact before/after values. These artifacts remain uncommitted. Assertions confirm the presence of current bugs; they are not regression tests for corrected behavior.

Five cases use synthetic player/state/box fixtures with real engine functions and no helper stubs. Case 39 runs 32 complete `simGame` games until the target play occurs; the manager policy requests hit-and-run, without overriding outcomes or RNG implementation. These are repeated games at a fixed date, not a continuous 32-game season. No new browser play, real rainout sequence, multi-seed season, save migration or UI-layout verification was performed. The authorized browser save stays May 1, 2027.

## 35 — P2: Fulfilled second-draft registration still blocks trades during the season

Sources: `src/engine/draft/94_second_draft.js:81-94,112-116`; `src/engine/contracts/stove/03_fa_eligibility.js:6-10`; `src/engine/market/16b_trade_rules.js:13-23`.

`regDaily` updates current-season registration, but `sdLock` reads only `sd2.ok`/`sd2.reg`, whose normal update is at season end. A first-round player reaching the required 50 days remains ineligible during the trade window, despite the restriction text saying it applies only until the obligation is fulfilled. This affects user and AI eligibility.

Reproduction: initialize 49 registered days for a previous-year first-round pick; run `regDaily` once with the player registered. `sdRegN` becomes 50 while `sd2.reg` stays 0, `sdLock` stays true and `tradeEligible` is false. Calling the existing `sdSeason` snapshot, without changing player qualifications, immediately makes eligibility true.

Suggested regression/fix: eligibility should consider the current season and existing completed-season evidence without summing two incomplete seasons. Cover 49→50, 29→30 for round two, and the 30-day injury-list exemption. The existing trade-obligation test manually preloads fulfilled `sd2.reg`, so it misses the daily transition.

## 36 — P2: Canceling enlistment after a trade revives the previous club's negotiation

Sources: `src/engine/players/20_military.js:24,35-40`; `src/engine/market/50_moves.js:2`; `src/engine/contracts/61_contract_terms.js:71-73`; `src/engine/contracts/41_salary_talks.js:78-80`.

Enlistment stores the outstanding annual negotiation in `p.mil.neg`. Trade cleanup finalizes the salary and removes the old club's negotiation entry, but leaves that snapshot. When the new club cancels the still-pending reservation, `milNegBack` treats the snapshot as an unresolved negotiation and can create a holdout.

Reproduction on December 1: current salary 200 (2억원), old club offer 100, player request 200. `enlistNow` stores the old offer and preserves salary 200. Production `tradeTerms` plus the ordinary transfer bookkeeping finalize salary 200 and remove the former negotiation. After selecting the receiving club as the test GM, `enlistCancel` creates `hold={off:100,ask:200}` and `healthy` changes true→false. The player is blocked from participation even though the transferred salary already equals his request. This isolates transfer cleanup/cancellation, not a full UI-negotiated trade.

Suggested regression/fix: distinguish a GM job change from a player contract transfer. Keep the former's intended negotiation restoration, while invalidating or settling stale snapshots on the latter. Cover both holdout and direct salary-restoration branches.

## 37 — P2: Pitcher salary deductions start by elapsed dates instead of completed games

Source: `src/engine/contracts/stove/03_fa_eligibility.js:2-10`; financial consumption: `src/engine/finance/19_budget.js:72` and `src/engine/league/08_season_events.js` (`G.sea.cut`).

The engine's rule comment specifies a seven-game grace period for pitchers, but the executable gate is `G.day >= c.open+8`. Postponements can leave a club below seven completed games on that date. A fixed-date gate also cannot model an accelerated game count.

Reproduction: opening+8, team record 2–1, healthy domestic pitcher outside the first-team roster, salary 1200 (12억원). `regDaily` increases his deduction days to 1 and charges 2 (200만원) despite only three completed games. Other deductions in this fixture were zero, so the club total also increases by 2. This is a constructed postponed-season state, not a claim that a real rainout sequence was played.

Suggested regression/fix: use completed club games at the applicable daily processing boundary, and cover rainouts/rest days, the seventh/eighth game boundary, and a doubleheader. The finding is grounded in the project's documented rule; the historical official rule also describes seven games, not eight elapsed days ([2024 league regulations, Article 73](https://lgcxydabfbch3774324.cdn.ntruss.com/KBO_FILE/ebook/pdf/2024_%EB%A6%AC%EA%B7%B8%EA%B7%9C%EC%95%BD.pdf#page=63)). This review does not propose importing unrelated current real-league regulations.

## 38 — P2: Two-way postseason batting contaminates pitching totals

Sources: `src/engine/league/02_records.js:173-182`; supported two-way roles: `src/engine/players/47_two_way.js:96-100`; regular-season contrast: `src/engine/matches/06_game.js:400-409`; presentation: `src/ui/players/39_player_sheet.js:4-6`.

Regular-season recording uses the two-way batting view and a separate history. `psRec` instead uses one player-ID record for every role, chooses counting keys per game, and preserves the initial `isP` flag. Shared names (`h,so,r,hr,bb`) therefore combine incompatible batting and pitching statistics; pitching appearances also include DH-only games. The personal postseason table chooses the player's primary role and cannot recover the lost separation.

Reproduction with a supported `tw.m='two'` pitcher: feed production `psRec` a six-inning pitching box with 3 hits allowed and 5 strikeouts, then a DH-only box with 2 hits and 1 strikeout. Both `p.psY` and `G.psSer` become `isP:true,g:2,h:5,so:6` plus batting fields. Correct pitching totals remain one appearance, 3 hits allowed and 5 strikeouts; batting must be stored separately. Boxes are controlled fixtures, not two simulated playoff games.

Suggested regression/fix: retain role-separated PS rows for both personal and series records, including DH-first ordering, replay rollback/spoiler masking, save/reload and career role switching. Old merged rows cannot always be split without retained game boxes.

## 39 — P2: Scoring line-drive double play loses a valid RBI

Sources: `src/engine/matches/06_game.js:332,354`; rule: [2026 Official Baseball Rules, 9.04(a)(1), 9.04(b)(1), PDF page 126](https://mktg.mlbstatic.com/mlb/official-information/2026-official-baseball-rules.pdf#page=127).

The hit-and-run line-drive branch can double off the first-base runner while a third-base runner tags and scores before the third out. It correctly records a sacrifice fly. Later, `!dp` suppresses all RBI, although the double-play exclusion in rule 9.04 applies to ground-ball force/reverse-force double plays, not this caught-line-drive play.

Reproduction: the 32nd complete simulated game yielded PBP half 5, batter 148, pitcher 527: `DP`, two outs afterward, one run scored, `sfN=1`, `rbiN=0`, `bipType='LD'`. Runner 557 is doubled off and runner 1283 scores. The batter's full-game box has one RBI from another play; the defective play itself contributes zero instead of one. The raw row and box are preserved in JSON.

This is distinct from issue 32's extra fielding putout: the defect is in the batting RBI accumulator and needs its own expected result. Suggested regression: retain zero RBI for ground-ball DP, credit the scoring LD sacrifice, and preserve no-run results when the double-off is the third out.

## 40 — P2: Direct GM observations count twice in scouting confidence

Sources: `src/engine/draft/64_scout_obs.js:10-15`; `src/engine/draft/63_draft_claim.js:10-15`; `src/engine/market/17_scouting.js:12`.

`obsCount` already includes the GM's direct visits. `dcObs` delegates to it, but `dcEvalObs` adds `gmObsCount` again. `prosSd` uses that doubled number, so evaluations become more precise than the displayed/shared observation count warrants.

Reproduction: three `gmObserve` calls on three different dates, with zero scout visits. Display/shared count is 3, evaluation count is 6. The observation error multiplier is 0.90 instead of 1.05, prematurely reaching the six-visit cap. Production `prosSd` is 3.762515 instead of 4.389601 under otherwise identical inputs (14.3% lower uncertainty).

Suggested regression/fix: use one shared observation total, covering scout-only, GM-only, mixed fractional counts and same-day repeat protection. Recheck that confidence labels and AI/user evaluation inputs remain consistent.

## Verification

- Full-engine reproduction: all six defect assertions reproduced; 32 complete games for case 39.
- `node tools/check-static.js`: PASS, 10797 declarations.
- `node tools/check-foreign-market-baseline-1124.cjs`: PASS full newGame state and main RNG match main16c369cd; hash `dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11`, 1511372 calls, next 0.6247502127662301.
- `ONLY="카페 11-21 2차 드래프트 트레이드" node tools/check-logic.js`: 1/1 PASS; existing test misses live registration completion.
- `ONLY="리뷰 11-02e" node tools/check-logic.js`: 4/4 PASS; existing reservation test does not transfer the player between clubs.
- `ONLY="검수 11-08 스카우팅" node tools/check-logic.js`: 2/2 PASS; existing observation test does not compare direct-GM displayed and evaluation counts.
- No full suite or build: source unchanged. Node emitted only its localStorage experimental warning in the reproduction/baseline runs.
