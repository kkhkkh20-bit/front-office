# Injury frequency, 2026-12-11

## Change

- The ordinary and extra minor injury bands both use 74% of the 12-10 risk. The minor band remains 1.9 times the ordinary threshold. Diagnosis weights and relative rarity of serious types stay as before. The same frequency factor applies to chance-based contact injuries.
- The club multiplier is 1 while fewer than three first-team players are out, 0.70 at three, and 0.45 at four or more. An open first-team diagnosis can still count after the player is removed from the active roster. The rule uses the affected club for AI and user teams.
- The ordinary check still consumes one main RNG draw. The check, diagnosis, duration and contact keys are unchanged. World generation keeps its legacy path. There are no save migrations.

## Measurement

The baseline is the unmodified worktree at 94278e46b, which includes the 12-10 minor-band reduction. The scratch runner uses the seeded normal day-advance workflow from the same-output guard. Seeds 11, 22 and 33 each contribute their first regular season. Seed 33 continues through two winters and two more regular seasons.

A first-team injury is a diagnosis attributed to a regular-season first-team game. Days lost are injured player-days within the observed regular season for these diagnoses, counted once per player per day. For the cluster rate, each club's opening-day starting hitters, rotation and first four relievers form its regulars cohort. The cluster count is the number of sampled club-days with at least four of those players simultaneously injured, including injuries from other contexts.

The local runner and raw data are in artifacts/ (injury-sim-1211.cjs, injury-{before,after}-{11,22,33}.jsonl, summarize-injury-1211.cjs).

### Fixed-workload season check

A separate paired simulation used the production injury checks, decision keys, diagnosis selection and recovery-length factors over 144 simulated game workloads per club and season. It used fixed 10-club rosters and prescribed game appearances, baseline medical settings, and calendar recovery. It omits batted-ball simulation, roster transactions, off-field injuries and offseason player turnover, so the figures estimate the balance change under those workloads. Seed 33 retains player ages and diagnoses across its three seasons.

| Sample | Injuries per club, mean (min–max), before → after | Days lost per club, mean (min–max), before → after | Club-days with 4+ regulars out, before → after |
| --- | --- | --- | --- |
| Seed 11, 2026 | 17.2 (9–24) → 11.0 (5–16) | 457.4 (208–651) → 308.8 (129–432) | 301 → 70 / 1,680 |
| Seed 22, 2026 | 18.7 (13–30) → 10.6 (5–17) | 494.0 (307–787) → 303.2 (102–475) | 394 → 45 / 1,680 |
| Seed 33, 2026 | 17.6 (11–31) → 11.0 (7–16) | 475.1 (300–814) → 307.8 (186–456) | 279 → 33 / 1,680 |
| Seed 33, 2027 | 16.1 (10–22) → 10.7 (5–14) | 456.7 (262–842) → 307.4 (97–551) | 218 → 35 / 1,680 |
| Seed 33, 2028 | 15.9 (9–22) → 10.7 (7–14) | 456.3 (262–618) → 344.7 (226–444) | 227 → 12 / 1,680 |
| Three first seasons | 17.83 (9–31) → 10.87 (5–17) | 475.5 (208–814) → 306.6 (102–475) | 974 → 148 / 5,040 (19.33% → 2.94%) |
| Seed 33, three consecutive seasons | 16.53 (9–31) → 10.80 (5–16) | 462.7 (262–842) → 320.0 (97–551) | 724 → 80 / 5,040 (14.37% → 1.59%) |

The fixed-workload injury reduction was 39.1% in the three first seasons and 34.7% over the continuous run. In the three first seasons, diagnosis counts by recorded duration were 97 → 62 under 15 days, 386 → 223 at 15–59 days, 39 → 32 at 60–179 days, and 13 → 9 at 180+ days. Across the continuous run, 180+ day diagnoses remained at 10.

The fixed-workload runner and raw files are in artifacts/ (injury-workload-1211.cjs and workload-{before,after}-{11,22,33}.jsonl). Its days lost include carryover injuries in the three-season run.

<!-- BEGIN SEASON RESULTS -->

### Season results

