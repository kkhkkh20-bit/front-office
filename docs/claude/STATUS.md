# Status

Updated 2026-11-26 (Claude session 2, after #474). Deploy = merge to main (deploy.yml auto); verify release.json "commit".

## Merged 11-25~26
- #444 physics BIP · #454 CLAUDE.md accuracy-first · #455 jersey numbers · #456 contract terms · #459 transfer 24MB
- #461 3군 derived tags · #462 ladder manager mode · #463 speed distribution · #470 salary-talk test setup (GM fired in seed)
- Batch PR claude/batch-1126 (one CI run): #465 flaky checks, #458 foreign scouting, #464 trade odds, #466 roster tab neutral underline + patch history, #467 military table ability/pot, #468 def 2nd stats + 타구 분석 tab, #469 dribbler physics + cast fielder.

- #472: retirement (notice/persuasion/archetypes/AI ceremonies), coach study 2 at once, FA/무소속 관심 선수, FA final reply no longer blocks when our offer is gone during fold/breakdown.
- #473 STATUS · #474 CI shards balanced by measured seconds (rules worst 21->~14.5 min, browser 24->~13+setup). Feature workflows (27 jobs/89 min) left as is: dropping duplicates loses coverage on the UI-only route.
- #475 STATUS. #476 (owner 11-26, FM-style money): chip = 영입 가능액 (spendable) · 보유 현금 · 회수 예정 (budget().sweepEst); 예산 여유 moved to tooltip/finance; '선수 영입 자금' renamed '영입 가능액'; finance shows sweep warning. Phone portrait still hides the chip. Also PC report keeps foreign 적응/궁합 lines.
- #477 unemployed GM sees league (home: standings, league-info links, every club's manager/GM, league wire); offers more often (gmReplace 30-95%, monthly day-15 seeded inquiry after 30 days).

- Next PR (owner 11-26 harder AI): AI true potential (potSeenD/aiDraftEst; pkClassEst keeps scout view), FA cap fill/value buy/owner cash (normal+hard), early long extensions (aiExtEarly, seeded-free), own-proposed trade cap 6/8/inf + 365-day count premium, AI-AI trades 32/yr, hard x1.4 trade/.85 FA/x1.35 scout sd, cap-council inflation brake; unsigned FA stays 미계약 FA (p.faLeft: grade cash comp A300/B200/C150%, ask -0.4%/day to 55%, home -20%, faLeftAi 1st/15th seeded); AI truth gated by G.aiTruth (first processed day) so the start world equals main. Measured FA-only change did not raise AI cap use (69-75% avg): next lever = trades absorbing salary.

## Backlog (owner 11-26: deferred, large)
- Ladder manager mode in 3D cast: cast reads G.players/G.teams/G.games (~150 refs) and replays finished pbp; ladder runs in a separate world -> needs adapter + incremental per-PA replay + castHold isolation.
- Roster salary summary (total, domestic top-40 vs cap) disappeared in 11-24 roster unify (salView in 36_roster_tab.js is dead code). Owner to decide whether to restore above the '연봉 정리' view.

- Engine speed (C, owner 11-26 deferred): season sim profile = playersOf0 14% (116k calls x 838 players; slow property reads on dictionary-mode player objects, for-in->Object.values gave 0%), AI trade search 19% (tradeSlotsOf, payYear0), buildWorld 16% (87% of test fresh() = 6.7 s). Needs per-call-site memo with exact-output proof: hash G after newGame + draft + 135 days for seeds 11/22/33 (exclude G.amBootMs, wall-clock) before/after.

## Paused (owner 11-25: fewer parallel agents)
- Cap economy (claude/cap-economy-1125 never pushed; branch claude/cap-owner-approval exists): measurement sims main vs new. Not PR'd.

## Known CI
- `Workers Builds: fronttime` fails on every commit incl. main; ignore (deploy = deploy.yml).
- Rule tests seed the world from the test NAME; world drift (e.g. #463) can fire the GM (ME()=-99) -> keep owner trust>=40 in simTo (pattern in FA/salary tests).
- check-public-rosters-1124 (native-flows) intermittently loses entry scroll position (line 137/157) on CI only; locally scroll range >1000px. Root cause not found (suspect late re-render resetting .roster-special-body).
- After merging main into a PR, rerun CI before merging (11-25 #463 lesson).

## Pending replies (post-deploy)
- 뚜땅 (def stats/Savant, keep original wording), 마스터쉐프 (trade bar), 노르디 (병역 표), 댄싱고구마 (dribbler), 리네르 (Samsung Internet menu: waiting for info).
- 11-26 drafts given to owner: 폰세형 그립다 (coach study, transfer size), 부올 (FA watch), 안토 (잔류군), 총체적난국 (FA final stuck), 수영222 (foreign fit/adapt = accuracy gated; salary tab). Robos (retirement) can now be answered. 카르텔 (cash chip): answer after deploy.
