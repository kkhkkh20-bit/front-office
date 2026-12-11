# First-team fatigue and rest, 2026-12-11

Working tree: `fatigue-1211`. Measurement baseline: `9d20fbb02` with the 12-11 injury cut already applied. The engine sources at this baseline match the local `origin/main` ref `b60543e39`.

## Rules

- First-team appearances accumulate the existing `p.fat`: consecutive starts, catching, venue changes and consecutive road games, second games of doubleheaders, extra innings, and relief workload. Unused first-team players and clubs without a game get faster daily recovery, including during the All-Star break. Existing facility and training recovery factors still apply.
- The performance cost uses the existing fatigue adjustment to ratings. Medical risk grows with fatigue, and a pitcher's carry-over fatigue counts more than acute workload from a single appearance. Explicit contact exposures, injury decision keys, the single main draw in the injury check, and the 12-11 injury cut stay in place.
- The game plan defaults to 보통. Explicit 적극, 보통 and 최소 policies use the same thresholds on every club. With no explicit policy, AI managers choose according to their rest preference. A player menu can request seven calendar days of rest, subject to available replacements.
- Optional fields use defaults when absent, including in prior saves. The rules do not write those fields during world construction.

## Calibration

`tools/check-fatigue-season-1211.cjs ENGINE SEED SEASONS [baseline|normal|active|minimal]` reports each club separately. The `FATIGUE_FIXTURE=1` mode plays the full 144-game schedule in a lightweight world with regular-season recovery and roster decisions. The standard mode advances the normal game calendar. For a paired policy comparison, the policy argument applies the same choice to every club.

An injury counts when an actual regular-season first-team game produces a recorded diagnosis. Days lost count injured player-days within the observed regular season, once per player per day for that season's diagnoses. Fatigue groups at diagnosis are below 30, 30–59, and 60 or above. Rested starts count a regular's rest substitution when the player did not start elsewhere on the field. Runs come from completed games.

### Results across the three first seasons

| Policy | Club-seasons | Injuries | Per club | Days lost | Low / medium / high | Rested starts | Batting rating points lost to replacements | Runs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline | 30 | 404 | 13.47 | 9660 | 190 / 197 / 17 | — | — | 23711 |
| normal | 30 | 294 | 9.80 | 6874 | 36 / 196 / 62 | 5462 | 26059 | 23196 |
| active | 30 | 255 | 8.50 | 6051 | 55 / 171 / 29 | 6194 | 28902 | 23539 |
| minimal | 30 | 352 | 11.73 | 8135 | 35 / 154 / 163 | 4749 | 22925 | 23394 |

### Results including the second consecutive season for seed 33

| Policy | Club-seasons | Injuries | Per club | Days lost | Low / medium / high | Rested starts | Batting rating points lost to replacements | Runs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline | 40 | 533 | 13.325 | 13343 | 248 / 261 / 24 | — | — | 31302 |
| normal | 40 | 400 | 10.00 | 9406 | 48 / 268 / 84 | 7170 | 34800 | 30915 |
| active | 40 | 361 | 9.03 | 8721 | 85 / 230 / 46 | 8105 | 39193 | 31210 |
| minimal | 40 | 468 | 11.70 | 11123 | 49 / 198 / 221 | 6066 | 29351 | 31018 |

Across the first three seasons, 적극 reduced injuries by 27.6% relative to 최소. Across all four seasons, 보통 reduced first-team injuries by 25.0% from the matched baseline. 적극 reduced injuries by 22.9% and days lost by 21.6% relative to 최소. The cost was 2,039 additional rested starts across 40 club-seasons. Batting rating points compare the actual replacement with the regular at the same position, summed over the starts that changed. Runs reflect injury availability, fatigue and the lineups together. In 보통, 352 of 400 diagnoses (88%) occurred at fatigue 30 or higher. The same band accounted for 285 of 533 diagnoses (53.5%) in the baseline.

### Per club

Each cell gives injuries / days lost / fatigue split (low-medium-high). Club IDs are the engine team IDs.

#### Seed 11, 2026

