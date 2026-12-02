# Spring and opening actual-play review — 2026-12-02

Branch: `codex/engine-rules`. Reviewed revision: `e9606fc`. Review only: no source changes, fixes or deployment. Four additional findings, twenty-five open across these review batches. This continues the existing Gwangju save, not a multi-seed run.

## Actual play coverage

Continued the authorized local test save through ordinary localhost controls from February 9 to March 28, 2027. No hidden browser state access or mutation.

- Inspected first-team and futures camp rosters, attendance and training. February 9 showed 42 first-team / 21 futures / five unavailable military players. Set the previously unset general camp focus to skill training. An injury later changed the counts to 41 / 21 / six unavailable.
- Camp completed March 5. First-team practice: 1-3 across four matches (3:4, 7:3, 5:6, 6:7). Futures: 0-3-1 across four matches; displayed pitcher innings sum to 36. These practice statistics are separate from regular-season records.
- March 8 foreign market: 35 candidates, zero occupied foreign/Asia slots. Submitted one deliberately discounted proposal to Troy Wagner to compare the panel's acceptance preview with the engine. It was rejected; no acquisition or contract payment occurred. Details below.
- Advanced through the exhibition period and the March 27 opening. March 28 stopped on an extension-demand event. Regular results: March 27 home loss 1:17 to Seoul Hounds, March 28 home win 8:4; 2 played / 142 remaining. Exhibition fixtures were simulated during date progression, but individual exhibition box scores were not reconciled.
- Reloaded and used Continue. March 28, both opening results and the next March 30 away fixture survived. Final captured browser warning/error list was empty.

## 22 — P2: Foreign acceptance preview omits the minimum total package

Sources: `src/ui/contracts/66_foreign_neg.js:20-38`; `src/engine/contracts/71_foreign_neg.js:49-61`.

Live reproduction: Wagner requested USD 1.0779m. Changed guaranteed salary to KRW 1148m (USD 820,000), retained incentives of USD 157,900, total USD 977,900. With +9% club appeal and no competing bid, the panel displayed `사인 가능` and enabled submission. Confirmation returned a rejection requiring a minimum USD 1.01m total. The weekly offer counter changed from 0/3 to 1/3; the panel still displayed `사인 가능`.

The preview checks only `foVal(g,i) * appeal >= target`, and its error path only checks market/slot/budget eligibility. `foOffer` additionally checks `foPackageWhy`, after incrementing the attempt count. This is distinct from earlier issue 1 (recommended guaranteed salary rounded one unit too high): manually entered terms are incorrectly advertised as acceptable.

Suggested fix: share the complete non-mutating acceptance predicate, including the package minimum, between preview and submission. Show the minimum before spending an attempt. Regression: high-appeal offer meeting value threshold but below package minimum must not display an affirmative acceptance preview.

Evidence: `artifacts/review-spring-foreign-preview.txt`, `review-spring-foreign-rejected.txt` (uncommitted).

## 23 — P2: AI replacement can release the incumbent before the new signing fails

Sources: `src/engine/contracts/12_foreign.js:293`; `src/engine/contracts/71_foreign_neg.js:41-50,73-79`; `src/engine/market/35h_kbo_will.js:42`.

`aiForeignSign` validates `foreignCheck` with the proposed replacement, releases the incumbent, and only then calls `signForeignT`. The latter performs an additional minimum-package check. `foRivals` can generate a competing bid below that minimum, so this is reachable through the bid generator rather than only an arbitrary invalid input.

Isolated reproduction with production functions: candidate ask/cap 1540m, stored willingness 20, one non-elite rival, negative deterministic bid variation. `foRivals` produces guaranteed 1274m plus incentives 220m, total 1494m; `foPackageMin` requires 1512m. With slot/budget eligibility satisfied and an eligible incumbent upgrade, `aiForeignSign` calls release and then returns the package rejection. The candidate remains unsigned and the incumbent release has already happened. The real `releaseForeign` also clears lineup membership and calls `dropP`; no rollback follows the error.

Scope: not observed in the live Gwangju save. The fixture extracts real bid/price/signing/coordinator functions, stubs eligibility as valid, and uses a release spy that records the roster mutation. It does not reproduce the entire AI season or measure financial loss.

Suggested fix: validate all final contract conditions before any release, and make replacement atomic. Regression: an insufficient rival package must preserve incumbent membership/lineup and leave the candidate unsigned; valid replacements must still work.

## 24 — P2: Automatic camp booking bypasses independent-club committed costs

Sources: `src/engine/league/97_spring_camp.js:78-99`; `src/engine/finance/19_budget.js:7-9`.

Manual `sprcBook` checks `sprcFree`, which subtracts unpaid fan and non-trade miscellaneous commitments for the user's independent club. Automatic `sprcAutoUser` instead compares each booking with raw `spendable`. Its charges accumulate in the settlement ledger, so they do not reduce the raw cash used by the next comparison.

Isolated reproduction with production site constants, manual/automatic booking, charge, available-cash and ledger functions: independent club cash 700m, existing unpaid miscellaneous commitments 600m, Taiwan first-stage slots full, remaining site's base price 150m. Manual Kagoshima booking rejects because available cash is only 100m. Automatic booking selects the same site and adds 150m, taking commitments to 750m and available camp cash to -50m. The second stage selects the free home site.

Scope: budget availability, capacity and price quote are controlled fixture inputs. This save's live club is not independent; no live insolvency is claimed.

Suggested fix: use the same remaining committed-cash calculation on every automatic booking. Regression: manual and automatic routes agree for an independent club with prior unpaid expenses; check two sequential paid stages too.

## 25 — P3: Extension-demand mail labels last-season statistics as this year's

Sources: `src/engine/media/25_gm_events.js:61,213`; `src/engine/market/17_scouting.js:125-132`.

Live March 28, 2027 mail for Kim Junghyeon says `올해 기록: 2026 ERA 5.08 · 113.1이닝 · WAR 0.6 · 5승`. The same article's player card correctly shows current-season ERA 19.29 / 2.1 innings / WAR -0.3 / zero wins.

`evLine` intentionally falls back to last year's statistics until 30 PA / 10 IP. The agent event unconditionally prefixes that line with `올해 기록`. The fallback itself is not the bug; the incompatible year label is. An extracted production event method plus `curLine`/`yrTag`/`evLine` reproduces `올해 기록: 2026 ...` with 2027 current statistics present below the sample threshold.

Suggested fix: label the selected year accurately or use neutral wording such as recent-season record. Regression: early-season fallback must not be introduced as current-year statistics.

Evidence: `artifacts/review-spring-extension-mail.txt`.

## Checks and limits

- `node artifacts/review-spring-repro.cjs`: reproduced issues 23–25 using extracted production functions and stated stubs. These assert existing defects; they are not passing fix/regression tests. Issue 22 was reproduced by an actual UI submission. Script/results remain uncommitted under artifacts.
- Fresh `node tools/check-static.js`: `정적 점검: 문제 없음`, 10797 declarations.
- Fresh `node tools/check-foreign-market-baseline-1124.cjs`: `PASS full newGame state and main RNG match main16c369cd`, 1511372 calls. Node localStorage experimental warning only.
- No source/build changes, no full rule suite, no new mobile layout check, no three-seed run. AI replacement and independent-club booking remain isolated reproductions rather than full live-save scenarios. No fix or deployment was performed.
- Other evidence: `review-spring-futures-pitching.txt`, `review-spring-opening-before-reload.txt`, `review-spring-opening-reloaded.txt` under uncommitted artifacts.
