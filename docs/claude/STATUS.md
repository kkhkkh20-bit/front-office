# Status

Updated 2026-12-11.

## Player preferences phase 1

- Work branch `traits2-1211`; ready target `traits2-1211-ready`. Implementation `d9a529dfa182459fe4e8c3a63b7a84a4d957089b`.
- Base main `42c9c3d4` includes deployed `3fe03bee`. Owner explicitly selected main's four batting/spray styles as the boundary; their implementation is unchanged. The old `traits-1211` experiment was not merged wholesale. Existing `traits-1211-ready` remains untouched.
- Added the six missing bunt/running/fielding styles, scouting-aware profile chips, actual current-year play records and instruction warnings. Derived only, <=3 per hitter, no migration RNG, no learning/removal or pitcher styles.
- `tools/check-play-style-main-1211.cjs` verifies exact main predicates, PA, pitch engine, approach and physical spray.
- Sequential local verification passed: both builds/static; main-four + new-style cases (12 unique, including precise reruns); ONLY=12-11 103 plus the new actual-bunt case and affected defense/record reruns; ONLY=11-09b 27; full newGame/RNG baseline; ON fresh worlds (3 seeds) and six-OFF complete 40-day same-output (3 seeds, 5 stages), retaining main's four effects; 1366x768/390x844 UI; paired 720-fixture comparison.
- Seed1211: 274 league hitters, 134 plain (48.9%); 0/1/2/3=134/54/56/30. League OPS .8067 -> .8097, BB 9.319% -> 9.358%, K 19.629% -> 19.533%, SB 625 -> 631. Fixed initially healthy rosters, starter rotation only; no accumulated fatigue/injury/career processing in this balance sample.
- User report, raw sample and screenshots: `player-traits2-report-1211.md`, `player-traits2-sample-1211.json`, `player-traits2-1211-ui/` (all in docs/claude).
- Push only `traits2-1211-ready`, no main/PR/Actions. See HANDOFF for the implementation commit.

Other work and older project context remain in the existing HANDOFF entries and their referenced reports. The owner’s current explicit push instructions supersede older no-push notes in AGENTS.md.
