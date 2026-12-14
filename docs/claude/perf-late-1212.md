# Late-season slowdown (perf-late-1212)

Branch from origin/main d109652cc. Goal asked: season-20 year within 1.3x of season 1. Not reached; findings below.

## Method
`tools/perf-long-save-1204.cjs` copy with an optional `HOOK` file (scratch only), `MEASURE=<snapshot> TO_NEW_YEAR=1 CPU=1`: one full
year (Jan 1 to next Jan 1) from the 12-08 autopilot snapshots (fo-perf-art/long, long2; seed 7, 10 clubs). Process CPU seconds.
Main engine and branch engine run on the same snapshot; the end-state sha printed by the tool must match (it did for every row).

## Year time (CPU s, main -> branch)
| snapshot (Jan 1) | pre | season | post | off | year main | year branch | change | x season 1 (branch) |
|---|---|---|---|---|---|---|---|---|
| after s1 (2027) | 95 -> 94 | 422 -> 420 | 36 -> 22 | 114 -> 106 | 667 | 642 | -4% | 1.00 |
| after s5 (2031) | 175 -> 160 | 530 -> 519 | 48 -> 40 | 182 -> 151 | 934 | 871 | -7% | 1.36 |
| after s10 (2036) | 161 -> 156 | 533 -> 515 | 44 -> 38 | 165 -> 151 | 904 | 860 | -5% | 1.34 |
| after s20 (2046) | 216 -> 201 | 724 -> 707 | 59 -> 45 | 247 -> 220 | 1246 | 1172 | -6% | 1.83 |

End-state sha equal main/branch in all four. Busy PC (two jobs at a time), so +-3% noise per row.

## Where season 20 spends the extra time (cpu-prof, main engine, s1 -> s20 year)
| part | s1 s | s20 s | cause |
|---|---|---|---|
| aiWeekly (AI-AI trade search) | 93 | 220 | 34k -> 114k trade packages evaluated (same ~1 ms each): bigger candidate pools in that world, not data scans |
| faDay (FA market) | 24 | 72 | 15 -> 43 signings; each signing deep-copied G for rollback (0.86 -> 1.34 s per copy, players' career rows) |
| futures + KBO games (boxSnap) | 33 | 55 | per-game JSON copy of the ~50 players in the box: players' JSON 4.7 -> 8.1 KB (hist, story, sprP, injHist) |
| trnWeek, legendDaily, rels*, yearTurn, offseason | ~45 | ~85 | small per-season scans; each < 10 s |

Call counts (hook run): aiTradeTry 88 -> 107, aiTradePackage 34,300 -> 113,786, faSign 15 -> 43, settlementUndo 36 -> 66, boxSnap 1,337 -> 1,525,
franYrsSet0 1.7M -> 3.2M.

So most of the s20 extra is more work done by the AI (trade packages, FA signings), driven by the world state of that save, plus
copies whose size follows the players' career length. Neither is a per-day scan over a growing list that a cache can remove.

## Changes (result-identical)
- `franIdAs` (01_rules): inside a frozen-roster evaluation scope (`_rosM`) the trade search's cap total (`capPayAs0`) picks the
  franchise-exception player from a per-club cached eligible list instead of rebuilding the pool per package. Falls back to `franId` when the
  club has a designation or an incoming player is already in the pool. Checked: 13,200 random packages on the s20 save, 0 mismatches.
- `settlementUndo` (08_season_events): players are copied as one JSON string each (like boxSnap) instead of one node per career row. The player
  object keeps its identity; all fields and old rows are restored. Copy time s1 0.7-0.86 -> ~0.5 s, s20 1.15-1.6 -> 0.65-1.1 s.
- Rule test `[perf-late 12-12]`.

## What would reach 1.3x (needs owner decision: changes results)
- Cap AI-AI trade search work (e.g. pool 22 -> 12 or 4 candidates instead of 8): biggest lever, ~100 s of the s20 year.
- Lighter per-game rollback (boxSnap) that skips old career rows: needs proof that game application never edits them.
- Archive old career rows out of the live player object (save-format change + migration).

## Checks
Build ok; check-static ok; ONLY="perf-late 12-12" 1/1; ONLY="결산재시도검수" 6/6; ONLY="12-11" 129/129; ONLY="11-09b" 29/29;
check-same-output vs main d109652cc engine (BASE_ENGINE): quick PASS (3 seeds x 5 stages), FULL=1 PASS (3 seeds x 8 stages).
