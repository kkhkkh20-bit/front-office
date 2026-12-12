# Status

Updated 2026-12-12.

## review89-fix-1212-ready

- Codex review 8+9 fixes (21 items, r8-rv6 and r9-combine #1 skipped), tests [review89 12-12] 20. Restored lost helpers fob1212Pl/winGame. Checks: build, static, review89 20/20, 12-12 incidents 4/4, 11-09b 30/30, 12-11 129/129; same-output vs 6e4656285: main RNG calls identical, seeds 22/33 differ at open+40 only by the r8 #4 ejection fix (batter who kept fielding is no longer ejected). Merged main 160c460ce (faWorthAll takes the trait market factor); after merge build/static/review89 pass.

## staff-world-1212-ready

- Based on main c43f32cb9. The shared staff pool adds 1–2 year training, school coaching, performance-based futures recruitment and first-team vacancy promotions. [Measurement and checks](staff-world-1212.md).
- Three seeds × ten seasons ended with 40 waiting coaches, 24–25 trainees and eight school coaches per seed. Seven tracked futures contracts occurred.

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools commit a4ad8b6b2. Report and actual measurements: `pitch-calib-1212.md`, `pitch-calib-1212-before.json`, `pitch-calib-1212-after.json`.
- Full-engine mode only: chase x1.10, whiff by strikes x[1.25,1,.80]. Draw, transition and contact-quality expectation use the same probabilities; original BB/K/HBP solve and pitch/eye/contact gradients retained. Pair cache separates engine modes. Global default0, selective preference path and world-build probabilities remain exact. No new main draw sites, UI, storage migration or patch note.
- Before/after numbers, serial checks, repro and limits: `pitch-calib-1212.md`. Ready branch only, no main push.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## pn-images-1212-ready

- Patch-note items take one picture `{s,img,t,w,h}` (game popup/list + title popup, lazy). New top note 2026-12-12-trait-guide with 4 captures in assets/guide/pn-traits. How-to: `patch-note-images.md`; cafe post: `pn-traits-cafe.md`. Also removed the duplicated roster-origin entry and defined the missing `__siteTitle1212` test helper (12-12 patch rule failed on main).

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html, dist/, site/, node_modules, private samples, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Merge main, never rebase/force. Run heavy checks serially. Prior handoffs remain in HANDOFF.md.
