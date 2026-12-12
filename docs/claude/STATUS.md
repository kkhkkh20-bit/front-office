# Status

Updated 2026-12-12.

## pn-images-1212-ready

- Patch-note pictures ({img,t,w,h} items, WebP <=720px/80KB in assets/pn/, lazy, site files only) in the game popup, the board and the title popup. New top note `2026-12-12-trait-style` with 4 captures. How-to: [patch-note-images.md](patch-note-images.md); cafe text: `pn-traits-cafe.md`.

## review89-fix-1212-ready

- Codex review 8+9 fixes (21 items, r8-rv6 and r9-combine #1 skipped), tests [review89 12-12] 20. Restored lost helpers fob1212Pl/winGame. Checks: build, static, review89 20/20, 12-12 incidents 4/4, 11-09b 30/30, 12-11 129/129; same-output vs 6e4656285: main RNG calls identical, seeds 22/33 differ at open+40 only by the r8 #4 ejection fix (batter who kept fielding is no longer ejected). Merged main 160c460ce (faWorthAll takes the trait market factor); after merge build/static/review89 pass.

## staff-world-1212-ready

- Based on main c43f32cb9. The shared staff pool adds 1–2 year training, school coaching, performance-based futures recruitment and first-team vacancy promotions. [Measurement and checks](staff-world-1212.md).
- Three seeds × ten seasons ended with 40 waiting coaches, 24–25 trainees and eight school coaches per seed. Seven tracked futures contracts occurred.

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; commit a4ad8b6b2. Full report, measurements and checks: `pitch-calib-1212.md`.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html, dist/, site/, node_modules, private samples, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Merge main, never rebase/force. Run heavy checks serially. Prior handoffs remain in HANDOFF.md.
