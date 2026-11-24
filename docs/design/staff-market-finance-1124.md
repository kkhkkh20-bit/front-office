# Staff market: prospective pay and funded agreements

Local candidate based on `f91751ce`. This is a game balance calibration, not a claim about actual KBO staff wages. No public deployment, facility effect/fee change, new poaching system, ability change or supply-probability change is part of this patch.

## Audit before choosing the change

Existing production systems already provide shared candidate pools, team prestige/region/ambition/loyalty preferences, actual competing salary offers, AI monthly recruitment, coach promotions, counteroffers and late-autumn raids. Scouts/analysts use `51_staff_league`; coaches use `89_coach_market` and `89d_coach_rules`. Existing role/capacity, joining-season, retirement, recently signed protection, compensation and severance rules remain authoritative. Rival offers arrive in the two existing autumn windows, not weekly.

Three seeded worlds, sampled in March/June/November, had 130–141 available coaches per month, 12–21 with combined coaching/development 128+, and 0–2 at144+. Skill5 scouts were absent in these nine samples; skill5 analysts numbered1–3 per market. These observations do not justify making all staff five times as expensive or reducing every candidate pool. Entry-year current payroll was coach2300–2555, scouts420–460, analysts150, manager465–680 in the internal million-won unit.

Three reproducible gaps mattered:

- A coach trained to coaching75/development75 but still earning80 could renew at80 because the ordinary3% raise rounded away. That also renewed365 days of poaching protection.
- A user with actual available funds−92691 could hire a new coach at300 per year. Several AI paths checked only discretionary staff-pay caps, rather than actual funds and commitments.
- Pending user staff raids automatically departed after seven days even without an explicit retain/release answer.

The frozen audit is `staff-market-audit-before.json` in the external evidence directory. It is controlled simulation evidence, not live user data.

## Prospective compensation

`99f_staff_finance` centralizes deterministic quotes. Current signed salaries and abilities are never repriced on load/view. Initial world creation, claim and the initial manager hire remain byte-identical; initial candidate prices remain their original quotes. Later-generated candidates, newly ended contracts re-entering the market, retired-player staff candidates and voluntary new agreements use the new schedule. Ending and rehiring a trained elite cannot reset the wage to the old entry salary.

| New agreement | Minimum annual request, internal millions |
| --- | --- |
| Scout skill1–3 | Existing schedule |
| Scout skill4 /5 |270 /500 |
| Analyst skill1–3 | Existing schedule |
| Analyst skill4 /5 |180 /340 |
| Coach combined quality128+ or specialty maximum72+ |180 +10×combined excess above128 +5×specialty excess above72 |
| Manager tactics74+ or fame80+ |700 |
| Manager both tactics74+ and fame80+ |950 |

The old request remains a floor too: a previously expensive person never gets an automatic salary cut. Ordinary renewal still uses the existing percentage; the minimum actual increase is5 so a zero-cost protection reset cannot occur. A75/75 coach at80 therefore requests415 at a new agreement. No improvement, loyalty boost or hiring success is granted in exchange for these prices. Existing preference scores decide between funded offers; matching a salary does not erase the coach's ambitions or role preference.

AI coach discretionary caps still matter. A financially strong club can include the actual scarce-quality market request in its cap, so raising elite prices does not remove all AI competition and leave those coaches exclusively to humans. Tight/poor-plan caps remain restrictive. AI expiry renewal pays the same quality request; an unaffordable manager appointment uses an actual existing-coach interim rather than hiring an unaffordable star. Existing proposal random draws are preserved.

## Actual funds and recurring payments

`staffPayrollAt` sums real scouts, analysts, signed managers, first/Futures coaches and auxiliary coaches for the budget season. Signed future arrivals count in the year they join; expired contracts receive no false outgoing-salary credit. A new agreement must preserve one full annual staff payroll plus real replacement severance and poaching compensation, along with already promised cash and new player annual commitments. The same helper is used by user and AI hiring, accepted replacement decisions, direct AI acceptance, renewals and retain offers.

Available resources use the existing cash/support-budget distinction. AI and independent clubs use their actual cash; the current independent club also subtracts unsettled spending books. Corporate users use actual cash and the existing confirmed support-budget room. The support lock cannot grow simply because another staff member was hired. Live quotes bypass the UI budget cache so bulk renewal cannot reuse stale room.

