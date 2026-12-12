# In-game contact injuries (12-12)

Owner policy 12-10: contact injuries are judged at the moment the event happens; trainer comes out, sub, broadcast line. Risk comes from manageable fatigue; no injury option.

## Design
- `src/engine/matches/06i_inj_scene.js`. Gate `injSceneOn`: `injNewOn()` (off in WORLD_BUILD), not farm/fest, no `options.sides`. Same for user and AI clubs.
- Kinds and rates reuse `INJ_CONTACT` (hbp, slide, foul, tip, coll, liner) x `INJ_RATE_F` x `injClubF`. Engine probability formulas untouched.
- Fatigue: `injSceneFat = clamp(.7+.3*fatigueGameRisk(p,60),.75,1.4)/.81` (.81 = league mean over judged events, so totals stay level).
- Uniforms: `withRng(rngHash('injScene1212',kind,year,pid,day,gameTag,i),()=>R())` -> side stream only, main R() count unchanged (test checks `__rngCalls`).
- Hook points in `simGame0.half()`: after each PA (`injScenePA(...,true)`), at half end, and a final sweep. Works for pitch-engine and legacy PAs (both write the same box counts). tip/coll are spread over the game by a hashed PA index.
- Trainer: minor (contus/liner) stays if rest policy `minimal`, or `normal` with lead margin < 4; else sub. Pitcher -> `bringIn`; fielder/runner -> bench player (C for C) via mgSwap-like swap, runner keeps base. No bench -> plays on.
- Records: `g.injS` (`at` = pbp index) + `ev` line `부상: ...`. Not pbp rows (pbpState would break). UI: `21c_inj_scene.js` (cast caption + 2.4s hold; text pbp row).
- applyGame: if `g.injOn`, injury comes from `injSceneOf(g,id)` once; `injContact` (post-game box roll) is skipped. Old records without `injOn` keep the old path. `injHit` main draw unchanged.

## 3 seeds x 1 season, contact injuries (10 clubs)
| seed | main 6128b88b2 | new | per club main/new |
|---|---|---|---|
| 11 | 28 | 30 | 2.8 / 3.0 |
| 22 | 22 | 20 | 2.2 / 2.0 |
| 33 | 27 | 30 | 2.7 / 3.0 |
| avg | 25.7 | 26.7 | 2.57 / 2.67 (+4%) |
All injuries per club: 7.5 -> 8.1 (noise; game paths diverge after subs).
Tool: `node tools/measure-inj-scene-1212.cjs <engine.js> [seeds]`.

## Captures
`node tools/capture-inj-scene-1212.cjs <repo> <index.html> <outDir>` (raises hbp rate temporarily in-page only to find a user game with a sub).

## Checks (local, one at a time)
- build + engine build OK; check-static OK.
- `ONLY="부상"` 189: 4 fail, all identical on main 6128b88b2 (11-18 #839, 캠프1077 종료부상AUX, 성장 11-19 한 해 상한, 올스타 12-03 축제 경기). New 3 pass.
- `ONLY="12-11"` 129/129, `ONLY="11-09b"` 29/29.
- same-output vs main: newGame/foundingDraft/setup/opening identical (3 seeds); first diff at open+40. Expected: injured players are subbed mid-game (different batters/pitchers consume the main stream differently) and the post-game `injContact` side-stream roll is replaced. Judgment itself draws no main R().
