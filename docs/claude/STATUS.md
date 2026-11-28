# Status

Updated 2026-11-28 night (PC session).

## Working mode (GitHub account suspended, ticket 5064647)
- No push / PR / CI. Work on the PC repo, commit locally.
- Deploy from PC: build site (`node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`), copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` WITHOUT the `"build"` block into a deploy folder, run `npx wrangler deploy` there (owner already did `npx wrangler login`). Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- Checks (owner 11-27: targeted only, no CI-scale runs): `node tools/check-static.js`; start world `node tools/check-foreign-market-baseline-1124.cjs` (must print `PASS full newGame state and main RNG match`); old saves `ONLY="11-09b" node tools/check-logic.js`; plus `ONLY=` tags and browser checks for what changed.

## Live: see the last deploy below (wrangler from PC; verify release.json "commit").

## Deployed 11-28
- c372952: late-bloomer AI valuation, satisfaction reasons, FA phantom-offer block, squad status rebuild, pick chips fold, cafe 뤼롱 items. PC check failures there were fixed 11-28 night (debt test setup -60000; PA949_NORMAL_HASH baseline refreshed, env-independent).
- ef986a4: champion-aware text (clubTitleInfo), trade re-evaluation (tradeReeval), core prospects (cpPick/aiCpPlan, management only, NO growth), inbox finished-mail unread fix, unknown potential note, overseas roster filter fold, PC profile band layout.
- next deploy: AI/all-club release order = relKeep (keepScore + pvShift, off in WORLD_BUILD; 14_salary, 13_roster, 20_military, 44_free_agents, 99d); coach study funds = spendable (98_sister_club; AI unchanged); ~560 new fan lines (81_fan_talk); overseas player card layout pinned (22 css tail). Checks: 방출 84, 육성선수 23, 정원 68, 연수 61, 2차 드래프트 23, 카페 11-28 11 pass; static; start world PASS.
- 11-28 late deploy: FA final reply no longer blocks when the outside-FA cap withdrew our offer (42b_fa_final_rounds); blocker toast + "FA 협상으로" button; profile chart row on short windows; engine split: contracts/stove/01-09 (was 09_stoveleague.js) and career/gms/01-09 (was 27_other_gms.js), build identical (CR-stripped). Old paths resolve for tools via tools/lib/src-read.cjs + tools/data/split-map.json.
- 11-28 night: 40_actions.js split into src/ui/actions/40a..40f (one A literal + Object.assign chunks; 1135 action keys/order/sources identical in a real browser); tryout results mail on test day is imp (stop), AI still signs from the next day (94_tryout).
- Refactor guard: node tools/check-same-output.cjs (FULL=1 for season+winter). Next refactor: profile CSS override layers (22_full_player_profile.css).
- Open FA UX (not changed): at the final report a raise can hit the negotiation-days gate (42_agents ctGate) while the screen asks for a final reply.
- Patch notes: every deploy needs an entry (owner 11-28).

## Owner decisions
- Aging: keep current curve (owner 11-28). Probe (develop() on players set to display 80 at 34): 35 79, 37 73, 39 65, 40 60-61; 90 -> 65-68 at 40. Could not reproduce "80 at 40".
- 12-team league still 5 PS seeds; cap council needs 5 clubs at 90% (AI cap use ~70%).

## Backlog
- 뤼롱 #3 marketing unification (deferred).
- check-cast-fielding rare flake (1/121), root cause unknown.
- Owner trust 56->1 drop investigation; prospect-evaluation time axis; regional scouting; hard-mode trade cap removal.
- Ladder manager mode in 3D cast; roster salary summary restore (owner decides); engine speed (needs exact-output proof).

## Pending cafe replies
- Drafts for 11-28 posts given to owner in chat (단비동, 한유월, 응잉이, 카르텔, 마스터쉐프, 특마리베라, 고양스톰 x2, kimkimz, 리넬). Older: 471 특마리베라, 472/473 마스터쉐프, 뤼롱 #3.
