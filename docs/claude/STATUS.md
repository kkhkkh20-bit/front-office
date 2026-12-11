# Status

Updated 2026-12-12.

## High-school league stage 5

- Ready branch hsl-stage5-1212-ready starts at stage 4 commit 213ff29a3 and includes main b078df67c.
- School archives, prestige breakdown, consistent recruiting odds, national standings, school of the year and player of the year. Results and screenshots are in [hs-league5-1212.md](hs-league5-1212.md).
- The 30-season sample recorded 32,370 games. Across seeds 11, 22 and 33, annual standings top-ten entries averaged 5.00, 5.56 and 4.44 schools. Four new schools entered the prestige top ten between seasons 1 and 10 in every seed.

## postreview3-1212-ready

- 9 post-deploy review items, tests `ONLY="postreview3"`. Item 3 (stadium) not reproduced: test shows one main R() already. Item 4 rewrote the 12-11 usHs test (full-roster click now blocked).
- Same-output baseline rewritten (newGame stage, claim morale RNG). origin/main already differs from its own baseline at "opening" (not from this branch).

## Review 5 fixes

- Ready branch review5-fix-1212-ready starts at 0b3ae2c9b and includes main 009161aa9.
- FA meeting quotes stay out of ordinary bid and raise state. The regular signing roll and candidate draws run before any supplementary quote is compared on its own stream.
- High-school training stores director edits until deadline rosters are known. The pitching board shows the latest actual outing, including gaps in the director's tenure. Records screens apply roster overrides independently before summing two-way WAR.
- Verification details are in HANDOFF.md.

## High-school league stage 4

- Ready branch: hsl-stage4-1212-ready, based on main 0b3ae2c9b.
- High-school senior careers, college returnees, school prestige and the two candidate views are described in hs-league4-1212.md. Calibration applies a 44-player varsity limit and records general college entrants separately.
- Push only the ready branch. Keep the game build artifacts local.

## High-school league stage 3

- Ready branch: hsl-stage3-1212-ready, based on main d32833e83.
- Director-mode training assignments and game-derived pitcher fatigue apply to all 102 schools. See hs-league3-1212.md for verification and measured season time.
- Push only the ready branch. Keep the game build artifacts local.

## Expansion nicknames ready

- exp-nick-1212-ready is based on main 1ee9b38ac. Ten new names and marks preserve the stored names and art of existing clubs. Evidence and captures are in [exp-nick-1212.md](exp-nick-1212.md).
- Build, static, badges, 12-11, 11-09b and three-seed initial world/RNG checks passed. Founding tests passed 55/58, with all three failures reproduced on unchanged main.

## Player styles ready

- traits2-1211-ready preserved the four deployed effects and added six styles with match counters. Source integration 2b958f044 and verification are in HANDOFF.md. The 720-fixture sample and screenshots are in player-traits2-report-1211.md.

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