This is a conservative new-agreement reserve for a full operating year, not an immediate extra wage charge or a new hidden ledger. Existing daily wages, season accounting, severance and compensation remain the only payment paths. Partial-year hires therefore pay only actual service days, and a signed next-season coach pays no current-season daily wage. Unaffordable proposals preserve incumbents, candidate ownership, pending decisions and original contracts.

## Actual rival decisions

The existing mail/market retain and release controls remain the decision surface. `staffRaidBlock` runs before all date/observation/day changes, both through `blocker` and direct `processDay`. At a valid deadline the game waits for the user's answer. Direct daily staff expiry routines also preserve the unanswered user proposal. Explicitly delegated scout/analyst replies keep the existing delegation behavior; coaches have no silently added delegation policy.

Stale offers, changed destination seats, unaffordable rivals, future arrivals, retirement, recently signed/renewal protection and closed transfer windows never force a departure or permanent blocking. Explicit release revalidates destination eligibility and debits the actual compensation/severance once. A rejected retain offer keeps release available. Coaches joining next season still join next season.

`07_daily` has two narrow guards. The parallel shared-scouting observation hook belongs after these guards (and its existing demo-end guard); combine both when cherry-picking. `86_ai_plan` changes only manager candidate filtering/pure fit evaluation; the parallel trade agent's `planTradeMul` is separate.

## Verification

- 31 new engine regressions exercise actual user and AI contracts, current and next-year payroll, daily payments, real severance/compensation, funded/insolvent controls, recurring role limits, matching vs release, stale offers, delegated replies, direct daily entry, duplicate acceptance, repeated calls/JSON saves and no main-RNG reads by quotes.
- New UI regression at1366/390/320 clicks the actual retain/release controls. It verifies an unfunded retain leaves the decision open and a funded rival pays real costs, with no horizontal overflow and no PC page scroll.
- Existing staff-market assertions are retained. Their formerly zero-cash hiring fixtures receive actual operating cash; the replacement test keeps its exact760 discretionary payroll envelope via the existing `stBoost` field. Accounting assertions still require the same compensation/severance formula and one debit.
- The frozen normal initial world is compared recursively and by hash after `buildWorld(); claimTeam(6); hireMgr(first,3)`. Shared draws must remain1533544 and JSON hash excluding only `amBootMs` must remain `01d1484edf4586aa57b8ace5078a8afe19c99850abc05c86b7de747d06bd6f5d`.

The accounting audit also found an existing asymmetry: both human and AI pay the same fixed19000/24000 base operations, but only the human also paid basic coaches/managers separately. AI scouts/analysts were charged a full latest-roster annual estimate even after midyear joining. The existing `aiOpsDaily`/`aiOpsDue` worked-day ledger now covers all four staff types. Its settlement normalization removes the legacy scout+analyst estimate before adding recorded scout and analyst days, so no wages are counted twice. No08/39/66 facility source is changed.

Legacy saves with an accumulated old operations ledger retain their old scout/analyst annual estimate for that fiscal year, then switch next year. New coach/manager costs start only on recorded days after the update; no historical wage is reconstructed. Actual staff annual obligations enter development and recruitment reserves first; the former separate development-coach hold is removed because all coaches are now already counted. Current and next-year contracted payroll are both examined before committing cash.

Native same-club proof: the user and AI daily books matched coach6.383561643835616, manager1.0273972602739727, scout1.1506849315068493 and analyst0.410958904109589 (internal millions/day); the same future coach was excluded and common base operations were24000. An actual365-day AI ledger and native settlement charged coach2415, manager375, scouts420+600 operations and analysts150 exactly once. Cash50000 +net13015 −sweep34209 =28806. These are controlled fixture figures, not live game statistics.

Final exact counts and evidence paths are recorded in the handoff after running the canonical build, focused existing contract rules, existing AI recruitment/development, old-save migration and static checks. The earlier aggregate `index.html` stays local. The public draft is rebuilt canonically from published AI source `8c3e03f5` plus the two source cherry-picks, and includes only that regenerated index.


Focused existing validation: staff market19/19, coach contract10/10, coach offer6/6, recruitment27/27, development19/19 plus27 team-window rows. The development windows inject no new income and are not three simulated league seasons: all nine clubs invest in the first window, then scale back when real cash/reserves bind. Native365-day staff accounting is verified separately above. The canonical build,31 new tests,1366/390/320 UI, initial-world hash and old-save migration form the final handoff gate.

