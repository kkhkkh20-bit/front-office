# Trade balance candidate — 2026-11-24

Release base: actual `main` commit `586792f0e3d1bc5f828c83f251c939a255f91450`, whose tree is identical to the reviewed FA commit `3965d4cb54e5353d767bd4141db026e4781b4fba`. This branch integrates the reviewed scouting commits `617a83ad` / `0728f287`, trade commit `57b0fb0f`, and draft consumer `ffcd9f77`. Generated HTML is rebuilt from these actual sources. The original local calibration used `aaa08f8e`; that aggregate ancestry is not imported. The two additional replay/search fixture commits change tests only.

AI potential judgement follows the user's final preference: sharp, fallible, two-sided institutional reports for both own and other players. `potSeenD` and `potSeenIn` consume `clubPotEstimate(tid,p)` without extra noise or clipping optimistic reports. WORLD_BUILD retains its old information evaluator. Reports stay anchored until meaningful observation updates them; hidden potential-only changes and future `realK` never enter valuation. No generation, player growth, ratings or history is changed here.

## Existing safeguards retained

Package discounts (1/.62/.42/.3/.25), diminishing cash utility and 22% cash share, top-five first-round pick need/quality gate, first-round accumulation premium, existing same-club annual/cooldown rules, starter replacement safeguards, contract control, and real cap/budget approval already existed. Performance already shrinks by IP/(IP+60), with lower weight for strong-eye/data GMs and a four-point maximum perceived-ability adjustment. No new annual trade-count cap is introduced.

## New behavior

- A package can upgrade each actual lineup/rotation/bullpen job once. Retained reserves and the other incoming players reduce marginal spare value. More than six incoming players use polynomial matching with the same objective; no package-size lock is added.
- Current RP valuation uses stuff/control (`penV`). Its reported generic ceiling is translated into role-specific upside using the same generic-OVR growth budget as actual development and draft evaluation; cache, depth and scarcity use that ceiling consistently. SP ability, starter eligibility, `spV`, workload and injury capacity remain intact. Trade planning/core/quality thresholds use the same role ability. Batter vitality already does not enter batting OVR and is unchanged.
- Growth is a forecast, not an instant award of potential. It allows ordinary time to an age-29 plateau, the existing +5/year ceiling, and uncertainty. Projected gains persist after the growth window instead of resetting to current ability. Two observed flat seasons reduce mature-player growth expectations; a recorded recent bloom or recent recorded growth on the same rounded generic-OVR scale as the historical snapshots can remove that stagnation inference and provide up to three forecast years, ending by age33. Hidden growth type and future realization are never read.
- Affordable young control is a future asset when the club's estimated position-adjusted ceiling reaches replacement quality (47), even without a large current-to-ceiling gap. A conservative option floor considers up to six controlled years, the same uncertain growth, committed salary including future extensions, and .85 annual discount. The estimate is used on both incoming and outgoing sides. A burdensome guaranteed contract can still be a salary-relief deal.
- At least 70% of outgoing scarce youth / first- or second-round rights must be covered by actual useful job reinforcement or comparable future assets. Spare quantity and cash may finish a fair offer but cannot supply that meaningful future consideration. Existing top-pick gates remain additional requirements.
- Saved exact counters retain their negotiation-count exemption but lose the 15% value override. Counters receive the ordinary full-package evaluation; pick/future-asset gates also apply to received offers and AI deals before any promise/tolerance rule.
- Recent unsigned and tryout acquisitions receive a fading resale adjustment based on durable acquisition provenance. A spare starts at 30% ordinary incoming value; an immediate actual job upgrade retains 75%. At signing the freely available pickup contributes zero collateral for another club's scarce future assets: its new salary is an inherited obligation, not capital paid to acquire it. Time or actual new-club play continuously establishes that collateral. Both adjustments disappear at 120 days or recorded 100 PA / 30 IP. Current-player exchanges remain possible immediately; no eligibility lock is added.
- A contender may trade a starter to a dynasty when the complete exchange improves its own current roster by at least two role points and preserves at least 60% of the buyer's improvement. The existing competitive premium remains. AI search no longer refuses before the replacement package exists; final evaluation still rejects junk/cash without useful replacement. Human and AI buyers use the same rule.
- Valuation memo entries include the evaluated report, current age/ability, observed development, control and contract cost. New observation refreshes value; an unobserved hidden ceiling change cannot leak through the memo or offseason outgoing floor.

The 30%/75%, 70%, 120-day/100-PA/30-IP and two-point/60% values are candidate game calibrations, not baseball laws. The time window matches the existing acquisition/listing reassessment window; sample cutoffs reuse existing unproven-player thresholds. Replacement quality 47 is the existing position-value reference, rather than a true-potential cutoff. Longer career evidence should guide tuning.

## Measured native behavior

Three deterministic lite worlds (1124001 / 1124011 / 1124023), native unsigned pool from `freeIndie`:

