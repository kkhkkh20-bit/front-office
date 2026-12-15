# Rival front offices and player markets

## Production integration, December 15

Commit `e18402d67` merges the earlier club work with the live market. Each open FA bid reserves its first annual salary, signing bonus and maximum compensation against the transfer budget. The salary cap still uses the annual salary and prorated bonus. Raising one bid replaces its own reservation. Other live offers keep their negotiated splits across a reload. A change to the roster triggers a fresh check of positional needs.

A club with a full foreign roster can compete in the same auction as a club with a vacancy. The winner pays the closing terms. Losing a bid leaves the incumbent and replacement allowance intact. A private scout report can give its club an early opportunity. Public candidates can attract competing bids.

The measurements below describe the revisions named in each section. Championship odds on the integrated release remain unmeasured.

## Spending and roster decisions

The tax payroll uses the top 40 eligible domestic contracts under the usual rules for bonuses, franchise players and dead money. The salary allocation, signing funds, compensation and club cash impose separate constraints. Foreign salaries do not use domestic cap room. A cheap, controlled roster can win with cap space left over. The policy spends when it finds an upgrade or a player worth retaining.

- Project the lineup, the club's actual rotation size and four important relief jobs. Account for defensive position changes, second-team players and return dates. Use the projected value of each job to compare arrivals with current players.
- Search multiple positions in trades. Rebuild both affected rosters after the complete package. Price the seller's losses, backup catcher coverage, ready replacements and genuine salary relief. Existing consent, eligibility and financial checks still apply.
- A solvent contender aims toward 96% cap use, constrained by spending authority and repeated tax exposure. The general allocation can move up to 12% of the cap into payroll through the normal budget control while preserving at least half of signing funds. A specific competitive bid may justify an additional transfer under the rules below. Check compensation and move part of an FA bonus to salary if required. Guarantee, term and cap charge stay intact.
- Reconsider FA needs after an arrival or departure. A bidder can increase the annual price or match one more year when the player and a competing club both want the term. Apply age, valuation, available money and offer limits. Two repeatable problems involved an agent replacing a valid 900 offer with an unfunded 965 and a club losing a four-year race because its only pricing model used three years. Daily bids and agency reports now use the same two-day spacing and funding checks. Explicit final-round responses have their own rules. Monetary figures use millions of won.
- Review controlled players before opening day. On July 1 and September 1 consider proven regulars who are one season from FA. Require 180 PA or 75 pitching outs and usually 2 WAR. Elite players and dominant relievers can qualify with less. Limit the rest-of-season projection, price the loss of the player's job and apply the real negotiation and payroll rules. At 3 WAR the individual ceiling can reach 25% of the cap. A deal starts next season. Make the agreement visible on the player card and count the future years of control even during the last year of a previous FA deal. Preserve the current salary, account for the new salary, signing money and term in future valuations, clear automated listings and protect the player in routine trade searches. Financial crises, voluntary departures and strong legal offers can still lead to a trade.
- Evaluate affordable released players aged 25 or younger with scouting reports. Use waiver priority and take over the actual contract. The weekly unsigned-player search allows two additional hires per club per season. Reserve space for foreign players and a final vacancy. Give recent young additions 90 days of protection from discretionary cuts.
- A five-year run exposed a retired or released batter in a suspended box score. Read the archived batting totals, including the batting side of a two-way player. Omit unavailable pregame totals when no archive survives. Keep the release and completed plate appearances.

## Contender adjustments, December 15

Gameplay commit `d8be0715f` follows `bab87a6ff`. These adjustments use the normal and hard policy gates once the career is active. There are no changes to the match engine, tax calculation or service-year limits.

