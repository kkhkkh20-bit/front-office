# Combined release candidate, 2026-11-22

This is a reviewable integration branch, not an operational release. Production is still87a5c2ab. Source checkpoint fa87e8b5 combines18 open-PR sources; original rejected #328 remains a separate limited preview. Optional Google code remains disabled without a Client ID.

## Included work

- Settings/cosmetic drafts, CSV faces, protection roles, persistent difficulty/profile/chart choices and PNG output (#350/#351/#367).
- Contracts, posting rights/deadlines, 100-pitch and real-run starter management, roster projections, contact identity, career/recent records and related UI (#277/#354/#356/#357/#360/#361).
- Regular-title congratulations/fan/owner messages, preparation interviews, postseason main presentation and streaks (#353/#355/#359). No new cash reward for regular-season first place.
- Stadium appearance/backstop advertising, broadcast cards/ball visibility/sound, existing swing preserved (#326/#336/#337).
- Overseas menu/cards/deep information and compact roster/staff screens, remaining bulk name search removal (#347/#348).
- Optional Google/account-bound cloud storage with guest continuity (#349). Actual enabled login requires configuration and real verification.

Original ancestry was preserved where possible. Stadium changes and remaining density changes were extracted/reconciled; superseded PR cleanup must wait until the verified integration release. Generated HTML is rebuilt from combined source; old branch HTML never replaces the final build.

## Merge reconciliation

Source conflicts preserve all test groups and targeted protections. The rules file keeps both contact/recent-record tests and media streak tests. Offer-review keeps the stronger explicit player-ID assertions. Site packaging includes both the postseason city photo and lazy event photos. Shell rendering retains both overseas routing and optional GIS mounting. Current FA photos, compact grades, search removal, profile/save fixes, delegated undo and medical recovery remain part of the source.

## Verification checkpoint

Root build2/static9161 pass; root195 units have one missing sound-helper fixture failure(194 pass), under repair. Component gameplay arm12, rules34, UI/offer10 and strict3season pass; zero illegal new PA above100 across432 managed starts. Media title22/streak21/package53/single-file51/spoiler17 and current PC/mobile checks pass; its stopped duplicate strict runs are not counted. Stadium geometry/audio/PC+phone real GPU/site/migration checks pass; its interrupted strict is not counted. Management density/bulk/FA/settings/PNG/review/overseas checks pass. Account88/storage16/modules6 plus guest/queue/IDB/import/orphan checks pass; enabled Google E2E remains blocked. Refer to each component report for exact local limits.

Full combined CI, full/QUICK local tools/check.sh, final combined long simulation and operational deployment are not yet complete. Historical face-fixture correction is undergoing independent review. No known failure is waived; no statistical threshold is lowered.

## Pre-CI update at19:15 KST

The contact fixture now loads actual delayed-sound ownership and preserves its original field/relay/runner assertions. Root196/196 units passed with no skips. The historical face input/reference was independently reviewed; root344 exact identity/map/OB/bust checks passed while preserving the old expected fixture. Root independent detail viewport tests passed3/3. However, the actual large-tablet landscape sequence still reproduced384->0 on this combined build. This is a real unresolved merge blocker, not a passed test. The draft combined CI starts to validate the remaining systems in parallel while the scroll path is repaired; no final approval/merge/deployment is claimed.

Full CI now uses Node24 so D1/auth tests run without unsupported-runtime skips, exports the installed Cft executable path, and requires the independent strict three-season job for full routes too. Failure/cancellation/skipping/missing results cannot satisfy the final gate. All16 rules shards and the existing full browser suite remain. New focused Ubuntu tablet/reflow tests and exact frozen-face checks are additionally connected; no existing command is removed.

## Candidate refinement before CI

Main advanced only through documentation PR368; its thread carry-over is preserved without taking any app changes. Follow-up d8e54350 moves the list checkpoint before detail DOM insertion. The previous insertion-time geometry tests failed2/2; the corrected fixture passed2/2, previous reflow/route checks passed3/3, and the original tablet sequence passed in the component overlay. The exact original intermittent Ubuntu trigger is not claimed solved; the new Ubuntu/Cft targeted workflow and unchanged full touch assertion remain required. Root rebuilt both outputs, static9161 passed, and all196 units passed again without skips. An independent outer-render80/324 return control also passed without introducing another guard.

## First remote combined-head receipts

Head c397e963 passed the focused Ubuntu/Cft detail+actual large-tablet sequence and the Google/account-save workflow. The search workflow's old unconditional engine-equality assertion rejected legitimate combined engine changes before its tests ran. Both dedicated search/grade workflows now use the shared classifier: UI-only routes retain immutable-base engine proof, while engine/unknown changes select full CI. All dedicated build/static/migration/browser commands remain unconditional and unchanged. The common full16+browser+strict gate remains mandatory. Workflow-specific concurrency prevents future superseded PR runs from occupying the same group. This workflow-only correction was independently reviewed, scope units passed and YAML/browser/migration preservation was checked; product src/index did not change. All latest-head checks are still required before merge.

## Reviewed CI refinement at19:53 KST

Latest pushed327 had14 successful feature workflows, the common suite running, and one recent-record related failure. Its failure is an obsolete normal-game checksum after approved #277 actual-run hooks: identical inputs and first472 draws, then53 pitches/4RA/2ER at limit60 switches to relief instead of retaining the starter. Independent current/old-hook replay retains both exact snapshots, complete input identity, and first draw473 divergence. The assertion now documents old→new values; Futures lineup11/11 and both controls passed locally. These controls are required in dedicated and full CI. No engine/RNG/threshold edit.

The removed-name-search free-agent and career UI fixtures now use supported filters and exact-ID paging; their entire original scenarios passed at all three widths. A further dynamically referenced personal-network UI fixture is being corrected independently. Root reviewed the3-runner full-browser matrix and reran its actual-shell command union/order/context/failure tests plus scope contracts17/17. This does not claim actual full CI success. The final ready head must rerun every required check. Five new visible-feature patch-note entries are present; optional-disabled Google login is not advertised as live.

Final test-only candidate review: root201/201 units(no failures/skips), static9161, Futures11/11 and current/old-hook controls passed. The personal-network full lifecycle also passed1366/390/768 after replacing its removed-query interaction; all152 direct/dynamic check.sh targets were audited for stale search controls. Src/index are byte-identical to327192ab. Actual final-head CI and production deployment remain pending.

## Full-suite follow-up at20:30 KST

523 feature workflows15/15 and independent strict3season passed, but common full CI is failing. Root reproduced the two mentor UI checks missing the newly introduced real psMainCard source; the fixture now loads its actual home source rather than stubbing its result, and all7 mentor UI cases pass. Root reproduced the normal-sixth-place article case: it wrongly retained round=tb even after removing every tiebreaker. Marking its stated normal-postseason phase wc preserves the unchanged exact2-games-back and idempotency/RNG assertions; all3 #957 cases pass. The conversation case's simulated player was injured and correctly discussed rehabilitation before trade listing. Its intended uninjured scenario now explicitly clears injOut; the unchanged listed/wanted/low-bond assertions pass. No product files changed for these three repairs. Other common failures are being independently reproduced; no full-suite success or deployment claimed.

## Full-suite failure repair candidate at20:40 KST

The523c74c5 common run completed FAILURE: feature workflows15/15 and independent strict3season succeeded, but common rules/browser jobs found9 distinct causes. None was waived.

- Product regression: nested renderSheet captured freshly replaced mail DOM at0 and overwrote the outer render checkpoint. Limit that extra capture to standalone detail rendering. Original inbox assertions unchanged:4 widths pass; new independent full-redraw regression3 widths pass; existing insertion2/reflow3 regressions pass. Root rebuilt HTML/engine, static9161 and all201 units(no skips) passed. The new independent regression is mandatory in common and targeted CI. Engine/core/modules remain identical to523.
- Mentor UI context: load the actual new postseason card source; existing7 UI assertions pass.
- Normal-sixth-place fixture: leave the tiebreaker phase when the scenario explicitly has no tiebreaker; exact2-game article and RNG/idempotency expectations retained;3 cases pass.
- Conversation fixture: a simulated injury correctly took priority over trade listing. Explicitly prepare its intended healthy player; original listed/wanted/quiet assertions pass. Independent review found no weakening in these3 context/preparation repairs.
- Military-return request fixture: isolate unrelated CF injuries, keep all original expectations/60 attempts, and add an actual alternate7-day-returning CF control. Original9-case manager-request group passes; product helpers unchanged.
- Earned-run RNG fixture: approved277 hook at77pc/3RA/2ER/18BF causes the new snapshot. Retain historical-hook snapshot and require complete physical/RNG/draw-count equality when only earned-run reconstruction is muted. Target Node20/24 and9 related cases pass; root independently replayed target successfully.
- Mobile workspace: separate handle-based scroll could detach during normal async face redraw. Use locator.click's native auto-scroll, retaining all assertions and adding connected/visible/current-selection checks. Controlled node-replacement replay reproduces the CI detached error; original local test naturally passed, so no natural-local-RED claim. Final full script passes5 widths.
- Salary precision: keep the123 acceptance assertion, explicitly align current salary with the120 assessment, and add a300-salary/180-floor rejection control that still sends123 precisely. Root full script passes. Original CI player's state was not recorded, so exact CI causality remains unconfirmed until CfT rerun.
- Calendar plan:183ms/14px pointer actions correctly hit existing double-touch protection. The independent PC selection stage uses real focus+Enter; mobile pointer path and every existing cancellation/scope assertion remain. Original full RED→GREEN at390/1440; no retry/sleep/protection edit.

This candidate still requires every latest-head remote check, reviews/conflicts/head verification and real deployment receipt. No combined release or local full/QUICK check.sh success is claimed.

## Follow-up full-suite repairs at21:33 KST

4678320a completed with all16 rules, independent strict3season and15 feature workflows successful, but each browser shard failed one additional case. These were not waived.

1. Scouting cache observer: original15-case script passed locally. A zero-out pitcher control reproduced the same old notEqual failure because changing only ER cannot change its ERA/sorting input. The repaired test explicitly requires recorded innings/AB and actual weighted ERA/OPS changes before asserting invalidation, covers both player kinds, retains the manual-standardization/key assertions, and adds the no-outs unchanged-input control. All16 cases pass. The exact CI player's raw records were not retained, so its exact causal state is not claimed.
2. Potential picker: local original390/1440 passed. Controlled redraw reproduces stale handle boundingBox=null while the current connected/visible button is40px. Read selector+geometry atomically; keep40px and all functional assertions, add connected/visible/positive-width checks. Modified original whole script passes390/1440.
3. Actual pitch: frame scale was calculated before the final camera update. Move only pitch scaling after setCamera and before rendering. Unit and actual projection-boundary RED→GREEN:1.83230px becomes2.25779px, satisfying the unchanged feasible floor;1.45–2.4 scale bound and0.03px tolerance stay unchanged. Keep original16 WebGL samples and add the exact desktop→portrait boundary.17 actual cases,5 camera cases and10 independent geometry/motion checks pass; fullG and original16 geometry/camera/projection/timing are unchanged. Root rebuilt HTML/engine, static9161 and201/201 units(no skips), camera5 passed.

Product delta from467 is only the2-line scene camera/scale ordering correction; engine/core/modules remain unchanged. Current candidate still requires every latest-head remote check. New mpick stale-target and monthly-null reports are separate follow-up work, not silently folded into this18-source batch. CI monitoring now runs inside a read-only script, with notifications only for state changes/errors/completion; duplicate model/agent polling stopped. No new scheduled automation or unrelated plugin setting changes.

### Failure visibility correction (22:16 KST)

The latest795 common run45022753126 passed16rules, strict three-season, browser shards1/3 and2/3; shard3/3 passed all17 pitch cases but failed two unchanged SENS thresholds (stf K9+.982<1; ctl HR9-.135>-.15). The same SENS failures occurred in467; the root log extraction missed their Korean problem-count wording. No pass waiver or production balance tuning is applied. Causal diagnosis is pending.

The shard runner now emits an explicit FAILED_EXIT marker containing the original exit status and command. It preserves command selection, execution order, environment and failure propagation. The new assertion failed before this change; all17 shard/scope checks and201 unit tests(no skips) passed afterward. Agent log guidance also includes Korean nonzero problem counts. Local full/QUICK check.sh remains unexecuted; these tests do not establish full CI success.

### Current DOM observer and fixed-input SENS evidence (22:40 KST)

Follow-up559 common run45025544542 completed:16rules, strict3season,8focused workflows and browser1 passed. Browser2 failed the unchanged second-draft font-size observer; browser3 failed the identical SENS2. The old DOM observer can measure a detached historical row after a real render: width0 and empty font size becomeNaN while separation/within falsely remain true. The test now queries and measures the current candidate atomically, requiring attachment, current identity, visibility and positive width. The original14px threshold and every contract/filter/scroll assertion remain. Original diagnostic3viewports passed locally (natural CI timing not reproduced); explicit real-render detach control reproducesNaN. Fixed complete script3viewports passed in component and root, fonts15/15/14px. No runtime/CSS/index change. Root receipt: /workspace/work/release-integration-1122/free-workspace-current-dom.log.

Fixed-input SENS study is preserved in ../../reviews/2026-11-22-sens-blocker/README.md. Main and isolated legacy hook match every recorded game/metric on the same saved worlds and both miss the current minima. No clipping:54pitchers each receive exactly+10. Conditional Monte Carlo intervals cross both thresholds, and paired sampling still missesK9. No source/test defect or normative balance change has been established. The original driver, engine, seeds, sample size, criteria and failure result are unchanged. A speculative balance adjustment or threshold waiver is outside this release; blocker remains. Opt-in diagnostic scripts are not added to CI.

### Human exception boundary and four additional non-waived failures (23:30 KST)

User permits the documented SENS2 only after current CI finishes. An earlier attempt to mark ready while CI was running was automatically rejected; no merge was attempted. The user expressly selected waiting, so no readiness/merge while latest checks are incomplete. Original thresholds/failed statuses remain.

7ed common45028602537 and child7b common45028801947 completed with16rules/strict3/all15 or8focused workflows passed. Additional failures were touch/pitch observations and training/community fixture prerequisites. They are not included in the SENS exception. Four test-only repairs are now prepared with every original functional criterion retained: see reviews2026-11-22-touch-observer, updates2026-11-22-pitch-frame-visibility, reviews2026-11-22-training-trade-fixture and reviews2026-11-22-community-calendar-fixture.

Root fresh receipts: all201unit tests(skip0), full5touchdevices10orientations, actualWebGL17samples including immutable native-resize control, complete training audit and community marketing/FA/draft script all passed. Component training three fixed seeds and medical/parent controls passed; no lucky seed search or production acceptance stub. Natural CI timing/calendar/world inputs were not retained, and component reports distinguish controlled mechanism RED from local original PASS. Product src/core/modules/index remain byte-identical7ed. New focusedworkflow verifies the four cases quickly alongside unchanged fullcommonchecks; latest-head remote proof is still needed. Localfull/QUICKcheck.sh is still not claimed run.

Other-threadmain371 phonebutton UI was integrated on an isolated scratch branch: normal merge tree151f6fda9159d2dd60e2797494c0df858f42ac2d, build2/static passed, engine unchanged, rebuiltindex equals originalmerged blobaea7703ce2c22eda2dbbc50bf76282eac5d47646. Actual390tryout/drafttap/hit-test passed. Same frozen draft fixture matches main371 geometry in all probed modes. No new runtime fix or head change is required solely for371. Freshmain/reviews/conflicts remain required at merge time.

### Native viewport readiness follow-up (23:55 KST)

New focused45033339471 passed fulltouch and training/community onCfT, but pitch failed the newly added viewportReady assertion. Initial nativeRO delivery did not establish that queued app layout and camera update were complete when sampled in a later task. The test-only helper now drains actual queued callbacks at the unchanged virtual timestamp and resolves only when the original1e-6 aspect condition holds in the same native event. Pending layout waits for the next real RO; a real30s external failure deadline prevents indefinite waiting. Two deterministic controls reproduce delayed-camera/queued-layout failure, then pass. No fixed sleep, pixel relaxation, app source or index change.

Root repeated all203unit tests(skip0) and actualWebGL17samples:exit0, existing pixel/scale/FOV/freshdraw/world/record/disposal/native-resize controls remain. Rootlogs native-viewport-units.log and pitch-native-viewport.log under /workspace/work/release-integration-1122/. Componentlogs viewport-{before,after,webgl,geometry}.log. Latest-head remote rerun is still required; old failed/intermediate heads are superseded by this correction, not converted to successes. Original SENS2 exception boundary unchanged.

### Main advancement and combined-runtime validation (Nov23 01:10 KST)

C6 common45035362587 is terminal:16rules/strict3/browser1/2 and16 other workflows passed; browser3 has ONLY the original SENS2 and derived aggregate failure. Other-thread #373/#370/#374 advanced main to b4f29b87 while CI ran. Normal merge034f032e has C6 and b4 as its two parents; it retains prospective roster/military guards, main overflow exceptions and OF/1B behavior, and both rule-test additions. Generated index was rebuilt. No new golden/threshold update was introduced during resolution.

Combined-source build2/static9165/203units(skip0)/17related rules/unchanged main golden1/earned-run legacy and RNG controls9 all PASS. Independent exact STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029 completed exit0 in392s. Receipt /workspace/work/main-c6-integration-1123/RECEIPT.md. Fresh combined-head GitHub CI is required; neither PR is merged/deployed. Earlier00:50–01:20 estimate is no longer achievable and was corrected to the user. Literal local QUICK/full check.sh remains unrun.

### Final sticky-header navigation control

The child-only initial touch repair could still time out on a name fully inside the scroll box but behind its sticky header. The exact same saved-world control reproduces center210 against unchanged safe212..260; scrollIntoViewIfNeeded leaves the scroll offset unchanged. Native scrollIntoView with center moves that same name to219 and preserves strict same-ID/native tap/back/<3px checks. Final exact source all10 touch cases passed. Parent/child now use this identical test-only correction rather than leaving the known observer/navigation defect in one branch. Source/index/thresholds/timeouts unchanged; new latest-head CI remains required.
