# Status

Updated: 2026-11-21. This worktree only: codex/cup-title-before-event-1121 in /workspace/front-office-cup-title-gate. Freshly fetched base main e011fbf971952aa7b844e9f29c3ef4f92ba6b0ce. Local commit only; push/PR/merge/deploy are on hold pending root review.

## Title Hall of Fame gate
- User request: hide the title-menu Front Cup Hall of Fame until the event opens.
- Only production change is the cupTitleProbe visibility condition in src/ui/cup/01_cup_ui.js. Closed config with no matching published day is hidden. Open registration, its automatic deadline-expired stage, and matching published days 1-6 remain visible. Day 7/no config/network failure remain hidden.
- No history flag exists in the public config: manually closed registration before any publication is indistinguishable from an unopened closed config. Its title shortcut is hidden until publication; its club/settings pages and data remain intact.
- Engine/core/worker/auth, event stages, cache format and HOF contents are unchanged. No public event was opened; Worker integration tests use local fake KV.
- Source regression before fix: 5 failures / 9 passes; after fix: 14/14. Actual native-browser title checks: 1366/390 x unopened/registration/day6/day7 all passed; title/logo/menu DOM unchanged and no whole-page render.
- Existing check-startup passed before and after. Existing check-cup-ui passed, including application, album, games, settings/title HOF, offline result cache and local admin publication flow.
- Build2 + static (9028 declarations) passed. Syntax and git diff checks passed. All completed pass logs have CHECK_EXIT=0 under /workspace/work/cup-title-gate-1121; gate-before.log intentionally has CHECK_EXIT=1.
- QUICK/full/long-season suites were not run: latest user limits this UI task to related checks. GitHub checks not run because there is no push/PR yet.

## Other work
Do not mix roster toolbar, broadcast/stadium or rejected training/general UI branches into this isolated change. Root is handling roster toolbar separately. Final user approval is still required before merge/deploy.
