# Front Office cross-branch review — 2026-12-05

## Scope and baseline

The comparison base for the first five published branches is `5bef482d5126b2aa2c9f6a68c55c0cd3bce221ef`. The ranges below include all commits after that snapshot. The report is based on the fetched remote tips. The first wildcard fetch hit the protected Git directory. The authorized retry eventually fetched the wildcard refs. A targeted depth-8 fetch using OpenSSL in an isolated repository supplied the first five reviewed heads and their common parent. A follow-up fetch captured the updated manager, prospects and fixes tips and the newly published retired-number branch. The retired-number merge tip was compared with its main-side parent `7a30abb`. Remote head enumeration returned no ref for `claude/foreign-pitcher-1205` at that snapshot, so it was skipped. No game files were edited.

| Branch under `claude/` | Tip | Production review |
| --- | --- | --- |
| `wip-manager-1205` | `0627d90` | Manager form and lineup/entry decisions, rest, protection lists, overseas stints and waivers |
| `wip-prospects-1205` | `3c1c0a1` | Prospect valuation, entry/playing time, draft, veteran contract valuation and foreign batters |
| `wip-perf-1205` | `bd721c9` | Payroll memoization, rollback snapshots and long-save probe |
| `c1205-fixes` | `9793ec7` | GG, national-team RNG, returnee FA clock, calendar, legacy repair and owner requests |
| `long-groups-1205` | `7195cdf` | Test fixtures and status only. The source tree matches the parent. |
| `retired-number-1205` | `b264c7e` | Discretionary retired numbers in club history and the retirement event |

The official baseline script was run serially with `FOREIGN_MARKET_BASE_ENGINE` set to the corresponding main-side parent engine. Engines use each ref's manifest-ordered sources and the common compiled core from the committed main HTML. `src/core` is identical in the compared refs and main. The baseline normalizes `amBootMs`. Results are scoped to the baseline seed, team and initialization path. Targeted engine probes below also exercise paths that the start-world check cannot reach.

## Findings

### P1 · A national-team screen read can still shift the main RNG

`c1205-fixes` · `src/engine/league/84_national.js:60–61,69` · `src/engine/league/01_rules.js:132–136`

The isolated read calls `genName`, which registers the name in `_nmSet`. The scheduled call then runs `genName` again to spend the original main draws. Because the registered name can collide with a scheduled candidate, `genName` can spend a different number of draws. In addition, the name stored by an early read feeds the tie-break hash in `ntVal` and can change selection scores.

**Reproduced in the branch engine.** Reset `G={year:2027,day:1,user:0,players:{}}` and `_nmDay=_nmSet=null` for each arm. Set `FO_RNG` to a counting wrapper around `FrontOfficeCore.createSeededRandom(480)`. Call `ntMgrLive()` directly, then repeat from the same state with an intervening `ntMgr()`. Both arms returned 김성환. The direct arm used **2** main draws and the next was **0.5202815644443035**. The read-first arm used **3** and the next was **0.8445840168278664**. Across seeds 1–20,000 in this controlled fixture, the saved name differed in **19,988** pairs. The production save frequency was not measured.

### P2 · Form cache misses batting-stat changes that preserve PA and hits

`wip-manager-1205` · `src/engine/players/03_depth.js:123–127,129–135`

The cache key for batting rows uses only PA and hits, but OPS also depends on AB, doubles, triples, home runs, walks, hit-by-pitch and sacrifice flies. A score correction or rollback/retry that preserves PA and hits can keep obsolete values in lineup and promotion decisions.

**Reproduced in the branch engine.** Use G year 2027, club 2 and an in-club first-team row with 25 games, 100 PA/AB, 25 hits and zero extra-base hits and walks. Call `mgrFormRows(2,p)`, set the same row's HR to 5 and call again. The cached OPS stayed **.500**. `bRate(seasonTotalT(p,2027,'1군',2)).ops` and a repeat after clearing `_mfC` both gave **.650**. This exercises a corrected row directly. No normal gameplay route for editing that row was assumed.

### P2 · Bench-shape repair bypasses the contender’s one-debut limit

`wip-manager-1205` · `src/engine/players/03_depth.js:154–155,189–197,220`

The September contender guard filters the vacancy and weekly promotion paths. The bench-shape repair runs afterward and can promote a blocked debut candidate through its unfiltered `canUp` pool.