- An AI contender can cover a specific FA payroll shortfall through the ordinary budget slider. Test the new term and price against the current market. Use increments of 100 million won, leave a reserve of 5% of the cap after the bonus and compensation, and keep other standing offers individually affordable. Check the actual offer again after moving money. A failed check restores the allocation. Planning a bid never moves money. An active user's allocation stays untouched during delegation.
- Compare each projected starter with the league median for the same job. For pitching, compare the last rotation and fourth relief jobs. Use direct grades to detect a weak position, so an infielder's ability to move to another job does not count as two openings. Prioritize candidates who close a gap in FA and trade searches. Salary, player eligibility and package evaluation still apply.
- At the next contract review, check for a title in the last completed season and another one within the two preceding seasons. The player must have contributed at least 2 WAR and 1.5 WAR respectively for this very club, with at least 120 PA or 75 pitching outs in each. Up to five percentage points enter the annual assessment or extension demand. The existing combined 15% ceiling includes this adjustment. Guaranteed years stay intact. The user and AI get the same quotes.
- When the buyer is the defending champion or a current dominant club, value a young affordable regular's remaining seasons if his departure leaves a real hole after accounting for the whole return. Check current salary, next-season cost including signing bonuses, service time and the buyer's projected upgrade. A return that covers the loss avoids this extra cost. No new veto or change to the general trade surcharge.

### Short comparisons

The comparisons below use generated career saves. They cannot estimate the title probability of a skilled human.

- Replay the first 14 days with `tools/measure-club-fa-1215.cjs` on the control markets from seed 11 in 2028 and 2030, seed 22 in 2026 and seed 33 in 2029. Among 130 players, 49 received a raise in each version. Funded raises went from 200 to 203 and players drawing repeat bids from 41 to 39. Signings across the 14 days changed from 54 to 53. Both versions had zero unfunded raises and zero violations of the two-day spacing check. These four markets include known payroll constraints and are not a league-wide estimate.
- Seed 11, 2030, club 4, player 130. The old market left the player unsigned at day 14. The revised club moved 1,000 million won to payroll at opening and retained him six days later for four years at a guaranteed annual average of 3,510 million. The bid projection used 2,245 million per year plus a 5,060 million bonus. That totals 14,040 million. The new split changed neither the guarantee nor the charge against the cap.
- Inspect January 2027, 2028 and 2029 from seed 1000, before trade packages or player consent. Two of 27 rival searches changed first choice. Club 0 prioritized a DH over a first baseman in 2027. Club 5 prioritized a second baseman over a third baseman in 2028. Both targeted positions below their league medians. These rankings say nothing about how many deals closed.
- The scripted manager in that career won in 2027 and 2028. Four-year extension quotes for all 51 eligible players in January 2027 and all 61 in January 2028 matched the old build. In January 2029, two of 64 eligible players asked for more per year, from 1,385 to 1,440 million won for player 219 and from 680 to 715 million for player 351. Existing contract data matched across both builds.
- On the January 2028 and 2029 title defenses from that career, 920 of 2,882 hypothetical offers drew higher asking prices. The 84 packages clearing the initial evaluation and preflight checks without cash were unchanged. The sellers still accepted suitable returns. In a separate boundary case on January 1, 2028, team 6 offered players 219 and 668 for team 1's 22-year-old catcher 1309. From identical copies, `proposeTrade` accepted 100 million won on the old build, rejected that price on the revision, and accepted 300 million on the revision.

The rule filter `우승 경쟁 12-15` covers these decisions on constructed rosters, including cancellation, player control, other open bids, salary caps, the easy setting and delegated user decisions.

## Foreign scouting

