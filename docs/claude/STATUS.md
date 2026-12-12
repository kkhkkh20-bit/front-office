# Status

Updated 2026-12-12.

## cash-display-1212-ready

- Display only. spendableParts()/spendWhy() (94) beside spendable(); shared spendHelp (38d) on facility/stadium screens; 현금 in the 3-budget top chip; finance 보유 현금 row; construction refusals show the parts. Tooltip says FA/trade cash comes from 영입 예산 (signFunds), not cash. Loans offered only when loanTerms ok (independent clubs).
- Checks: build, static, cash-display 1/1, UI check-cash-display-ui-1212 (1366/390), 11-09b 34/34. 재정 91/93 and 12-11 127/130: all 5 failures also fail on origin/main 187a92b6. check-same-output: stored baseline is stale (main fails it identically); BASE_ENGINE=<main engine> PASS.

## review89-fix-1212-ready

- Codex review 8+9 fixes (21 items, r8-rv6 and r9-combine #1 skipped), tests [review89 12-12] 20. Restored lost helpers fob1212Pl/winGame. Checks: build, static, review89 20/20, 12-12 incidents 4/4, 11-09b 30/30, 12-11 129/129; same-output vs 6e4656285: main RNG calls identical, seeds 22/33 differ at open+40 only by the r8 #4 ejection fix (batter who kept fielding is no longer ejected). Merged main 160c460ce (faWorthAll takes the trait market factor); after merge build/static/review89 pass.

## staff-world-1212-ready

- Based on main c43f32cb9. The shared staff pool adds 1–2 year training, school coaching, performance-based futures recruitment and first-team vacancy promotions. [Measurement and checks](staff-world-1212.md).
- Three seeds × ten seasons ended with 40 waiting coaches, 24–25 trainees and eight school coaches per seed. Seven tracked futures contracts occurred.

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools a4ad8b6b2. Full-engine mode only (chase x1.10, whiff by strikes x[1.25,1,.80]); no new main draw sites, UI, migration or patch note. Report, before/after numbers, check results and known limits: `pitch-calib-1212.md`.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## fgn-guide-1212-ready

- On main 52fd9594 (full groups run on 74c5699b). Foreign calendar bar (11/15 offers → 12/1 open → camp → 1/31 re-sign → 8/15), inbox alerts, early agent offers from Nov 15 (6/week, separate id range, main R() unchanged), inquiry counts next to buttons. Rules table, before/after offer tables, checks: [fgn-guide-1212.md](fgn-guide-1212.md).
- Foreign/12-11 failures all also fail on main 74c5699b (listed in the doc); 11-09b 34/34 on b73cd6d1. same-output PASS vs the main engine with the doc's STRIP.

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html, dist/, site/, node_modules, private samples, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Merge main, never rebase/force. Run heavy checks serially. Prior handoffs remain in HANDOFF.md.
