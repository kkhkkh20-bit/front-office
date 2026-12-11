# Status

Updated 2026-12-12.

<<<<<<< HEAD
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
=======
## winter-start-1212-ready (owner 12-12 FM-style start)

- Default 단장 취임 new game (newGame real / worldForPick default year) builds Y1 season, then `worldWinter` runs the normal daily engine with every club as AI (`G.unemp`) through postseason + settlement on `withRng(rngHash('winter1212',...))`; start = day after KS final (game calendar: ~Oct 16-21, stove from Nov 1). `claimTeam` with `G.winS`: keeps manager/foreign players, owner mail `winterOwnerMail`, predecessor fired news `winterArrive` (+ex-GM pool), winter tutorial `TUT_W` (`G.tut.win`), home card phase 'win'.
- fd (창단 드래프트), roster mode, patch mode, non-default year: unchanged January start (fd byte-identical to main).
- Tests `ONLY="winter-start"` (4). 12-11: 128/129, the one fail (견제 강화 도루 지시) also fails on main. 11-09b 28/28. 63 tests touching changed functions: same 9 fails as main. Same-output: branch hashes = main a43e3390 hashes (fd path unchanged); baseline rewritten on the merged tree (main was already off its own baseline at "opening").
- Timing (3 seeds): worldForPick 7.2s -> 10.2s, newGame 6.1s -> 9.2s.
- Screenshots docs/claude/winter-start-1212/ (PC no scroll, 390 no h-overflow).

## postreview3-1212-ready

- 9 post-deploy review items, tests `ONLY="postreview3"`. Same-output baseline rewritten there too.
>>>>>>> origin/winter-start-1212-ready

## Other handoffs from main

- review5-fix-1212, perf-1212, stat-source-1212, calib-offense-1212: deployed; see HANDOFF.md and their docs/claude/*-1212.md.
- hsl-stage3-1212-ready (hs-league3-1212.md), exp-nick-1212-ready (exp-nick-1212.md), traits2-1211-ready (player-traits2-report-1211.md), carry-foreign-1212-ready (carry-foreign-1212.md).
- fix-1211-tests, postreview-fix-1211, cx-light-1211, drules-1211, ui-fix-1211, bmap-1210, medical-staff-1209, cx-req-1209, cx-batch2-1208: see HANDOFF.md.

## Working constraints

Other checkouts can contain independent work; do not switch/reset/stash/clean them. Never commit index.html, dist/, site/, node_modules, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. No PR/CI. Run heavy checks one at a time. Preserve main R() calls and RNG-free idempotent old-save behavior.
