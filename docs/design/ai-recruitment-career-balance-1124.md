# AI recruitment and domestic overseas careers — local balance, 2026-11-24

This is a separate prospective balance change, based on the private six-feature preflight tree `aaa08f8e`. PR421's facility/academy/training/youth investments are retained. This work changes recruitment and new extension decisions, never ratings, game results, existing signed contracts or overseas contract ownership.

## Measured gaps

A frozen baseline engine and the edited engine run the same seed and controlled cases. The paired report is `ai-balance-before.json` / `ai-balance-after.json` in the local evidence directory; these are fixtures, not live player or season statistics.

|Case|Baseline behavior|Resulting behavior|
|---|---|---|
|LF68 incumbent; LF64 available; weak DH|Ignores 4.84 market-model incremental wins because the same-position incumbent is better|Considers the DH improvement and signs through `signFree`|
|68 players; one expendable expiring veteran earns755; target asks750|Refuses solely because the released salary exceeds the new salary|Pays actual release cost and can improve the roster; no salary-order filter|
|Full roster, useful FA, WTP3600, interest0.905, solvent club|Bids cannot survive roster validation|Can release one expendable reserve and submit a valid ordinary bid|
|Useful affordable FA still on the market|Pads incumbent payroll1600→5920|Keeps1600 while negotiating; ordinary capped floor adjustment resumes when the opportunity is gone|
|Proven OVR66, WAR8.23, overseas desire90, service6, new six-year extension|Accepts enough money without a posting clause|Requires a timely real posting clause or a shorter term|
|Former FA, service9, one signed year left, early renewal|Another six-year non-FA extension can bypass overseas FA evaluation|Waits for the genuine market decision; current signed year remains intact|

## Recruitment and financial rules

- The existing market engine remains the valuation authority. Observed performance is mixed with current ability using `mktBase`; actual fielding/DH, fifth starter and leverage-reliever replacement values determine an upgrade. A supplemental signing requires at least3 role-score points of improvement and market ability50. Saturated positions are not collected merely to spend money. The ordinary vacancy/injury recruitment path still runs.
- Supplemental free recruitment ranks the actual improvement and production before raw OVR. Current RP ability uses pitching tools (`penV`) rather than stamina, consistently with the shared trade helper; batting readiness can recognize a real DH. Current production is shrunk toward that role ability, not an inflated RP OVR. Potential/scouting visibility follows the separately maintained common scouting/trade provider. The buying-club observer is now explicitly forwarded to its growth forecast so a free-player or cross-club call cannot accidentally use the wrong observer. This commit does not change `potSeenIn`, `potSeenD`, `aiDraftEst`, draft generation or public scouting estimates. It uses the shared current-ability/growth-forecast seam; the integration owner can apply the agreed potential policy separately. Hidden future `realK` or luck is never inspected. Mature stalled assets aged28+ use the shared age/time-to-develop forecast before retaining a roster slot; useful younger ceilings and protected/core players remain protected. Waivers, prior-club bans, registration windows, current/projected68, cap approvals, contract age and retirement checks remain shared with human actions.
- FA recruitment reviews a real market opportunity at opening/weekly repricing and after actual moves. It uses actual willingness to pay, plan/age rules, external-FA quota, cap, compensation and allowed contract length. It neither guarantees every FA a contract nor bypasses the player's market reports or interactive final bids.
- A full club may release only an expendable, noncore, nonrookie reserve without protected FA/extension/future-contract/away restrictions. Real severance and dead salary remain in the standard books. Rare release commits reuse the existing transaction rollback; planning never clones the entire world.
- Liquidity quotes retain the existing operating, stadium, committed development, recurring-facility and academy reserves. Actual new salary commitments are reserved for their first season, with already reserved development salaries excluded from duplication. FA signing bonuses remain in the existing `faBDue` settlement book, and compensation is paid/reserved normally. A new quote uses the real salary/bonus split. Loose or stale AI offers cannot settle without the same funds check.
- Legacy facility initialization is shadowed only on the small facility object when quoting affordability. Rejected recruitment does not migrate a save or consume main RNG. Repeated review and JSON reload do not repeat costs or releases.
- Incumbent floor raises wait while a genuine affordable FA upgrade can be negotiated. Afterward the existing service caps, market ceilings and remaining floor contribution apply; there is no forced inflation to satisfy the floor.

## Overseas career choices

The existing desire (`mlb` plus posting pull/star interest), service, age and observed performance establish career pressure: domestic players aged23–33, service5+, OVR60+, and at least one of the last two seasons with WAR3+ and300 PA or90 IP. Returning overseas players are excluded. Age/eligibility must still leave a real overseas window.

Before overseas-FA eligibility, a new extension that covers at least two years beyond the first posting opportunity requires a real posting permission by that opportunity, or a shorter contract. Both human and AI use `extJudge`; a contender AI can negotiate the same enforceable clause. Once overseas FA is eligible, or a former FA's coming market decision would be erased, an early renewal waits for market evaluation. An inapplicable posting promise cannot replace that FA choice. This also prevents repeated short non-FA renewals from erasing the service9 decision.

Signed terms are never rewritten, and no player is forcibly exported. Actual posting/overseas FA still uses the existing eligibility, windows, clauses, club decisions, offers, rejection reasons, probabilities, MLB population control and age terms. A player can still choose a domestic FA contract through the real market.

## Validation

`tools/check-ai-market-balance-1124.cjs` covers actual DH/production upgrades, release costs, old-save purity, budgets, waivers/cap/projected rosters, real scheduled FA bidding/signing, poor/protected/quota/compensation controls, stale offers, repeated/reloaded decisions, floor ordering, human/AI career parity, enforceable posting, former-FA and repeated-renewal boundaries, existing-contract preservation and WORLD_BUILD. It is added to the focused CI matrix without removing any test.

The controlled real FA-day fixture signs without a human bid in6 days: annual salary1870, four years, existing bonus obligation6120, cash30000→29850 after C-grade compensation150, roster68. It changes no game wins. The lower raw58 player with observed market ability66.43 is selected ahead of raw61 with weak production/market46.50. These are opportunity/financial checks, not promises that lower clubs will win.

Local validation:25 focused market/career checks; existing AI development19, interactive FA20 (including1366/390/320 browser flows), café404–40615 and legacy11-09b4; static and canonical builds. The focused checker also traps access to hidden future realization in the RP role case.

Normal full `buildWorld(); claimTeam(6); hireMgr(first,3)` matches frozen baseline:1,533,544 shared draws and complete-state SHA256 `01d1484edf4586aa57b8ace5078a8afe19c99850abc05c86b7de747d06bd6f5d` excluding only `amBootMs`. New decision state is off during WORLD_BUILD. New scopes use hash RNG; legacy proposal RNG call sites remain.


Public draft preparation: based on published AI source `8c3e03f591d92780aca6a6dbaa588b14bca547a6`, with only the recruitment and staff source commits cherry-picked. The aggregate local ancestry and its built index are excluded. The public candidate rebuilds its own index/engine, adds a buying-club forwarding regression to the25 existing recruitment cases, and keeps the focused workflow entries for available files only.
