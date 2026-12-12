# AI trade search cost (trade-cadence-1212)

Branch `trade-cadence-1212-ready` from origin/main 2c87fde4. Result-identical only (owner chose "cache only").

## Cadence premise (not implemented)
The brief assumed the AI-AI trade search (aiTradeTry: 8 targets x 22-player pool) runs too often. It does not: it runs once a week
(marketWeek, from aiWeekly on `o.w===0`), and in that week each AI club tries with probability ~10-30% (`pr`), plus 3 swap tries and 3
deadline-day tries. perf-late counted 88-107 aiTradeTry calls per year (~0.2-0.3 per club per week). Two fixed weekdays per club + triggers
would mean ~6-7x more searches, and the search draws main R() (`R()<pr`, `R()<.3`, `pick`), so moving it changes the RNG stream.
Owner chose cache-only, so cadence, triggers and AI->user proposal timing are unchanged.

## Method
- Saves: `tools/perf-long-save-1204.cjs`, seeds 7/22/33, autopilot, 20 seasons from a new game on main 2c87fde4, snapshots on Jan 1 after
  season 1/10/20 (save 12.1 -> 28.8 -> 39.0 MB; G.players 1166 -> 1812 -> 1897; career rows 2.2k -> 5.4k -> 6.8k; injHist 0.3k -> 1.9k, seed 33).
- Windows: winter = Jan 1 + 30 days; in-season = Jun 15 + 30 days (trade-deadline market). `MEASURE=<snap> DAYSN=30 CPU=1`, process CPU s.
- Each window run with main and branch engines; `DUMP_AFTER` end state sha1 compared. Profiles: `node --cpu-prof`, inclusive and self time
  per function (scripts kept in the session scratchpad only).

## Before / after (CPU s, mean of 3 seeds, 30-day windows)
| season | window | main | x s1 | branch | x s1 | change |
|---|---|---|---|---|---|---|
| 1 | winter | 11.9 | 1.00 | 11.0 | 1.00 | -7.5% |
| 10 | winter | 21.5 | 1.80 | 19.3 | 1.75 | -10.1% |
| 20 | winter | 23.9 | 2.01 | 21.3 | 1.93 | -10.9% |
| 1 | in-season | 34.1 | 1.00 | 31.8 | 1.00 | -6.8% |
| 10 | in-season | 44.0 | 1.29 | 38.2 | 1.20 | -13.1% |
| 20 | in-season | 44.2 | 1.30 | 41.5 | 1.31 | -6.3% |
| 1 | both | 46.0 | 1.00 | 42.8 | 1.00 | -7.0% |
| 10 | both | 65.5 | 1.42 | 57.6 | 1.35 | -12.1% |
| 20 | both | 68.2 | 1.48 | 62.8 | 1.47 | -7.9% |

End state identical main vs branch in 18/18 runs (3 seeds x 3 seasons x 2 windows). Branch s20 vs main s1: 1.37x (both windows).
Target "season 20 <= 1.3x season 1" is not met: the gain applies to every season, so the ratio barely moves. Runs shared 4 cores
(+-5% noise per row). Note season 1 (2026, first season) is lighter than later years in the generator logs too (year 150 s vs 230+ s in s2).

Trades: results are identical, so trades per season are unchanged by construction. AI-AI trades per season in the 20-season saves
(lgTrades + trArc): seed 7 mean 10.4 (3-17), seed 22 10.2 (6-16), seed 33 9.4 (5-16); ~1 per AI club per season.

