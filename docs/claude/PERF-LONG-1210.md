# Long saves + expansion slowdown (cafe 12-10)

Follows PERF-1207.md ("Long saves"). Branch `claude/perf-long-1210-099977`.

## Method
- `tools/perf-long-save-1204.cjs EXPAND=16` (new): manual expansion pace, autopilot schedules one club per year (normal `expManGo` path).
  New game (seed 7) reached 15 clubs by season 6 before the run was stopped; 16 needs one more season. The PC was shared with several other sims
  (wall ~4-7x CPU), so 30 seasons x 16 clubs was not feasible: year-30 numbers use the 10-club 12-08 saves (fo-perf-art/long2) and a
  resume of the season-25 save with expansion (season 26 = 11 clubs).
- All times are process CPU (`CPU=1`). Same snapshot advanced by the base engine (HEAD before this branch) and this branch.

## Growth (base engine)
| snapshot (Jan 1) | clubs | save MB | players / arch | stringify ms (node) |
|---|---|---|---|---|
| after season 1 (2027) | 10 | 10.8 | 1108 / 35 | 343 |
| after season 3 (2029) | 12 | 17.6 | 1484 / 113 | 642 |
| after season 26 (2052) | 11 | 34.8 | 1535 / 1522 | 1219 |
| after season 30 (2056) | 10 | 36.7 | 1509 / 1812 | 1250 |

Full-season CPU (base engine, autopilot, one club added per year):
| new game | 2026 s1 | 2027 s2 | 2028 s3 | 2029 s4 | 2030 s5 | 2031 s6 |
|---|---|---|---|---|---|---|
| clubs | 10 | 11 | 12 | 13 | 14 | 15 |
| CPU s | 616 | 928 | 1139 | 1283 | 1646 | 1699 |

| 30-year save resumed | 2051 s26 | 2052 s27 | 2053 s28 | 2054 s29 |
|---|---|---|---|---|
| clubs | 10 | 11 | 12 | 13 |
| CPU s | 1671 | 1711 | 1831 | 2031 |

Each new club adds ~1/10 games, ~37 players and its share of every per-club loop; the weekly AI market grows faster (pairs of clubs x players).
Weekly days (Saturday: aiWeekly) are the spikes: 13-45 s CPU at s26-s30.

## Root causes found
1. AI trade search (`aiTradeTryRun`): up to 8 targets x 253 packages, each package's `needScore` rebuilt the full `depth()` of the club.
   Packages per try grow with roster/league size (2.6x s1 -> s30). One try cost 3.7 s (s1) / 6.5 s (s30) CPU.
2. Club figures (`clubFigures`, run by `legendDaily`): scans of `G.ob` inside per-row loops, `archP` built for every ledger move,
   and a walk of the whole person ledger per club. 23 ms -> 628 ms per call s1 -> s30.
3. Bond checks on moves/debuts (`bondMove`, `bondDebut`) built coach links via `relWho`, whose signature walks every player and archived player; links unused there.
4. Load: `recoverDraftLogs` scanned players+arch once per draft year.

## Fixes (result-identical)
- `needScore`: inside the trade-search scope (`_rosM` with `tvOK`, roster frozen) the depth chart is memoized per club (not for the user club).
  All AI trade tries on one state: s1 30.3 -> 12.9 s, s30 69.7 -> 29.7 s, identical end-state sha and trade count.
- `clubFigures`: id index for `G.ob`; `archP` only for FA/trade departures; ledger move-from index cached with the figures cache. All clubs s30: 4.9 -> 2.1 s, identical output.
- `bondMove`/`bondDebut`: `_bdNoLink` like `bondMoodWk`.
- `recoverDraftLogs`: one pass for all years (`draftRecoveredRows(null, years)`).
- `tval0` split: the club-context/projection part (`tvalPre`) is memoized per club+player+dir inside the trade-search scope; only `roleFactor` and the
  per-package parts run each time. `tvalM` now also caches 'out' values while a package context is set ('out' never reads `_ev*`).
  All AI trade tries: s1 27.5 -> 10.1 s, s30 64.0 -> 26.8 s (base -> branch), identical sha and trade count.
