# Status

Updated 2026-12-12.

## trade-cadence-1212-ready

- Owner chose cache-only: the AI-AI trade search already runs weekly with 10-30% odds per club, so a 2-weekday cadence would add work and move main R(). Three result-identical changes (seller-verdict-only cash search, per-search club invariants in evalTrade0, fdStrengthen under one slotsHold). 3 seeds x s1/s10/s20 x 2 windows: 7-12% faster, 18/18 end states identical; s20/s1 ratio unchanged (~1.47x). Pre-existing failures on main: 3 in 트레이드, 2 in 12-11; stored same-output baseline is stale on main too. [report](trade-cadence-1212.md).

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
- Before/after: three real 720-game seasons per version, all raw/role/type/standings audits pass, zero fallback or errors. Pooled whiff 20.53->23.73%, chase25.76->28.50%, swing46.03->47.01%, AVG .2684->.2712, OPS .7497->.7593, K20.06->19.95%, BB9.06->9.16%, P/IP17.544->17.961 (+2.38%). All three seeds meet whiff/chase targets. Individual seed11 OPS+.0152 slightly exceeds the declared .015 stability band; pooled stability passes. Zone48.83 is .17pp below the approximate reference; report discloses both limits.
- Serial checks: both builds; static14,252; pitch54/55 then failed old fixture1/1; own4/4 included; 12-11 129/129; migration 29/29; fresh-world and RAW direct same-output PASS against rebuilt main (3seeds5stages through open+40, no fields excluded or baseline rewrite). Identical per-PA main calls/state checked for old/new formula. Full ON-season RNG totals may differ with the game path; JSON records them.
- Old infield-in test produced4 opportunities with120games on unchanged main too. Increased ONLY that fixture to360 fixed seeds, retaining all sample/effect/IBB assertions; no defense source changes. Passed checks were not restarted.
- Repro: measure-pitch-calib-1212.cjs [public.json] [optional-private-pair-dir] --resume; ENGINE selects pristine baseline. Private probability samples stay outside git. Existing pitch metrics tool omitted the preference argument; the new collector preserves all arguments. No forced dates or fabricated records.
- Delivery: named ready branch only. No main push, PR or Actions.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html, dist/, site/, node_modules, private samples, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Merge main, never rebase/force. Run heavy checks serially. Prior handoffs remain in HANDOFF.md.
