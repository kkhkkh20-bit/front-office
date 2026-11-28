# Status

Updated 2026-11-28 (PC session: patch 3000ffc..87911e0 applied as c372952, deployed).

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
- Patch notes for 4 and 6 are on top (11-27 squad-status, 11-28 cafe). New entries go above them.

## Backlog
- 뤼롱 #3 marketing unification (deferred).
- check-cast-fielding rare flake (1/121), root cause unknown.
- Owner trust 56->1 drop investigation; prospect-evaluation time axis; regional scouting; hard-mode trade cap removal.
- Ladder manager mode in 3D cast; roster salary summary restore (owner decides); engine speed (needs exact-output proof).

## Pending cafe replies (after deploy)
- 고양스톰 20년차 (late bloomers), 471 특마리베라 (discontent), 472/473 마스터쉐프 (FA funds, scout label), 뤼롱 (items 1,2,4,5 done; 3 later). Owner's dev note on 위상 goes up after deploy.