1. Review paid regional networks at the winter market opening. A founding draft starts on January 2. Check its networks before the first daily bids. Existing clubs that missed the December review get another opportunity on January 1. Count assigned scouts towards future coverage. Use the existing fees for upgrades in the US and Latin America, with basic coverage in Japan when affordable. Deduct loan principal from cash for this decision. At 1,500 or more available, allow up to 6% for contenders and 4% otherwise. Add four percentage points when at least two regular foreign jobs need filling. The combined extra allowance tops out at 400. Respect a manual plan and skip clubs in austerity.
2. Cover each domestic scouting region before moving a spare scout abroad. Keep at least four amateur scouts, preserve each region's best skill and protect active observation capacity. Automatic school visits and winter camps allow reassignment. Manual trips, tournaments and the normal staff movement lock still apply. Move at most one surplus scout to the US or Latin America per review. A founding club can do this on March 1 after its winter signings. The regular adaptation delay still applies.
3. Keep evaluating potential successors throughout the opening month and the incumbent's adaptation period. Each office maintains its own watch list of up to four. Use the GM's regional information level and assigned scout bonus. Double reports for one returning, incomplete lead that can be investigated that week. Newly added names start at zero. Pause reports when the common region rules require it. A successful inquiry can add a lead to a free slot immediately.
4. Normal difficulty uses each club's estimate. An uncertain early impression gets a limited cross-check against public overseas results. Hard preserves the existing accurate rating rule. Private leads remain private. The weekly general department roll stays in place. If that roll misses but is below the strongest eligible US or Latin America assignment's chance, a rival can find one player through its own office. Both sides use `scFindChance`, `fFocusOpts`, the regular player generator and the same exclusive window. Wait out the transfer period before adding the scout's skill. For example, an active skill-four scout with effective network level three qualifies at 55% including the base department's chance. Only one regional lead may stay on the market per club. A club with a full roster needs a replaceable incumbent. The assignment targets a starting pitcher or a weak batting position and has the usual 75% chance to match. These additional leads are generated on an isolated stream after all ordinary finds. They enter the shared market after exclusivity, without using a slot in the weekly, sister-club or year-turn thresholds.
5. Start watching early agency previews and private finds during the fall without bidding before the market opens. During early winter, wait for a report on a borderline player before committing to a guaranteed salary. Set a higher bar for a reliever. Ease the threshold ahead of the existing February 1 fill. Strong candidates can prompt early bids and a real contest. Keep the GM's response window. The weekly review precedes new contacts. Recheck strong inquiries and private finds once the next day so a short permission or exclusivity period can still be used.
6. Review all regular slots weekly. A team with a full roster can inquire abroad every four weeks when it has a need. Keep one inquiry for injury cover. Consider the role, projected gain, price and guarantees after a replacement. Observe the ordinary registration deadline, medical checks and replacement limits. Restore the original roster after a failed exchange. In winter a club with no prior dead foreign salary can make a one-off exception to its internal cost screen for an incumbent rated below 53 internally. Require at least 1,500 after reserving his guarantee and all loan principal. For debt-free clubs from March 1 until opening day the reserve is 1,000. When no regular import can start, give a comparable starter a 2.5 point preference in the ranking. The ordinary signing checks, salary limits and charges still apply.

The new rival decisions are enabled after world creation on normal and hard through `aiWinOn` and `aiRecruitOn`. The postseason before a winter appointment runs outside `buildWorld`. Exclude its temporary world vacancy too, so the initial watch lists remain identical. The active GM retains budget and extension decisions. Explicitly delegated tasks keep their own entry points. New save fields are optional. New random choices use isolated streams. Real transactions can change later calendar events, random draws and standings.

## Club development and staffing

These changes follow the five-season measurement below. Normal and hard use the existing scouting rules. The additional actions are disabled in world creation, including the pre-appointment vacancy. The human GM's delegation settings remain independent.

