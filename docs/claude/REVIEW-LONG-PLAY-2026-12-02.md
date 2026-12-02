# Extended actual-play review — 2026-12-02

Branch: `codex/engine-rules`. Reviewed revision: `ef3299c` (game source unchanged from the preceding review). Review only: no fixes or deployment. Four additional confirmed issues, sixteen open across the review batches. This is one existing Gwangju save, not three seeds or a fresh automated season test.

## Actual play coverage

Continued through normal localhost UI from March 28 to November 5, 2026. No hidden browser state was read or changed. Date progression used the game's day/week/month/calendar controls and stopped for important events. Existing easy delegation remained enabled.

- March 29: Chae Hongjun waiver acquisition completed at KRW 30m annual salary. Domestic roster 58 -> 59, total 59 -> 60, available funds 5167m -> 5137m, unchanged cash.
- April 5: record 5-2-1 over eight games; April/month reports reconciled with March results. Song Hyeonil returned April 3 with an automatic corresponding roster move.
- April 28 rainout against Seoul Hounds was rescheduled to September 29. Continued through subsequent makeup scheduling; regular season finished October 8 with Gwangju 72-68-4 = 144 games, fifth place.
- May 5: actual reload/Continue preserved date, cash, principal and projected interest. Principal/cash were 667m, next instalment 333m, estimated interest 18m.
- July 17: chose the win-now trade direction. July injury/military notices and September national-team return/exemptions did not block subsequent progression.
- September 16: draft with 254 candidates. Used the three-star-or-better automatic setting; eight Gwangju picks completed. Skipped the remaining three picks using the explicit confirmation. Draft commitments reduced available funds from 4807m to 4017m; cash stayed 667m. Joining the club in January has not been checked.
- Indoor practice facility completed on its advertised September 24 date. Level 2, annual maintenance 90m, no active construction when inspected September 27.
- Wildcard: October 11 win 10:2, October 12 win 1:0, advanced 2-0. Opened real 3D broadcasts; checked pause, next inning and end seeking against final results and series progression. Did not watch every pitch or all animation frames.
- Semi-playoff: losses 6:9 and 7:13, win 7:4, loss 3:18; eliminated October 18, 1-3. Final result cards agreed with the next home/series state. Remaining unnecessary fifth game disappeared from the upcoming schedule.
- Remaining league postseason completed November 3: Suwon won the final series 4-2, last game 10:4. Actual annual settlement appeared November 5, with FA announcement/opening dates visible. FA negotiations through their deadline have not been played in this pass.
- November 5 settlement: cash 667m -> 334m; outstanding bank principal 667m -> 334m; interest charged 18m. Owner support of 4339m covered the operating deficit, reported net profit zero. Thus the cash decrease matches the scheduled 333m principal payment, rather than charging principal again as an operating expense. Next instalment 333m, next forecast interest 15m.
- Reload/Continue on November 5 preserved the 334m principal/cash and next-payment values. Captured browser warning/error logs at the end were empty; this is not proof that no uncaptured error occurred throughout the entire session.

## Additional confirmed issues

### 13. P2 — Opening the last important notification removes its body

Actual reproduction: September 1, choose `확인할 소식 1`, then click `육성팀 확인 9/1 2026 가을 교육리그 신청`. The page says `확인할 소식이 없습니다.` and renders no article. Switching to All and selecting the same message displays its body.

`src/ui/actions/40b_actions_inbox_nav.js:4` marks the message read in `mailJump` before rendering and sets only `UI.ibSel`. Unlike `openMail` immediately above it, it does not move to All when reading invalidates the filter. `ibTask`/`ibMust` in `src/ui/media/19_inbox.js:36,90` remove this informational important message as soon as it is read. `inboxView` returns the empty state at line 130, before the selection fallback, which also handles only `mailFocus`.

Impact: a user can clear the important badge without seeing the notification they deliberately opened. Preserve the selected article or switch filters before rendering; merely moving the empty-state return is insufficient unless `ibSel` is handled too. Regression should cover both a sole important message and a selected message disappearing among other remaining rows.

Evidence: `artifacts/review-long-important-mail-disappeared.txt`; extracted real action/filter/renderer reproduction in `review-long-repro.cjs`.

### 14. P2 — Expired extension window still advertises available offers

