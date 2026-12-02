# Winter actual-play review — 2026-12-02

Branch: `codex/engine-rules`. Reviewed revision: `e83d59d`. Review only: no game-source changes, fixes or deployment. Five additional confirmed issues, twenty-one open across these review batches. This continues one existing Gwangju save; it is not a multi-seed test.

## Actual play coverage

Continued through the ordinary localhost UI from November 5, 2026 to February 9, 2027. The owner explicitly approved local test-save mutations after automatic approval initially blocked confirming the simulated Lee Dohyeong acquisition. The blocker was resolved; no live-service transaction occurred. No hidden browser state was read or mutated.

- FA opening: 19 announced players; quick-offer negotiation for Oh Siu, counteroffer acceptance and final-bid confirmation. Oh signed November 17 for four years at KRW 685m/year.
- Han Geonho left for Daegu on November 16, four years at KRW 1880m/year. Selected Lee Dohyeong as compensation; completed the acquisition notice. Completed the 25-player protection list for Oh. The later compensation history records Kim Jihyeok going to Seoul Comets plus KRW 475m, and Lee Dohyeong arriving plus KRW 1155m. These are recorded compensation amounts, not a claim that immediate cash changed by those amounts.
- December 1 salary negotiation: 48 domestic cases, one already agreed; bulk submission offered the other 47, producing 40 agreements and seven counter-demands. Existing delegation continued handling negotiations during date progression. By January 1, 47 agreed and only Im Seongil remained open. By February 9 the salary period was closed and his salary was KRW 50m. A live holdout/cap exploit was **not** produced in this save.
- December 2 tryout: signed undrafted college outfielder Seo Wonhui to a development contract at KRW 30m. January raised the minimum salary to KRW 33m; the development slot remained occupied.
- January 1 rookie arrivals: all eight previous draft picks appeared in contracts: Kim Jongmin, Cheon Hyeonseok, Kim Junhui, Kim Beomjin, Ban Wonjae, Lee Dongyeon, Park Yeongjin and Kim Yunsu. Current formal roster 66, opening projection 62 after four pending enlistments; one existing military player excluded from the opening projection.
- By February 9, Yun Juhwan, Lee Ijun, Park Junu and Son Donggyu were all shown as actively serving, with discharge July 21, 2028. Military total five including Kim Duho. Current/opening formal roster both 62/68, development 1/15. No stuck pending enlistment remained.
- FA closed and the page changed to next winter's prospective FA list. Prior winter showed 18 signed contracts out of the original 19 announced players; the last two incumbent signings were recorded January 25. This review did not independently reconcile the final unsigned player's disposition.
- February 9 contract totals: 63 non-serving domestic/development players, KRW 8463m total salaries; cap-counted payroll KRW 7704m against KRW 15117m cap; no foreign player currently contracted. Do not confuse cap payroll with the unadjusted sum.
- Actual page reload and Continue preserved February 9, salary totals, Oh's four-year/685m contract and the completed salary-period state. Captured warning/error logs at the end were empty. That is not proof of zero uncaptured errors throughout the session.

## Additional confirmed issues

### 17. P2 — Compensation candidates reveal hidden ability through their order

The November 16 compensation selector mixed players whose current ability was unknown with rated players in its default overall ranking (for example, an unknown Yun Jinyeong between rated players). The display itself correctly uses the scout report, but sorting does not.

`src/ui/contracts/10_requests.js:102-103` builds scout reports in `RP`, then sorts the default list by `ovr(b)-ovr(a)`. The displayed current rating on line 109 is `rchipG(rp.cur,rp.exact)`. Thus an unscouted player's true current ability still determines his place.

Isolated reproduction uses the actual `compView` renderer with two identical unknown reports. True ratings 40/60 give B,A; changing only A's hidden rating to 70 gives A,B. No scout knowledge changes. The rating accessor, eligibility and formatting helpers are stubbed; this is a renderer test, not a full engine simulation.

Impact: compensation selection can rank unscouted players using information the game is supposed to hide. Use the same known/estimated scout rating as the visible column; define a stable unknown ordering. The own-team protection list is a different case and is not counted as another leak.

### 18. P2 — Accepting a holdout's demand skips salary-cap approval

`src/engine/contracts/41_salary_talks.js:25-29` checks `salCapCheck` before an ordinary salary offer above the club's calculation. A rejected owner decision leaves the offer unchanged. In contrast, `holdPay` at line 81 directly invokes `holdSign` at line 80, which writes `p.sal` and removes `p.hold` without checking or recording approval. `holdMid` shares this mutation route. UI actions in `src/ui/actions/40c_actions_calendar_staff_draft.js:40-41` call them directly; `41_guard_boot.js` has no compensating hold-action guard.

