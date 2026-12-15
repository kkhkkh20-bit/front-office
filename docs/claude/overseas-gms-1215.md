# Overseas general managers

The new-game appointment picker and the overseas league hub use the same order and the same clubs.

| League | Teams | Regular season | Playoffs | Registration and game day |
| --- | ---: | --- | --- | --- |
| MLB | 30 | 162 games, 52 in the division, 62 elsewhere in the same league, 48 interleague | Six seeds per league. First two division winners have byes. Best of 3, 5, 7, 7 | 40 on the organization list, 26 active, 13 pitchers. September regular season 28 and 14 |
| Triple-A | 30 | Two separate circuits with 20 and 10 teams. Two 75-game halves | Half winners play best of 3. Second-half runner-up steps in for repeat winners. Single championship game | 28 active. Shared organization and protection with the parent at the same index |
| Japan | 12 | 125 games in league, 18 interleague. Ties after 12 innings | Top three per league. Best of 3, then first to four with a one-win advantage for the leader. Higher seed advances on ties in these rounds. Championship to four wins | 31 registered, 26 active. Up to 5 and 4 imports respectively, up to 4 and 3 of either kind. Pitcher bats in Central parks through 2026 |
| Taiwan | 6 | Two 60-game halves. Ties after 12 innings | Better half winner goes directly to the final. One-win advantage for the other half winner in qualifying, or for a double winner in the final | 28 registered, 26 active. Up to 4 and 3 imports respectively |

The US leagues put a runner at second from the tenth inning in regular-season games. The runner is unearned. A club short of nine hitters can give up the DH and field another registered arm. Pitcher batting lines live under `bat`.

## Save and role boundaries

- `OVGM_LEAGUES` lists the four playable leagues. The Mexican league stays on its existing path. Domestic club IDs remain domestic. `userRole()` returns `overseas` while `G.unemp` delegates domestic decisions. `G.ovgm.job` holds the current job, keyed to the user's generation. The previous job gets an immediate successor on resignation, succession, dismissal or transfer.
- Before the first tick, the desk previews a deterministic hire. `ovgmInit` persists the same offices at the first live tick or appointment. No game state is allocated by viewing a team. World generation, historical replay and a season with completed games keep their old simulation. `cur.gm.rules===1` identifies seasons using the new schedule. No retroactive fixtures or AI reviews for the old season.
- `35q` derives fixtures from league and year. Stored scores use round and game order. Keep that ordering stable or version the schedule. `35u` tracks the live bracket separately. The champion triggers one GM review per club. `h.board` keeps that snapshot even when the job changes before domestic rollover. The last three seasons retain score grids and brackets, with season summaries retained under `OVL_KEEP`.
- `35r` owns appointments and tenure records. Midseason hires subtract the inherited record. `35s` selects the active roster. `35t` handles budgets, extensions, suggested swaps and call-ups. `35v` reserves winter bids and checks final awards. `35w` handles manual 40-man protection and waiver claims alongside `35l`. Existing compact IDs and stints follow the person across moves.
- Rule knobs include the shared March 27–September 28 window, fixed trade deadlines, a modeled $244M competitive-balance threshold, a 14-day same-league negotiation round for eligible expiring contracts and an owner budget. Affiliates can propose moves. Their parent controls the 40-man. These game rules simplify the real calendars, eligibility, contracts, taxation and tiebreak procedures.

## Decisions at the desk

- The user can start abroad from the new game appointment picker or take a club from its GM desk in an existing save. A vacancy is handed to the AI immediately. Starting abroad skips the domestic expansion draft. If the user already runs a domestic club, taking a job first uses the regular resignation checks.
- `35x` supplies a manager, head coach, pitching, bullpen, hitting, fielding, battery, running and development coaches, and a scout. Appointments last one to three years. The staff payroll and buyouts stay with the club. Annual snapshots record who actually worked there. Firing a former domestic player also reassigns his existing staff identity.
- `35y` and `35p` apply the manager's defaults and the GM's overrides for hitting approach, steals, sacrifices, advancement, defensive depth, starter hook, rotation length and rest. A GM can set batting slots, rotation slots and the closer individually. The fielding positions are assigned from the available players. The lightweight overseas engine records outcomes, including running and sacrifice statistics. The domestic live broadcast is separate.
- `35zb` validates both teams, payroll, room, position coverage, imports and the contract status of each player. Custom proposals have one to three players on each side within the league. A 28-day cooldown covers each pair of clubs and the traded players. Other partners stay open until July 31 in the US and Japan or August 31 in Taiwan. A move is rechecked at acceptance. Triple-A clubs can negotiate eligible minor deals outside the 40-man roster. The parent controls protection and can act on promotion requests.
- The scouting estimate comes from the current club's scout. During an overseas appointment the domestic club's private reports are inaccessible. The parent and affiliate share coverage. The other countries show public statistics.

