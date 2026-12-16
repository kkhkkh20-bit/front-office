# Overseas general managers

The new-game appointment picker and the overseas league hub use the same order and the same clubs.

| League | Teams | Regular season | Playoffs | Registration and game day |
| --- | ---: | --- | --- | --- |
| MLB | 30 | 162 games, 52 in the division, 62 elsewhere in the same league, 48 interleague | Six seeds per league. First two division winners have byes. Best of 3, 5, 7, 7 | 40 on the organization list, 26 active, 13 pitchers. September regular season 28 and 14 |
| Triple-A | 30 | Two separate circuits with 20 and 10 teams. Two 75-game halves | Half winners play best of 3. Second-half runner-up steps in for repeat winners. Single championship game | 28 active. Shared organization and protection with the parent at the same index |
| Japan | 12 | 125 games in league, 18 interleague. Ties after 12 innings | Top three per league. Best of 3, then first to four with a one-win advantage for the leader. From 2026, if the challenger trails by at least ten games or has a losing record, the leader starts 2–0 in a race to five. Higher seed advances on ties in these rounds. Championship to four wins | 70 contracted, 31 registered, 26 active. Up to 5 registered and 4 active imports, up to 4 and 3 of either kind. Pitcher bats in Central parks through 2026 |
| Taiwan | 6 | Two 60-game halves. Ties after 12 innings | Better half winner goes directly to the final. One-win advantage for the other half winner in qualifying, or for a double winner in the final | 28 registered, 26 active. Up to 4 and 3 imports respectively |

The US leagues put a runner at second from the tenth inning in regular-season games. The runner is unearned. A club short of nine hitters can give up the DH and field another registered arm. Pitcher batting lines live under `bat`.

## Save and role boundaries

- `OVGM_LEAGUES` lists the four playable leagues. The Mexican league stays on its existing path. Domestic club IDs remain domestic. `userRole()` returns `overseas` while `G.unemp` delegates domestic decisions. `G.ovgm.job` holds the current job, keyed to the user's generation. The previous job gets an immediate successor on resignation, succession, dismissal or transfer.
- Before the first tick, the desk previews a deterministic hire. `ovgmInit` persists the same offices at the first live tick or appointment. No game state is allocated by viewing a team. World generation, historical replay and a season with completed games keep their old simulation. `cur.gm.rules===1` identifies seasons using the new schedule. No retroactive fixtures or AI reviews for the old season.
- `35q` derives fixtures from league and year. Stored scores use round and game order. Keep that ordering stable or version the schedule. `35u` tracks the live bracket separately. The champion triggers one GM review per club. `h.board` keeps that snapshot even when the job changes before domestic rollover. The last three seasons retain score grids and brackets, with season summaries retained under `OVL_KEEP`.
- `35r` owns appointments and tenure records. Midseason hires subtract the inherited record. `35s` selects the active roster. `35t` handles budgets, extensions, suggested swaps and call-ups. `35v` reserves winter bids and checks final awards. `35w` handles manual 40-man protection and waiver claims alongside `35l`. Existing compact IDs and stints follow the person across moves.
- Triple-A and Taiwan use the March 27–September 28 window. The US major and Japan calendars use their own opening, closing and playoff dates. The model retains the $244M competitive-balance threshold, a 14-day same-league negotiation round and an owner budget. Affiliates can propose moves. Their parent controls the 40-man.

## Calendar and rules update, December 16

The 2026 fixture packs store scheduling facts only. Team names, marks, generated rosters, results and the remainder of each career stay in the game world. The generators in `tools/` contain source commit IDs, expected hashes and validation. They use local files and are not needed by the build.

