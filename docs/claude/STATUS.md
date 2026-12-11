# Status

Updated 2026-12-12.

## winter-start-1212-ready (owner 12-12 FM-style start)

- Default 단장 취임 new game (newGame real / worldForPick default year) builds Y1 season, then `worldWinter` runs the normal daily engine with every club as AI (`G.unemp`) through postseason + settlement on `withRng(rngHash('winter1212',...))`; start = day after KS final (game calendar: ~Oct 16-21, stove from Nov 1). `claimTeam` with `G.winS`: keeps manager/foreign players, owner mail `winterOwnerMail`, predecessor fired news `winterArrive` (+ex-GM pool), winter tutorial `TUT_W` (`G.tut.win`), home card phase 'win'.
- fd (창단 드래프트), roster mode, patch mode, non-default year: unchanged January start (fd byte-identical to main).
- Tests `ONLY="winter-start"` (4). 12-11: 128/129, the one fail (견제 강화 도루 지시) also fails on main. 11-09b 28/28. 63 tests touching changed functions: same 9 fails as main. Same-output: branch hashes = main a43e3390 hashes (fd path unchanged); baseline rewritten on the merged tree (main was already off its own baseline at "opening").
- Timing (3 seeds): worldForPick 7.2s -> 10.2s, newGame 6.1s -> 9.2s.
- Screenshots docs/claude/winter-start-1212/ (PC no scroll, 390 no h-overflow).

## postreview3-1212-ready

- 9 post-deploy review items, tests `ONLY="postreview3"`. Same-output baseline rewritten there too.

## Other handoffs from main

- review5-fix-1212, perf-1212, stat-source-1212, calib-offense-1212: deployed; see HANDOFF.md and their docs/claude/*-1212.md.
- hsl-stage3-1212-ready (hs-league3-1212.md), exp-nick-1212-ready (exp-nick-1212.md), traits2-1211-ready (player-traits2-report-1211.md), carry-foreign-1212-ready (carry-foreign-1212.md).
- fix-1211-tests, postreview-fix-1211, cx-light-1211, drules-1211, ui-fix-1211, bmap-1210, medical-staff-1209, cx-req-1209, cx-batch2-1208: see HANDOFF.md.

## Working constraints

Other checkouts can contain independent work; do not switch/reset/stash/clean them. Never commit index.html, dist/, site/, node_modules, artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. No PR/CI. Run heavy checks one at a time. Preserve main R() calls and RNG-free idempotent old-save behavior.