- Use the existing seasonal manager endorsement and two core places. The manager's eye and the club's scouting estimate inform the ranking. Consider credible potential even during a title run. Avoid marking a long-term absentee for the program. Give supported players priority during discretionary roster cuts. The existing growth effects and same-position morale costs apply.
- Use the existing weekly meeting budget. A blocked young player can earn a six-week Futures request. Current core players and unresolved requests count toward the same four places. The call-up marker stops a request from reviving later. A club can ask its manager to consider up to two different positions for the first team. Review at intervals of at least 30 days for the same manager. Player quality, position gap, recent production and team plans matter. The manager uses the ordinary acceptance, partial approval or refusal rules. No starting spot or growth is guaranteed. The regular roster and lineup logic still checks the player's eligibility. The decision belongs to that manager and club.
- Evaluate game management, discipline, rest and eye for talent. A contender emphasizes game management while a rebuilding team gives more weight to the manager's eye. Weigh salary, roster fit, reputation, relationships and internal candidates. At expiry compare the incumbent to unsigned candidates. A title favors continuity. Former players are ranked using their coaching records. The contract and dismissal procedures are unchanged.
- In the monthly coaching market, favor teaching for first-team positions and development for the farm. Prioritize strong scouts and analysts subject to the league's monthly hiring limit, payroll, accepted bids and regional coverage. Fill all department heads first. Each rival can also hire up to two assistants a month through the shared market, with ordinary salary costs and limits on each department's effect. Leave the delegated human team's staffing scope alone.
- A low-rated regular foreign player (below 53 internally) may be replaced after 14 days from opening and 14 days with the club. Through day 30 require two remaining changes, a candidate estimated at least 56 and seven points better, at least one projected win of additional value, and cash to keep a reserve after debt principal and price. Protect an effective opening performance from eight innings or 30 plate appearances, recent arrivals, multi-year commitments, temporary cover, injuries and the GM's response window. Normal reviews and the injury route remain separate.
- Emergency care and buildings have different horizons. Review hospital and prevention needs on scheduled dates with available operating funds. Preserve the public rates, hospital recovery rules and remaining obligations. A modest investment preference for a lagging facility requires at least three affected players, three different 30-day periods and a span of at least 90 days at the same club within a year. Four long diagnoses can favor rehab and eight diagnoses can favor strength training. Ordinary building dates, budgets, approvals and upkeep remain in force.
- Capital support and an appeal after rejection already use the owner's approval process. For title rewards compare the actual two eligible upgrades, less two years of added upkeep, with the FA grant. Preserve construction in progress and the three-year wait. Cash-strapped teams can choose operating funds. FA funds are recorded per club and year. Retaining a club's own FA qualifies. Unused money is assessed once on February 1, with outstanding amounts tracked when cash is short. An independent club can receive an investor award and pays for its own player bonus. Preserve the former GM's pending award and avoid a second payout.

## Winter programs and expansion

The previous development reserve for recurring investments could block a single course even when the club could pay it. Check liquid cash, operating funds, escort obligations and registration dates separately. Keep the ordinary charges. Preserve at least 1,500 and half the remaining signing funds on an optional transfer, with a cumulative transfer limit of 400. A tight club cannot make this transfer. Respect prior entries and explicit refusals. Check the fall league and the early Australian deadline separately. Prioritize cheaper domestic places if both groups do not fit. Recheck other courses after settlement, avoiding duplicate, unavailable and ineligible participants.

Six controlled replays used the November checkpoints for seeds 11, 22 and 33 from 2028 and 2030. Hold rosters and cash at the same initial values. Call the actual rival program review on November 10, 20, 30 and December 10. Start with 250 entries across 54 offices. Winter registrations reached 346 of 1,620 possible places before these changes and 1,085 afterward. The extra direct charges during each replay totaled 2,794 and 26,584 respectively. Escort commitments rose by 1,920 and 9,160. All registrations were unique within their clubs and subject to team limits. These counts measure applications. They exclude fall training, cancellations later in the year and intervening market activity. They do not measure January attendance in the reported save.

Expansion protection uses club membership during national duty and displays the call-up in the selector. A valid unprotected player in the submitted pool is eligible for the November 20 pick. Preserve the original rules for new arrivals, earlier finalized lists and players who are otherwise exempt. The second draft was outside this change. A November 2027 checkpoint contained three call-ups among 70 eligible players. Both November 6 and November 19 submissions were tested through a save reload, the actual pick of 엄준영 and 1,000 in compensation. Protecting all three prevented the pick.

## Matched January decisions

