# Calendar speed and late careers | 2026-12-14

Follow-up to [Long-career performance](perf-1214.md). Compare with main `6c3ea696d`. Release candidate `47a53bd87` includes the editor, roster, coaching and theme updates. Its unmodified comparison site built to `12643538679d4f81`, the same asset build as the deployed comparison revision. The game still simulates every match. These controls have no effect on the rules or on another device using the same slot.

## Controls and behavior

- Open **진행하기 ▾ → 진행 속도 · 주요 일정** or **게임 설정 → 진행·알림** (진행 on phones). The local key `danjang-adv-fast` stores 0 (기본, default), 1 (빠른 진행) or 2 (화면 우선).
- 기본 uses the original calendar strip and pacing. 빠른 진행 reduces the delay between dates, shows up to five recent results and yields to browser input between games and other parts of a busy day. Each yield releases the roster scope. Only completed days may trigger an autosave. Stop, Space and Esc finish the current day before leaving the strip.
- 화면 우선 runs the same engine in a dedicated worker for week, month, FA and date targets at least a week away. The worker sends a small progress view every day and hands back complete states periodically and at the end. Starting the worker and copying a large career can cost time and memory. Shorter requests, low-memory device hints, unsupported workers, custom random sources and pending transaction retries use the local route. A cold start can be cancelled without advancing a day.
- The worker has no slot writer. The page checks the game, slot, day and random source before accepting a state, preserves the game root, resets caches, then uses the regular save queue. If a transaction left a retry tape, the state and tape travel together so their references survive. The seeded cursor transfers without a draw. An ordinary unseeded game still draws from the runtime's native random source. An interrupted worker can only recover the latest complete state it returned. A save during worker play asks it to stop, then writes the completed result. Let this finish before closing the tab.
- A slot remains a full independent backup. The compression worker caches verified encoded sections for 60 seconds of inactivity, bounded by a text and byte budget of 16, 32 or 56 MiB depending on the device memory hint. Raw text, section name, separator and packing mode must all match. All sections still contribute to the fingerprint and final compressed stream. Equal-length edits, deletion and reordering are covered.
- Regular daily work reuses fixed-roster queries, the farm priority list and unchanged staff spells. The cache checks the actual events, seats and historical results. Playoff and signing recovery capture the affected players and mutable ledgers while keeping independent competition archives shallow. Settlement and regular tiebreaks retain their wider snapshots.

## Reproduction

Use `bash build.sh`, `bash build.sh --engine-out dist/engine.js` and `node tools/check-static.js`. Keep a separate engine and split site built from the comparison revision. Run each check on its own.

- `FOREIGN_MARKET_BASE_ENGINE=/path/to/old.js node tools/check-foreign-market-baseline-1124.cjs` and `FULL=1 BASE_ENGINE=/path/to/old.js node tools/check-same-output.cjs` compare with that revision directly.
- `ONLY="빠른 진행 12-14" JOBS=2 node tools/check-logic.js` checks resumable simulation, roster changes, staff history, random state and rollback.
- `node tools/check-fast-progress-1214.cjs` runs the standalone UI. Set `SITE_DIR` to a built split site to exercise its engine URL as well. Set `CHROMIUM_EXECUTABLE_PATH` and optionally `SHOT_DIR`. Use `node tools/check-incremental-save-1214.cjs` for codec and concurrency coverage.
- For a long-career engine run, pass the same local save via `MEASURE`, one `ENGINE` at a time and distinct `DUMP_AFTER` paths to `node tools/perf-long-save-1204.cjs`. Use `DAYSN=31` in season and `TO_NEW_YEAR=1` after the regular season. Compare the final files byte for byte.
- To benchmark the actual date control, use `CHROMIUM_EXECUTABLE_PATH=/path/to/chromium SAVE=/path/to/raw.json SITE_DIR=/path/to/new/site BASE_SITE=/path/to/old/site RUNS=3 DAYS=7 node tools/perf-calendar-1214.cjs`. Each run uses a separate browser context, opens the calendar and lets autosave settle. The comparison uses SHA-256 over the entire unpacked slot with only `amBootMs` normalized. Mode order alternates between runs.

## Measurements

Local Linux, Chromium 156, 1366 × 768. The same migrated club 6 save had 20 seasons of history, 12 teams and 1,940 players. Date requests use a seed and delegated decisions on a copy. No club records or historical rows are discarded. Timing includes the date control, progress strip and final result screen. The longest gap between animation callbacks includes launch and the final redraw. The time to a saved slot also includes settling the autosave queue. It excludes rereading and hashing the slot.

### Browser

| Seven days, three runs per mode | Median to results | Median worst frame gap | Median frame callbacks | Median to saved slot |
|---|---:|---:|---:|---:|
| Comparison, 기본 | 11.286 s | 3.070 s | 42 | 19.486 s |
| 빠른 진행 | 9.195 s | 0.679 s | 56 | 16.727 s |
| 화면 우선 | 20.145 s | 2.238 s | 706 | 27.249 s |

