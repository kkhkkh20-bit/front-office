# Training, fielding and contract review — 2026-12-02

Branch: `codex/engine-rules`; reviewed revision: `9347221`. Review only: six additional confirmed defects, 34 open across the review batches. No game-source fixes, build changes or deployment.

## Scope and reproduction

Loaded the complete production `dist/engine.js`, created a fixed-seed world (20261202), completed the founding draft and hired a manager. Controlled fixtures use production functions without helper stubs. These are engine tests, not new browser play; the existing authorized UI save remains May 1, 2027.

Uncommitted executable and output: `artifacts/review-training-fielding-repro.cjs` and `.json`. The script asserts the **presence of existing defects**, not corrected behavior. It runs 12 ordinary games to obtain both a passed ball and a pickoff, one complete game with a mid-inning defensive substitution, and four complete games with a hit-and-run policy until the putout mismatch occurs. Manager decisions use `mgNew`/`pol`; outcomes and RNG implementations are not overridden. Calendar placement and contract/training fixtures are synthetic; this is not a 17-game continuous season or a multi-seed run.

## 29 — P2: Passed balls and pickoffs disappear from season fielding totals

Sources: `src/engine/league/02_records.js:75-77`; `src/engine/matches/06_game.js:268,275,405,408`; display: `src/ui/players/39_player_sheet.js:17`.

`FD_K` recognizes `pb` and `pko`, and the match engine records both in the per-game fielding map. However, `fdHist` copies only `o,po,a,e,sb,cs` into the season line. The player fielding table reads season `pb`, so real passed balls appear as zero there.

Reproduction: 12 ordinary production-engine games yielded one passed ball and one pickoff. Passing each game's actual fielding rows through the production season accumulator lost both fields; they were present in the game row and undefined in the season row. This exercises the same accumulator called by `applyGame`, without writing the browser save. Count this as one accumulator defect, not separate bugs for each field.

Suggested regression/fix: include every intended fielding counting statistic in the accumulation contract, avoiding duplicate game/out counters. Check a game containing PB and PK through `applyGame`, then season merge and reload.

## 30 — P2: A boycotting player still gains focused-training ability

Sources: `src/engine/development/76_dev_plan.js:94,112-119`; stated behavior: `src/engine/players/29b_player_drama.js:108-114`.

Boycott notices promise no training effect. `trnWeek` correctly adds zero to the winter intensity sum while `p.boy > G.day`, but then continues through focused training, increments active weeks and increases ratings. `trnActive` does not exclude boycott either.

Reproduction: a healthy 22-year-old batter with contact 40, potential 75 and a 30-day boycott receives a contact-training command. One real `trnWeek` changes contact **40 -> 40.1** and active weeks **0 -> 1**, while the same week's intensity summary is `{s:0,n:1}`. This is a contradiction between the two training effects, not a claim that all other development stops.

Suggested regression/fix: boycott should skip focused-rating gains and active-training weeks while preserving the intended zero-effect accounting for winter development. Cover both user and AI clubs, and training resumption after the boycott ends.

## 31 — P2: Repeating a training request after changing clubs silently ignores it

Sources: `src/engine/development/76_dev_plan.js:50,54-58`; transfer cleanup: `src/engine/market/50_moves.js:4-10`.

The effective plan rejects commands carrying a different club ID, but `trnSet`'s same-command early return checks only focus and author. Transfers clear intensity instructions but leave the direction record. When the GM later manages a club containing that player, requesting the old focus returns an empty string without updating the club ID. The coach's different plan remains active.

Reproduction: club 6 commands contact training; production `tradeTerms`/`mvLog` transfer the player to club 0. The fixture changes the managed club to 0 and requests contact again. Response is empty, stored `tid` remains **6**, and effective training is **eye**, not the requested contact. This tests the stale-record/command boundary; it does not claim that the full GM job-switch UI was exercised.

Suggested regression/fix: compare command ownership (and acquisition/session identity if applicable) before treating a request as unchanged. Ensure first-time commands at a new club reset the observation baseline. Also test leaving and returning to the original club.

## 32 — P2: Hit-and-run line-drive double plays record three putouts for two outs

Sources: `src/engine/matches/06_game.js:332,348`; `src/engine/matches/46b_bip.js:36-42`.

The hit-and-run line-drive branch sets `dp=true` and adds a runner-out move. `fdPA` interprets every `dp` as a ground-ball double play and grants two putouts, then processes the runner-out move again and grants a third. The credited positions/assists also describe the wrong play.

