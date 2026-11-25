# 3군(잔류군) tag — lightweight design (owner decision 11-25)

KBO's official tiers are only 1군 and 퓨처스. 3군 / 잔류군 / 재활군 / 육성군 is a club-internal group: organization players who are
neither on the 1군 entry nor regularly used by the 퓨처스 squad. It plays no official games; players train under 잔류군 / 재활군 coaches.
Owner scope (final): a DERIVED tag only. No separate roster tier, no move-to/from action, no promotion review, no AI hiring change,
nothing persisted (so no migration).

## Tag (src/engine/players/03c_third_squad.js, `sq3Tag`)
Same rule for every club (user and AI). Only in the regular season with the 1군 entry on, for organization players not on the entry
(prospects, military, national team / sister-club trips, not-yet-joined players are never tagged).
- **3군 · 재활**: injury with 14+ days left (`SQ3_REHAB_D`), or a foreign player on the rehab list (`frehab`).
- **3군 · 육성**: little or no 퓨처스 playing share in the window since the player last joined the farm (his last 1군 removal
  `downDay`, else the season start): his futures games / the club's futures games in that window < 25% for hitters, < 10% for pitchers,
  judged once the club has played 10+ futures games in the window. Short injuries and suspensions are not tagged.
- Inputs are existing state only: `G.fl.games` (every futures game of every club), season futures lines, `downDay`, `injOut`.
  No RNG (the futures lineup builder `futLineupE` draws N() and is not used).

## Development
- `coachDevMult` (winter growth env) and `coachToolV` (weekly training per tool) split the farm share:
  `farm = 2군 formula × (1 − f3) + 3군 formula × f3`, `f3 = sq3DevShare(p)` = 1 − share/threshold over the same window (1 with no
  futures play, 0 at or above the tag threshold).
- 3군 formula (weights sum to 1): pitchers rs .6 · fp .1 · fm .2 · fh .1; hitters rb .45 · (fielders rd .2 | catchers fc .15 + rd .05)
  · fb .05 · fm .2 · fh .1. Training: rs (pitching) / rb (batting) / rd (fielding) .6–.7 lead; 체력·주루 stay with the 2군 coaches.
- Per club: f3 is 0 unless the matching 잔류군 coach is active (rs for pitchers, rb for hitters, rd for the fielding tool), so a club
  without 잔류군 coaches keeps today's formula exactly. 2군 regulars (f3 = 0) are unchanged, including the #457 rd side weight.
- Game experience: `playShare` already counts only 1군 + 퓨처스 playing time, so 3군 players (no games) get the low end as before.
- 재활: recovery keeps `coachRehabV` (재활군 코치 60%, 컨디셔닝 25%, 2군 컨디셔닝 15%) — unchanged.
- World build: `sq3DevShare` returns 0 and the tag is off (`WORLD_BUILD`), so the new-game world is identical to main.

## UI
- Roster rows and the player sheet: `3군·육성` / `3군·재활` pill (tooltip: reason and which coach covers the player).
- Staff screen (cards, list and PC overview): 잔류군/재활군 coaches show `맡은 선수 N명` / `맡은 선수 없음`; empty seats show
  `3군 미운영` when the club has no 잔류군 coach; a summary line `3군(잔류군) 운영/미운영 · 육성 N명 · 재활 M명`.
- CROLE descriptions of rs/rb/rd/rh rewritten to the real behaviour.

## Calibration
Method: simulate the first season to Nov 30 (3 seeds), then run the winter `develop` for every club player twice from the same snapshot with
the same per-player RNG seed: new rule vs `sq3DevShare` forced to 0. Mean yearly ovr change (new / old):

| seed | ≤22 | 23–26 | 27–30 | 31+ | all players | players with 3군 farm share > 5% |
|---|---|---|---|---|---|---|
| 7  | .257 / .242 | −.269 / −.280 | −.442 / −.450 | −.317 / −.317 | −.179 / −.188 (n 674) | .575 / .522 (n 123) |
| 21 | .409 / .409 | −.086 / −.083 | −.327 / −.329 | −.303 / −.302 | −.060 / −.059 (n 663) | .373 / .379 (n 98) |
| 33 | .449 / .449 | .014 / .014 | −.522 / −.522 | −.335 / −.335 | −.106 / −.106 (n 666) | .273 / .272 (n 68) |

League-wide shift −0.001…+0.010 ovr/year (noise). The sign for 3군 players follows the club's 잔류군 vs 2군 coach quality
(seed 7: rs 55 / fp 51, rb 57 / fb 48 → +0.05; seed 21: rs 52 / fp 57 → −0.01). Live tag counts (seed 7, June/August): 0–4 육성 and
0–5 재활 per club.
