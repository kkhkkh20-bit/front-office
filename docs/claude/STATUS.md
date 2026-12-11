# Status

Updated 2026-12-12.

## review6-fix-1212-ready

- 5 main-RNG fixes (schools card, draft rdy0 velocity, claim morale, usHs full-roster click, foreign fpt counts). Tests `ONLY="review6 12-12"` (5); updated postreview3 #1/#2, review4 school, 12-11 usHs tests with old->new notes.
- Passed: build, static, review6, postreview3, review4 1212, foreign 12-12, 12-11 (129), 11-09b (28).
- Same-output: fix vs origin/main differs only at newGame by item 3 (+158/+302/+239 calls, seeds 11/22/33); newGame call count equals 009161aa. Items 1,2,4,5: PASS 5 stages vs main+item3 only. Baseline NOT rewritten: origin/main already fails it at "setup" (same calls, different hash).

## review7-fix-1212-ready

- 7 review findings, tests `ONLY="리뷰7"` (6, all fail on unfixed main). Pre-start seasons (y < simY0(): first season in G.history) give no percentile pool, analysis runs or rates and are tagged 추정. archSeason sums qb. Farm quick tally stores h.qe (not in buildWorld); sheet shows 추정 / 추정 포함 (stSrc).
- FA: meeting-won signings queue in faDayRun and apply after the loop on rngHash('faMeetSign'); main R() calls of the day 77 vs 122 by winning club before, 123 = 123 after. Our club's FAs get meeting quotes (review5 FA test updated old->new).
- hs3Edits keeps legacy rows still at the school with a valid task. twArchSrcMigrate (load, RNG-free, idempotent): clubless/pre-simY0 tw rows -> tw.preStats imports, same club-season duplicates -> tw.unk.
- Fixed stale [선수 분석] run-value test (old fixed weights). Passed: build, static, 리뷰7, 선수 분석, 고교 (93), 리뷰5, 11-09b, same-output vs main engine PASS (before merging main e6082bbe). 12-11 after merge: 2 failures also on origin/main (old postreview3 usHs/#1 tests left next to review6 versions). UI screenshots not taken.

## High-school league stage 3

- Ready branch: hsl-stage3-1212-ready, based on main d32833e83.
- Director-mode training assignments and game-derived pitcher fatigue apply to all 102 schools. See hs-league3-1212.md for verification and measured season time.
- Push only the ready branch. Keep the game build artifacts local.

## Expansion nicknames ready

- exp-nick-1212-ready is based on main 1ee9b38ac. Ten new names and marks preserve the stored names and art of existing clubs. Evidence and captures are in [exp-nick-1212.md](exp-nick-1212.md).
- Build, static, badges, 12-11, 11-09b and three-seed initial world/RNG checks passed. Founding tests passed 55/58, with all three failures reproduced on unchanged main.

## Other handoffs from main

- carry-foreign-1212-ready: budget carryover + winter foreign top-up; tables and checks in docs/claude/carry-foreign-1212.md.
- fix-1211-tests-ready: deployed fixture repairs; see HANDOFF.md.
- postreview-fix-1211-ready: four post-deploy fixes and rule tests.
- cx-light-1211-ready: stadium/display assets; HANDOFF.md has measurements.
- drules-1211-ready: merge bab71fda33e6, requested local checks passed.
- ui-fix-1211: items 5, 7, 8, 15, 18; screenshots in ui-fix-1211/. Main also has cast HUD overflow at 844x390 and a continue timeout at smkGo.
- bmap-1210, medical-staff-1209, cx-req-1209, cx-batch2-1208 and save restoration have their prior entries in HANDOFF.md.

## Working constraints

Other checkouts can contain independent work; do not switch/reset/stash/clean them. Never commit index.html, dist/, site/, node_modules, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Follow the owner's explicit ready-branch push instruction; no PR/CI or main deployment in this task. Run heavy checks one at a time. Preserve main R() calls, full start-world identity and RNG-free idempotent old-save behavior.