**Reproduced in the branch engine.** Set club 1 to contender mode on September 4, 2027. Use four active catchers, an active CF whose first call-up is marked `fcuY=2027` and whose debut is marked `d1g=true`, plus one reserve CF age 21 with no debut. Stub the depth chart to protect the starting catcher and CF and keep the real eligibility and promotion functions. `debutOn()` was **true**, `youthOn(1)` was **false**, and `fcuBlock(1,reserveCF)` was **true**. `entryShapeFix` nevertheless returned **1** and promoted the reserve CF, giving the club its second first call-up.

### P2 · A missing fielding entry can still supply nine fictitious innings

`c1205-fixes` · `src/engine/media/22_club_history.js:207–208,226`

`ggPositionOuts` treats every game present in usage counts but absent from the position ledger as 27 outs. It uses the same assumption for any disagreement, without establishing that the missing game predates ledger tracking. The condition matters at the qualification boundary for old or incomplete saves.

**Reproduced in the branch engine.** Use a player without position-usage data and a season row `{pos:'SS',g:80,fd:{SS:{g:79,o:2133}}}` with 79 games at SS and one at DH. `ggPositionGames` supplies **80** as the SS game count, then `ggPositionOuts` adds the missing game's outs. The ledger supplies **2,133 outs (711 innings)**, below the 144-game threshold of **2,160**. The function returns **2,160**, which admits the player. The missing game may have provided zero outs or only a partial inning. This verifies the calculation with mismatched input, not how often live saves have that mismatch.

### P2 · Legacy returnee migration can restart a completed FA clock

`c1205-fixes` · `src/engine/market/35_abroad.js:239–244` · `src/engine/contracts/stove/03_fa_eligibility.js:15–18`

The migration guesses credited seasons from game appearances. Modern saves credit service by registration days, so a lightly used player can earn service in every year that the migration counts as zero. Migration permanently stores the low estimate as if the pre-return service balance were known.

**Reproduced in the parent and branch engines.** Start with `ovsRetY=2026` and `svc=4`. For 2027–2030 set the matching registration ledger to **145 days** and give the player **30 games / 70 PA** per year. Apply the real `svcCredit` each year and set `G.rolled=2030`. The player's service reaches **8** and the parent unlocks his FA clock. On the branch, `ovsRetSvFix()` migrates **1** player with a baseline of **1,160** service days, relocks him and reports **4 seasons left**. The known post-return accumulation in the fixture was **580** days.

### P2 · The new prospect trade premium is disabled for the human-managed club

`wip-prospects-1205` · `src/engine/market/16_trade.js:238,272–273`

`trProsCore` returns an empty set for `ME()`. With the same talent, the AI side can receive the new core-prospect premium and the human club cannot. The GM can still refuse its own trade. The asymmetry is in the engine's valuation and automated decisions, including when club identity changes.

**Reproduced in the branch engine.** Set `G.aiTruth=true`, `G.user=0`, and put one 20-year-old domestic prospect with OVR 45 and POT 70 on each of clubs 0 and 1. Use no designated core players. `trProsCore(team(0))` returned **[]** and `trProsCore(team(1))` returned **[20]**. The added term is **15.6–30%** of `max(1,outV)` for the allowed growth-weight range 0.2–1. The branch also keeps the parent’s user-only +3 first-team promotion bonus for a youth pledge and hot Futures results at `src/engine/players/03_depth.js:118`. The intermediate prospect commit briefly gave AI clubs an analogous bonus. The tip reverted it because the manager branch owns that file.

### P2 · First-read save mutations are removed from two purity fixtures

`long-groups-1205` · `tools/check-logic.js:1731,10087` · `src/engine/finance/19d_budget3.js:37` · `src/engine/career/gms/03_gm_relations.js:35–36`

Both changes call `b3Of` for every club before taking the state snapshot. That makes the tests blind to creation of a missing `team.b3` by a query. This is especially relevant after loading a save without a current-year budget. The cooldown and legacy delegation assertions remain present. The other fixture changes largely follow budget inputs, stubs or documented rule changes. The compensation reserve case adds an explicit `signFunds` assertion.

**Reproduction.** Compare the same test fixtures at the parent and tip, using the unchanged engine. Run the contact boundary case with `ONLY='#917 기간경계'`. The last assertion checks the first eligible meal day, which is when the funds lookup first reaches the budget initializer. Run the delegation case with `ONLY='권한 상태 조회는 저장'`. Both filters failed 1/1 on the parent and passed 1/1 on the tip, with the engine source unchanged. Removing the pre-snapshot budget warm-up restores the cold-read coverage.

### P2 · AI discretionary retired numbers bypass the user’s 1억 budget rule

`retired-number-1205` · `src/engine/media/22_club_history.js:321–336,423–438` · `src/engine/contracts/09r_retire_plan.js:54–55`

