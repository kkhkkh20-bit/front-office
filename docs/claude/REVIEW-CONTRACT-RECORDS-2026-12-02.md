# Contract, unsigned-FA and two-way record review — 2026-12-02

Branch: `codex/engine-rules`; reviewed revision: `916bd82`. Review only, seven additional reproduced defects (41–47), 47 open findings across the review batches. No source fixes, build changes or deployment.

## Reproduction scope

`node artifacts/review-contract-records-repro.cjs` loads the complete production `dist/engine.js`, uses seed 20261203, completes the founding draft and hires a manager. Final script and JSON remain uncommitted under `artifacts/`. All seven assertions confirm existing defects, not corrected behavior.

Two full `simGame`/`applyGame` executions supply an opening-game batting line and a real DH appearance by a configured two-way pitcher. No outcome or helper functions are replaced. Contract terms, later-season totals, market eligibility and legacy-save state are controlled fixtures; calendar jumps isolate cases and are not continuous play. The AI signing case invokes the production AI-capable signing entry point, not an autonomous AI transfer search. The archive case invokes production archive/deletion directly, not natural retirement. No browser save was changed (still May 1, 2027), and no new browser/mobile or multi-seed season check was performed.

Postseason progress and futures compaction were also inspected. Speculative candidates were excluded: normal year-turn logic keeps the season year while postseason is pending; futures fielding rows are not produced by the current engine. Neither is counted as a finding.

## 41 — P2: The unsigned-FA home discount can become a surcharge

Source: `src/engine/players/44_free_agents.js:37-42` (`faLeftAsk`, `freeAsk`).

`faLeftAsk` caps the ordinary floor against the last market ask, but the home-club branch later uses the uncapped `base` again. If that ordinary floor exceeds the stored FA ask, the original club pays more than an outside club even though the rule promises a 20% home discount.

Production `freeAsk` reproduction with the same player and stored ask 470 (4.7억원): outside club 470, original club 860 (8.6억원). This case starts with an existing unsigned-FA record; it does not depend on market closure. A higher ordinary floor can arise in a saved record or after the player's valuation changes.

Suggested regression/fix: compute the home discount and its allowed floor from a consistent capped basis. Check `ask0 < base`, ordinary/high `ask0`, price decay and non-home compensation separately. Existing unsigned-FA tests use an ask above the ordinary floor and miss this reversal.

## 42 — P2: AI unsigned-FA signing bypasses compensation affordability

Sources: `src/engine/players/44_free_agents.js:48-57,72-80`; `src/engine/finance/19_budget.js:7-10`; `src/engine/players/13_roster.js:95-98`.

`freeWhy` checks compensation funds only when `tid===ME()`. The AI path still calls `signFree`, which sends the full compensation through `payOut`; the cap check covers salary-cap legality and does not replace this cash check. Thus the supposedly shared rules differ by controller.

Reproduction: the same receiving independent club, cash and spendable funds both 0, legal roster/cap, B-grade player owing 2000 (20억원) compensation. With that club selected as the test user, `freeWhy` rejects for insufficient compensation funds. Switching the test controller back, `freeWhy` returns an empty reason and production `signFree(id, AIclub)` succeeds: recipient cash 0→−2000, player joins the club. This is entry-point parity coverage, not evidence that an autonomous AI search chose this particular low-rated fixture player.

Suggested regression/fix: share the actual compensation funding rule between controllers and enforce it at signing, before any ledger or player mutation. Cover no funds, exact funds, parent support and compensation-free home return.

## 43 — P2: A one-game batting average can permanently earn a season-rate bonus

Sources: `src/engine/contracts/61_contract_terms.js:71,175-200`; release counterpart: `src/engine/players/44_free_agents.js:29`.

`optMet` qualifies AVG/OPS/ERA against completed games to date. This is useful for pace estimates, but `optEarned` also uses it for irreversible transfer/release settlement. `tradeTerms` books the entire annual bonus and sets `paidY` before the final season rate is known. Unlike a cumulative milestone, a rate achievement can later become false.

Reproduction: a full opening game produces 4 PA, 3 AB, 2 H for a hitter. A current-season qualifying-average option of 500 (5억원) is immediately considered earned; transferring his contract books all 500 for the old club. Replace the later-season fixture with 500 PA, 450 AB, 100 H across 144 team games: `optEarned` is now false, but the 500 payment and `paidY` remain. The opening record is simulated; contract setup, transfer and the later final record are controlled.

Suggested regression/fix: separate provisional rate qualification from final earned status. Preserve already completed counting/award milestones, but defer rate-dependent obligations through a transfer ledger until the appropriate final record is known. Test AVG, OPS and ERA, plus a counting-option control. Existing transfer tests stub `optEarned` and therefore cannot catch premature rate settlement.

## 44 — P2: Archiving a two-way player loses the secondary batting career

Sources: `src/engine/players/44_free_agents.js:15-17,23-24`; secondary storage: `src/engine/players/47_two_way.js:23-30,103`; recording: `src/engine/matches/06_game.js:400-408`.