- `35zc` and `35zd` use the [Retrosheet 2026 schedule](https://github.com/TPakey/mlb/blob/8d0dbb95ab34aa99afc3c633dc87a984029e242a/data/retrosheet/2026SKED.TXT). The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at www.retrosheet.org. The preseason schedule covers March 25–September 27, 2,430 games, 81 home and 81 away per club, including special venues. Weather changes are not simulated. The All-Star break pauses regular games. The first wild card games start September 29 and the championship opens October 23.
- `35zg` and `35zh` use the dates on which games in Japan were actually played, including rain makeups. [Schedule log](https://github.com/armstjc/Nippon-Baseball-Data-Repository/blob/5bb4a595457e8aaa9e3c5506287a26a6e49a79e6/schedules/2026_npb_schedule.csv) and [independent results](https://github.com/ToolDock/ToolDock.github.io/blob/e11d28ecca6c46b9bbf24c9106e5c4be79bbe7da/npb/data/games_2026.json) agree on all 858 date, home and away triples. The season covers March 27–October 8, 171 days with games. Venue and scheduled local time are from the first log. Playoffs start October 10, October 14 and October 24.
- Each US or Japan season begun on the new calendar carries `usCal` or `jpCal` on the live and archived records. Score offsets include blank dates. The next season uses the same weekday pattern with changing host and division slots. Do not regenerate an in-progress season. Without its marker a score array uses the legacy round index.
- `35ze` credits active and injury-list days up to 172 per year. Compact US major contracts have a $780,000 minimum. A partial option of fewer than 20 days is credited at the end. Arbitration starts at three years or the top 22% by service among players in the two-to-three-year band who registered for at least 86 days. Ties at the cutoff qualify. Final offers, non-tenders, reserved raises and six-year free agency share a payroll and one player ID. A standing renewal is the fallback unless non-tendered. The five exclusive days are counted from the actual last championship game.
- `35zi` records registered players on off days, a ten-day wait after deregistration, and a 145-day service year. An eight-year veteran or a domestic draftee is exempt from Japan's import limit. International signings from the US use released free agents only. Traded, reserved, protected, waived and domestically committed players must clear the relevant status first. A Japanese GM may sign more imports than can be registered at once.
- Japanese domestic players with expiring contracts remain under club control until their first FA right at eight registration years (seven for the college or adult draft route, modelled as prospects over 18). International eligibility begins at nine years. Eligible domestic players automatically file at expiry, with a fresh four-year clock after using FA. Other clubs wait through seven business days and publication following the Japan Series. Imports with expiring contracts use a separate path.
- Historical service is estimated from available lines and age. The season simulation simplifies monetary awards, immigration status, amateur eligibility, tax accounting and remaining tie scenarios. It does not replay transactions, international transfers, a complete collective bargaining agreement, or an official future schedule.

## Reputation and invitations

Scores are integer points out of 1,000. `35m` keeps the domestic GM's original save unit. A stored `G.rep` of 95 means 950 points. The new season review can preserve tenths. This keeps existing saves and the probability calculations that read the original field compatible. The overseas GM's local ratings and credited seasons live under `G.ovgm.service`, keyed to the GM generation. A returning GM retains the rating from that league. The independent player popularity editor, staff attributes, schools, owner trust and fan opinion keep their own scales.

- A player's card shows current league recognition and global fame. The help button lists the scores in all five competitions. Global fame uses public career lines weighted by competition strength, playing time, performance, awards and age of the record. Local fame uses the same player's history in one competition at full weight, with a floor of 35% of global fame. Contract reluctance uses global fame. Local player recognition affects fan requests. Club global scores use the local club rating multiplied by the 0.6 power of the league's share of 1,000.
- `fameRows` splits a call-up year into separate lines. `fameForeignRows` keeps the best copy of each stint. Once the detailed lines expire, `famePast` stores the year, unweighted contributions by league, major league appearances and award bonuses. Only the earliest recorded competition can receive credit for undated early years. A player's age at transfer cannot grant local service or fame in a new competition. Only direct amateur exports add overseas service to the domestic counter, so only these years are subtracted when estimating domestic history.
- Older saves reconstruct ratings from the surviving public record. The game cannot recover missing box scores. The career ledger moves with a signed player, including through the domestic market and a later return abroad.
- The global league reference is 1,000 for the American majors, 740 for Japan, 420 for Triple-A and 340 for Taiwan. Korea starts at 600. Over 12 seasons, national medals can add 70, Korean players' established US or Japanese seasons can add 40, and home attendance can add 20. No single player's transfer is double-counted in the same year.
- GM global reputation sums half the best earned local rating, five points per completed season up to 150, twenty per championship up to 200, one tenth of the highest league standing and a 50-point bonus for an established Japanese club. New overseas appointments have their own starting recognition. Season reviews award 80 for a championship, 20 for meeting the owner's target, or deduct 20 for missing it. A GM who inherited at least half of a foreign season gets no season or title credit for it.
- Domestic title records in `myC.seas` snapshot the franchise ID, name and popularity. Earlier saves use the current popularity of the same franchise if available. Old overseas records without a personal ledger can recover title evidence only from surviving archives. A successor starts a fresh career.

| GM invitation | Seasons | Titles | Local rating | Global | Annual chance |
| --- | ---: | ---: | --- | ---: | ---: |
| Japan | 30 domestic | 8 at one domestic club | Korea 950 | 850 | 5% |
| Triple-A | 38 total | 13 total | Japan 970 | 950 | 3% |
| US major | 38 total | 13 total | Japan 990 | 970 | 1% |

Japan also requires domestic league standing of at least 650 and a club popularity of at least 120% on a championship season. Both US competitions require a ten-year window in which the same person managed one Japanese club for at least eight credited seasons, won at least five titles there and brought that club to at least 800 reputation points. The best qualifying window survives later moves.

These are game balance settings. Only GM jobs are offered. A deterministic draw per GM and year produces mutually exclusive outcomes from November 7 through December 15. Changing staff, saving, declining or reloading cannot reroll the outcome. A pending offer holds the original salary, goal, employer and expiry for 14 days. Current GMs can suppress invitations. New games allow all four starting leagues. Once a career is established, the first move to a higher tier requires an invitation. Returning to a previously managed tier and taking lower-tier jobs remain possible.

## Decisions at the desk

- The user can start abroad from the new game appointment picker or take a club from its GM desk in an existing save. A vacancy is handed to the AI immediately. Starting abroad skips the domestic expansion draft. If the user already runs a domestic club, taking a job first uses the regular resignation checks.
- `35x` supplies a manager, head coach, pitching, bullpen, hitting, fielding, battery, running and development coaches, and a scout. Appointments last one to three years. The staff payroll and buyouts stay with the club. Annual snapshots record who actually worked there. Firing a former domestic player also reassigns his existing staff identity.
- `35y` and `35p` apply the manager's defaults and the GM's overrides for hitting approach, steals, sacrifices, advancement, defensive depth, starter hook, rotation length and rest. A GM can set batting slots, rotation slots and the closer individually. The fielding positions are assigned from the available players. The lightweight overseas engine records outcomes, including running and sacrifice statistics. The domestic live broadcast is separate.
- `35zb` validates both teams, payroll, room, position coverage, imports and the contract status of each player. Custom proposals have one to three players on each side within the league. A 28-day cooldown covers each pair of clubs and the traded players. The 2026 deadline is August 3 for both US levels, July 31 for Japan and August 31 for Taiwan. Future US seasons default to July 31. A move is rechecked at acceptance. Triple-A clubs can negotiate eligible minor deals outside the 40-man roster. The parent controls protection and can act on promotion requests.
- The scouting estimate comes from the current club's scout. During an overseas appointment the domestic club's private reports are inaccessible. The parent and affiliate share coverage. The other countries show public statistics.

## Draft and development

These dates and round counts are gameplay settings. The draft uses a separate class from domestic amateurs, with one organization per US team and affiliate pair.

| Office | Date | Picks per club | Order |
| --- | --- | ---: | --- |
| MLB | July 11–12 in 2026, rounds 1–4 then 5–20 | 20 | Weighted lottery for the first six picks among non-playoff clubs. Record and playoff finish determine the rest |
| Triple-A | Same US weekend | Shared | A user's recommendation fills the parent's pick. The prospect starts with the affiliate |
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
ONLY="미국 일정·계약 12-16" node tools/check-logic.js
ONLY="일본 일정·선수 12-16" node tools/check-logic.js
ONLY="해외 단장 제의 12-16" node tools/check-logic.js
ONLY="명성 12-16" node tools/check-logic.js
ONLY="명성 12-02" node tools/check-logic.js
node tools/check-overseas-long-1216.cjs
CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-fame-ui-1202.cjs
CAREER_ONLY=1 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-overseas-gm-1215.cjs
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

- `check-overseas-long-1216.cjs` checks 4,200 US and Japanese club schedules from 2026 through 2125, including 328,800 regular games and both playoff paths. It also compares 14,400 local and global ratings against full career logs after 480 transfers. These are schedule and player invariants. The full season run below simulates the games.

- The reference build and the candidate produce the same initial save, 1,511,372 main RNG draws and the same next draw. The complete pre-appointment check only normalizes the startup duration. The archived identity comparison uses all 426 spotlight players in the reference build.
- The standalone and split builds both passed the new-game, trade, staffing, lineup, tactics, draft, save and calendar checks. The audit covered 1366, 390 and 320 pixels. The separate roster test covered all 98 existing clubs, including the non-playable Mexican league. The 78 playable clubs were each tested for direct control and handoff.
- The two calendar checks cover different questions. The full career test played two US major seasons and one each in Triple-A, Japan and Taiwan. The upgrade test preserved the prior league records and current game state through all four appointments on June 12, 2026. Both seasons were archived once, with the new format and job reviews starting in 2027.
- The domestic coach acceptance test previously counted every `cRoleSet` call as a job change. Both builds had 21 calls for an unchanged job and seven actual changes. The test checks that an unchanged job preserves the coach and that the coach accepted the winning club, job and salary before a change. Substituting a different club or salary in isolated copies caught all seven mismatches in each case. The domestic hiring code is unchanged.