Isolated reproduction: club calculation 100, player demand 150, cap service denies the increase. Production `salOffer(1,150)` returns the denial and preserves salary 100. After marking the contract period done, production `holdPay(1)` writes salary 150 and clears the hold without making a second cap-service call. This verifies the missing integration check with a deliberately denying cap service, **not** a live-save cap overrun or a full cap-formula test.

Impact: waiting for holdout status changes whether the same discretionary increase requires owner approval. Apply the appropriate discretionary cap check/approval record to user acceptance, while preserving intentional mandatory settlement rules and AI/user parity. Do not blindly apply a blocking check to automatic pre-opening settlement.

### 19. P2 — Adding FA terms silently discards the existing simple offer

Actual negotiation for Oh Siu: the active quick offer was four years at 620m/year; after counteroffer acceptance it was four years at 685m/year. The detailed terms editor instead presented demand-derived terms of 870m signing bonus plus 450m/year (2670m total), not the active four-year/685m offer (2740m total).

`src/ui/contracts/54_contract_neg.js:15-16` only preserves `o.terms`. When an existing offer has `annual` and `years` but no `terms`, `ngtOpen` calls `termsDemand` from the player's demand and ignores the submitted amounts. An isolated call to the actual opener reproduces the replacement; the demand helper is stubbed to the UI-observed result. Opening the dialog alone does **not** resubmit or change the recorded bid.

Impact: a user choosing to add options or promises can unknowingly submit a materially different base offer. Convert an existing simple offer to terms with its original duration/annual salary and zero bonus/options before editing. Demand autofill should remain an explicit action.

### 20. P2 — FA report date can fall after the agent's decision deadline

During Han Geonho's negotiations the intermediate report advertised the next report on November 17, while the agent deadline was November 16 and the player signed on November 16. His final signing date remains visible in the FA history. The full intermediate message is no longer retained in the later UI snapshot, so the durable reproduction is the isolated production-function case below.

`src/engine/contracts/42_agents.js:211,219` independently schedules and advertises `mk.next = day + 3..4` in the raise market. It does not clamp to `G.fa.rz.dl[id]`. `src/engine/contracts/stove/05_fa_market.js:140` explicitly permits signing at that earlier deadline even when market report rounds are incomplete.

Isolated reproduction uses production `agShopTick0`, `faRzOn` and `faRzDlDue`: second report on day 14, deadline day 16, one rival offer. The generated message promises day 17 while `faRzDlDue(id,16)` is true and the report cycle remains incomplete. RNG is fixed to the lower bound; presentation and unrelated market helpers are stubbed. No claim is made that this fixture runs the entire signing pipeline.

Impact: the latest report/calendar can imply another chance to respond after the actual cutoff. Report the effective deadline and shorten/end the report schedule when it precedes the next report. Preserve the explicit final-bid decision gate.

### 21. P3 — A truncated inbox title cuts the first word out of the body

Actual December 15 military notice: title ends with `윤주환(불펜, 능…`, body begins `력 38), 이이준...`. `src/ui/media/19_inbox.js:42-45` expands a clipped title only when the first sentence is short enough, but still strips that clipped prefix from a long body. This removes part of a word rather than a whole duplicated sentence.

Production `ibSplit` with a matching long military-notice fixture retains the clipped title and produces body beginning `력 38)`. Keep the full body when the title cannot be safely expanded, or remove only a complete duplicated sentence. This is a readability defect, not a claim that stored mail data is lost.

## Evidence and verification

- `node artifacts/review-winter-repro.cjs` reproduced all five current defects. These assertions document **present failures**, not passing regression coverage or fixes. It writes `artifacts/review-winter-repro.json`. Both are intentionally uncommitted.
- UI evidence: `artifacts/review-winter-fa-nov14.txt`, `review-winter-compensation-sort.txt` (potential-sort view), `review-winter-salary-dec1.txt`, `review-winter-military-mail.txt`, `review-winter-contract-jan1.txt`, `review-winter-contract-feb9.txt`, `review-winter-fa-closed.txt`, `review-winter-military-feb9.txt`, `review-winter-reloaded.txt`.
- Fresh static check: `정적 점검: 문제 없음 (최상위 선언 10797개)`.
- Fresh start-world identity check: `PASS full newGame state and main RNG match main16c369cd`; 1,511,372 calls, next RNG 0.6247502127662301. Only Node's existing localStorage experimental warning followed.
- No source changes, build, new rule tests, full logic suite, new mobile pass or multiple-seed run. Existing known module-audit failures are not resolved by this review. Live holdout arbitration, cap-overrun exploitation, every negotiation outcome and January 25 unsigned-player disposition remain outside verified UI coverage.
