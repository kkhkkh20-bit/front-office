# Foreign market and direct overseas recruitment — 2026-11-24 (Asia/Seoul)

## Evidence and limits

These are official KBO regulations and club announcements checked on 2026-11-24. Announced player compensation is not automatically the entire employment cost if a separate transfer fee is undisclosed.

| Source | Disclosed terms | Use |
| --- | --- | --- |
| [KBO, 2022 ninth board meeting](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=8542) | Initial foreign employment cap USD 1m; salaries, signing bonuses, transfer fees, and actually paid incentive options count. Three-player cap USD 4m, with USD 100k per renewal-year increase. | Keep the existing initial/team-cap and renewal paths separate. |
| [KBO, 2025 first board meeting](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=11353) | Asian quota starts in 2026. Asian/BFA or Australian nationality, current/prior Asian-league affiliation, initial employment cap USD 200k including signing/salary/options/transfer fees; maximum USD 20k/month; renewal salary may rise USD 100k annually. | Do not price Asian quota as ordinary USD 1m foreigners. US-only Asian nationals use ordinary foreign slots in this new recruitment path. |
| [KT, Sam Hilliard announcement](https://www.ktwiz.co.kr/media/wizpress/197667), 2025-12-04, for 2026 | USD 1m = signing USD 300k + salary USD 700k. | MLB/AAA track record can command the initial ceiling. |
| [KIA, 2026 foreign roster completion](https://tigers.co.kr/contents/press/1036179), 2025-12-24 | Harold Castro: USD 1m = signing 200k + salary 700k + options 100k. Adam Oller renewal: USD 1.2m. | Compare full initial package, not base salary alone; renewals may exceed USD 1m. |
| [LG, Tristan Beck announcement](https://www.lgtwins.com/twins/feed/news/detail?page=&snSeq=1810), 2026-11-05 | Announced player contract USD 878k = signing 300k + salary 578k. | Current example below USD 1m player compensation. The official announcement does not disclose a transfer fee; do not assert the all-in employment cost was only USD 878k. |
| [KBO, Lotte announcement](https://www.koreabaseball.com/MediaNews/News/BreakingNews/View.aspx?bdSe=58268), 2024-12-13, for 2025 | New Tucker Davidson USD 950k = guaranteed 850k + incentives 100k; Charlie Barnes renewal USD 1.5m. | A credible new entrant can fall in USD 850k–1m rather than every player requiring exactly USD 1m. |
| [KBO, Hanwha announcement](https://www.koreabaseball.com/medianews/news/breakingnews/View.aspx?bdSe=58269), 2024-12-13, for 2025 | Cody Ponce USD 1m (200k signing + 800k salary); Estevan Florial maximum USD 850k (50k signing + 700k salary + 100k incentives). | Strong but uncertain candidates can sit below the ceiling. |
| [Kiwoom, foreign player announcement](https://m.heroesbaseball.co.kr/story/heroesNews/view.do?num=21966), 2024-11 | Ruben Cardenas USD 600k, following an injured prior KBO stint. | A risk/return case, not a first-ever KBO entrant or evidence that all new arrivals should cost USD 600k. |
| [Samsung, Jurado/Diaz renewals](https://www.samsunglions.com/intro/intro02.asp?act=view&idx=1017136), 2025-11-25 | Jurado USD 1.7m, Diaz USD 1.6m for 2026. Both exceed the initial cap under renewal rules. | Do not clamp renewed players or old signed saves to USD 1m. |

Several official club pages are JS shells when opened directly; their official indexed announcement text supplied the disclosed terms. The KBO notices and Samsung article were opened in full. No press estimate of an undisclosed transfer fee is treated as an official amount.

## Pricing decision

The old ordinary ask was ability-based, then discounted another 20% for Latin American origin and 12% for any flaw, often producing cheap candidates despite the existing comment claiming ceiling-level pricing. The new non-world-build formula uses the existing public-record estimate (`fRecEst`), league/MLB career and injury/age/adaptation risk. Representative ordinary AAA value 55 is USD 950k before risks; stronger evidence reaches USD 1m; weaker leagues/risky candidates remain cheaper. Nationality alone is never discounted. Rival interest and three-week scouting rumours still raise competitive offers through `foRivals`, with the same cap and terms for all clubs.

The package's guaranteed component includes any signing bonus. Existing negotiation keeps guarantee and performance incentives separate and conservatively checks the full offered incentive maximum before signing; season-end payment still follows the existing earned-option rules. Actual KBO uses paid options; this patch does not rewrite the existing game's conservative commitment accounting. All supported direct recruitments have **zero transfer fee** because they are FA or explicitly consented free releases. Paid buyouts are not implemented and protected guaranteed contracts remain unavailable, so no undisclosed transfer fee is silently removed or allowed outside the cap.

Asian-quota pricing, renewal negotiations, reserve rights, slot/mix limits, team caps, midseason replacement/proration and injury-temporary rules retain their existing paths. Old signed contracts, options, renewal terms and active negotiations are never repriced. Unsigned ordinary market candidates without an active negotiation receive an idempotent RNG-free load migration. Initial generated worlds remain identical; initial candidate quotes are refreshed on save loading, and subsequent/new direct candidates use the new quote immediately.

## Actual recruitment and identity

The existing fictional overseas universe already stores persistent WPS/OVR rosters, contracts, birthdates, attributes and season lines. This feature exposes those actual saved people through the real club/player UI; it does not import live MLB names or generate a replacement player whenever a screen opens.

- FA/expired contracts can be approached within the existing recruitment window. Active AAA minor contracts require explicit free-release consent. Consent is fixed by player, current contract and year and shared by human/AI; reopening a page or switching club cannot reroll it.
- Older saves may contain an MLB-to-AAA move that replaced the old contract with only a minor flag. For active AAA minor contracts with MLB career/history evidence, that flag cannot prove release of the former guarantee. This version conservatively refuses inquiry until explicit FA/expiry; it does not invent release consent or missing contract terms. Genuinely expired/FA contracts and ordinary consenting minor contracts remain eligible.
- The release consent rates (72% for 27+, 45% younger), prospect thresholds and age preference are gameplay modelling choices, not claimed real MLB release percentages. Young high-potential and prime high-end MLB-bound players refuse. MLB contracts and active guaranteed NPB/CPBL/LMB contracts remain protected.
- Inquiry counts/windows remain common to human and AI. AI selects consenting actual overseas players by public overseas records when it has a vacancy, then uses the existing market/contract logic.
- Inquiry creates the same ID/name/birthdate/tools and copies actual past lines plus only the observed current-year portion. Source membership stays until a successful contract. A failed/expired approach returns to the same source person, not a second OVP identity; the same recruitment period cannot be farmed repeatedly.
- Signing rechecks source club and contract, removes the source from active WPS/OVR, preserves the overseas archive and records, and refills the club through isolated RNG. Domestic history stays separate from the overseas stint. A KBO-player button is available on the archived overseas card. Human and AI recruits keep the same portrait choice when converted.
- New decisions use `rngHash`/`withRng`; no extra main `R()` draws. Nothing runs during `WORLD_BUILD`. `G.nextId` is unchanged by inquiry.

## Validation

- Initial full `newGame(6)` state matches main `16c369cd`, normalizing only the wall-clock profiling value `amBootMs` to zero: SHA-256 `86c1847edf0ccbc786cbb9e9b81e4c3a2f3f1d2875c44e07115db3585d35189e`; main RNG calls 1,511,372; next draw 0.6247502127662301.
- Seed 112424 existing overseas universe: 2,752 active people, 464 consenting eligible AAA recruits, including 216 at USD 850k–1m (the initial 213 count omitted three Australian AAA ordinary-slot cases). This measures saved rosters, not a newly generated recruitment-only pool.
- New market regression scenarios: 9/9 pass (the initial batch of eight plus the midseason money/replacement scenario). They cover actual roster availability/price bands, shared eligibility/rejection, identity/current observations, failed offers, successful contracts/archive transition, expired approaches, old saves, Asian-league qualification, quotas/deadline/cap/source-contract changes, AI inquiries and prorated guarantee/options with one replacement charge.
- Existing `ONLY="11-09b"`: 4/4 pass, including deterministic load behavior, foreign-list/competition checks, deadline protection and overseas departures.
- Existing `node tools/check-foreign-audit-810.cjs`: 58/58 pass, covering money/options, renewals, reserve rights, exits/returns, migrations and combined flows.
- Existing `node tools/check-overseas-league-rosters-1123.cjs --engine-only`: 11/11 pass, including actual ten-season compact-roster lifecycle, record retention, history membership and original WPS/RNG baselines.
- Static check: 9,397 declarations, no issues. Committed `index.html` rebuilt from the final source.
- Real Chromium flow at 1366×900, 390×844 and 320×740: actual overseas club list → pitcher card → watch → inquiry → ordinary negotiation inputs → confirmation → successful USD 1m guarantee → KBO player/yearly-record view. Same ID, name, date of birth, tools, past records and stored portrait are checked. Source roster removal/archive membership, G/RNG-pure reads, no JS errors, no horizontal overflow and no PC page scroll pass.
- Browser evidence is under `/dev/shm/front-foreign-market-evidence/ui/`: `{1366,390,320}-overseas-player.png`, `-negotiation.png`, `-signed-records.png`. These local review captures are intentionally not repository assets.

## Integration with latest main

Merged main `247168bb30c8786b17a6cc015a276b60eddf237b` normally (no rebase, no autostash). The appended `check-logic.js` conflict retains both the nine foreign-market scenarios and main's disciplinary-choice regression. The assets link remains an unstaged local dependency.

Canonical `bash build.sh` and `bash build.sh --engine-out dist/engine.js` succeeded; static checks passed with 9,403 declarations. The initial full-world/RNG baseline still matches after integration. The nine focused foreign-market regressions and actual Chromium 1366/390/320 recruitment flows were rerun after the merge. No optional 234-scenario overseas sweep was repeated.

The new UI checker was not previously invoked by CI. The existing `overseas-ui.yml` now runs the complete-initial-world baseline followed by `check-foreign-market-1124-ui.cjs`, stores its captures in the existing overseas artifact, and watches the recruitment dependencies and both checker files explicitly. The nine engine scenarios remain in the regular sharded rules suite.

## Final stacked prefix and CI repairs

Normally merged final counsel head `550af03ef8a86c2719752bc1e5b3c06cfa108897`, including final FA, AI development and separated camps. Conflicts retain both sides' patch notes and every focused regression, then rebuild the canonical HTML and engine. No assets or local dependency symlink is staged. The inherited explicit PR stack-base filters remain in both overseas UI and regular-title workflows; overseas UI retains the recruitment/baseline steps, paths and artifact environment. Main push/deployment rules are unchanged.

The old actual-MLB player card remains watch-only; it shows why recruitment is unavailable. Active AAA players with ambiguous surviving MLB guarantees receive the conservative refusal documented above. The new protection scenarios run the real annual MLB demotion path and verify refusal is state/ID/RNG-pure, while an explicit expired/FA contract and genuine minor-release consent still work.

Old-head full CI exposed two world-dependent fixtures. Controlled final423-vs-final425 lite worlds differ in exactly61 fields of23 unsigned ordinary candidates:23 `fprice`,19 `ask`,19 `sal`. Restoring only those reproduces the entire prior G JSON byte-for-byte; world RNG is identical at210814 calls/state−2138810913. Therefore the two ge765 first/world expectations change3776769701→3246043523. All three normal-game fingerprints, both physical error-game fingerprints and their shared-RNG expectations stay exact and unchanged.

The passive-store40-day comparison originally allowed the newly intentional AI recruitment route. Actual signings of saved overseas people correctly alter domestic rosters and subsequent decisions. This fixture now disables only class-wps direct inquiries in a try/finally, keeping prior abroad inquiries and every existing full-G/ID/RNG/year-end assertion. A controlled run then has zero changed G fields and identical62855 main draws/state−971995018; the separate active AI inquiry scenario still verifies actual same-ID recruitment, shared eligibility and zero added main RNG.

Final combined-source validation: canonical HTML and engine builds; static9480 declarations; foreign-market9/9; protected-contract2/2; FA final-decision20/20 including Chromium1366/390/320; new recruitment UI1366/390/320; existing overseas cards1440/1024/390; both ge765 normal/error controls; full normal initial-world hash,1511372 calls and next0.6247502127662301 unchanged. Final CI must run on the exact pushed head; these local checks do not claim production deployment.

## January age synchronization repair

Exact-head CI4f0975ea found the same8 age invariant reports in both strict seed19 TEAM0/TEAM6 to2029: an unsold saved overseas person first had a stale market age34, then reappeared with actual age35 on2028-12-24. Unsigned foreign market players intentionally skip domestic winter development, while their actual WPS/OVR source ages in January. The minimal fix synchronizes only the age of an unsigned, unjoined direct-recruit snapshot inside those existing January hooks. Signed players remain under ordinary domestic aging. No check-sim invariant is changed and no random draws or new metadata are added.

Two actual WPS/supplemental inquiry→January→market trim→same-ID re-inquiry regressions pass, including birthdate, state/idempotence, main RNG and next-ID preservation. The actual old4f engine fails both January comparisons (source/snapshot30/29 and32/31), demonstrating the original defect. Both previously failed strict seed19 simulations now pass to2029-01-01: TEAM0 in650s, TEAM6 in611s, no errors/anomalies. Canonical outputs and static9481 declarations pass; the full initial-world hash,1511372 main draws and next0.6247502127662301 remain exactly unchanged. Existing layout and contract code are untouched.

## Contract-history retention repair

A paired actual f131 control confirms a longer-save hole: a six-year MLB contract demoted in2026 loses its last MLB history row after four more annual closes. In2030 the old guard returns an empty refusal for an active fake minor contract(y1/amount13), even though that original six-year guarantee could still cover2031. A small career-evidence marker is now retained only when history trimming would erase the final real MLB row from an active ambiguous AAA minor contract. It records neither a fabricated guarantee length nor a release date. Existing explicit FA/expired contracts still bypass the conservative refusal.

Both real WPS annual-demotion/four-season and supplemental annual-trim regressions pass; the actual f131 engine fails both. Query/refusal remains state/ID/RNG-pure. Full initialG/RNG and all11 existing roster/lifecycle checks pass without changing their original3-year WPS hashes or assertions. A paired10-year control changes only the retained mlbPast evidence fields; all other state bytes and main RNG remain identical. No check-sim, financial, layout or private ecosystem/balance change is included.

## Current-main repair integration, local and unpushed

The original remote 4f0975ea substantive checks finished. The five remaining rule jobs 7/11/16/18/22 all succeeded; exact documented check_name queries confirmed completion after broad cached collection responses stayed stale. The only failures were the two strict seed19 age runs documented above. Neither check was waived or manually cancelled.

Normally merged real main20b6298116fd11b76437d694f02c659a31aba019 into repair52d68e3a, producing local source head72f9a2b0849bd1f129d30d056dd75afa3365b3cc. Both patch-note sides were preserved and generated HTML rebuilt. Ladder core/network/UI source remains identical to main20. The explicit stacked PR base filters and the overseas UI baseline/recruitment steps remain intact.

Post-main validation: canonical HTML/engine; static9492; foreign-market9/9; actual protected-demotion2/2; January same-person aging2/2; compact MLB-history warning2/2; exact full normal-world/RNG baseline; actual recruitment UI1366/390/320; FA final-decision20/20 including browser1366/390/320. The first local FA browser attempt lacked its configured executable; rerunning with the actual /usr/bin/chromium passed all20. CI already installs and explicitly configures its own Playwright executable. Evidence logs use release-main20-* under /dev/shm/front-foreign-market-evidence/.

At this checkpoint the intended repaired counsel prefix has not been published (remote still550af03e). Public425 remains4f0975ea, and this repair/main integration is intentionally unpushed until that final prefix is available. The separate overseas lifecycle/import balance follow-up remains entirely LOCAL in its own repository and is absent from this release source. No merge or deployment is claimed.

## Published final counsel source integration

Normally merged published counsel5a2fce3f847fa5a3d90163cde3adb1a706790389 (final FA3965, AI8c3e03f5, campsd039b2b0 and real main20), producing source747692ea572017f1a5590423e9170f3a23fa5add. Only generated HTML and the foreign patchnote conflicted; both feature sets remain. Relative to the already validated main20 repair source, every engine/UI/CSS/core/module byte is identical; the inherited changes are exactly the two common experience/3D fixtures. No follow-up lifecycle/import-balance code or tests entered this release.

Final source747 validation: canonical HTML/engine; static9492; foreign-market9/9; protected-demotion2/2; January aging2/2; compact-history protection2/2; FA20/20 including actual Chromium1366/390/320; actual overseas club→watch→inquire→offer→sign→KBO records UI1366/390/320; full initialG hash86c1847edf0ccbc786cbb9e9b81e4c3a2f3f1d2875c44e07115db3585d35189e,1511372 main draws and next0.6247502127662301 exact. Logs/captures are release-final423-* under /dev/shm/front-foreign-market-evidence/. A fresh actual full initial seed112424 audit confirms2752 active overseas people,464 consenting eligible AAA ordinary-slot recruits,216 quotedUSD850k–1m; all queries reject any attempted main RNG draw.

The existing overseas UI workflow retains explicit all-stack PR base filters, source/checker paths, canonical build, installed Playwright executable configuration, complete-initial-world baseline and actual recruitment screenshots. Existing ge765 game/RNG assertions and passive-store full-state comparisons remain intact as documented above. The separate LOCAL follow-up remains unpushed. Exact new-head public CI is still the merge gate; no merge/deployment is performed here.
