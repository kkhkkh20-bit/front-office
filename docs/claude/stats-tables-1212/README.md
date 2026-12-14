# League statistics tables, December 12

The five player tabs use regular-season records. Active, archived, and two-way lines are included where the save retains them. The team filter selects the stints for that club. Rate baselines still use the whole league. Imported lines, rating-generated pre-start seasons, and multi-season aggregates are excluded. Futures years require evidence of scheduled games, since the old weekly estimator does not record individual games.

- wRC+ uses recorded league wOBA, OBP and runs per PA. The run park adjustment uses that season's available home and road runs from the game logs. A historical season without those splits uses neutral park adjustment.
- FIP's constant shifts innings-weighted league FIP onto that season's ERA. The xFIP approximation projects fly balls from the observed fly-ball fraction and actual contact opportunities, then uses the league home-run rate for those fly balls. GB%, exit velocity, angle and hard-hit rate use the tracked batted-ball arrays.
- Fielding innings and errors use the stored fielding lines. OAA and FRV use the same season positioning and play-difficulty baselines as player analysis. Baserunning runs are the league-relative run value of successful and failed steal attempts.
- The final tab uses G.pitchY or G.batPY. A zero denominator, an unrecorded pitch type, an absent ledger, or a team-filtered multi-club ledger displays a dash. The game's ledger stores season totals by player without a club key.

The browser fixture plays four dates from the regular-season schedule with the pitch engine enabled. It checks both viewports, column sorting, sticky names, club and league filters, the qualification switch, and navigating to a player.

## Verification

Source commit `4daf36b6e` against main `4968efef3`. Build, static, statistics rules (2/2), `12-11` (129/129), and `11-09b` (29/29) passed. Both engine artifacts were byte-identical. Direct same-output passed at all five stages through opening +40 on seeds 11, 22 and 33. The independent full fresh-world check also passed. Chromium verified document and table overflow, sticky names, sorting, filters, and player navigation in both viewports.

| Tab | PC 1366×768 | Mobile 390×844 |
| --- | --- | --- |
| Batting | [PC](bat-1366x768.png) | [Mobile](bat-390x844.png) |
| Pitching | [PC](pit-1366x768.png) | [Mobile](pit-390x844.png) |
| Fielding | [PC](def-1366x768.png) | [Mobile](def-390x844.png) |
| Baserunning | [PC](run-1366x768.png) | [Mobile](run-390x844.png) |
| Pitch details | [PC](pitch-1366x768.png) | [Mobile](pitch-390x844.png) |
