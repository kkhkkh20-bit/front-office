# Status

Updated 2026-12-12.

## Agency clients + Asia quota (agc-pool-1212)

- Ready branch: agc-pool-1212-ready = origin/main 0b3ae2c9 + carry-foreign-1212-ready + agcfilter-1212-ready (both merged, not on main yet) + this change.
- Agencies introduce clients near/above the league import median (tier = read accuracy) and broker 21-day transfer windows for contracted clients; Asia candidates get role types (pen/heat/glove/tbl/pros), level ~domestic regular, prospects sign 2 seasons. Off until the first winter.
- Before/after tables, checks and caveats: docs/claude/agc-pool-1212.md. check-same-output already FAILs on main at "opening" (stale baseline); this branch matches the pre-change merge through open+40.

## Older ready branches

- hsl-stage3-1212-ready (hs-league3-1212.md), traits2-1211-ready (player-traits2-report-1211.md): checks passed, see their docs.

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