| Club | Baseline | 보통 | 적극 | 최소 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 14 / 292 / 4-9-1 | 14 / 236 / 2-7-5 | 11 / 148 / 3-8-0 | 18 / 342 / 2-7-9 |
| 1 | 13 / 313 / 8-5-0 | 8 / 120 / 1-7-0 | 4 / 58 / 2-2-0 | 10 / 192 / 3-5-2 |
| 2 | 9 / 284 / 5-4-0 | 6 / 145 / 1-3-2 | 8 / 204 / 2-6-0 | 6 / 149 / 1-1-4 |
| 3 | 12 / 222 / 7-5-0 | 8 / 146 / 1-7-0 | 9 / 222 / 1-8-0 | 9 / 196 / 1-4-4 |
| 4 | 18 / 391 / 6-11-1 | 8 / 140 / 2-6-0 | 10 / 239 / 5-5-0 | 11 / 275 / 0-5-6 |
| 5 | 16 / 381 / 11-5-0 | 11 / 240 / 0-9-2 | 12 / 311 / 1-8-3 | 12 / 387 / 3-3-6 |
| 6 | 13 / 446 / 6-5-2 | 14 / 435 / 1-10-3 | 12 / 318 / 1-10-1 | 13 / 495 / 1-5-7 |
| 7 | 9 / 216 / 4-4-1 | 10 / 229 / 1-8-1 | 12 / 276 / 2-10-0 | 11 / 271 / 0-6-5 |
| 8 | 11 / 161 / 5-6-0 | 7 / 127 / 0-5-2 | 6 / 59 / 0-5-1 | 10 / 190 / 0-5-5 |
| 9 | 16 / 455 / 7-9-0 | 6 / 166 / 0-5-1 | 4 / 150 / 2-2-0 | 9 / 245 / 1-2-6 |

#### Seed 22, 2026

| Club | Baseline | 보통 | 적극 | 최소 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 14 / 309 / 9-5-0 | 7 / 134 / 1-5-1 | 5 / 81 / 3-2-0 | 11 / 197 / 1-3-7 |
| 1 | 12 / 293 / 7-4-1 | 12 / 208 / 1-10-1 | 4 / 131 / 0-3-1 | 16 / 275 / 1-9-6 |
| 2 | 9 / 170 / 4-5-0 | 7 / 159 / 1-4-2 | 3 / 26 / 2-1-0 | 6 / 106 / 0-3-3 |
| 3 | 12 / 319 / 5-7-0 | 10 / 209 / 0-8-2 | 9 / 234 / 0-7-2 | 12 / 245 / 0-3-9 |
| 4 | 9 / 245 / 6-3-0 | 5 / 105 / 0-4-1 | 4 / 84 / 1-3-0 | 11 / 185 / 2-4-5 |
| 5 | 13 / 237 / 5-8-0 | 8 / 176 / 1-7-0 | 4 / 65 / 1-3-0 | 11 / 238 / 1-7-3 |
| 6 | 11 / 315 / 5-5-1 | 7 / 287 / 1-5-1 | 11 / 317 / 2-7-2 | 13 / 391 / 1-5-7 |
| 7 | 16 / 475 / 9-7-0 | 15 / 297 / 2-9-4 | 9 / 261 / 1-6-2 | 17 / 386 / 1-8-8 |
| 8 | 13 / 390 / 6-7-0 | 11 / 263 / 1-7-3 | 8 / 245 / 0-6-2 | 11 / 271 / 1-5-5 |
| 9 | 12 / 260 / 7-5-0 | 9 / 297 / 0-6-3 | 8 / 179 / 4-4-0 | 9 / 247 / 1-3-5 |

#### Seed 33, 2026

| Club | Baseline | 보통 | 적극 | 최소 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 13 / 227 / 7-6-0 | 10 / 438 / 3-5-2 | 8 / 163 / 1-7-0 | 11 / 172 / 2-5-4 |
| 1 | 16 / 338 / 4-12-0 | 20 / 400 / 2-14-4 | 9 / 172 / 4-4-1 | 16 / 409 / 0-7-9 |
| 2 | 18 / 348 / 11-6-1 | 8 / 163 / 3-5-0 | 9 / 268 / 3-5-1 | 12 / 289 / 1-6-5 |
| 3 | 7 / 76 / 5-2-0 | 6 / 76 / 1-5-0 | 4 / 127 / 1-3-0 | 4 / 70 / 0-3-1 |
| 4 | 19 / 501 / 9-9-1 | 15 / 384 / 4-6-5 | 17 / 325 / 4-9-4 | 15 / 262 / 3-7-5 |
| 5 | 18 / 413 / 8-9-1 | 15 / 292 / 4-6-5 | 12 / 296 / 3-8-1 | 18 / 371 / 2-9-7 |
| 6 | 14 / 333 / 5-7-2 | 6 / 121 / 1-4-1 | 9 / 184 / 1-8-0 | 11 / 296 / 3-2-6 |
| 7 | 12 / 318 / 6-5-1 | 9 / 195 / 0-5-4 | 9 / 233 / 1-3-5 | 5 / 146 / 1-1-3 |
| 8 | 14 / 580 / 4-9-1 | 9 / 361 / 1-7-1 | 7 / 376 / 0-7-0 | 12 / 473 / 1-7-4 |
| 9 | 21 / 352 / 5-13-3 | 13 / 325 / 0-7-6 | 18 / 299 / 4-11-3 | 22 / 364 / 1-14-7 |