The user’s designation checks operating funds and writes the 1억 expense. The AI checks an eligibility subset, the cap and its seeded selection roll, then writes the number without checking funds. Its later ceremony charges the retirement club, but only when the player retires there. A former AI club can designate the number without any expense, and a current AI club can designate it with an empty operating budget. The tighter AI tenure/WAR policy and its 40% selection roll are separate strategy choices.

**Reproduced in the branch engine.** Match the same player at 12 seasons, WAR **54** of a **60** standard and number **44**. Use test player id **7** to pass the real seeded AI selection at year 2030. Stub the funds guard for a zero or 100-unit balance, capture the ledger expense and use the same tenure/WAR data in both paths. The user obtained **0** designations with zero funds and **1** after funding, with a **100**-unit debit. The AI obtained **1** designation with zero funds when the player retired on that club, and the later ceremony debited **100**. When the player retired on a different club, the former AI club obtained **1** designation and its debit remained **0**.

### P3 · The failed discretionary ceremony says it happened when the budget blocks it

`retired-number-1205` · `src/engine/career/33_ob.js:109,119–122`

The fallback prefixes “은퇴식만 열었습니다” and overwrites the displayed choice with “레전드 은퇴식” even when the plain ceremony also refuses to run.

**Reproduced in the branch engine.** Supply the real retired-player event handler with a retired player, the discretionary option and a funds guard that refuses both **100** and **50**. The result says both “은퇴식만 열었습니다” and “은퇴식을 열지 못해 조용히 보내 드렸습니다.” The displayed actual choice is “레전드 은퇴식,” but the ceremony year remains unset and the debit is **0**.

### P3 · The optimized rollback keeps in-place changes to old player rows

`wip-perf-1205` · `src/engine/league/08_season_events.js:199–207` · `src/engine/progression/07_daily.js:212–232` · `tools/check-logic.js:15260–15275`

The new rollback shortcuts preserve references to older rows. The new tests change recent rows and container membership but leave the older rows themselves untouched. This narrows the rollback guarantee. No normal match or settlement path that mutates one of these rows was reproduced, so this is a fault-injection finding.

**Reproduced in parent and branch engines.** Use year 2030 and a player with six history entries dated 2021–2026. Snapshot, write `hist[0].g=99` over `1`, then restore. For settlement use `settlementUndo()` and its returned undo function. For the player game snapshot use the parent’s JSON copy or the tip’s `pSnap/pRestore`. Parent restored **1** in both paths. The tip retained **99** in both.

## Test coverage

- `node tools/check-static.js` passed at all six tips. Top-level declaration counts in table order were **12,089**, **12,072**, **12,061**, **12,068**, **12,059**, and **12,074**.
- `node tools/check-foreign-market-baseline-1124.cjs` passed against the corresponding parent for all six engine builds. State hash `dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11`, main RNG calls **1,511,372**, next draw **0.6247502127662301** in each comparison. The manager and fixes engines were tested at `721acb3` and `75187ac`, respectively, and are byte-identical at the later tips.
- `long-groups-1205` · `ONLY='#917 기간경계'` and `ONLY='권한 상태 조회는 저장'` each reproduced the parent failure and each passed 1/1 at the tip.
- `c1205-fixes` · `ONLY='12-05c'` passed 6/6 at `75187ac`, including the targeted legacy coach/facility repair. The larger `ONLY='11-09b'` run was stopped after three passes when it reached the long overseas-season scenario. It has no complete result.
- wip-prospects-1205 · ONLY='12-05p' passed 4/4 at the latest tip, including the new work-ethic growth distribution rule.
- `retired-number-1205` · `ONLY='12-05r'` passed 5/5.
- `wip-manager-1205` · `ONLY='12-05 1군 야수 구성'` passed 1/1.
- `c1205-fixes` · `ONLY='12-03 귀속·연봉조정'` passed 1/1 at `9793ec7`, which updated the old calendar test to assert the credited-service rule.
- `wip-perf-1205` · `ONLY='12-05f perf'` passed 4/4, including the real salary loop with and without memoization.

The manager tip `0627d90` integrates the earlier WIP test patch into `tools/check-logic.js`. The September contender assertion in the integrated test tests `due()<=1` and only exercises the post-debut restriction inside `if(fc)`. It can pass with zero initial call-ups. The rule text makes a rookie slot optional, so a separate fixture that guarantees an eligible call-up is needed to exercise the transition. The patch's deliberate shift away from mandatory rotating rookie slots is consistent with the changed rule.

No full-season soak, full rule run, browser layout test, or 40-day same-output benchmark was run. The direct probes are narrowly scoped to the reported conditions.