All nine slots had the same SHA-256 and next draw. 빠른 진행 shortened median time to results by 18.5% and the median worst frame gap by 77.9%. The host varied from 10.69 to 15.74 s for the comparison build alone. The separate worker kept frames arriving during simulation but its startup and full-state transfers made a week slower. Use 빠른 진행 first if elapsed time or memory matters.

On the 390 × 844 Chromium touch viewport, a single seven-day run in each mode also matched on the saved state and next draw. Time to results was 10.66 / 10.04 / 18.66 s, and the worst gap was 3.24 / 0.52 / 2.24 s, in the order above. Sampling the largest browser renderer's RSS every 80 ms gave 974 / 974 / 1,219 MiB. The browser can use several processes. This is a desktop browser with a mobile viewport, so physical phones may differ.

A 30-day date request with the essential stop policy advanced 25 days on every run, then stopped at the same point. All nine normalized slots and next draws matched. On this range 빠른 진행 cut the median to results by 14.1% and the median worst frame gap by 67.6%.

| 25 days reached, three runs per mode | Median to results | Median worst frame gap | Median frame callbacks | Median to saved slot |
|---|---:|---:|---:|---:|
| Comparison, 기본 | 32.095 s | 3.794 s | 137 | 38.684 s |
| 빠른 진행 | 27.576 s | 1.229 s | 183 | 33.579 s |
| 화면 우선 | 34.351 s | 1.709 s | 1,611 | 41.258 s |

With ordinary stop conditions, both a date request and the week button stopped after two days in this save. Within each request the three modes agreed on the day, unpacked save fingerprint and next draw.

A separate 30-day run from 2045-10-06 to the FA stop on 2045-11-05 also matched in all modes. Time to results was 32.16 / 26.39 / 34.46 s in the same order as above. The worst gaps were 5.28 / 5.14 / 1.83 s. The original run spent 5.23 and 4.03 s on October 31 and November 1. Large settlement transactions still block local play. Running them in a worker can help here, at the expense of copying the state. This is one run per mode.

### Calendar recheck after integration

The previous live title, `bc5718cd0`, and its candidate `e19a3a0fe` contributed one week per mode. After the Continue fix the live `b341f9e48` (build `166b06c30d419390`) and `9cb5b1dbf` (build `dd594f33298bf587`) contributed three further weeks per mode. The two comparison engines were identical byte for byte, as were the two candidate engines. The only game change between the two pairs was the title screen's displayed club name. Each of the 12 unpacked saves and next draws matched the earlier nine.

| Seven days, four runs per mode | Median to results | Median worst frame gap | Median frame callbacks | Median to saved slot |
|---|---:|---:|---:|---:|
| Comparison, 기본 | 14.092 s | 3.478 s | 42 | 23.046 s |
| 빠른 진행 | 11.579 s | 0.788 s | 65.5 | 19.541 s |
| 화면 우선 | 21.043 s | 3.366 s | 768.5 | 29.335 s |

Median results arrived 17.8% sooner and the worst frame gap fell by 77.3% in 빠른 진행. The first recheck took 12.70 s in 기본 and 13.73 s in 빠른 진행, with worst gaps of 3.40 and 1.21 s. Timing depends on machine load and the work due each day.

### Repeated save compression

On a migrated copy of roughly 39.36 million JSON characters, timed `packPartsWorker()` through resolution in standalone Chromium. Each build packed six snapshots in sequence, checking the fingerprint and an exact text round trip each time. Both sets had equal encoded lengths per update.

| Edit | Samples per build | Previous median | Candidate median | Median input characters reused |
|---|---:|---:|---:|---:|
| Cold worker | 1 | 4.340 s | 4.553 s | 0 |
| Tiny top-level marker only | 3 | 4.152 s | 2.419 s | 21,015,581 |
| Marker plus in-place salary | 2 | 4.030 s | 3.390 s | 7,099,875 |

The repeated small edit benefited most, at 42% less time. Changing a player caused the full player section to be repacked, with a 16% drop in overall time. The first observation was slightly slower. These numbers exclude the idle delay, database write and subsequent readback.

### Engine isolation

For comparison `f6d1c1052` and candidate `22dc6cd07`, the exact same late-career snapshot was loaded on each side with Node 24.22.3. The output files matched byte for byte after 31 regular-season days and after all 87 steps from postseason to New Year. The latter used 293,976 main draws and next draw 0.2958629294298589. These are single paired observations on a shared host.

| Measurement | Comparison | Candidate |
|---|---:|---:|
| 31 days in season | 62.6 s | 60.7 s |
| Postseason | 21.0 s | 14.5 s |
| Offseason | 67.7 s | 75.4 s |
| Whole winter | 88.7 s | 89.9 s |
| Whole winter peak process RSS | 1,752 MiB | 1,534 MiB |

The engine used less peak memory on this run. Total winter time was similar. Calendar responsiveness and end-to-end simulation time should be measured separately.