Use the three January 1, 2031 snapshots of the control (the files marked 2030 in the season observer). Run `tools/measure-club-trades-1214.cjs` against `9fe230e10` and `bcfc1b064` with only those files in the input directory. Give each rival one search, each from the original save with the same trial seed in both engines. The buyer is the club initiating a search. Use the existing `teamRating` independently of the new roster projection. These are independent opportunities. They do not form a season, and the outcome of one search never changes the next.

Of 27 attempts, 2 original and 12 updated searches completed a trade. The initiating team improved in 0 and 11 cases respectively. Both teams improved in 0 and 5 cases. The combined rating improved in 0 and 9 cases. In the updated version six sellers lost current strength, four of whom were cash-constrained and obtained salary relief. This supports broader searches for useful deals. There is no annual minimum and the evidence cannot identify the cause of a specific 2035 result.


For the same 27 rival offices, compare the choice from each available external manager pool with the same random seed. Exclude reserved candidates and former players in both runs. The mean of tactics, eye, discipline and rest across the chosen managers rose from 53.18 to 60.57. Eighteen comparisons improved, eight tied and one fell. This isolates selection, without forcing a manager to leave. On those same saves, running only the monthly front office checks on February 1 and March 1 produced 0, then 0 assistants in the control and 18, then 36 in the updated build. Nine of the 27 offices hired assistants. Budgets and commitments restrict the others.

Across 15 unmodified January checkpoints there were 7,259 regular import estimates on 135 club boards. Compare the initial scouting estimate with the cross-check in the same engine. Mean absolute error fell from 5.910 to 5.634. In the top three spots on each board, the number of players rated 70 or higher increased from 48 to 58 out of 405. The count below 55 fell from 34 to 18. Candidates can appear on multiple boards. This measures reports before a contract or medical.

## Earlier comparison across five seasons

The control is `9fe230e10`. The update is `428bb3a30`. This checkpoint predates the winter, staff, prospect, medical, owner and early replacement changes above. Both builds used three founding drafts on normal difficulty, seeds 11, 22 and 33, and the same delegated GM strategy. Each run advanced one day at a time until its fifth FA market closed. Match the same club, calendar year and initial seed. Exclude human employers on either side. This leaves 125 pairs and excludes 9 original and 7 updated observations. The 55 win-now pairs qualified on both sides at opening through the win plan or highest urgency level. Club objectives change as the game unfolds.

### Payroll and operating results

| Measure | Original | Updated |
| --- | ---: | ---: |
| Cap use before offseason | 79.0% | 80.1% |
| Below 70% | 42 | 30 |
| Above cap | 15 | 9 |
| Win-now cap use at opening | 87.2% | 89.9% |
| Win-now cap use before offseason | 87.9% | 88.8% |
| Win-now below 70% | 7 | 3 |
| Win-now above cap | 11 | 6 |
| Mean domestic salary expense | 12,154 | 12,636 |
| Mean foreign salary and international network expense | 6,060 | 5,749 |
| Mean annual net result | 746 | 1,041 |
| Loss-making club-seasons | 37 | 34 |
| Gross losses of those clubs | 48,146 | 55,666 |
| Negative cash before offseason | 4 | 9 |
| Combined shortfall | 5,631 | 10,567 |

Cash is measured immediately before `offseason()`. Negative balances and the losses of loss-making clubs are a risk. Each of the 13 negative cases above had a positive cash balance and no loan principal on January 1. Two updated balances and one original balance were short by less than one million won. Annual expenses come from settlement entries. The foreign salary line includes Asian-quota and temporary contracts.

There were 18 moves into payroll. Eight signed FA deals shifted 5,780 of signing bonuses into salary. The full updated careers had 335 recorded FA payments. Every guarantee reconciled with the signed annual rate, years and bonus. Clubs signed 27 spring extensions and 37 in-season agreements in the matched sample. Across the entire updated league 38 out of 39 in-season negotiations succeeded. All 38 contracts started on the agreed terms for the same team by January 1. The screen for an advance offer is selective, and an agent can reject the terms.

