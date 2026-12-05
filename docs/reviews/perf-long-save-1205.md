# Long-save performance 12-05 (perf-1205)

Seeded autopilot runs, user team 6, seeds 7 and 11, 12 seasons each (`tools/perf-long-save-1204.cjs`).
"main" = origin/main 5bef482 engine, "final" = this branch. Both play the identical world:
state hashes of the season-1, 6, 10 and 12 snapshots match for both seeds, and
`check-same-output` FULL (3 seeds, 8 stages to the next opening) passes against a baseline
freshly written from main (the committed baseline is stale on main itself).

## Causes (main engine)

| What | Season 1 | Season 6 | Season 10-12 | Cause |
|---|---|---|---|---|
| Nov 30 (contract start) | 3.5 s | 9-12 s | 18-32 s | AI salary talks re-added every club's cap payroll (all players, franchise tag) for every player |
| Regular-season day, median (CPU) | 496-529 ms | 655-707 ms | 876-907 ms | full player scans by team (G.players is in V8 dictionary mode: ids up to 9,000,000), AI trade evaluation, overseas lineups, bond links |
| Overseas game days | 1.4 s / 30 days | 4.7 s / 30 days | | saved overseas lineups are dropped on every overseas move; each club then scanned all overseas people 2-3 times a day |
| Weekly bond mood | 1.9 s / 30 days | 4.1 s / 30 days | | each player's bond list resolved coach links via relWho(), which re-signs every player and archived player per call (archive +100/season) |
| AI legend invites | 15 ms/day | 44 ms/day | | every AI club's legend list built daily to act on two days a year |
| Save JSON (UI thread, browser) | 114 ms | 183 ms | 262 ms (s12) | save 10.5 -> 20.1 -> 24.4 MB |

Save growth s6 -> s12 (+4.3 MB): overseas leagues +1.05 MB, club chronicle +1.0 MB, archived
retired players +0.94 MB, players +0.94 MB, player log +0.24 MB. All are records the screens
show and already season totals; the overseas archive is capped (4 years) and stored
team-switch boxes are capped (300). No compaction or migration was added: nothing redundant found.

Screen renders (Chromium, 1366x768, median of 3): home/inbox/me/roster/chron/clubinfo/rec/stat/
hist/stand/moves/player/retired all 35-370 ms with no growth from season 1 to 12. Not a cause.

## Fixes (same world, no main RNG change)

1. contractStart: AI salary talks keep club payrolls for the loop; only the negotiating club is recomputed (test 12-05f).
2. capInfo/payYear: computed once per evaluation region (rosterMemo), handed out as copies.
3. Overseas game day: active people grouped by club once per league per game day (ovrPeopleByClub).
4. bondMoodWk: counts bonds without resolving coach links (display data).
5. legAiInvites: a club's legend list is built only on its two action days.
6. aiSalRoom: rating check before the depth chart.
Reverted after cross review P3: the old-row shortcuts in settlementUndo (players) and boxSnap.
An exact restore needs those rows captured, which costs what the shortcut saved
(2 ms per game copy; 74 of 446 ms per settlement snapshot).

## Before / after (CPU time, main snapshots, 160 days from Jan 1)

| | main | final |
|---|---|---|
| s1 season day median / p95 (seed 7) | 496 / 2652 ms | 499 / 2080 ms |
| s1 season day median / p95 (seed 11) | 529 / 3156 ms | 496 / 2412 ms |
| s10 season day median / p95 (seed 7) | 876 / 6091 ms | 680 / 4680 ms |
| s10 season day median / p95 (seed 11) | 907 / 5347 ms | 658 / 3618 ms |
| s10 pre-season day median (seed 7 / 11) | 227 / 255 ms | 168 / 245 ms |

Long runs, seasons 9-12, wall time (main ran with more parallel jobs on the machine than final,
so these overstate the gain; the CPU-time table above is the controlled comparison):

| | main seed 7 / 11 | final seed 7 / 11 |
|---|---|---|
| Nov 30 (contract start) | 18.5-32.0 / 18.4-27.1 s | 6.4-8.1 / 7.8-9.8 s (or not the slowest day) |
| regular-season day median | 1145-1332 / 1023-1745 ms | 671-701 / 612-707 ms |
| regular-season sim per season | 334-431 / 338-528 s | 174-197 / 180-204 s |

## Not fixed (and why)
- Team scans (playersOf0 etc., ~20% of a late day): a cached player list would need invalidation at
  ~40 engine sites and 188 test sites that write G.players directly; a missed one silently changes rosters.
- AI trade evaluation volume (aiCashSell, fdStrengthen) grows with world state (cash-strapped clubs,
  expansion club), not with saved history; changing it is AI logic.
- Save JSON on the UI thread grows with real history (262 ms at s12).
