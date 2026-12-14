# Save size 12-12 (branch save-size-1212-ready)

Owner 12-12: one slot ~12.7 MB in a long save (cafe screenshot, year 2076, 7 slots = 86.5 MB). Goal: much smaller slots, nothing visible lost.

## What was done
- `src/engine/runtime/00z_save_pack.js` (new): `svcPack`/`svcOpen`. Before deflate, lists of objects with the same keys are stored as
  tables (key-order shapes + one array per key): arrays of >=4 objects, maps of >=20 objects (players, arch), maps of arrays of objects
  (clubHist, plog.p), and nested row lists (every player's `hist` in one table). Decode rebuilds the exact objects, key order included:
  `JSON.stringify(svcOpen(JSON.parse(svcPack(j)))) === j`. Any key containing U+0001 or `__proto__` keeps the plain text.
- `00_core.js`: `packJ` (sync), the save Worker (`packJAsync`, also verifies the round trip and falls back to plain if it ever differs),
  and the main-thread CompressionStream fallback all write the packed layout; `unpack` decodes. LZ fallback stays plain.
- `01_layout.js importText`: decodes too (cloud copies carry the slot's deflate bytes, so they are packed).
- Restore points, slot copies, device transfer, ladder reads, ft-migrate all go through `packJ`/`unpack`: covered. File export / code copy
  stay plain JSON (LZ base64) for compatibility.
- **G is not changed.** No migration needed: an old slot is read as before and is written packed on its next save (auto-save after any
  progress). Same-output therefore identical by construction (the engine never calls these functions).
- Compatibility: a tab still running an older build cannot read a packed slot (it reports it as unreadable, same as any newer-format
  save); a reload fixes it. Old builds downloading a packed cloud copy show the existing "새 버전에서 저장한 기록이면 새로고침" message.

## Measurements (slot bytes = deflate x 16/15, what the slot list shows)
Headless autopilot runs (`tools/perf-long-save-1204.cjs`, current main engine), snapshot on Jan 1 after season n:

| snapshot | year | JSON MB | slot before | slot after | cut | biggest keys (deflated KB, before) | player fields (deflated KB) |
|---|---|---|---|---|---|---|---|
| seed 7, 1 season | 2027 | 11.1 | 2.51 | 1.76 | 30% | players 1261, ovr 247, games 159, amF 62, wps 59, clubHist 41 | hist 148, gl 134, spr 119, vs 47, sprP 34 |
| seed 11, 1 season | 2027 | 11.3 | 2.53 | 1.77 | 30% | players 1255, ovr 264, games 166, amF 62, wps 59 | hist 147, gl 134, spr 121 |
| seed 7, 3 seasons | 2029 | 15.9 | 3.79 | 2.58 | 32% | players 2005, ovr 402, games 166, clubHist 98, amF 86 | hist 318, gl 149, spr 134, sprP 110 |
| seed 11, 3 seasons | 2029 | 15.7 | 3.72 | 2.55 | 32% | players 1960, ovr 402, games 154, clubHist 95 | hist 317, gl 142, spr 130, sprP 120 |

Seed 23 and the 10-season run of seed 7 were stopped (PC limit of 2 heavy jobs, checks had priority). Long curve from existing
snapshots instead (12-08 format, 10 clubs, `fo-perf-art/long`, `long2`; 12-10 format with expansion to 16 clubs, perf-long-1210):

| seasons | year | JSON MB | slot before | slot after | cut |
|---|---|---|---|---|---|
| 1 | 2027 | 10.3 | 2.29 | 1.62 | 29% |
| 5 | 2031 | 18.3 | 4.32 | 2.90 | 33% |
| 10 | 2036 | 22.9 | 5.45 | 3.58 | 34% |
| 15 | 2041 | 25.9 | 6.33 | 4.14 | 35% |
| 20 | 2046 | 29.9 | 7.25 | 4.78 | 34% |
| 25 | 2051 | 33.5 | 8.11 | 5.35 | 34% |
| 30 | 2056 | 36.4 | 8.75 | 5.86 | 33% |
| 6 (16 clubs) | 2032 | 25.5 | 6.04 | 3.96 | 34% |
| 26 (16 clubs) | 2052 | 34.7 | 8.37 | 5.52 | 34% |
| 29 (16 clubs) | 2055 | 39.4 | 9.51 | 6.29 | 34% |

All snapshots round-trip byte-identical. Growth per season (26->29, 16 clubs, deflated): arch +84 KB, clubHist +42 KB, players' gl/hist/
injHist/spr ~+50 KB, plog +9 KB. At 29 seasons: players 3.77 MB (hist 710 KB, of which dz/qp/qb/fd/qx/qy ~400 KB), arch 1.33 MB (rows 1.07 MB),
clubHist 0.98 MB, ovr 0.72 MB.

## Why not half
Every big grower is read by a screen or rule: arch rows (retired career cards, season leaderboards incl. OAA/Savant per season, awards),
clubHist (club chronicle; `source` is a dedupe key), injHist.hospB (hospital logic), sprP (last-season spray toggle), ovr.A (past overseas
rosters). gl/spr/vs/spl are already one season (+ previous). Measured lossy options on top of packing (29 seasons): drop arch Savant/defense
detail (dz/qb/qp/qx/qy/fd) -8%; drop last-season spray -2%. Both remove visible data, so left for the owner. Float rounding: -3% (WAR/ratings
feed rules), skipped. Delta coding / transposing number arrays / deflate level 9: <=2%, skipped.

## Time
Browser, 3-season save (15.7 MB JSON), busy PC: sync save (`packJ`) 3.0 s -> 3.4-4.2 s (encode cost mostly offset by deflating less text);
Worker auto-save off the main thread; load (`unpack`) 1.1-1.4 s incl. decode. Daily engine time unchanged (G untouched; boxSnap /
settlementUndo not touched). Per-season engine time before = after for every season (the engine never calls the packer; same-output
identical), so the 98 s -> 262 s later-season slowdown is NOT addressed here. Growing data that daily/weekly code scans (from
perf-long-1210 profiling, not re-measured here): G.arch (+84 KB/season deflated; archP lookups in club figures, record pools such as
bxPool walk all arch rows), players' hist rows (career/WAR/record pools), G.plog (move/staff log; walked per club in clubFigures),
G.ob (people outside baseball; scanned inside loops), G.clubHist/chron (chronicle sources), feats (attendance star power), AI trade
search packages. Left for the follow-up perf session on top of this branch.

## Checks
`tools/check-save-pack-1212.cjs` (SAVE=<snapshot>): sync, Worker, fallback, old deflate and LZ bodies all byte-identical; rule test
`[저장 크기 12-12]`.
After merging origin/main e6082bbe6: build ok; check-static ok; `[저장 크기 12-12]` pass; check-save-pack-1212 PASS (34.7% smaller);
ONLY="11-09b" 28/28; check-same-output vs main engine (BASE_ENGINE) PASS; ONLY="12-11" 129/131: the 2 failures
(`[post-review 12-11 미국직행 설득] ...막히고`, `[postreview3 12-12 #1] ...키 난수로`) also fail on clean main e6082bbe6. They are old tests
replaced by review6 12-12, whose new versions pass.
