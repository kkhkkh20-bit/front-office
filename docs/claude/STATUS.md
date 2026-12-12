# Status

Updated 2026-12-12.

## aigm-money-1212-ready

- Implementation ab8dfa430 is based on main 284746033. AI GMs retain personal wallets on the person, receive monthly salary/year-end remainder and the shared bonus calculation, and use the shared PERSONAL_ACT dispatcher weekly by trait. New decisions/effects use hashed RNG; world build is gated off. Owner rapport is per AI person; owner/agent menus are shared. Trade/FA use existing club-relative formulas; owner investment approval uses the same rapport formula.
- Report, real 3-seed x 5-season observations and captures: aigm-money-1212.md,aigm-money-1212-data.json,aigm-money-1212-ui/. All 15 seasons complete, zero warnings/errors. AI feature time median 293.4 ms / max 452.7 ms per season, 0.2% of engine time. Recommend keeping KRW 1bn salary cap: no observed salary hit it, and career salary/termination paths still differ. Cap unchanged.
- Serial checks: both builds; static 14345; feature 6/6; 12-11 initial 127/129 plus both failed fixture scenarios rerun 1/1 each after reproducing the failures on pristine main and fixing only setup; 11-09b 30/30. Complete fresh save/main RNG match plus 3-seed newGame guard PASS. Full direct same-output matches through setup, then intentionally differs at opening (main calls delta -15/0/-3); no baseline rewrite. Details in report.
- 1366x768 root is 1366x768; 390x844 root is 390x844. NPC activity records visible. Shared human owner/agent actions deduct 4 total and show status at both sizes. UI-only follow-up leaves engine SHA unchanged.

## Previous main work

- Pitch calibration source a4ad8b6b2: pitch-calib-1212.md and before/after JSON. Prior handoffs remain in HANDOFF.md.

## Working constraints

Do not switch/reset/stash/clean other checkouts. Do not commit index.html,dist/,site/,node_modules,private checkpoints,artifacts/,long11old.txt,long22.txt or notice-draft-1129.md. Merge main,never rebase/force. No PR/Actions or main deployment in this task. Run heavy checks serially.
