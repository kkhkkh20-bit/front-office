# incidents-1212 (owner roadmap 11-29 "flavor", realism rule 12-02)

Branch `incidents-1212` -> push `incidents-1212-ready`. Module `src/engine/league/93b_incidents.js`.

## What it does
- Bench clearing: triggers read from the game's pbp: HBP right after a HR off the same pitcher (retal), 2nd HBP on the same club (repeat), far-inside first pitch right after a HR (brush), DP ball with a `slide` style runner on 1st (slide). Chance x temperament (pers.temp, 0.5-2.2x). Ruling stays `kbnBench`; the hot player is called ejected only if he does not appear later in the pbp (bat, pitch, on base).
- Ejections for arguing: called 3rd strike with the stored pitch within 0.05 of the zone edge. Player only from the 6th inning and only if he does not bat/run again; else his manager may be ejected (no effect on play). Fine 50만원.
- No head-shot rule: stored HBP pitches have a fixed y (0.3), body location is not simulated.
- Rain halts: open-air parks, chance = rainP x 0.2 per game, after inning 5-9. Lead -> called game (official). Tie -> suspended: `simGame0` returns a snapshot (`suspFreeze`: sides incl. Maps/Sets/player refs by id, score, line, pbp, ev, W, pitchStats). Resumes on the next common off day (`suspPlace`, extends the season end if needed) from inning+1 top; pitchers who worked before the stop are replaced; players gone since then are replaced from the bench. Pitches before the stop are charged that day (`suspCharge`; applyGame charges only `pc-pc0`). Gate/cheer/promotion stay on the stoppage day. No curfew: the league has no time limit rule in this game.
- Doping: one hash plan per season (`dopePlan`), personality-driven risk (pro, amb, age 31+, injury, ovr<45), 30-game suspension, fines, news; user club: mail, fan news (tone -4), owner trust -1 (-2 for PR owners).
- Season log `G.inc.L` (3 seasons) -> 리그 > 역사 > 사건·징계 tab. Box tag: rain called / suspended resume.
- RNG: hashes / withRng only; no main R() added or removed in normal flow. A halted game draws fewer main R() that day and the resumed part draws on the resume day (same as an existing rainout). Off in WORLD_BUILD and outside the regular season. Old saves: lazy stores, no migration.

## Rates (3 seeds x 3 seasons, 720 games each; docs/claude/incidents-1212-sample.json)
| per season | mean | range | sensible real-league range |
|---|---|---|---|
| bench clearing | 9.4 | 4-16 | ~5-15 |
| of which suspensions | 2.6 | 0-5 | 1-5 |
| player ejections (arguing) | 4.9 | 2-8 | ~3-10 |
| manager ejections | 3.8 | 1-8 | ~3-10 |
| rain-called games | 6.9 | 2-10 | ~3-10 |
| suspended games | 1.3 | 0-3 | 0-3 |
| doping positives | 1.0 | 0-2 | 0-2 |
All suspended games resumed (0 pending at season end); 0 console errors. HBP 698-755 per season. Max snapshot 130 KB while pending.

## Checks
See STATUS.md for the run list and results.
