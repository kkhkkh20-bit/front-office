# Status

Updated 2026-12-12.

## rookie-stars-1212-ready

- Base main 8e2cd21c merged. Report `rookie-stars-1212.md`; screenshots `rookie-stars-1212-ui/`; tools `measure-rookie-stars-1212.cjs`, `capture-rookie-stars-1212.cjs`.
- eliteTail (10_draft.js) runs only in year-turn classes (DR_ELITE in 08_year_turn.js); 0-3/yr (mean 1.41), ELITE_G .15 generational 72-78, else 66-69.5; replaces starTail in those years; all HS/college/hs4 routes; withRng only; first draft/new world unchanged; no migration.
- Board: class pot rank + confidence (dClassPotRank, own scouting only), star range (potStarRange). AI already uses own noisy estimates.
- 5 seeds x 20 seasons after first draft: 70+ 0.03->0.22/yr, 66+ 0.20->1.31/yr, 66+ zero seasons 77->14/95; league/1군 means within 0.25, top-10 domestic +2.2 by 2041-45.
- Pre-existing fails (same on main): 7 in 드래프트, 1 in 고교 (review4 shadow RNG). same-output PASS vs main.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools commit a4ad8b6b2. Report and actual measurements: `pitch-calib-1212.md`, `pitch-calib-1212-before.json`, `pitch-calib-1212-after.json`.
- Full-engine mode only: chase x1.10, whiff by strikes x[1.25,1,.80]. Draw, transition and contact-quality expectation use the same probabilities; original BB/K/HBP solve and pitch/eye/contact gradients retained. Pair cache separates engine modes. Global default0, selective preference path and world-build probabilities remain exact. No new main draw sites, UI, storage migration or patch note.
- Before/after: three real 720-game seasons per version, all raw/role/type/standings audits pass, zero fallback or errors. Pooled whiff 20.53->23.73%, chase25.76->28.50%, swing46.03->47.01%, AVG .2684->.2712, OPS .7497->.7593, K20.06->19.95%, BB9.06->9.16%, P/IP17.544->17.961 (+2.38%). All three seeds meet whiff/chase targets. Individual seed11 OPS+.0152 slightly exceeds the declared .015 stability band; pooled stability passes. Zone48.83 is .17pp below the approximate reference; report discloses both limits.
- Serial checks: both builds; static14,252; pitch54/55 then failed old fixture1/1; own4/4 included; 12-11 129/129; migration 29/29; fresh-world and RAW direct same-output PASS against rebuilt main (3seeds5stages through open+40, no fields excluded or baseline rewrite). Identical per-PA main calls/state checked for old/new formula. Full ON-season RNG totals may differ with the game path; JSON records them.
- Old infield-in test produced4 opportunities with120games on unchanged main too. Increased ONLY that fixture to360 fixed seeds, retaining all sample/effect/IBB assertions; no defense source changes. Passed checks were not restarted.
- Repro: measure-pitch-calib-1212.cjs [public.json] [optional-private-pair-dir] --resume; ENGINE selects pristine baseline. Private probability samples stay outside git. Existing pitch metrics tool omitted the preference argument; the new collector preserves all arguments. No forced dates or fabricated records.
- Delivery: named ready branch only. No main push, PR or Actions.

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html, dist/, site/, node_modules, private samples, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Merge main, never rebase/force. Run heavy checks serially. Prior handoffs remain in HANDOFF.md.