| Sample | Version | Club-seasons | Injuries per club, mean (min–max) | Days lost per club, mean (min–max) | 4+ out, club-days | Clubs with 4+ out at least once |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Seed 11, 2026 | before | 10 | 12.80 (7–19) | 322.90 (128–664) | 53/1750 (3.03%) | 4/10 |
| Seed 11, 2026 | after | 10 | 9.20 (6–15) | 240.50 (132–490) | 40/1750 (2.29%) | 2/10 |
| Seed 22, 2026 | before | 10 | 13.00 (8–22) | 335.90 (159–620) | 35/1750 (2.00%) | 4/10 |
| Seed 22, 2026 | after | 10 | 8.20 (3–15) | 208.10 (53–371) | 0/1750 (0.00%) | 0/10 |
| Seed 33, 2026 | before | 10 | 15.40 (10–26) | 422.00 (211–887) | 85/1750 (4.86%) | 7/10 |
| Seed 33, 2026 | after | 10 | 9.90 (6–14) | 258.00 (133–358) | 3/1750 (0.17%) | 1/10 |
| first seasons | before | 30 | 13.73 (7–26) | 360.27 (128–887) | 173/5250 (3.30%) | 15/30 |
| first seasons | after | 30 | 9.10 (3–15) | 235.53 (53–490) | 43/5250 (0.82%) | 3/30 |

- first seasons: injuries -33.74%. Severity counts (under 15 / 15–59 / 60–179 / 180+ days) were 119 / 249 / 29 / 15 before and 80 / 169 / 15 / 9 after.

<!-- END SEASON RESULTS -->

<!-- BEGIN MATCH FIXTURE RESULTS -->

### Full first-team schedule, lightweight world

| Sample | Version | Club-seasons | Injuries per club, mean (min–max) | Days lost per club, mean (min–max) | 4+ out, club-days | Clubs with 4+ out at least once |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Seed 11, 2026 | before | 10 | 21.40 (18–28) | 520.00 (350–675) | 326/1750 (18.63%) | 9/10 |
| Seed 11, 2026 | after | 10 | 13.10 (9–18) | 316.10 (161–455) | 64/1750 (3.66%) | 4/10 |
| Seed 22, 2026 | before | 10 | 18.00 (11–28) | 441.80 (252–624) | 180/1750 (10.29%) | 6/10 |
| Seed 22, 2026 | after | 10 | 12.10 (9–16) | 301.30 (170–475) | 22/1750 (1.26%) | 4/10 |
| Seed 33, 2026 | before | 10 | 24.30 (16–33) | 562.40 (356–673) | 339/1750 (19.37%) | 10/10 |
| Seed 33, 2026 | after | 10 | 15.20 (7–21) | 348.60 (76–580) | 36/1750 (2.06%) | 5/10 |
| Seed 33, 2027 | before | 10 | 22.60 (14–33) | 545.10 (311–759) | 304/1750 (17.37%) | 8/10 |
| Seed 33, 2027 | after | 10 | 12.90 (4–18) | 385.70 (73–652) | 102/1750 (5.83%) | 5/10 |
| Seed 33, 2028 | before | 10 | 23.50 (18–35) | 593.00 (485–855) | 377/1750 (21.54%) | 10/10 |
| Seed 33, 2028 | after | 10 | 13.90 (10–19) | 398.40 (244–512) | 43/1750 (2.46%) | 4/10 |
| first seasons | before | 30 | 21.23 (11–33) | 508.07 (252–675) | 845/5250 (16.10%) | 25/30 |
| first seasons | after | 30 | 13.47 (7–21) | 322.00 (76–580) | 122/5250 (2.32%) | 13/30 |
| three seasons | before | 30 | 23.47 (14–35) | 566.83 (311–855) | 1020/5250 (19.43%) | 28/30 |
| three seasons | after | 30 | 14.00 (4–21) | 377.57 (73–652) | 181/5250 (3.45%) | 14/30 |

The runner (artifacts/injury-fixture-1211.cjs) uses the real calendar and simGame/applyGame for all 144 first-team games per club, with daily recovery and automatic lineup changes. It skips the historical season, Futures games and offseason transactions. Player age and unresolved injuries carry over between seasons.
- first seasons: injuries -36.58%. Severity counts (under 15 / 15–59 / 60–179 / 180+ days) were 154 / 409 / 43 / 31 before and 107 / 246 / 26 / 25 after.
- three seasons: injuries -40.34%. Severity counts (under 15 / 15–59 / 60–179 / 180+ days) were 173 / 440 / 47 / 44 before and 87 / 259 / 43 / 31 after.

<!-- END MATCH FIXTURE RESULTS -->

## Verification

- Static check passed.
- The full new-game state hash and main RNG matched the checked-in baseline at 1,511,372 calls.
- The new 12-11 injury rule filter passed both tests.
- The existing contact injury rule passed, including its main RNG and event-only checks.
- The bare bash build hit esbuild's sandboxed ancestor lookup. With the workspace resolver preloaded, bash build.sh and bash build.sh --engine-out dist/engine.js both passed using the current core and 3D sources.
- The 11-09b and broad injury rule filters were started. Final counts are pending.
