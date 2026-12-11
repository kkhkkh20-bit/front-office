# High-school league stage 4 | 2026-12-12

After the domestic draft, the game records the senior cohort for each high school, including ordinary school members. Drafted players and overseas direct signings are recorded separately from the four undrafted outcomes. Players retained by the existing undrafted tryout are on the independent-league path at draft close.

- College odds use current and potential ability, actual senior-season production, school prestige, and the head coach's reputation and career contacts. An existing high-school pitching workload flag lowers college and independent-league odds. Official season totals also count as sustained workload when a pitcher averages at least 90 pitches across at least three appearances. Each new random choice uses a keyed side stream.
- Students enroll in an existing university program the following year and play its actual schedule. The fourth-year draft entry retains the same player ID and its college game history. College progression, candidate creation and press-evaluation noise use side streams. This branch's university model has four-year programs.
- College admissions contribute to the existing rolling school prestige calculation. Draft selections through college are credited to the originating high school. The school profile and director screen show this year's routes. The amateur and pro candidate views share the same school-history label.
- Absent graduation records show as missing. Reading or importing a save leaves previously unrecorded cohorts absent. The feature runs after live drafts and stays outside initial-world generation and historical replays.

## Verification

- Both builds and static analysis passed. The high-school rule group passed all 89 cases. Both new cases passed again on the final engine after adding the season workload calculation.

- The 12-11 suite passed all 128 cases and the 11-09b suite passed all 28 cases.
- Direct same-output against `0b3ae2c9b` matched five checkpoints through opening day +40 for three seeds. The complete new-game world also matched at 1,511,372 main draws and next value 0.6247502127662301.

## Measurement setup

Run `node tools/measure-hs-careers-1212.cjs` after building `dist/engine.js`. Each of seeds 11, 22 and 33 advances five official amateur seasons and runs the regular draft with AI picks for every club. The sample holds the prior pro standings fixed and uses the normal roster trim to give clubs room for each class. The measured play is the amateur calendar and the draft. New schools contribute graduating cohorts as they reach their senior year.

The four route percentages use undrafted graduates as the denominator. College-return picks are counted both against the returnees who became eligible and against all draft picks. Only the first graduating cohort can complete a four-year degree within the five-year sample.

The sample covers 2026–2030 and 16,185 high-school games. At the fifth-year class generation, removing the incoming college cohort in a control copy preserved the main draw count and the next draw for every seed.

| Seed | Undrafted | College | Industrial / independent | Military | Retirement | Picked / returned | Picked / all picks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 11 | 4178 | 284 (6.8%) | 512 (12.3%) | 1575 (37.7%) | 1807 (43.3%) | 3/28 (10.7%) | 3/550 (0.5%) |
| 22 | 4183 | 273 (6.5%) | 498 (11.9%) | 1584 (37.9%) | 1828 (43.7%) | 3/31 (9.7%) | 3/550 (0.5%) |
| 33 | 4179 | 295 (7.1%) | 511 (12.2%) | 1564 (37.4%) | 1809 (43.3%) | 1/35 (2.9%) | 1/550 (0.2%) |
| Total | 12540 | 852 (6.8%) | 1521 (12.1%) | 4723 (37.7%) | 5444 (43.4%) | 7/94 (7.4%) | 7/1650 (0.4%) |

Fifth-year measurements: seed 11 (2030): 16,214 class-generation main draws, seed 22 (2030): 16,142 class-generation main draws, seed 33 (2030): 16,212 class-generation main draws

## Browser captures

The school tab and both candidate views were checked with Playwright Chromium at 1366 × 768 and 390 × 844. The checks cover document scroll on desktop, horizontal overflow on mobile, the visible school history in each mode and uncaught page errors.

| View | Desktop | Mobile |
| --- | --- | --- |
| School career table | [1366 × 768](hsl-stage4-1212-ui/careers-1366.png) | [390 × 844](hsl-stage4-1212-ui/careers-390.png) |
| Pro GM candidate board | [1366 × 768](hsl-stage4-1212-ui/gm-candidate-1366.png) | [390 × 844](hsl-stage4-1212-ui/gm-candidate-390.png) |
| High-school director candidate view | [1366 × 768](hsl-stage4-1212-ui/director-candidate-1366.png) | [390 × 844](hsl-stage4-1212-ui/director-candidate-390.png) |
