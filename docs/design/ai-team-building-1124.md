# Continuing AI club development — 2026-11-24

The AI now executes a continuing development plan with existing club cash. A September–August earmark is reviewed monthly and after the November settlement window. Rebuilding clubs and weak clubs outside an explicit win/austerity plan allocate 70% of their surplus; next-season plans allocate 50%, contenders/marketing plans 35%, solvent austerity plans 18%. These are spending limits, not income or rating bonuses. Existing seasonal recruitment and construction still run.

The review registers training first, then buys one academy tier per development year, up to two affordable facility projects, a useful development coach, and young free talent. Small clubs can start with inexpensive local training and smaller upgrades. Rebuilding teams prefer Futures facilities, accommodation and Futures coaching; contenders retain a development share. The existing stochastic overseas proposal pass can add qualified, affordable players beyond the supplemental target.

All actions change real state: `facCanStart`/`facStartBuild` enforce prerequisites, permits and construction limits; academy fees use `ACAD` and `aiOpsDaily`; coaches come from the actual market, use `cmContest`, allowed 0–30% salary offers, contract/start-season rules, monthly club/star limits and replacement severance; youth contracts use `freeWhy`/`signFree`, with scouting uncertainty, registration windows, waivers, release bans, cap and current/projected 68 limits. A full club can release one expendable older reserve, pay the real release cost, and roll back the complete transaction if signing fails. No generated stars or automatic wins.

Liquidity protection includes existing operating buffers, pledged cash/stadium obligations, two years of incremental completed/pending facility upkeep and academy fees, live development salary commitments across budget-year changes, and unpaid escort fees. Other annual facility/stadium spending preserves the unspent development earmark. Repeated reviews and JSON reloads do not repeat investments. Registrations share `ovsEntryWhy` with human signups, count inherited reservations toward quotas, reject overlapping enlistment/invalid players, pay each head fee at reservation, and pay one escort fee on actual departure. Cancellation refunds the head fee. Old prepaid reservations retain their accounting.

New decisions are gated off during `WORLD_BUILD`. The legacy overseas `N`/`R`/`ri` proposal call sites remain; only acceptance/payment is validated. New construction and recruitment run inside hash-seeded RNG scopes, including lazy legacy initialization. Normal-play overseas choices/cash change intentionally; the existing fixed proposal test retains its exact next RNG value. No whole-world clones are used in production.

## Evidence

Run `node tools/check-ai-team-building-1124.cjs --world --scenario --baseline=<frozen e477 engine> --out=<report.json>` after building. Nineteen focused checks cover actual investments, poor/insolvent/no-youth controls, rebuilding versus contenders, enrollment/quota/fees/deadlines/enlistment, inherited reservations, repeat/reload safety, salary carryover, human-equivalent eligibility/billing, real youth replacement at 68, projected/cap rejection and rollback, coaching, facility limits and WORLD_BUILD. Five core cases also run in the normal CI rules template under `ONLY='AI 장기육성 11-24'`.

With seed 1122360, normal `buildWorld(); claimTeam(6); hireMgr(first,3)` matches frozen e477: 1,500,443 main RNG draws and complete-state SHA-256 `5be26344706e2228fe4a9aed05b2e33b1a88b874c2e5ddc426720b98f15a16a5` (only `amBootMs` excluded). No development state exists in that initial world.

An otherwise identical 20-youth fixture reserves 5950 for rebuilding versus 2975 for a contender and actually enrolls 16 versus 8 players through the supplemental review. A smaller rebuilding club starting with 2800 pays for training and retains cash 2248 against reserve 1620; a club at -500 pays nothing. A real two-player domestic-academy departure with one injured cancellation costs 12 in head fees plus 20 escort, exactly once. Academy recurring accrual is checked at the shared annual fee divided by 365. Youth replacement and coach-market tests verify the actual contract, release/severance payments and salary obligations.

The following is a controlled replay of three annual development windows on real seeded starting rosters: all nine AI clubs start once with cash 12000, low facilities and no academy, with fixed plan types. It runs real investment, registration, departure, construction-completion and training-result APIs without adding later cash or rating bonuses. It is not a full regular-season simulation or an operating-income forecast; normal daily salary/medical/facility settlements are outside this isolated window scenario. Recurring fees and reserves are checked separately. Figures use engine ledger units; training-result counts are cumulative. Capital spending stops as liquidity tightens.

|Club id|Plan|New facilities by cycle|Overseas enrollments by cycle|Academy at end|Completed overseas results|Cash / reserve at end|
|---|---|---|---|---|---|---|
|0|build|2/1/0|22/22/8|2|52|4114 / 3968|
|1|win|2/0/0|20/20/19|2|59|4006 / 2574|
|2|next|2/1/0|24/18/16|2|58|2616 / 1843|
|3|build|2/1/0|25/28/17|2|70|2722 / 2314|
|4|win|2/0/0|11/16/0|1|27|5983 / 5848|
|5|next|2/1/0|18/20/25|2|63|3215 / 1903|
|7|win|2/0/0|8/8/12|2|28|2811 / 2043|
|8|next|2/1/0|16/16/16|2|48|2576 / 1763|
|9|build|2/1/0|17/22/13|2|52|2074 / 1743|