Acquisitions of released players aged 25 and under rose from 53 to 114. The weekly search made 47 of these hires and three waiver claims cleared the new development screen below the previous current-ability threshold. The complete FA classes contained 430 and 388 players. A raise reached 9 of 29 and 24 of 26 impact players, including 6 of 17 and 15 of 16 elite players. The controlled replay below separates competition from changes in the class.

### Foreign recruiting

| Measure | Original | Updated |
| --- | ---: | ---: |
| Effective US coverage of at least level two at opening | 36/125 | 121/125 |
| New regular foreign contracts | 276 | 231 |
| With a positive watch report before signing | 36 | 119 |
| Mean absolute error of the scout estimate before the medical | 5.41 | 3.49 |
| Mean displayed rating on signing | 61.41 | 64.44 |
| Signed below 55 | 42 | 6 |
| Signed at 70 or more | 28 (10.1%) | 45 (19.5%) |
| Signed by the discovering club | 21 | 43 |
| Signed before publication by that club | 14 | 31 |
| Of those exclusive signings, 70 or more | 2 | 6 |
| Regular foreign players at opening | 374 | 375 |
| Mean opening rating | 64.60 | 65.04 |
| Clubs acquiring a player rated 70 or more | 25 | 35 |
| At least 70 at opening | 62 | 77 |
| Clubs fielding at least one such player at opening | 56 | 62 |
| Clubs with at least two such players | 6 | 15 |
| Average WAR for the opening club | 2.49 | 2.51 |
| Below 1 WAR | 129 | 97 |
| At least 3 WAR | 152 | 154 |
| At least 5 WAR | 38 | 27 |
| Healthy midseason swaps | 88 | 51 |
| Average change in internal rating on these swaps | −1.30 | +3.04 |
| Down at least five internal rating points | 25 | 0 |

The extra regional assignments generated 162 leads. The originating club secured 18, including 12 before publication. Four of those 12 signed at 70 or more. For example, in seed 11 Suwon found pitcher 타이 해밀턴 (1421) on day 734 and signed him on day 735, ahead of publication on day 778. The contract was 1,190. His estimate was 67, his signed rating 74 and his first season produced 188 innings, a 2.68 ERA and 6.38 WAR in 30 games. The extra regional route is a subset of all scouting. Medical checks and a public release can change the result.

In this sample, opening players rated 70 or more averaged 3.47 → 3.96 WAR for their opening club. The full updated cohort of 77 included 56 with at least 3 WAR and 15 with at least 5. Across all opening players the lower tail improved, yet 101 of 125 club-seasons in each build had at least one player with 3 WAR. Counting each player again if he stays for another season, the new regional route supplied 38 opening appearances and 3.00 WAR on average, with 21 at 3 WAR or above.

The updated offices made 70 direct inquiries with every regular job occupied. The inquiring team signed eight of those players within 30 days and another team signed nine. A targeted upgrade led to an immediate signing in 30 of 35 cases, including 20 during the season. Incoming foreign players of all kinds filled regular jobs at the next snapshot 287/351 → 278/314 times. A more selective signing rate does not guarantee a better season. Opening WAR changed little and the number of five-WAR seasons fell.

Each side won 14 titles and played .502 baseball in this comparison of whole leagues. A title is always awarded to one team.

### Identical FA markets

Replay the first 14 days of 15 real opening snapshots, with the same local seed for each auction day in both builds. Only the domestic market, its necessary responses and compensation run. No later roster development or other business takes place. The league's initial player pool, demands and club budgets are identical. Count a raise only if the bidder passes the cap and funds checks. A club can beat another club with its first bid. A repeat requires improving its own standing offer.

| Opening group | Players | Drew a raise, old → new | Drew a repeat, old → new | Signed by a repeat bidder, old → new |
| --- | ---: | ---: | ---: | ---: |
| All domestic | 430 | 102 → 151 | 93 → 129 | 55 → 75 |
| Impact | 29 | 5 → 22 | 5 → 16 | 4 → 10 |
| Elite subset | 17 | 3 → 12 | 3 → 11 | 3 → 6 |