A separate failure-injection pass threw after the simulated playoff game or the signing commit and compared the pre-operation JSON and game root identity before retry. Replaying all 17 playoff games and 22 signing failures in the 87-step run produced the same output file and next random draw. The higher memory and time of the injected run are excluded from the timing table.

## Regression coverage

- Compared `47a53bd87` with `6c3ea696d` using the actual engines. Seeds 11, 22 and 33 matched on the whole save and draw count at all eight stages through next opening day. The next draw matched at the end of each run. The separate new-game check also matched (1,511,372 calls).
- The 19 rule filters run during integration passed 265 checks in total, including repeated coverage where filters overlap. They were `빠른 진행 12-14`, `성능 12-14`, `11-09b`, `12-11`, `코치 순환 12-14`, `QC 12-14`, `정상 RNG`, `정상난수`, `PS원자`, `FA시상원자검수`, `결산재시도검수`, `재처리검수`, `가을일정검수`, `재정난 판매`, `AI 거래 한도`, `운영 방향 보강`, `보강 트레이드`, `AI 트레이드` and `2군 선발`. Also checked `12-14 에디터` and the expanded `코치 순환` after their respective integrations. The module, account guard, cloud, confirmation and transfer suites passed 30 Node tests.
- Ran Chromium on the standalone build and the split site. Speed choices, guide mail, day and worker stops, broadcast guard, fallback, intermediate checkpoints, retries, stale replies and manual saves passed. Reviewed the calendar, speed dialog, settings and neighboring inbox at 1366 × 768 and 390 × 844.
- Calendar progress, counts, plans, selection, continue, top bar, settings, save queue, pack, incremental sections, actions, slots, store, failures, tabs, writer lock, IndexedDB, safety, import, transfer and split site checks passed. Calendar selection and top bar needed the current navigation paths. The first settings run timed out in screenshot capture. Both layouts passed on rerun, and the speed UI check captured the settings screenshots separately.
- The measurements describe this career and host. Physical phones and the unfiltered rule suite were outside this run. Full-state transfer, a single costly match and the final screen render can still delay input.

## Live integrations

- `81d3ace43` integrates through `737be74a4` (comparison asset build `7ea7aea42fc03fb8`), including pre-hire roster preview, front office descriptions, the 16-club scenario and mobile editor. The full initial state, the calendar rule filter and `league16 12-14` passed.
- On a seeded 16-club start (seed 1214, club 14, six new clubs), delegated 160 days to opening + 3 using the comparison engine. A seven-day run on this save exposed an early first-year guide stamp on a silent approval. The approval could call save before a fast run even started. Moved day hooks to completed dates and retained normal first-day processing for the rare approval that bundles messages into a receipt. Added browser regressions for both kinds of prompt.
- Rerunning the 16-club week produced the same full slot hash (`5249fe3ebdb0de5c…`) and next draw for the comparison, fast and worker modes. In this single pass, time to results was 14.74 / 11.24 / 11.04 s and the worst gaps were 4.08 / 0.87 / 0.93 s. This save had much less history than the 20-season run.
- In an isolated Chromium 156 reproduction, directly sorting the nine club IDs with the historical random comparator could alternate between 17 and 12 draws as the function warmed up. Both modes could exhibit this on repeated replays. `79a4bfe65` keeps the native sort and existing comparator through `Reflect.apply` at ten legacy sites so the call uses the generic runtime implementation. No extra draws or replacement shuffle. The browser regression checks 12,000 repeated orders and the next draw against a fresh call. Different engines may still select different native sorting algorithms, so comparisons use the same runtime.
- The 16-club week after both corrections matched the same reference slot again. Times were 10.53 / 8.68 / 9.97 s, with worst gaps of 3.19 / 1.03 / 0.89 s. This gives an indication of timing variance on the host.
- The integrated calendar on `3f4130df2` repeated the interrupted-week setup, then replayed the disputed week six times in the same page with alternating local modes. All six matched on daily draw counts, games, next draw and full save. April 1 consumed 24,842 draws in each pass. The expanded desktop and mobile UI check also covers the worker.
- `e19a3a0fe` carries the scouting and chart corrections from `bc5718cd0`. Rechecked the complete initial state against that exact baseline. The staff market harness was missing the limit chip and staff identity helpers on both builds. Loading the real shared components retained every assertion and all 19 cases passed.
- Compared `e19a3a0fe` with the live `bc5718cd0` (`ac7fee0c79928da7`). The same-output check matched all 15 checkpoints through opening + 40 for three seeds and the following draws. The 19 staff cases, approval and save queue suites, independent save packing, appointment rosters, header navigation and phone editor controls passed.
- `9cb5b1dbf` preserves the latest Continue label fix. The bundled site, static checks, new game presentation, scenario Continue, multi-tab slot selection and save safety passed at 1366 × 768 and 390 × 844 where applicable. `정상 RNG` (2), `정상난수` (7), `코치 순환` (5), `league16 12-14` (1) and `11-09b` (42) passed on the same engine.
