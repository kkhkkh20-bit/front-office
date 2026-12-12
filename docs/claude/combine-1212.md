# Draft combine, December 12

The league publishes one snapshot 21 days before the draft. Measurements come from current ratings and fixed player/year hash noise. Pitchers have a maximum and average fastball reading. Hitters have an exit-velocity reading. Both groups have sprint times, throw velocity, height and weight. The pitcher sprint estimate uses conditioning as a proxy when the player has no running rating. Injured players and some highly publicized prospects skip. Team budgets and scout estimates do not affect the public snapshot.

Clubs can book individual workouts from the combine for 2 million won each. A club with amateur scouts gets one more season slot than its amateur staff count, up to five slots. A workout uses one scout's next day and reduces that player's existing scouting error width by 40% while keeping the original impression. One qualitative interview finding goes into the club's report. AI clubs select their highest-rated untested candidates and use the same booking checks. During the combine window and draft, the Hard-mode AI estimates combine candidates through its scouting reports as well.

A legacy save entering the combine window fills its missing snapshot from the remaining draft class without rolling RNG or booking workouts. Reopening the save preserves that snapshot. Club bookings are keyed by club and season.

## Measurement design

`node tools/measure-combine-1212.cjs` runs the normal draft picker on paired copies of the same first-year class, with and without workouts. The fixture jumps to the combine, gives the managed club three ordinary observations on candidates with regional coverage, and holds the public snapshot fixed. It applies the normal workout funds, scout and season-slot checks. It reports mean absolute error in current rating, potential rating and the displayed potential tier among the managed club's tested candidates. For actual AI selections it reports Spearman's rank correlation between the observed pick order and descending true potential, with ties averaged.

| Seed | Personal / AI tests | Report error width | Current MAE | Potential MAE | Tier MAE | AI pick Spearman ρ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 11 | 4 / 45 | 4.393 → 2.636 | 2.054 → 2.054 | 7.225 → 5.975 | 0.500 → 0.500 | 0.518 → 0.521 |
| 22 | 4 / 45 | 4.190 → 2.514 | 1.107 → 1.107 | 11.201 → 6.309 | 1.000 → 0.750 | 0.636 → 0.620 |
| 33 | 4 / 45 | 4.698 → 2.819 | 0.776 → 0.776 | 9.738 → 8.488 | 1.000 → 0.750 | 0.558 → 0.579 |
| Mean | 4 / 45 | 4.427 → 2.656 | 1.312 → 1.312 | 9.388 → 6.924 | 0.833 → 0.667 | 0.570 → 0.573 |

Each AI correlation uses 99 actual selections in each copy. Seed 22 had a lower rank correlation. The three-seed mean increased by 0.003. The displayed current-rating MAE stayed the same in this sample.

## Verification

Tested against main `3a1654119` (combined source commit `a36f83b8d`). Removing the new combine header and cell yields a byte-identical draft board. The combine results view is routed by the scouting menu.

| Check | Result |
| --- | --- |
| Site build, engine build, static | Passed |
| `ONLY=combine-1212` | 3/3 |
| `ONLY=드래프트` | 129/136; all seven failures reproduced on main |
| `ONLY=12-11` | 129/131; both failures reproduced on main |
| `ONLY=11-09b` | 29/29 |
| Direct same-output | Three seeds and five stages through opening +40 days matched main, including RNG |
| Full fresh-world check | Matched main (1,511,372 calls and next draw 0.6247502127662301) |
| Chromium | 1366×768 has no document scroll; 390×844 has no horizontal document overflow |

All eight distinct failures reproduced with exactly the same messages on the rebuilt main engine and unchanged main tests. One case is included in both filtered suites. The cases cover founding-draft AI trade activity and three-year WAR, blue-chip potential, developmental-player promotion, recommendation order after watch-list changes, founding worker world equivalence, overseas-offer persuasion when the roster is full, and morale RNG on appointment.

### Captures

| View | Desktop 1366×768 | Mobile 390×844 |
| --- | --- | --- |
| Draft board | [Desktop](combine-1212-ui/combine-board-1366.png) | [Mobile](combine-1212-ui/combine-board-390.png) |
| Measurements and a completed workout | [Desktop](combine-1212-ui/combine-results-1366.png) | [Mobile](combine-1212-ui/combine-results-390.png) |
| High-school director's own school | [Desktop](combine-1212-ui/combine-school-1366.png) | [Mobile](combine-1212-ui/combine-school-390.png) |
