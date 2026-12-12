# Status

Updated 2026-12-12.

## mobile-cols-1212-ready

- Based on main 187a92b6b. UI implementation 6ad2af563 + device-local public presets 5c9ced156; test fixture restores 87b82bcc1 / 1171b7e40. [Report and captures](mobile-cols-1212.md).
- At <=600px, the roster column button stays outside the compact filter strip and opens the shared native list-settings bottom sheet. Checkboxes, 44px arrow buttons, reset, modal focus containment/return. Desktop roster inline settings remain intact. Public rosters retain scouting disclosure; all five statistic tables share the picker.
- Desktop danjang-rcols is preserved; phone uses danjang-rcols-phone, separate caches and named views. Public presets derive from each device's persisted columns, including reset and reload. Statistics use tab-specific profiles and separate pitcher/batter pitch detail.
- Serial final checks PASS: both builds; static 14,693; roster33; 12-11 130; migration34; complete newGame/main RNG. Column UI covers390/600/601/1366, presets, touch, persistence, focus, disclosure and unchanged game/main RNG. Actual four-day statistic UI check passes both requested sizes and all five tabs.
- Engine/core/module sources are byte-identical to base main. Preserve EXP1212 helper (d1532a7e5), native hold/steal and pro-market return setup (a4e7efbbf), and the current traitVisibility partial/full/history/own/privacy assertions when integrating. Report records initial failures and repairs; no weakened assertions or game-rule fixes.
- Top patch note and screenshots committed. No PR, Actions, main push or deployment in this task.

## Working constraints

Own worktrees only; never switch/reset/stash/clean another checkout. No index.html, dist/, site/, node_modules, artifacts/ or private samples in commits. Merge main, no rebase/force. Heavy checks serially. Prior handoffs remain in HANDOFF.md.