The two-way batting view stores rows in `p.tw.hist`, while `archPlayer` serializes only `p.hist` and postseason fields. `dropP` then deletes the live player, including all secondary batting rows. Restoring UI display alone cannot recover the lost data.

Reproduction: configure an eligible existing reliever as a two-way player and let the normal lineup choose him at DH. A complete game records 5 PA, 4 AB, 1 H (a double), 1 BB and 1 RBI in `tw.hist`. Production `archPlayer` retains three primary pitching rows but no `tw` or batting rows; `dropP` removes the live player. The stored archive has no representation of those batting results.

Suggested regression/fix: archive both role histories and expose role-specific archived views. Cover pitching-only primary history, DH-only secondary history, a past role switch, and save/reload. This is separate from issue 38's postseason field collision and issue 47's live aggregate omission.

## 45 — P2: FA market closure raises a reduced asking salary

Source: `src/engine/contracts/stove/06_fa_signing.js:81`; downstream pricing: `src/engine/players/44_free_agents.js:37-42`.

Normal `faClose` initially captures the last ask, then overwrites it with `Math.max(fl.ask0,freeAsk(p))` before attaching `faLeft`. This reintroduces the ordinary free-agent floor that the later pricing function explicitly tries to cap to the last market ask. The player therefore becomes more expensive immediately after failing to get a contract.

Reproduction through the entire production `faClose`: a domestic player's last ask is 470 (4.7억원). His home club is the user with no offer; outside clubs have filled their external-FA limit, so there is no valid fallback deal. Closing the market leaves him unsigned but changes `faLeft.ask0` and an outside club's `freeAsk` to 850 (8.5억원), with no elapsed price-decay interval or new performance.

Suggested regression/fix: preserve the market ask at the transition, then apply documented decay/floor rules consistently. Test the actual `faClose` path with `ask < ordinary free floor`. Fixing only issue 41's home calculation will not fix this transition; fixing only this transition will not fix a home discount on an existing low-ask record.

## 46 — P2: Closed-market save repair erases known compensation rights

Source: `src/engine/contracts/stove/06_fa_signing.js:52-55`; destructive cleanup: `src/engine/players/44_free_agents.js:29-31`.

`faClosedFix` handles players stranded in the pool of an already-closed market. It calls `toFree` without capturing `faFrom`, grade, compensation salary or last ask into `faLeft`. `toFree` deletes the source-club field. The repaired player becomes an ordinary compensation-free player even when all information needed to preserve unsigned-FA status was present.

Reproduction: closed pool with an A-grade player, original club known and previous compensation salary 600 (6억원). `faClosedFix` returns 1, removes him from the pool and makes `isFree` true. `faLeft` and `faFrom` are absent; outside-club compensation is 0 instead of `600 * COMP.A.cash = 1800` (18억원). A second call returns 0, so idempotence passes while semantic information is already lost. This calls the repair directly; it does not load a browser save.

Suggested regression/fix: preserve only proven metadata before cleanup, consistently with normal unsigned-FA closure, with explicit behavior for genuinely missing evidence. Test compensation preservation as well as idempotence and RNG neutrality. Existing #369 verifies only pool removal/free status, not compensation rights.

## 47 — P2: Active two-way batting is omitted from team and league totals

Sources: `src/engine/league/02_records.js:135-150` (`lgBat`, `y1Rows`, `updateLg`); team table: `src/ui/league/04_league_helpers.js:24-30`.

`y1Rows` traverses primary `p.hist` only, while two-way DH batting lives in `p.tw.hist`. Team hitting totals and league batting baselines both consume `y1Rows`; the omission therefore exists while the player is active, independently of archiving. League OPS/wOBA and wRC+ reference inputs omit the secondary offense.

Reproduction from the same full DH game as issue 44, before any archive/deletion: the home team's actual batting boxes total 42 PA. The increase in its batting PA from production `y1Rows` is only 37. The missing 5 PA exactly match the two-way player's recorded DH appearance.

Suggested regression/fix: enumerate distinct primary and secondary stat rows with correct role metadata, without double-counting pitchers. Reconcile per-game PA/H/HR/BB with team and league totals for an ordinary lineup and a two-way DH lineup, then repeat after archiving.

## Verification

- Final full-engine reproduction: all seven defect assertions reproduced; two complete games, no helper stubs.
- `node tools/check-static.js`: PASS, 10797 declarations.
- `node tools/check-foreign-market-baseline-1124.cjs`: PASS full newGame state and main RNG match main16c369cd; hash `dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11`, 1511372 calls, next 0.6247502127662301.
- `ONLY="구단주 11-26 미계약 FA" node tools/check-logic.js`: 1/1 PASS.
- `ONLY="계약 1단계] 옵션은 종류별" node tools/check-logic.js`: 1/1 PASS.
- `ONLY="검수 11-17 #369" node tools/check-logic.js`: 2/2 PASS.
- `ONLY="?? 11-23 ?? ?? ??" node tools/check-logic.js`: 1/1 PASS.
- No full suite, source/build changes or deployment. Node localStorage experimental warning only in reproduction/baseline.