## Draft and development

These dates and round counts are gameplay settings. The draft uses a separate class from domestic amateurs, with one organization per US team and affiliate pair.

| Office | Date | Picks per club | Order |
| --- | --- | ---: | --- |
| MLB | July 12 | 20 | Weighted lottery for the first six picks among non-playoff clubs. Record and playoff finish determine the rest |
| Triple-A | July 12 | Shared | A user's recommendation fills the parent's pick. The prospect starts with the affiliate |
| Japan | Fourth Thursday in October | 6 | Simultaneous first-round submissions. Draw lots for duplicates and repeat for losing clubs. Reverse standings then alternate from round two |
| Taiwan | June 30 | 6 | Reverse prior regular season standings in every round |

`35z` seeds each class independently. A shortlist does not finalize the following year's order before the current season ends. Users may delegate one selection or all remaining picks. A pending selection stops all advance speeds and is restorable by saving. `35za` tracks unsigned prospects through the end of the fourth year after selection, with a priority slot, vacancy fills and manual three-year contracts. Unsigned players have no roster place or payroll charge. Once signed, a rookie has a persistent player ID and a link back to the original selection.

## Calendar and portraits

The calendar worker builds `advWorkerPhotos` from the same catalog metadata and selection functions as the foreground calendar. It sends no portrait image data. The original staff retain their saved photo slots. The other office posts and job candidates use stable identity-based portraits, including after a hire.

## Reproduction

Run the heavy checks sequentially from the repository root. The optional `SHOT_DIR` points at an existing directory for the browser captures. Set `SITE_DIR` to a packaged site to test the overseas UI and fast calendar with the separate engine script. Pass the engine from a separate build of `c6ae9899e` in `FOREIGN_MARKET_BASE_ENGINE` for a direct comparison of the entire pre-appointment world, main RNG count and next draw.

```sh
bash build.sh
bash build.sh --engine-out dist/engine.js
node tools/check-static.js
node tools/check-foreign-market-baseline-1124.cjs
ONLY="해외 단장 12-15" node tools/check-logic.js
ONLY="해외 운영 12-15" node tools/check-logic.js
CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-overseas-gm-1215.cjs
CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-fast-progress-1214.cjs
for league in MLB AAA NPB CPBL
do
  node tools/check-overseas-career-1215.cjs "$league" 1
done
```

To replay the upgrade across a real summer save, run `FOREIGN_MARKET_BASE_ENGINE=/path/to/old/dist/engine.js node tools/check-overseas-legacy-1215.cjs`. The old engine must be built from `c6ae9899e`. The script creates a save in memory, checks the boards and results through all four appointments, then follows the old and new seasons to completion.

The career check takes an optional season count and seed. It uses a real new game, advances the domestic and overseas calendars together, chooses a rookie, delegates the remaining picks, tries a winter bid, reloads in July and checks each league's championship, management reviews, roster caps and prospect registration.

## Verification notes

- The reference build and the candidate produce the same initial save, 1,511,372 main RNG draws and the same next draw. The complete pre-appointment check only normalizes the startup duration. The archived identity comparison uses all 426 spotlight players in the reference build.
- The standalone and split builds both passed the new-game, trade, staffing, lineup, tactics, draft, save and calendar checks. The audit covered 1366, 390 and 320 pixels. The separate roster test covered all 98 existing clubs, including the non-playable Mexican league. The 78 playable clubs were each tested for direct control and handoff.
- The two calendar checks cover different questions. The full career test played two US major seasons and one each in Triple-A, Japan and Taiwan. The upgrade test preserved the prior league records and current game state through all four appointments on June 12, 2026. Both seasons were archived once, with the new format and job reviews starting in 2027.
- The domestic coach acceptance test previously counted every `cRoleSet` call as a job change. Both builds had 21 calls for an unchanged job and seven actual changes. The test checks that an unchanged job preserves the coach and that the coach accepted the winning club, job and salary before a change. Substituting a different club or salary in isolated copies caught all seven mismatches in each case. The domestic hiring code is unchanged.
