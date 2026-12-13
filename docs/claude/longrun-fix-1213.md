# longrun-fix-1213

Fixes from the 30-season long-run audit (12-12 report).

## Changes

- A: Owner emergency support (finDistress) waives the salary-floor fee and covers the deficit. The distress cutoff is now `cash < -3000` (nominal), the same as aiFloorFix. It was `-3000*ecoIdx(y)`, so late-league clubs kept paying the floor fee they could not fix.
- B: A delegated user club meets the salary floor with the aiFloorFix rule (same as AI).
- C: clubHist move/coach records older than 10 seasons fold into one summary line per season.

## 30-season re-measure

Run: `measure-longrun-1212.cjs --winter --seasons 30 --extension tools/lib/longrun-health-ext-1213.js`, seeds 11/22/33. Before = main at the audit. After = this branch (4889f9177).

| seed | worst cash | club-seasons < -100억 (longest streak) | club-seasons < -30억 | final save | clubHist |
|---|---|---|---|---|---|
| 11 | -329억 → -33억 | 3 (3) → 0 | 14 → 1 | 50.7 → 50.0 MB | 5.18 → 3.81 MB |
| 22 | -106억 → -125억 | 1 (1) → 1 (1) | 9 → 10 | 51.3 → 49.6 MB | 5.31 → 3.75 MB |
| 33 | -52억 → -30억 | 0 → 0 | 4 → 0 | 51.9 → 49.8 MB | 5.27 → 3.75 MB |

- No club stays under -100억 for two seasons in a row. Seed 22 has one club-season at -125억 (one season, then it recovers).
- With the old cutoff (first run, `-3000*ecoIdx`), seed 22 had 4 club-seasons under -100억 with a 3-season streak (고양 스톰). The nominal cutoff removed it.
- clubHist shrinks by about 1.4–1.5 MB per save.
