# Continuous lifecycle review — 2026-12-02

Branch codex/engine-rules, starting revision 18bf83e. Review completed for the scope below; no source fixes or deployment. Confirmed additions below are separate from the prior 51 findings.

## 52 — P2: Military proof repair discards completed service dates used by payroll

Sources: src/engine/players/20_military.js:182-184; src/engine/league/01_rules.js:253.

Controlled legacy-save case: a domestic player has completed service dates and a matching military-category discharge story, but lacks the done marker. On August 1, milProofFix replaces the entire object with {done:true}, discarding both dates. payFrac for the current year changes from 0.4571428571428572 to 1. Normal milDaily preserves pf/pu specifically for payroll. This repair should preserve a proven completed interval too. A repeated repair returns false, so idempotence alone cannot detect the payroll change.

Reproduced with the full production engine, seed 20261203. This is a legacy-state fixture, not a naturally occurring discharge observed in browser play. Add a regression checking payroll before/after repair as well as idempotence and RNG neutrality.

## 53 — P1: Two-way DH appearance consumes pitching rehabilitation and corrupts secondary ratings

Sources: src/engine/players/47_two_way.js:26-30 (shared injFx), src/engine/matches/06_game.js:401,414 (batting view passed to recovery), src/engine/players/45_injuries.js:106-112 (recovery writes keys without checking the role).

A two-way pitcher retains a pitching injury-recovery ledger while playing DH. twView shares injFx with the primary pitcher but exposes the batting ratings. injRecover then credits the DH plate appearances against pitching rehabilitation and writes stf into a batting object that has no stf: undefined + recovery produces NaN. The real pitching rating never receives the credited recovery.

Full simGame/applyGame reproduction with a controlled active rehabilitation ledger: DH gets 6 PA; primary stf stays 61.9; rehabilitation ap.stf becomes 1.8; secondary stf is NaN. This can permanently consume recovery and serializes the invalid value as null. No helpers or game results were replaced. Fix requires routing rehabilitation to the correct role and preserving its unit of exposure, not merely hiding the invalid field. Test both pitching and batting injuries, DH/pitching appearances, role changes and save/reload.

Stronger second fixture uses production injStart/elbowInf, injApply and fourteen daily injRecoveryTick calls before the full game. DH gets 4 PA, primary stf remains 61, recovery ledger credits 0.1, and secondary stf again becomes NaN. Raw evidence: artifacts/review-continuous-natural-rehab-repro.cjs/.json. Injury selection and dates are controlled; no random injury occurrence is claimed.

## Expanded coverage of issue 30 (not another count)

src/engine/players/78_positions.js:23-30 also omits boycott from the position-conversion training exclusion. A player with active boycott, healthy=false, LF main position and CF conversion gains CF experience 10 -> 10.7 in production posWeek. This extends the already reported training-during-boycott issue; do not count it twice.

## Work log and verification

- Raw fixtures: artifacts/review-continuous-lifecycle-repro.cjs/.json, intentionally uncommitted. Both assertions reproduce existing bugs, not fixed-behavior passes.
- PowerShell native-pipe encoding was ASCII. Corrected the fixture transport to UTF-8; an initial military fixture failed because its Korean discharge evidence became question marks. Environment failure excluded from bug count. Also corrected the previous report's displayed rule-filter name.
- Browser playback: existing check-season-playthrough adapted in artifacts to serve committed index.html, with fresh isolated contexts. The documented Chromium binary was absent; installed Chrome exists. Sandboxed localhost access was denied before any game loaded; rerun outside sandbox authorized automatically. Three fresh device/seed cases, up to 180 interaction turns each, all passed. No original browser save changed.
- Waiver cap/contract inheritance and hospital transfer paths inspected; candidate omissions handled by downstream helpers were excluded.
- Static PASS (10797 declarations); world/RNG baseline PASS main16c369cd, 1511372 calls. ONLY="카페 11-27 병역 특례 복구" 1/1 PASS; ONLY="이도류 선발 투수는" 1/1 PASS. Existing tests do not cover payroll preservation or cross-role rehabilitation.
- Previous role-transition reproduction rerun after correcting pipe encoding; all four findings reproduced with canonical Korean league identifiers.
- Phone seed 7 completed 144 regular games (57-83-4, eighth), winter processing through January 6, 2027, and save/reload. 94 advances, four mail reads, 64 result batches, five confirmations. This harness stops when the next year is reached, so it does not certify FA market closure. Tablet seed 21 also completed 144 games (55-88-1, tenth) through January 3, 2027; PC seed 3 completed 144 games (62-77-5, seventh) through January 6, 2027. Both passed save/reload.

## Completed browser and persistence coverage

- All three season cases exited successfully: 323 date advances, 42 mail reads, 214 result batches and 110 confirmation actions. Each user club completed 144 regular games (432 across three separate worlds). This is not 432 total league games. Reports visited roster/card navigation, training, finances, standings, investment and manager dialogue; layout assertions passed, and no page errors were captured. Inspected PC and phone screenshots.
- Save/reload asserts the game date is retained, not bitwise identity of the complete world. Fresh isolated contexts only; original user save remains untouched. Founding draft, selected administration and navigation use production helpers; Continue and mail/result controls use real UI actions. These are automated playthroughs, not entirely manual play.
- node tools/check-save-orphan-1121.cjs: 29/29 PASS in installed Chrome, including orphan slot deletion/overwrite, recovery from surviving committed bodies, seven large saves, quota failure preserving the prior body, and 1366/390px layout. Fault injection applies only to the isolated fixture storage.
- node tools/check-save-validate-695.cjs: 6/6 PASS, including 16 real-engine calendar/save variants.
- node tools/check-postseason-main-1121.cjs: 55/55 PASS using PS_MAIN_SINGLE=1 and committed index.html. PC/mobile postseason focus, undisclosed result protection, bracket navigation, legacy JSON state and RNG neutrality passed. This is controlled postseason UI state, not another naturally played postseason. Packaged-site image paths and 3D playback are outside this run.
- Raw browser evidence: artifacts/review-continuous-play/ and artifacts/review-continuous-postseason/, intentionally uncommitted. No source/build edits, fixed-behavior regression tests, deployment or full rule-suite run.