Elite means internal rating at least 62, or at least 54 with 3 expected WAR. Impact also includes 60 with 2 expected WAR, or 54 with 2.25 expected WAR and 3.5 WAR in the completed season. These are nested groups. There were 380 → 741 funded raises, 4 → 0 unfunded raises and 23 → 0 instances of two raises less than two days apart by the same club for one player. Among 130 signings matched within the window, annual value rose by 166.04 on average. In seed 11's first market, player 162 received four successive rival increases. The last bidder matched the fourth year and won at 3,775 per year.

The full-season runs use the actual calendar. Opening pools vary as teams extend players before FA. Auction counts include every recorded AI raise at the time, including the original engine's agent revisions. Matched team statistics exclude clubs run by a human in either assignment. A repeat win pairs a completed contract with the same club, player and market, including January deals.

In the full updated career for seed 11 the same player (조유성, 162) signed a three-year extension for 2,945 per year with Daejeon on July 1. His WAR at the time was 4.43. The agreement kept him out of that winter's auction. This is why the controlled bidding comparison starts from saved opening markets.

### Fresh first winters

A separate opening check used 12 previously unused founding seeds (5011 to 5187 in steps of 16) after the policy was chosen. The same nine AI clubs per league played through opening day. A permanent opening slot excludes a temporary injury cover. These counts overlap neither the five-season comparisons nor the pilot games used to adjust the policy.

| First winter and opening day, 108 offices | Original | Updated |
| --- | ---: | ---: |
| Offices with a US scout at opening | 0 | 108 |
| Offices missing a domestic scouting region | 36 | 0 |
| New regular contracts | 401 | 297 |
| With a report before signing | 5 | 121 |
| At least 70 at signing | 51 | 60 |
| Private discoveries signed before publication | 28 | 51 |
| At least 70 among those private contracts | 6 | 17 |
| Releases before opening day | 128 | 25 |
| Regular foreign players rated at least 70 at opening | 58/321 | 68/324 |
| Clubs with at least one such player | 50 | 51 |
| Rated below 55 at opening | 9 | 16 |
| Foreign starters in the rotation | 150 | 170 |
| Mean dead foreign pay at opening | 1,262 | 230 |
| Mean foreign guarantee plus overseas network cost | 5,177 | 4,305 |

The new regional route found 42 candidates in these starts. The finding club signed 24 of them before the public period, 10 rated at least 70. Existing scouts, publicly available candidates and direct inquiries remain relevant. Under the original policy, replacing early misses repeatedly could still give a club a strong opening roster at a higher guaranteed cost. All the rates are observed results under these settings. No player tier has a guaranteed drop rate.

## Reproduction

Use the engine built at `9fe230e10` as `$OLD`. Run in the updated tree with an absolute scratch path in `$OUT`. Keep reports and checkpoints local. The comparison tools execute trusted engine builds and optional extensions. Run one career batch at a time. Use the earlier gameplay build for the historical comparison. The current build exercises subsequent changes.

