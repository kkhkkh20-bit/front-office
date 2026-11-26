# Status

Updated 2026-11-26 (Claude session 2). Deploy = merge to main (deploy.yml auto); verify release.json "commit".

## Merged 11-25~26
- #444 physics BIP · #454 CLAUDE.md accuracy-first · #455 jersey numbers · #456 contract terms · #459 transfer 24MB
- #461 3군 derived tags · #462 ladder manager mode · #463 speed distribution · #470 salary-talk test setup (GM fired in seed)
- Batch PR claude/batch-1126 (one CI run): #465 flaky checks, #458 foreign scouting, #464 trade odds, #466 roster tab neutral underline + patch history, #467 military table ability/pot, #468 def 2nd stats + 타구 분석 tab, #469 dribbler physics + cast fielder.

## Open
- Branch claude/jolly-gauss-l9m2w5 (draft PR): retirement (claude/retire-1125 merged in; rule tests 은퇴1125 6/6 + browser check pass locally), coach study two at once (cafe 폰세형 그립다), FA/무소속 관심 선수 button (cafe 부올). Merge after CI.

## Paused (owner 11-25: fewer parallel agents)
- Cap economy (claude/cap-economy-1125 never pushed; branch claude/cap-owner-approval exists): measurement sims main vs new. Not PR'd.

## Known CI
- `Workers Builds: fronttime` fails on every commit incl. main; ignore (deploy = deploy.yml).
- Rule tests seed the world from the test NAME; world drift (e.g. #463) can fire the GM (ME()=-99) -> keep owner trust>=40 in simTo (pattern in FA/salary tests).
- check-public-rosters-1124 (native-flows) intermittently loses entry scroll position (line 137/157) on CI only; locally scroll range >1000px. Root cause not found (suspect late re-render resetting .roster-special-body).
- After merging main into a PR, rerun CI before merging (11-25 #463 lesson).

## Pending replies (post-deploy)
- 뚜땅 (def stats/Savant, keep original wording), Robos (retirement), 폰세형 그립다 (coach study), 부올 (FA watch); 폰세형 그립다 transfer size = already fixed by #459, 마스터쉐프 (trade bar), 안토 (잔류군), 노르디 (병역 표), 댄싱고구마 (dribbler), 리네르 (Samsung Internet menu: waiting for info).