Actual reproduction: Han Geonho had one rejected proposal on March 28, a displayed April 4 deadline, and two remaining offers. Open the negotiation on April 5: the expired deadline is still displayed with the ordinary demand autofill and enabled proposal button.

`src/ui/contracts/54_contract_neg.js:82-83` (`ngtRound`) derives `cool` only from `fold`, not an expired `d0 + CT_ROUND_DAYS`. The proposal button near line 182 uses `closed || cool || salLock`. Meanwhile `src/engine/contracts/42_agents.js:145-146` (`ctGate`) returns `days` and `offerExtension0` in `14_salary.js:207-210` folds/rejects before judging a new proposal.

This is a misleading UI/dead-end, not evidence that an invalid extension can be signed. No expired proposal was submitted in the actual UI. The isolated production UI/gate reproduction confirms two remaining displayed rounds, no cooldown, and engine rejection for elapsed days. Resolve the UI from the same eligibility rule without mutating negotiation state during rendering.

Evidence: `artifacts/review-long-negotiation-apr5.txt`, `review-long-repro.json`.

### 15. P2 — Opponent preview incorrectly reports no future meeting

Actual observation: the May 31 Busan scouting-message attachment said `다음 맞대결: 일정 없음`; a later June 14 Busan attachment listed July 28, July 29 and August 7. A long gap to this opponent is possible in the existing schedule.

`src/ui/media/19b_inbox_att.js:35` first takes `nextGames(40)`, then filters by opponent. `nextGames` in `src/ui/decisions/15_decisions.js:26` delegates to `teamGames`, whose last step slices to that count (`src/engine/media/23_notes_odds.js:3-5`). An opponent's first match beyond the first forty team games therefore becomes a false absence. The isolated reproduction uses a valid simple 41-game schedule: the last game is against the requested opponent; the production attachment still renders `일정 없음`.

Filter the full available team schedule by opponent before limiting to three meetings. Cover distant meetings, makeups, no remaining match and current postseason series. The browser observation alone was not used to infer that a particular schedule never changed; the production-function reproduction establishes the cutoff defect.

Evidence: `artifacts/review-long-scout-mail-may31.txt`, `review-long-repro.cjs/json`.

### 16. P3 — College senior-year decline is labeled third-year decline

Actual September 16 draft row: college senior Seo Minjun (Songwon University), OPS by grade 1.255 / 1.064 / 1.211 / 1.003, shows `3학년 부진`. His third year improved and his fourth year declined.

The engine `amSlump` correctly compares fourth versus third year for college players (`src/engine/draft/13_amateur_league.js:382-384`). `amSlTag` in `src/ui/draft/32_amateur_view.js:112` hardcodes `3학년 부진` for everyone. Use the actual graduation year or a neutral final-year label. Do not change the underlying slump decision.

Evidence: `artifacts/review-long-draft-sep16.txt:260`, isolated real predicate/tag reproduction.

## Investigated but not counted as defects

- Postseason result card sometimes names different players for `경기 MVP` and `오늘의 선수`: wildcard game 1 Jo Dogyeong versus Im Yejun; semi-playoff game 4 Jang Jeonghyeon versus Jang Changmin. The first uses saved box-score award scoring (`93_award_race.js`), the second uses win probability added (`11_cast_panels.js:31`). Distinct selection rules explain it. The end card lacks an explanation of that distinction; clearer labels/tooltips would help. Not counted as an engine error.
- Canceling the previous military reservation restored Yun Juhwan's pre-existing Sangmu application; the April 15 rejection was therefore consistent with the explicit cancellation rule. The earlier note that the military booking was canceled did not mean all application history was removed.
- Facility completion, draft commitments, rain postponements and annual loan settlement produced consistent results in this save. These observations do not establish exhaustive rule or balance correctness.

## Verification and limits

`node artifacts/review-long-repro.cjs` reproduced all four defects using extracted production functions and explicitly documented fixture/stub boundaries. It asserts the current bugs; it is not a passing regression suite or a fix. Outputs and UI captures remain local and intentionally uncommitted under `artifacts/`.

No `src/`, test suite or build artifact changes. Static/world/rule/build suites were not rerun for this documentation-only review. No new mobile layout coverage, multiple-seed coverage, FA-deadline run, January rookie onboarding or full-frame animation validation. Previous 12 open findings and 216/229 module audit result remain unchanged.
