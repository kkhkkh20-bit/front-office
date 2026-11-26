# Status

Updated 2026-11-26 (Claude session). Deploy = merge to main (deploy.yml auto); verify release.json "commit".

## Merged 11-25~26
- #444 physics BIP · #454 CLAUDE.md accuracy-first · #455 jersey numbers · #456 contract terms · #459 transfer 24MB
- #461 3군 derived tags · #462 ladder manager mode · #463 speed distribution · #470 salary-talk test setup (GM fired in seed)
- Batch PR claude/batch-1126 (one CI run): #465 flaky checks, #458 foreign scouting, #464 trade odds, #466 roster tab neutral underline + patch history, #467 military table ability/pot, #468 def 2nd stats + 타구 분석 tab, #469 dribbler physics + cast fielder.

## Paused (owner 11-25: fewer parallel agents)
- Retirement (worktree agent-ae675bffe0f1b85d6, branch claude/retire-1125): pause option, vets, archetypes, pre-season notice + 만류, ceremony. Must keep main R() stream (retTalk path) + test. Not PR'd.
- Cap economy (agent-a77608bdd8ec0440c, claude/cap-economy-1125): measurement sims in scratchpad/capecon (main vs new, worlds 11/23/7). Not PR'd.

## Known CI
- `Workers Builds: fronttime` fails on every commit incl. main; ignore (deploy = deploy.yml).
- Rule tests seed the world from the test NAME; world drift (e.g. #463) can fire the GM (ME()=-99) -> keep owner trust>=40 in simTo (pattern in FA/salary tests).
- check-public-rosters-1124 (native-flows) intermittently loses entry scroll position (line 137/157) on CI only; locally scroll range >1000px. Root cause not found (suspect late re-render resetting .roster-special-body).
- After merging main into a PR, rerun CI before merging (11-25 #463 lesson).

## Pending replies (post-deploy)
- 뚜땅 (def stats/Savant, keep original wording), Robos (retirement, paused), 마스터쉐프 (trade bar), 안토 (잔류군), 노르디 (병역 표), 댄싱고구마 (dribbler), 리네르 (Samsung Internet menu: waiting for info).