| Case | Baseline | Candidate with final shared reports |
| --- | ---: | ---: |
| Cheap unsigned pickup buys stronger high-ceiling youth immediately | 2 / 255 offers | 0 / 255 |
| Four zero-current-upgrade spares + max cash buy high-ceiling youth | 6 / 17 | 0 / 17 |
| Seller accepts mutual weakness-filling one-for-one | 489 / 1231 | 494 / 1231 |
| Three same-position upgrades credited as current jobs | 3 | 1 |

Weakness counts are seller valuation acceptances, not completed two-sided trades or financial approvals. A preservation control rejects all twelve repeated junk/cash future-asset quotes; it was already safe at baseline. Existing cooldown/annual legality is checked separately.

Additional native controls:

- January 1 and June 10: 234 unsigned-to-second-round attempts accept zero, including a controlled current52/display64 signing. The alternate veteran `trySign` path also cannot recycle immediately.
- Sharp reports initially exposed an executable two-leg chain: minimum-salary free1261 → underestimated young1B219 → a second-round pick after31 days. The final gate rejects the first swap without changing ownership, cash or trade records.
- A 28-year-old current36 / potential75 with two flat seasons buys second-round rights in zero of 18 offers. Same-ceiling age18 three-year raw projection gain is9.665, versus0.700 for the stalled mature player. Real current ability retains ordinary useful value.
- A native `develop` control improves a late developer from age30/current40 to age31/current44.21. Its observed expected growth changes0→6; changing hidden development type, realization factor and future boom date then leaves that forecast unchanged.
- Same-ID human/AI acquisition, trade value and sample fade match exactly. `simGame` / `applyGame` records100 PA in24 games and removes the discount. A genuine immediate job upgrade retains .75.
- Weak RP stuff/control43, stamina25, ERA0 over5 /20 /180 IP produces perceived adjustments .715 /2.322 /4.000. It cannot buy the ceiling65/70/75 youngster package. Larger samples still matter.
- A native short offer at gain2.91613 / need2.92641 was accepted only through the old saved-counter tolerance; the candidate rejects it.
- Fixed RP stuff/control45 gives current role ability45 at stamina25/46/80. The same reported generic ceiling68 implies remaining growth budgets25.4 versus18.8 at stamina25 versus80, and role ceilings70.4 versus63.8. Across100 matched native winter seeds, mean actual RP ability gain is1.389 versus0.945. Future value follows that genuine upside difference; it is not forced equal. SP stamina50→80 remains valuable; batter vitality25/80 leaves batting trade value unchanged.
- Twenty incoming outfielders receive only three current fielding jobs; selection order does not change assignment.
- Anchored reports do not reveal latent potential-only edits. Meaningful actual-work evidence refreshes report and memo; changing `realK` does not change value. Offseason outgoing floors obey the same observation boundary.

Actual AI transactions:

1. Native `aiTradeTry`: club2 acquires player454 from club7. After native `setEntry`, its weak3B job improves48.906→54.683. Player transfers and league trade records execute normally.
2. Controlled native `fdStrengthen`: contender club0 receives a33-year-old current57.470 veteran from rebuilding club3. Club3 receives a20-year-old current47.480 / potential70 plus a26-year-old current43.088 / potential43.130. Ownership, salary/cap/budget, consent, final valuation and movement recording remain active. The controlled market makes suitable youth available; it does not claim this frequency occurs naturally each season. The reported raw ceiling labels describe the fixture; the AI evaluator uses its report.

## Validation and limits

The integrated native behavior suite, five additional role/history controls, 18 scouting cases and report rendering, 12 draft cases, shared policy regression, build, static/canonical HTML and PN checks pass. Against the exact FA base, a standard full world has the identical normalized hash `01d1484edf4586aa57b8ace5078a8afe19c99850abc05c86b7de747d06bd6f5d` and 1,533,544 main RNG calls. The initial integration matched the reviewed sources; the subsequent role/history correction is covered by a native regression that fails on the original public code. The previous 57 focused trade regressions passed immediately before the narrow mature-momentum addition; its native development/hidden-input check passes on the integrated release. Common CI runs the existing regressions; the additional focused workflow runs only the new scouting, draft, native trade and policy cases. Repeated evaluation and save restoration preserve G and the main random stream after the existing manager-role cache is initialized.

These are focused deterministic cases and initialization checks, not a multi-season study of acceptance or dynasty frequency. Reports can still overestimate or underestimate a player; that is deliberate. Candidate calibration may need further tuning with long-career evidence. Draft distribution, forced failure rates, growth mechanics and public/community posting are outside this commit.


## Role/history review follow-up

`develop` records rounded generic OVR in `oh.o`. Comparing that record with current RP `penV` had given a completely flat low-stamina RP false mature growth momentum, while suppressing the signal for a high-stamina RP with real age30 growth. Both native flat controls now have momentum false, evidence .4 and no extra mature runway; actual age30→31 growth is recognized on the recorded scale after calendar advancement. No history writer or development mechanic is changed. The regression also checks report/body cache invalidation, actual100-seed development headroom, query purity and independence from hidden development type, realization factor and future bloom dates.
