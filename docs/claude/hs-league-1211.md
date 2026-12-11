# High-school league stage 1 | 2026-12-11

- The director's `대회` tab shows the school's official weekend fixtures, the next confirmed opponent, both halves of the regional standings, and the national tournament bracket. It reads simulated scores, advancing teams, and champions from the existing amateur season.
- The `경기` tab shows up to three lines from the school's recorded game box and the pitchers' latest recorded pitch count, eligibility date, and season innings. Recent pitch counts and box summaries are collected when the school is under the user's directorship. Older game results and cumulative statistics continue to display on existing saves.
- Managers continue to run the games. The view reads the same fixtures and rest rules used for every school. The new recording hook is disabled during world generation and adds no random draws or save migration.
- The October sports festival is still shown under `일정`. It has a representative and a simulated winner but stores no game scores or bracket.

## Files

- `src/engine/draft/13_amateur_league.js` and `src/engine/draft/13c_hs_dir.js` share the fixture calculation and expose results and pitcher workload.
- `src/ui/draft/33_hs_dir_view.js` and `src/ui/media/75_patch_notes.js` add the screens and top patch note.
- `tools/check-logic.js` and `tools/check-hs-season-ui-1203.cjs` exercise the new rule and browser paths.

## Verification

- Both standard Bash builds hit the Windows sandbox's esbuild ancestor-directory access error. The local verification build reassembled the engine and HTML from the module manifest, reusing the existing compiled core and Match3D bundles.
- Static passed. `ONLY="11-09b"` passed all 22 scenarios. `ONLY="12-11 고교 리그"` passed its official-game scenario. The separate full new-game baseline check matched the save and all 1,511,372 main RNG calls.
- Playwright passed at 1366×768 with no page scroll and at 390×844 with no horizontal overflow. The checks cover the active national bracket, the calendar and standings, and opening a box summary beside the pitching board.
- The `check-same-output.cjs` runner matched the working tree against an engine assembled directly from `origin/main` (`bce283e3d`) at the new-game stage for seeds 11, 22 and 33. The full save hash, main RNG call count and next RNG value matched. The standard opening-plus-40 run was stopped after the first seed took 237 seconds on the shared PC. The new-game-only comparison reused the checker’s original seed and comparison logic.

## Season simulation timing

The benchmark compares `origin/main` at `bce283e3d` with the same engine plus the stage-1 changes. Each timed run starts from the same seeded save and runs the live March 1–August 31 amateur schedule with a school director active. Each season played 601 high-school games and 208 college games. World creation and UI rendering are outside the timed interval.

| Seed | Before (ms) | After (ms) | Change (ms) | Director school games | Summary and pitch recording (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 11 | 1,483 | 2,247 | +763 | 23 | 1.64 |
| 22 | 903 | 1,111 | +209 | 22 | 1.11 |
| 33 | 1,410 | 2,240 | +830 | 17 | 0.70 |

Values are medians of three sequential runs per engine with the order alternated. Changes use the unrounded medians. The complete schedule took 0.21–0.83 seconds more on this shared PC. Directly timing the recording function gave 0.70–1.64 ms per season at the median. One recording sample took 55.65 ms, while the other eight ranged from 0.65 to 1.64 ms. The wall-clock schedule samples varied within each seed, so the full-schedule differences cannot be attributed solely to the new recording code.

All nine before/after pairs matched league totals, standings, brackets, pitching rest state, the director school's scores and the next main RNG draw.