- `G.bulkTalkHistory` (bulk-talk ledger, no reader in src; only tests check it exists) capped at the last 60 rows, trimmed on load. 13.6 MB in the cafe save.

## Before -> after (28 days from the snapshot, CPU s; p95 day)
| snapshot | clubs | base | branch | p95 day base -> branch |
|---|---|---|---|---|
| s1 Jan | 10 | 76.9 | 53.7 (-30%) | 16.0 -> 11.3 s |
| s1 Apr (season) | 10 | 85.1 | 79.2 (-7%) | 10.2 -> 7.7 s |
| s3 Jan | 12 | 130.0 | 97.3 (-25%) | 20.9 -> 14.1 s |
| s26 Jan | 11 | 132.8 | 96.6 (-27%) | 23.8 -> 12.6 s |
| s30 Jan | 10 | 120.3 | 86.3 (-28%) | 29.9 -> 13.7 s |
| s30 Apr (season) | 10 | 163.4 | 137.3 (-16%) | 23.1 -> 14.9 s |

## Cafe save (2103, 16 clubs, user 14, built f79f27c)
Export 24 MB LZ text -> 86.4 MB JSON (73.2 MB after the load trim). 1932 players, 6484 archived.
Biggest keys (MB): players 17.1 (hist 3.6, injHist 1.1, sprP 1.0), arch 16.4, bulkTalkHistory 13.6 (now trimmed), clubHist 9.7, ovr 3.9,
plog 3.5, personal 3.2 (contacts networkTalk 2.6, viewable), gmLine 2.1, history 1.1, ob 1.1.

| | base | branch |
|---|---|---|
| load (parse+migrate, node) | 8.1 s | 6.1 s |
| 14 season days from Jul 17 (CPU) | 189.4 s | 113.1 s |
| worst day (Sat Jul 28) | 70.2 s | 29.2 s |
| Jul 30 Mon / median day | 35.0 / 4.8 s | 15.3 / 5.0 s |
| JSON size / deflated | 86.6 / 16.5 MB | 73.2 / 16.3 MB |

Browser (branch page, ms): home 476, inbox 526, my club 1314, roster 648, chron 292, club info 409, records 286, league stats 511,
history 1332, standings 494, moves 873, player 1366, retired 1074. Autosave prepG (UI thread) 2151; deflate 18.4 s runs in the Worker.
LZ import decompress ~24 s and LZ export ~190 s wall on the loaded PC (node; one-off actions).
Synthetic comparison: s30 10-club save 36.7 MB, prepG ~1 s, worst 28-day p95 day 13.7 s on branch; the cafe save is ~2.4x bigger.

## Not fixed (next)
- LZ export/import of 20+ MB saves (190 s / 24 s): a deflate-based export format would cut both.
- Autosave stringify on the UI thread: ~0.35 s (s1) / 0.67 s (12 clubs, s3) / ~1 s (s30) per autosave; compression is already in a Worker.
  Real fix = split rarely-changing books (arch, clubHist, plog, old ovr.A) into a separate store loaded on demand; needs a save-format change.
- Screens on the 12-club save (browser, ms): my club 1050, moves 1097, player sheet 1880. Profile: mostly layout (getBoundingClientRect,
  workspaceFit, tabRowHints, twPager), not data. UI sessions were active, so untouched.
- `boxSnap`/`flFarmUndo` JSON copies of every player in a game (~12% of a season day, grows with per-player history).
- `evalTrade` (tval, aiInterest cache misses, capPayAs) is now the bulk of the remaining trade search; `fdStrengthen` (okP), `r40Week`, `ovrLifecycleWeek`.
