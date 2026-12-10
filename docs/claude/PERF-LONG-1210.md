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

## Before -> after (28 days from the snapshot, CPU s; p95 day)
| snapshot | clubs | base | branch | p95 day base -> branch |
|---|---|---|---|---|
| s1 Jan | 10 | 76.9 | 53.7 (-30%) | 16.0 -> 11.3 s |
| s1 Apr (season) | 10 | 85.1 | 79.2 (-7%) | 10.2 -> 7.7 s |
| s3 Jan | 12 | 130.0 | 97.3 (-25%) | 20.9 -> 14.1 s |
| s26 Jan | 11 | 132.8 | 96.6 (-27%) | 23.8 -> 12.6 s |
| s30 Jan | 10 | 120.3 | 86.3 (-28%) | 29.9 -> 13.7 s |
| s30 Apr (season) | 10 | 163.4 | 137.3 (-16%) | 23.1 -> 14.9 s |

## Not fixed (next)
- Autosave stringify on the UI thread: ~0.35 s (s1) / 0.67 s (12 clubs, s3) / ~1 s (s30) per autosave; compression is already in a Worker.
  Real fix = split rarely-changing books (arch, clubHist, plog, old ovr.A) into a separate store loaded on demand; needs a save-format change.
- Screens on the 12-club save (browser, ms): my club 1050, moves 1097, player sheet 1880. Profile: mostly layout (getBoundingClientRect,
  workspaceFit, tabRowHints, twPager), not data. UI sessions were active, so untouched.
- `boxSnap`/`flFarmUndo` JSON copies of every player in a game (~12% of a season day, grows with per-player history).
- `evalTrade` (tval, aiInterest cache misses, capPayAs) is now the bulk of the remaining trade search; `fdStrengthen` (okP), `r40Week`, `ovrLifecycleWeek`.