Reproduce the focused feature checks with `node tools/check-staff-market-finance-1124.cjs` and `CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-staff-market-finance-ui-1124.cjs`. Full-world comparison additionally accepts `--world --baseline=<frozen-pre-change-engine.js>`. Evidence for this local run lives under `/dev/shm/front-feedback-1124-evidence/staff-market-*` and `staff-finance-ui/`; no generated screenshots, baseline engines, assets or dependency symlinks are committed.

Save compatibility is additive: the existing operations ledger gains optional `staffPay`/`staffLegacy` markers. No backend or database migration is required; absent markers take the documented legacy path.


## CI causal follow-up

The first complete public-head run finished all73 checks. Twenty-three leaf jobs failed (plus their final aggregator). Investigation distinguished new staff obligations and explicit user decisions from two real product defects; no roster, cap, eligibility, compensation or cash assertion was removed.

- Annual overseas selection must mark every legacy proposal before shared enrollment/payment validation. A rejected budget must not make the same candidate available to a later random-filtered proposal. The new regression fails against the preceding source, passes with the repair, compares only the legacy RNG source (supplemental hash scopes may legitimately depend on actual bookings), and still requires zero real enrollment and zero spending for insolvent clubs. The existing next draw remains0.36397000844590366.
- Sign-and-trade previously reserved ordinary A/B FA compensation even though actual settlement pays the agreed trade return and does not invoke FA compensation. One shared pure transfer-cash quote now supplies both user and AI guards. SNT candidate selection also checks actual annual operating obligations before proposing. Ordinary transfers retain their full compensation reserve. Native controls prove a450 return is accepted when funded,449 is refused without state/RNG mutation, and actual settlement pays exactly450 with no FA-compensation process.
- Signing/counteroffer fixtures whose intent requires a solvent club now fund only the intended bidder before the real eligibility check. Other clubs remain constrained. The independent-club test first completes a valid funded contract, then restores its original2000-cash premise: unpaid bonus1120 leaves880 available, so another2000 compensation remains blocked. A separate recruitment control keeps the original constrained cash and verifies the AI signs an affordable improvement when the higher-ranked candidate cannot be funded.
- The long simulation driver responds through the real retain/release actions at genuine staff deadlines. It does not clear queues or force the calendar. Native seed19/team6 and seed19/team0 runs reached2029-01-01 with every existing invariant enabled; those runs preceded the final SNT-cost repair, whose focused controls are verified separately.
- Initial coach-generation goldens keep their original frozen hashes under the native WORLD_BUILD scope. A second comparison proves normal generation has identical people, abilities, contracts, names and every RNG draw; only prospective market salaries differ, by exactly the shared quote. Its5197/7811 generation checkpoints and next-name/next-draw sequence are unchanged. Current signed pay is never rewritten.

The paid overseas-book/cash golden is intentionally distinct from proposal RNG: full current/next-year staff payroll and pending escort reservations can reduce the genuinely funded book. After normally integrating the upstream canonical-escort repair, all initial-quote and actual-paid-plus-pending-escort conservation assertions pass. Full staff obligations give legacy paid-book/cash5d25c0a5/a09dacf8 (upstream without this staff reserve99b78f34/bafe28df), with the original next draw0.36397000844590366 unchanged. Supplemental receipts and their separate outcome hashes remain present; only those explicitly tagged extra receipts are removed for the legacy-book comparison.


Integrated release-candidate verification also exercises9 clubs across3 annual training windows without injecting income: investment occurs at9/9,9/9 and7/9 clubs, with committed costs29702,6458 and2178 (internal millions), respectively. Actual completed-training records accumulate158→283→349 across those clubs. These are controlled API scenarios, not three simulated league seasons or a prediction of league standings. The separate constrained-world receipt oracle has only two clubs with discretionary room: club1 pays552 and reserves170 escort (committed722≤initial limit1084), while club7 pays120 and reserves20 (committed140≤144). All seven clubs with no remaining operating room spend0. No club receives hidden cash to satisfy these invariants.


The upstream positive stadium-ROI control also needed its intended solvent premise made explicit after full staff obligations were added. Native inspection showed cash4600, project1200, staff reserve3180 and protected floor4074: the post-build3400 would violate that floor. Its funded control now supplies the full existing annual reserve plus the same three project costs. Every original payback, same human construction price, actual debit, no-RNG and separate60%-buffer/fixed-obligation refusal assertion is retained; no production guard was loosened.