## Hot spots, s1 -> s20 (seed 33, main, inclusive CPU s per 30 days: winter | in-season)
| # | function | s1 | s20 | grows with |
|---|---|---|---|---|
| 1 | aiTradeTry (AI-AI search) | 1.4 / 4.9 | 3.0 / 8.5 | world state: more packages per search (10k -> 30k packages per 30 days at s10), per-package cost +20% |
| 2 | evalTrade0 (one side's verdict, all AI deal paths) | 0.8 / 3.3 | 2.7 / 6.2 | call count; per call 0.31 -> 0.36 ms |
| 3 | aiCashSell -> fdStrengthen -> aiTradeCash | 0.1 / 0.0 | 2.5 / 0.5 | cash-strapped clubs (world state); 850 binary-search steps x full checks at s10 |
| 4 | depth (lineup/depth charts) | 4.2 / 3.3 | 4.7 / 3.4 | flat |
| 5 | faDay (FA market) | 2.3 / - | 3.9 / - | more FA signings (perf-late: 15 -> 43) |
| 6 | playDay (games) | - / 7.3 | - / 6.6 | flat |
| 7 | boxSnap (per-game rollback copy) | - / 2.3 | - / 3.4 | player JSON size (career rows, injHist) |
| 8 | settlementUndo (FA signing rollback copy) | 0.7 / - | 2.9 / - | signings x player JSON size |
| 9 | playersOf0 / slotsRosterKey0 / payYear0 (all-player scans) | 0.9 / 3.5 | 2.6 / 3.4 | G.players count (+63%) and tLog rows |
| 10 | ovqWeek (overseas scouting) | 0.5 / 0.4 | 0.9 / 1.1 | overseas archive |
Flat: trnWeek ~2.0 / 0.3, coachToolV ~1.8 / 0.2. GC 1.0 -> 2.0 / 3.1 -> 3.4.

## Changes (result-identical, `[trade-cadence 12-12]` tests)
1. `aiTradePackageCut` (06_ai_trades): the same TRADE_RULES.ai list in the same order.
   - `aiTradeCash` binary search reads only `e.b.ok`, decided by the rules up to `evalTo`; it now stops there (bOnly). The final cash is still
     checked with the full `aiTradePackage`. aiTradeCash 6.98 -> 3.84 ms/call (s10 seed 33).
   - `aiTradeTryRun.tryS`: when the seller accepts but `gain-need+len*.5 >= bo` (cannot beat the best package), skip ownerAi/capAi/evalFrom.
   Skipped rules are read-only and draw no R().
2. `evalTrade0` per-club parts that do not depend on the package (top-3 core set, core prospects, this-year and 365-day pair trade counts)
   are kept in `tradeHoldState` for one search (`trCore3`, `trProsCoreH`, `trPairCounts`); the key already covers day, both trade ledgers,
   mvN and acqSeq. evalTrade0 0.37 -> 0.24 ms/call.
3. `fdStrengthen` price search (aiStanceBuy, aiBuilderSell, aiCashSell) runs under one `slotsHold`, like aiTradeTry. Before, every tval /
   evalTrade outside a hold rebuilt the league slot key from every player (`slotsRosterKey0`). The candidate scan with temporary `p.team`
   swaps stays outside the hold. aiCashSell 1483 -> 345 ms/call (s10 seed 33).
Combined, 30 deadline-window days at s10 seed 33: 48.0 -> 39.9 s, same end state.

## Not done (plan; each needs its own equality proof)
- Per-club player index instead of all-player scans (playersOf0, ownedOf, payYear0, slotsRosterKey0): p.team is assigned in many places,
  so an index needs a single setter or a cheap change counter; ~3 s per 30 days at s20.
- boxSnap / settlementUndo: copy only fields a game or signing can change, not old career rows and injHist (perf-late item; needs proof
  that game application never edits them). ~2-3 s per 30 days at s20.
- Archive old career rows / injHist out of live player objects (save format + migration): shrinks every copy, GC and save.
- Cutting AI search work (fewer packages) remains the largest lever but changes results (owner rejected 22->12, 8->4).

## Checks
build ok; check-static ok; ONLY="trade-cadence 12-12" 3/3; ONLY="트레이드" 211/214 (3 failures also fail on origin/main 2c87fde4:
"상무 전역이 코앞인 주전", "창단 드래프트 뒤 AI 구단끼리 보강 트레이드", "카페 11-27 삼각 트레이드 힌트"); ONLY="12-11" 128/130 (2 failures also fail on origin/main: "견제 강화는 도루 시도" RNG count, "낮은 스카우트는 일부만" playStylesVisible is not defined); ONLY="11-09b" 34/34;
check-same-output with BASE_ENGINE=main 2c87fde4: PASS (3 seeds x 5 stages). The stored baseline file is stale: origin/main fails it with the same
hashes at "newGame" (checked), so it was not rewritten. No patch note (7-12% is not a noticeable change).