Exact-payload fixture: an SS line drive and runner-out move produces PO for SS, 2B and 1B: **3 PO for 2 actual outs**.

Full-game confirmation: on the fourth game with ordinary hit-and-run decisions, the visiting defense recorded **25 putouts for 24 outs**. The offending fourth-inning line-drive double play is preserved in JSON (`bipType: LD`, fielder LF, runner 1 -> 2 out). No outcomes were forced. The fixture and actual game show the same extra-putout problem.

Suggested regression/fix: distinguish line-drive double-offs from ground force double plays and account for each retired player once, at the correct base. Extend the current PO/outs invariant test to manager decisions; ordinary automated games miss this branch.

## 33 — P2: Sign-and-trade is blocked by compensation it does not owe

Sources: `src/engine/contracts/09c_sign_trade.js:21,52-60`; `src/engine/contracts/stove/05_fa_market.js:197-198`; `src/engine/contracts/stove/06_fa_signing.js:11-15,31`.

Sign-and-trade explicitly replaces FA compensation with the negotiated cash return to the former club. Nevertheless, both its preview and execution reuse `faFundsCheck`, which calculates full normal FA cash compensation and ignores `o.snt`. A buyer able to afford the actual transaction can be rejected.

Reproduction with supported independent-club financing, isolating cash from owner support: A-grade FA, previous salary 600m, actual sign-and-trade return **300m (3억)**, buyer's available cash **1000m (10억)**, no signing bonus. The gate requires **1800m (18억)** for nonexistent normal compensation. `sntUserWhy` reports that shortage and real `sntAsk` returns `ok:false`; the player stays unsigned.

Suggested regression/fix: use one cash-obligation calculation for SNT preview and `faSignRun`, considering SNT cash, real bonuses and already committed funds. Do not merely bypass the preview: the execution gate repeats the error. Existing SNT tests pass because their buyers have sufficient funds for both amounts. External-FA quota behavior was not counted as another defect.

## 34 — P2: Mid-inning replacements receive the departed fielder's innings

Sources: `src/engine/matches/06_game.js:366`; `src/engine/matches/46b_bip.js:43`; `src/engine/matches/06m_mgr_mode.js:44-50`.

Fielding outs are credited once at the end of a half-inning to the current lineup. A manager-mode defensive substitution within that inning changes the lineup before this credit, so the outgoing fielder loses already-played outs and the replacement inherits them. Team totals can still be correct, hiding the error from aggregate invariants.

Full-game reproduction: one legal LF substitution after **one out in the top of the first**. Departed player 577 ends with **0 defensive outs**, despite playing that out. Replacement 348 receives **27 LF outs / 9 innings**, although he entered after the first out and should have 26 / 8.2 innings. The recorded lineup change and resulting fielding row are in JSON.

Suggested regression/fix: credit outs to the defenders present when each out occurs, or flush partial-inning intervals at every defensive change. Cover ordinary substitutions, position swaps, and a half-inning ending on a caught stealing/pickoff; preserve main RNG and avoid double counting at inning end.

## Verification and limitations

- `node tools/check-static.js`: PASS, 10797 declarations.
- `node tools/check-foreign-market-baseline-1124.cjs`: `PASS full newGame state and main RNG match main16c369cd`; 1511372 calls, next 0.6247502127662301, hash `dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11`.
- `ONLY="[카페 11-23 사인 앤 트레이드]" node tools/check-logic.js`: 1/1 PASS.
- `ONLY="[수비 기록 11-22] 경기마다" node tools/check-logic.js`: 1/1 PASS. This covers ordinary-game aggregate invariants, not manager-mode changes.
- Final `node artifacts/review-training-fielding-repro.cjs`: all six existing defects reproduced. Node's localStorage experimental warning only.
- Early fixture attempts failed because the synthetic season entry had not been initialized. Completed the founding draft and called production `setEntry` for both teams; the complete final run succeeds. These setup failures are not game defects.
- No new UI/mobile/reload testing, full rule suite, or multi-seed long-season coverage this batch. No source fix or corrected-behavior regression tests are claimed.
- Artifact housekeeping: the earlier `review-expanded-repro` raw script/output was accidentally reused during this batch. New evidence now has the distinct `review-training-fielding-repro` name. Reconstructed and reran the original two isolated cases from the surviving earlier written report; original screenshots/report remain intact. The recreated legacy artifacts explicitly identify themselves as reconstructed, not the original run.
