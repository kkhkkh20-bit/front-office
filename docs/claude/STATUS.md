# Status

Updated 2026-12-12.

## roster-table-1212-ready

- UI/CSS only (no engine/state). New src/css/zz_features/72_roster_table_1212.css; group labels wrapped in .grp-l (36_roster_tab.js, 46_game_plan.js).
- Sticky name column opaque + edge shadow, header cell above body, group labels pinned left, 현재 change badge on chip corner (col ~90-100px -> ~52-58px). 601-699px roster list now scrolls sideways (was overflow-x hidden, moved only by text-drag).
- Captures: node tools/capture-roster-table-1212.cjs <index.html> <dir> <tag> (yrDelta stubbed in the capture only).

## review6-fix-1212-ready

- 5 main-RNG fixes (schools card, draft rdy0 velocity, claim morale, usHs full-roster click, foreign fpt counts). Tests `ONLY="review6 12-12"` (5); updated postreview3 #1/#2, review4 school, 12-11 usHs tests with old->new notes.
- Passed: build, static, review6, postreview3, review4 1212, foreign 12-12, 12-11 (129), 11-09b (28).
- Same-output: fix vs origin/main differs only at newGame by item 3 (+158/+302/+239 calls, seeds 11/22/33); newGame call count equals 009161aa. Items 1,2,4,5: PASS 5 stages vs main+item3 only. Baseline NOT rewritten: origin/main already fails it at "setup" (same calls, different hash).

## postreview3-1212-ready

- 9 post-deploy review items, tests `ONLY="postreview3"`. Item 3 (stadium) not reproduced: test shows one main R() already. Item 4 rewrote the 12-11 usHs test (full-roster click now blocked).
- Same-output baseline rewritten (newGame stage, claim morale RNG). origin/main already differs from its own baseline at "opening" (not from this branch).

## Review 5 fixes

- Ready branch review5-fix-1212-ready starts at 0b3ae2c9b and includes main 009161aa9.
- FA meeting quotes stay out of ordinary bid and raise state. The regular signing roll and candidate draws run before any supplementary quote is compared on its own stream.
- High-school training stores director edits until deadline rosters are known. The pitching board shows the latest actual outing, including gaps in the director's tenure. Records screens apply roster overrides independently before summing two-way WAR.

## High-school league stage 4

- Ready branch: hsl-stage4-1212-ready, based on main 0b3ae2c9b.
- High-school senior careers, college returnees, school prestige and the two candidate views are described in hs-league4-1212.md. Calibration applies a 44-player varsity limit and records general college entrants separately.

## High-school league stage 3

- Ready branch: hsl-stage3-1212-ready, based on main d32833e83.
- Director-mode training assignments and game-derived pitcher fatigue apply to all 102 schools. See hs-league3-1212.md for verification and measured season time.

## Expansion nicknames ready

- exp-nick-1212-ready is based on main 1ee9b38ac. Ten new names and marks preserve the stored names and art of existing clubs. Evidence and captures are in [exp-nick-1212.md](exp-nick-1212.md).
- Build, static, badges, 12-11, 11-09b and three-seed initial world/RNG checks passed. Founding tests passed 55/58, with all three failures reproduced on unchanged main.

## Other handoffs from main

- carry-foreign-1212-ready: budget carryover + winter foreign top-up; tables and checks in docs/claude/carry-foreign-1212.md.
- fix-1211-tests-ready: deployed fixture repairs; see HANDOFF.md.
- postreview-fix-1211-ready: four post-deploy fixes and rule tests.
- cx-light-1211-ready: stadium/display assets; HANDOFF.md has measurements.
- ui-fix-1211: items 5, 7, 8, 15, 18; screenshots in ui-fix-1211/.

## Working constraints

Other checkouts can contain independent work; do not switch/reset/stash/clean them. Never commit index.html, dist/, site/, node_modules, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Follow the owner's explicit ready-branch push instruction; no PR/CI or main deployment in this task. Run heavy checks one at a time. Preserve main R() calls, full start-world identity and RNG-free idempotent old-save behavior.
