# Status

Updated 2026-11-28 evening (PC session). Local commits only; see "Not yet deployed".

## Working mode (GitHub account suspended, ticket 5064647)
- No push / PR / CI. Work on the PC repo, commit locally.
- Deploy from PC: build site (`node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`), copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` WITHOUT the `"build"` block into a deploy folder, run `npx wrangler deploy` there (owner already did `npx wrangler login`). Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- Checks (owner 11-27: targeted only, no CI-scale runs): `node tools/check-static.js`; start world `node tools/check-foreign-market-baseline-1124.cjs` (must print `PASS full newGame state and main RNG match`); old saves `ONLY="11-09b" node tools/check-logic.js`; plus `ONLY=` tags and browser checks for what changed.

## Live: c372952 (11-28, wrangler from PC; release.json commit verified). Items 1-6 below are live.

## Deployed 11-28
1. Late-bloomer AI valuation (growth horizon 28; other clubs' story hides '잠재력' lines).
2. Satisfaction cells: hover `title` shows reasons (39e_profile_tabs satWhy).
3. FA phantom offer blocked without funds (faRzBlock); scout specialty label (+11 on specialty side).
4. Squad status (위상) rebuild, FM-style (30b_squad_status.js, 39f_squad_status.js): agreed `p.sqA` / actual / target(5 games) / future; GM change (14-day cooldown, contract floor `sqFix`); discontent `p.sqD` builds slowly, manager talk at 4 (`sqMgrTalk`), GM escalation only at 6 after a talk; public discontent/transfer demand only after GM refusal or broken promise; FA "제안 위상" in appeal; `sqMigrate` for old saves. UI: 선수단 > 출전 시간 view, player 상황판 tab. Measured per club-season: GM escalations 0.8-1.4, public 0-0.2, manager talks 3-5.
5. Trade screen: draft-pick chips folded into `<details class="pk-box">` (open state in `UI.pkOpen`).
6. Cafe 11-28 (뤼롱): per-game log on record tab; offer any coach any role with like/ok/dislike preference (89e_coach_role_pref.js, AI same rule); per-player popularity + merchandise split (19c_merch_players.js); fan board poll threads every 2 weeks (81b_fan_polls.js). Checks: `ONLY="카페 11-28"`, `tools/check-cafe-1128.cjs`.
   - PC 11-28 checks: 재정 73/73, 코치 157/157, 11-09b, static, start world PASS. Two failures, deployed anyway (owner OK):
     a) 결산 "부채 정리금을 흑자로" (new since patch): setup cash=-20000 too small; drift (+PS dividend) lets in-season support clear debt to 0, so no settlement relief. Fix setup (deeper debt), not the assert.
     b) 기록 "[PS원자정상] 정상 실제 끝내기 최종전" fails on pre-patch base too; seed/score/rng match, only PA949_NORMAL_HASH differs (3778758367 vs 983506954 local). Suspect Node 26 (PC) vs 20 (CI); unverified.
- Patch notes: every deploy needs an entry (owner 11-28). Entry '2026-11-28-sat-why-picks' back-fills items 1,2,5 of c372952.

## Not yet deployed (committed locally after 8de3a8b)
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

## Pending cafe replies (after deploy)
- 고양스톰 20년차 (late bloomers), 471 특마리베라 (discontent), 472/473 마스터쉐프 (FA funds, scout label), 뤼롱 (items 1,2,4,5 done; 3 later). Owner's dev note on 위상 goes up after deploy.
