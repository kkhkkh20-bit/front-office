# Long-save inbox crash (cafe 12-12, iPhone Safari, ~75 seasons)

Branch `long-save-crash-1212-ready`. Report: every inbox decision on a ~2100 save kills the Safari tab
("문제가 반복적으로 발생했습니다" = WebKit killed the page, usually memory).

## Cause
An inbox decision (`mailAct` → `evPick`) ends in `save()` (debounced autosave). The autosave held, at once:
- `_svJ`: the whole previous save text, kept for the "unchanged" check (permanently, 2 bytes/char for Korean text);
- a new whole text from `prepG()`;
- its copy posted to the save Worker;
- in the Worker, `svcPack(j,true)` (12-12 save size): `JSON.parse` of the whole save, the packed text, a second whole parse and a
  second whole text for the round-trip check.
The click itself (evPick + renders) was ~250-330 ms at 4x; the memory spike came from the save.

## Fix (no game-rule change)
1. Autosave posts G to the Worker one top-level key at a time (`packPartsWorker`, all posts in one synchronous call = one consistent
   state). The Worker packs (`svcPiece`: per-piece svcEnc + round-trip check), fingerprints and deflates each piece as it arrives.
   Same packed text as `svcPack` (G's top level never takes a table shape; `svcTop` checks, else plain). A piece that does not round-trip
   fails the job and the page saves on its own thread (`packPartsSync`, fflate streaming, same pieces).
2. "Unchanged since last save" keeps `svcHash` (64-bit + length, streaming) instead of the text: `_svJ` is now a fingerprint.
   `svMark` (boot) hashes piece by piece (`gFp`). Hash functions live in ui/runtime/00_core.js (tests load core without the engine).
3. `linkMap` and `mailStatus` reuse their result within one render pass (same `UI._rN` and G; outside a render they recompute).
   linkMap listed every player and the whole archive on each call; mailStatus ran several times per mail per render.
4. `pitchLedgerTrim` (46f): `G.pitchY`/`G.batPY` keep the last 20 seasons (~150 KB/season, display-only: pitch-type tables and the
   percentile card already treat a missing season as "no data"). On load (migrateDraft) and at year turn, after `chronSummarize`
   (existing 30-season club chronicle summary). RNG-free, idempotent.

## Measurement
Tools: `tools/perf-long-save-1204.cjs` (real autopilot run, seed 7, snapshots s1-s12, sizes logged to s17),
`tools/synth-long-save-1212.cjs` (pads a real snapshot's growing books to ~75 seasons, profiling only),
`tools/perf-inbox-action-1212.cjs` (headless Chromium 390x844: one inbox decision clicked like a player, CPU 4x throttle; peak = renderer
process VmHWM, main thread + save Worker + DOM).

Real growth (JSON): s1 12.0 MB, s6 24.0, s12 30.7, s17 36.1 (~1 MB/season after s9: clubHist, arch, pitchY 123 KB, players' hist, plog, batPY).
75-season stand-in: s12 padded to 75 seasons = 68.1 MB.

Inbox decision, 390x844, CPU 4x, 4 actions each (renderer RSS in MB; times in ms):

| save | build | peak RSS | peak over idle | JS heap after | click | save main-thread | save done |
|---|---|---|---|---|---|---|---|
| 68.1 MB (75 seasons) | main 0708dabc | 1723-1986 | 701-796 | 421 | 270-376 | 2318-2955 | 8.7-10.4 s |
| 68.1 MB (75 seasons) | this branch | 1039-1062 | 248-268 | 186-188 | 204-261 | 2202-2474 | 6.3-7.4 s |
| 30.7 MB (s12 real) | main | 1225-1273 | 379-399 | 256 | 265-334 | - | - |
| 30.7 MB (s12 real) | this branch (before mailStatus memo) | 939-969 | 177-222 | 137-148 | 227-346 | - | - |

The idle base is ~780-810 MB on the 68 MB save in headless Chromium (DOM + G); the spike over it is what the target measures.

## Checks
- build, check-static: OK.
- ONLY="긴 세이브 12-12" 1/1 (new test: trim + chronicle summary idempotent, RNG untouched, trimmed old save loads and plays 3 days).
- ONLY="소식함" 21/21. ONLY="11-09b" 34/34. ONLY="메일" 91/94: the same 3 fail on main 0708dabc (#852, 11-09e 스카우트 배치, 선수협 선거).
- After merging main 8585859d: build, static, 긴 세이브 1/1, 11-09b 35/35, ONLY="12-11" 130/133: the same 3 fail on main (수비 규칙 견제, 코치 풀 미지명, 선수 특성2 스카우트).
- check-same-output vs main 8585859d engine (BASE_ENGINE; stored baseline is stale vs main): PASS quick and FULL=1.
- check-save-pack-1212, check-perf-save-1118, check-save-idb, check-save-orphan-1121: pass. check-save / -slots / -failure /
  -actions-676 / -store-682: same results as main (pre-existing failures).

## Not done / notes
- The autosave still stringifies all of G on the main thread (~2.2-2.6 s at 4x on the 68 MB save, same as before); it is debounced
  (0.7-3 s idle) so it does not run inside the click. Incremental saves would need dirty tracking of G.
- Other books still grow without a cap by design (records): arch, clubHist essential kinds, psSer, allStars, awards, history.
