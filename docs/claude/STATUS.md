# Status

Updated 2026-11-30 night (PC session).

## Working mode (GitHub account suspended)
- No push / PR / CI. Commit locally on main, deploy from PC: build site (`node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`), copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` minus lines 6-8 (`build` block) into a scratch folder, `npx wrangler deploy` there. Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- Checks: `node tools/check-static.js`; start world `node tools/check-foreign-market-baseline-1124.cjs` (PASS line); `ONLY="11-09b"`; `ONLY=` tags + browser checks for what changed. Full rules locally: `MSYS_NO_PATHCONV=1 RULE_SHARD=i/6 node tools/check-logic.js` x6 in parallel (~40 min; the shard regex had a stray `\\d` and never matched before 11-30). Windows Chromium path in CLAUDE.md.
- Do not commit: long11old.txt, long22.txt, notice-draft-1129.md (owner's cafe notice draft), artifacts/ (test output).

## Deployed
- e284b4b (11-30 am): growth ceiling, AI never rebuilds, key-position defense, foreign refusal card, overseas KBO-willingness column, FM inbox, contract tab, 3D fly outs inside the wall.
- 11-30 pm (this commit): AI money market. `aiStrapped` (spendable<0, cash<30억) clubs weigh salary >=1.4x, lower keep floors, skip the "starter for a now-player" rules (teamCtx.strap); `aiCashSell` (06_ai_trades) sells their paid 29+ regulars to `aiFlush` clubs (cash>=30억, spendable>=15억) via fdStrengthen, cash buffer 20억 (`aiCashBuf`), never below the salary floor. `aiTitleShot` (top 2 from June / title window) buys to 106% of the cap. `aiDeadwood` (13_roster) weekly cuts no-growth bottom players to 62. `aiForeignUpgrade` (12_foreign) winter import swaps (+5 est), in-season swap +8/+12. 3D: infield balls that stop by the mound are fielded by the nearest fielder / roll into the recorded fielder's zone. Stadium rename (`stadRenameSet`, club > stadium). Returnee: lapsed priority talks no longer ban the home club; it may re-sign at the full ask for a year (`retOwn`, `retOwnMin`; old relBan+retMin saves read the same). PC tab top rows: same start line, 40px/13px toolbar, scrollbar gutter; PC text on the 12/13/16/20/24 scale (23_consistent_pages.css, tools/measure-type-scale-1130.cjs).
- Measured on seed 33 2035 snapshot: AI rosters 65-68 -> 62-65 by March; first cash sale happened once the leveling cap was relaxed. Re-measure a full season after deploy.

- 04369a6 (11-30 night): AI cap race to 130% (capRaceRank/capRaceBonus, AI only), overseas+domestic scout centers (scg*/scgd*), Mixamo clips (tools/match3d-fbx-clip.mjs, clip-mx-*.json), 1:1 compare (39g_player_compare.js), uniform cloth offsets, mobile ov-club-card scroll CSS (iOS unverified).
- 2fdc96e: 33-34 imports with WAR>=6.5 get hashed MLB 1yr offers (fOverseas, R() count unchanged); GM trip notes bundled per trip (G.gmTripAcc, gmTripFlush); side-menu fmsOn animation removed (flashed on every render). Patch entry 2026-11-30-scout above -market.
- Engine batch 3 (pitch counts, PA length, bullpen variety, IBB, bunts, PH/PR, TTO x3) is unstaged in ../fo-cap on top of tree 428b2109; scripts scratchpad edt48-51. Re-measure, rewrite same-output baseline, then apply.

## Known failing checks (also fail on e284b4b/c0613c1)
- rules: `[대회 키트] 엔트리` (team OVR vs teamRating); game RNG goldens `[검수 11-18 자책 난수 호환]`, `[검수 11-18 자책 오류 난수]`, `[검수 11-18 #864 정상RNG]`, `[검수 #980 정상경기RNG]`; rule `[검수 11-18 #962 자격]` (FA fund obligation); `check-overseas-league-rosters-1123` G.wps checksum; `check-critical-warn-1121` timeout; `check-more-menu` assertion; rule `[카페 11-25 선수 화면]` s-ext table check.

## Next (roadmap memory roadmap-1129)
- Returnee table done 11-30 (ngt kind ret, ovsRetOffer/ovsRetWant/ovsRetFloor in 35_abroad, door in 해외 리그 > 국내 복귀 협상; tools/check-ret-ngt-1130.cjs).
- Top-bar/type scale pass continues for remaining tabs (tools/measure-top-bars-1130.cjs, measure-shift-1130.cjs).
- 1b season recap; 2 prospect overhaul; 2b FM contract window; 2c finer/mental ratings. Star oscillation (scratchpad star-osc.cjs).
- Agent worktrees under .claude/worktrees (aa147, adcd, ae1b, af85) left in place; contents not reviewed.