```sh
bash build.sh
bash build.sh --engine-out dist/engine.js
node tools/check-static.js
FOREIGN_MARKET_BASE_ENGINE="$OLD" node tools/check-foreign-market-baseline-1124.cjs
NEW_GAME_ONLY=1 BASE_ENGINE="$OLD" node tools/check-same-output.cjs
JOBS=2 ONLY="구단 AI 12-14" node tools/check-logic.js
JOBS=2 ONLY="구단 운영 12-15" node tools/check-logic.js

measure_club_seasons() {
  node tools/measure-longrun-1212.cjs --seeds "$1" --seasons "$2" \
    --engine "$3" --extension "tools/lib/club-ai-$4-1214.js" \
    --checkpoints "$OUT/$5-saves" --out "$OUT/$5.json"
}
CLUB_AI_WINDOWS=1 measure_club_seasons 11,22,33 5 "$OLD" season base
measure_club_seasons 11,22,33 5 dist/engine.js season policy
node tools/measure-club-ai-1214.cjs "$OUT/base.json" "$OUT/policy.json"
node tools/measure-club-fa-1215.cjs "$OUT/base-saves" "$OLD" --details
node tools/measure-club-scouts-1215.cjs "$OUT/base-saves"
node tools/measure-club-trades-1214.cjs "$OUT/base-saves" "$OLD"
node tools/measure-club-trades-1214.cjs "$OUT/base-saves" "$OLD" --offers

for side in odd even; do
  CLUB_AI_GROUP="$side" measure_club_seasons 11,22,33,44,55,66 5 dist/engine.js season "$side"
done
node tools/measure-club-ai-1214.cjs --mixed "$OUT/odd.json" "$OUT/even.json"

node tools/measure-longrun-1212.cjs --winter --seeds 301,402,503 --seasons 3 \
  --engine "$OLD" --extension tools/lib/club-ai-season-1214.js --out "$OUT/appointment-old.json"
node tools/measure-longrun-1212.cjs --winter --seeds 301,402,503 --seasons 3 \
  --extension tools/lib/club-ai-season-1214.js --out "$OUT/appointment-new.json"
node tools/measure-club-ai-1214.cjs "$OUT/appointment-old.json" "$OUT/appointment-new.json"

for trade in 0 1; do
  for side in old new; do
    engine="$OLD"
    if [ "$side" = new ]; then engine=dist/engine.js; fi
    CLUB_AI_TRADES="$trade" measure_club_seasons 1000,1077,1154,1231,1308,1385 3 "$engine" user "$side-$trade"
  done
  node tools/measure-club-ai-1214.cjs --user "$OUT/old-$trade.json" "$OUT/new-$trade.json"
done
```

Use `CLUB_AI_HARD=1` for both mixed assignments to exercise hard difficulty. Keep the other optional variables unset except in their indicated commands. The mixed test changes the policy gate in the observer only. Both sides play in the same market, so roster decisions on one side affect the other. The game, eligibility, salary rules and scouting limits are shared.

The season observer keeps a ledger outside the save. For a winter appointment the previous partial season supplies the sources for opening signings. Calendar-year activity counts only full seasons. The full-career comparison pairs seed, calendar year and franchise and excludes human employers in either assignment. An incoming player occupies a regular job at the next monthly roster snapshot if he makes the lineup, rotation or first four relief places. An immediate import upgrade registers on the searching club that day. A later signing can appear after the GM's response period. The in-season replacement comparison requires consecutive release and registration entries for the same club on the same day, a known regular import, no reported injury to the outgoing player and no temporary contracts. Internal ratings are rounded before differencing.

Import quality at signing uses the game's displayed score after the medical. A 70 cutoff is a reporting choice. An exclusive discovery was signed by the scouting club before the lead became public. Track private leads through publication only when that entire period is observed. This includes finds during closed signing periods and when all jobs are full. A watch spell counts once per team, candidate and start date within a calendar year. Reports can carry across the year boundary. For inquiry outcomes, follow a regular import to the first registration within 30 days by any club, excluding incomplete observation windows. Opening WAR follows each regular import's work for the opening club only. A player retained in multiple seasons can contribute more than one opening observation.

A raise can be the first time a team beats another club's current offer. A repeat bid requires a previous offer by that team and a higher term-adjusted score. Credit a later win only to the same club in the same market, including January. Separate the replay of identical opening markets from the full careers, where retaining players changes the available FA class.

Use `CLUB_AI_OFFICE=1` with the season extension to include the pre- and post-review budgets, winter registrations, January attendance, department members, and rival searches and trades. For an annual count, exclude a deal involving the active human employer on that date. A search, an approved package and a transaction measure different stages. The check for the reported decline needs the original mixed-version save or comparable league data.