#### Seed 33, 2027

| Club | Baseline | 보통 | 적극 | 최소 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 9 / 191 / 5-3-1 | 9 / 150 / 3-6-0 | 8 / 319 / 3-5-0 | 11 / 286 / 4-5-2 |
| 1 | 13 / 261 / 5-8-0 | 17 / 521 / 2-9-6 | 10 / 276 / 4-3-3 | 11 / 394 / 2-3-6 |
| 2 | 12 / 557 / 7-4-1 | 12 / 196 / 2-9-1 | 12 / 255 / 4-6-2 | 8 / 142 / 2-5-1 |
| 3 | 8 / 237 / 5-2-1 | 4 / 53 / 0-4-0 | 10 / 170 / 3-6-1 | 8 / 160 / 2-2-4 |
| 4 | 22 / 634 / 10-10-2 | 11 / 295 / 2-6-3 | 15 / 362 / 2-9-4 | 16 / 315 / 1-7-8 |
| 5 | 16 / 337 / 5-11-0 | 14 / 431 / 1-12-1 | 11 / 256 / 5-5-1 | 14 / 463 / 0-8-6 |
| 6 | 13 / 433 / 8-5-0 | 8 / 132 / 1-4-3 | 7 / 241 / 1-5-1 | 13 / 441 / 0-5-8 |
| 7 | 8 / 189 / 3-4-1 | 4 / 102 / 0-3-1 | 8 / 178 / 5-2-1 | 9 / 178 / 0-2-7 |
| 8 | 15 / 448 / 4-10-1 | 13 / 382 / 1-10-2 | 15 / 357 / 2-11-2 | 9 / 272 / 1-2-6 |
| 9 | 13 / 396 / 6-7-0 | 14 / 270 / 0-9-5 | 10 / 256 / 1-7-2 | 17 / 337 / 2-5-10 |

### Standard calendar advancement

These samples used a full world, ordinary day advancement and the founding draft auto-GM setup. Each club completed 144 regular-season games. The matched seed 11 baseline averaged 9.8 injuries per club before the feature. All three first-season 보통 samples averaged 6.17 injuries per club. These calendar samples preceded the final All-Star exhibition isolation. The final engine replay of the two-season seed 33 적극 fixture matched the injury counts, days lost, exposure bands, rested starts, and runs.

| Seed | Year | Policy | Injuries per club | Injured player-days per club | Low / medium / high diagnoses |
| ---: | ---: | --- | ---: | ---: | ---: |
| 11 | 2026 | baseline | 9.80 | 274.6 | 63 / 32 / 3 |
| 11 | 2026 | normal | 5.40 | 104.8 | 13 / 40 / 1 |
| 22 | 2026 | normal | 6.60 | 187.1 | 12 / 47 / 7 |
| 33 | 2026 | normal | 6.50 | 164.2 | 14 / 48 / 3 |
| 33 | 2027 | normal | 6.30 | 135.7 | 17 / 39 / 7 |

## Verification

- Static validation passed. Fresh-world state hashes and main RNG matched the engine built from local origin/main for seeds 11, 22 and 33. The dedicated world baseline also passed, with 1,511,372 main RNG calls and next draw 0.6247502127662301.
- Rule filters passed for 12-11 피로 (4 cases), 12-11 부상 (2 cases), 게임 플랜 (1 case), and 11-09b (23 cases).
- Playwright passed at 1366×768, 390×844, and 844×390, including policy selection, the player rest toggle, no desktop document scroll, and no horizontal overflow. The open player menu follows its control when the board scrolls in landscape.
- The plain bash invocations hit an esbuild ancestor-directory access error in the sandbox. Both invocations succeeded with a local preload using the rebuilt core and the existing unchanged Match3D bundle.
- The broad 부상 filter ran all 173 cases across four shards. 172 passed. The single failure was 올스타 12-03 축제 경기 (home used three pitchers). The exact isolated test produced the same result on the unchanged branch engine and on the final build with club rest policies excluded from the exhibition. The final 올스타 filter passed its other 45 cases.
