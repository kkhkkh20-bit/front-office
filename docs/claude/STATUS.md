# Status

Updated 2026-11-28 evening (PC session). Local commits only; see "Not yet deployed".

## Working mode (GitHub account suspended, ticket 5064647)
- No push / PR / CI. Work on the PC repo, commit locally.
- Deploy from PC: build site (`node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`), copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` WITHOUT the `"build"` block into a deploy folder, run `npx wrangler deploy` there (owner already did `npx wrangler login`). Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- Checks (owner 11-27: targeted only, no CI-scale runs): `node tools/check-static.js`; start world `node tools/check-foreign-market-baseline-1124.cjs` (must print `PASS full newGame state and main RNG match`); old saves `ONLY="11-09b" node tools/check-logic.js`; plus `ONLY=` tags and browser checks for what changed.

## Live: ef986a4 (11-28 evening, wrangler from PC; release.json commit verified). The "Not yet deployed" list below is now live.

## Deployed 11-28 (c372952)
Late-bloomer AI valuation, satisfaction reasons, FA phantom-offer block, squad status (위상) rebuild, pick chips fold, cafe 11-28 뤼롱 items. Known check failures there: 결산 "부채 정리금" setup too small (fix setup, deeper debt); 기록 "[PS원자정상]" hash differs on PC also pre-patch (suspect Node 26 vs 20).
- Patch notes: every deploy needs an entry (owner 11-28). Entry '2026-11-28-sat-why-picks' back-fills items 1,2,5 of c372952.

## Deployed 11-28 evening (ef986a4)
- Champion-aware text: clubTitleInfo (80_media_day) for media day mgr/captain lines, GM interview goal question, spring-camp fan headline, fan board psChampRe.
- Trade re-evaluation one season later: tradeReeval/tradeReevalNews (27_other_gms), settlement hook (08_season_events), fan board 'tradeRe'.
- Core prospects (owner 11-28: management only, NO growth multiplier): cpPick/cpIds/aiCpPlan (36_relations); trnIAuto +1.5, polBonus +1.2, futReqCandidate standing 2군 request, overseas list first / AI top-up x1.8. AI picks a week after opening, off in WORLD_BUILD.
- Inbox: finished button mails no longer count as unread (ibUnr/ibFin, 19_inbox, UI only). Unknown draft-day potential note (17_scouting).
- Overseas club roster search options fold on phones (16e + 76 css). PC profile >=1500px: one shared band line (22_full_player_profile.css tail).
- Checks: ONLY 카페 11-28 9, 미디어데이 4, 감독이 미는 1, 소식함 18, 인터뷰 5, 2군 주전 1, 훈련 강도 2, 해외 연수 14 pass; static; start world PASS. No Playwright browser on PC: layout checked by hand at 2000x1060, 1600x900, 375. Test setup: 뤼롱 per-game log open+12 -> open+16.

## Owner decisions pending
- Aging (단비동, 39-40 at 80): curves tuned on purpose 11-20/11-25; 3-season probe showed no 39-40 at 70+, 20y not measured. Option: end elite soft decline (AGE_ELITE_FV) at 38+.
- AI release ignores position value (고양스톰 김태환): keepScore raw ovr vs posVal in lineups/trades. Option: keepScore+pvShift in AI cuts only.
- 12-team league still 5 PS seeds; cap council needs 5 clubs at 90% (AI cap use ~70%).

## Backlog
- 뤼롱 #3 marketing unification (deferred).
- check-cast-fielding rare flake (1/121), root cause unknown.
- Owner trust 56->1 drop investigation; prospect-evaluation time axis; regional scouting; hard-mode trade cap removal.
- Ladder manager mode in 3D cast; roster salary summary restore (owner decides); engine speed (needs exact-output proof).

## Pending cafe replies
- Drafts for 11-28 posts given to owner in chat (단비동, 한유월, 응잉이, 카르텔, 마스터쉐프, 특마리베라, 고양스톰 x2, kimkimz, 리넬). Older: 471 특마리베라, 472/473 마스터쉐프, 뤼롱 #3.
