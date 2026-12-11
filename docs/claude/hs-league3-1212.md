# High-school league stage 3 | 2026-12-12

This extends the director mode from [stage 1](hs-league-1211.md) and [stage 2](hs-league2-1211.md). Its rules apply to all schools while a director runs a program. The coach manages the lineup and games. The director can change the priorities in the training tab through the end of February or July.

- The coach proposes assignments for two pitchers and two hitters where the roster has enough players. Pitchers can work on velocity, changeup or command. Hitters can work on contact or fielding. The season applies each set once, on March 1 or August 1. The targeted tool gains 0.4 and the other measured tools grow 0.1 less. Changeup work carries to the player's repertoire.
- Official game box scores supply pitch counts. Fatigue rises with workload, especially beyond 75 pitches, and recovers by 10 points per day. Mandatory rest remains in effect. High fatigue raises injury risk. Two high-load outings in a season flag an amateur for the draft scouting report.
- Workload and assignments are optional save data. The ordinary student data stores only earned training changes and the workload flag. Historical replays and world creation do not run the new rules.
- The director's training and game tabs expose assignments and pitcher availability. The school profile's 육성·투수 tab shows both for AI schools. Existing game summaries use the same game box and keep their existing length.

## Verification

- Both builds and static analysis passed.
- The high-school rule run passed all 85 existing cases. The two added cases passed after the fixtures used the normal director appointment flow. They cover AI parity, save restoration, both training windows, the spring transition for the existing team plan, box-score workload, injury recovery and the draft note.
- The 12-11 rule run passed all 127 cases. After the spring roster refresh was added, the final build passed the 11 high-school cases from 12-11 and both new cases again.
- All 27 old-save checks passed. Direct `check-same-output` against `d32833e83` matched the entire save and the main RNG at five checkpoints through opening day +40 for seeds 11, 22 and 33. The full new-world comparison also matched at 1,511,372 main draws and next value 0.6247502127662301.

## Season timing

Node v24.22.1, same machine, three warmups and nine timed runs per engine and seed, alternating baseline and changed engine. The timed interval advances the amateur schedule from January 1 to August 31 in an initialized 102-school director-mode save. It includes 1,079 high-school and 208 college games per run. World setup and file I/O are outside the measured interval.

| Seed | Main median | Stage 3 median | Difference | High-load flags among measured pitchers |
| --- | ---: | ---: | ---: | ---: |
| 11 | 183.0 ms | 198.0 ms | +15.0 ms | 49 / 567 |
| 22 | 185.0 ms | 205.5 ms | +20.5 ms | 38 / 588 |
| 33 | 162.8 ms | 174.6 ms | +11.8 ms | 53 / 576 |
| Mean of the three medians | 176.9 ms | 192.7 ms | +15.8 ms | |

All paired runs played the same number of games. Neither engine consumed any main draws during the timed interval. The next main draw matched for each seed.

## Browser screenshots

Playwright Chromium confirmed the assignment edit, the real pitch counts and fatigue, the read-only AI school view, and the compact game summary. The 1366 × 768 viewport had no document-level page scroll. The 390 × 844 viewport had no horizontal overflow. Both completed without uncaught page errors.

| View | 1366 × 768 | 390 × 844 |
| --- | --- | --- |
| Director training assignments | [Desktop](hsl-stage3-1212-ui/train-1366.png) | [Mobile](hsl-stage3-1212-ui/train-390.png) |
| Director pitcher fatigue | [Desktop](hsl-stage3-1212-ui/fatigue-1366.png) | [Mobile](hsl-stage3-1212-ui/fatigue-390.png) |
| AI school development and pitchers | [Desktop](hsl-stage3-1212-ui/ai-development-1366.png) | [Mobile](hsl-stage3-1212-ui/ai-development-390.png) |
