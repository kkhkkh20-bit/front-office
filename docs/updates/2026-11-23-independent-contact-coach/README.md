# Independent original PR360

Initial independent base: main `bba127726572279226d8ed02c1d9ca22ed50ed80`. The latest-main refresh normally merges `b16440b127b08d33060cf41791d1e929e1287f39` (#350/#353 and #351 included). Original `a198f4cdd684071c9b6735112197ff3142ba5fe7` and shared test-only `4319290ec23370492745434b532d27526127aba1` are normally merged. Main STATUS is preserved. The rule-test conflict retains both upstream voice cases and all eleven original360 cases. The five shared fixtures remain intact; offer-review differs from shared431 only by the created/closed-mail `pids` assertions.

Runtime scope is exactly the original eight files (26 additions/12 deletions), with no other pending feature implementation:

- Rebind JSON-separated GM contact aliases to the same person's newest record, with stable current-club tie preference; preserve lower recent bonds, meal dates and histories. Existing load migration is reused.
- Use the existing contract-year helper for 64–69-year-old assistant-coach buttons.
- Use one existing effective-coach calculation for both overseas forecast screens and user/AI results. Training probabilities and RNG calls are preserved.
- Share cards use the league's live tied rank; resolved tiebreakers remain distinct.
- Save actual trade participant IDs on the returned mail object. Attachments prefer snapshots/live offer IDs/marked IDs and leave ambiguous legacy names unlinked.

## Latest-main refresh before normal push

The approved PR360 additions/removals across its eight source files remain byte-identical to fd535 relative to the corresponding main base. Seven complete file hashes are unchanged from the approved candidate. `66_team_card.js` additionally retains main351's uploaded/SVG logo, aspect-ratio and long-name PNG fixes; its PR360 tied-rank change is unchanged. Main350 cosmetics and main353 home/inbox behavior and all current patch notes are preserved.

Fresh receipts are in `/workspace/work/contact-coach-main-refresh-1123`: build2 PASS; static 9126 declarations PASS; focused rules 11/11 PASS; actual desktop/phone flow 26 checks PASS; main351 actual PNG export regression PASS at1366/390 (uploaded/default/SVG/invalid logo, long names and share-code roundtrip). No assertions or thresholds changed. No asset/site clone was made.

The compiled engine is still exactly `662dc2c1c40291bd679fb17a4754f6f8182c84d5a3d8ee8f7f9eedd8288883a5`, so the prior one-run 487-second strict receipt below applies to these identical engine bytes; no redundant season simulation was run. The regenerated index SHA is `55c05d4a656fc382a4516ba63c97a954fc0d4f1d1bc8575cf75319748fc1fbf8`.

This head is prepared for the separately authorized normal push to original `codex/contact-coach-trade-followup-1122`, expected old head `a198f4cd`. New current-head CI is required; prior-head CI is not reported as its result. Ready/merge/deploy remain root-owned actions.

## Evidence

Receipts: `/workspace/work/contact-coach-independent-1123`.

- Before integration, original360 scenarios against current BBA product: **10/11 failed**, actual exit1 (`rules-red.log`). The actual desktop meal/save/reload/second-GM-move flow also failed, with bond33/history1 reverting to30/0 (`browser-red.log`, exit1); the original browser script stops at its first failed assertion.
- Current focused rules: **11/11**, actual exit0. Expanded actual desktop/phone flow: **26 checks**, actual exit0. Includes real saves/reloads and meals, one-year hiring, both forecasts, shared rank/code, actual attachment links, and unchanged ledger after two moves/reloads. Personal meal cost remains4, charged once; club cash/spend do not change.
- Independent old/new engine probe: identical seeded new-world state (excluding only `amBootMs`) and **185,543 main RNG draws**. First meal ledger/RNG match the frozen pre-edit BBA engine, migration does not replay spending, restored per-person cooldown rejects a second meal with0 draws, and an old-save year rollover preserves person/meal/ledger identity with0 draws. Actual user/AI training outcomes, plans, mail/news and7 RNG draws match baseline exactly. Direct `R` call counts remain6/19/12 in the changed engine files. `invariance-year.log` is the final probe; the earlier harness-only declaration collision is retained as `invariance-harness-invalid.log` and is not a product failure.
- Single-file/engine builds and static passed (9,119 declarations); module/save-transfer units passed **13/13**, zero skips, actual exit0. Source product files and compiled engine stayed frozen for the dependent runs.
- Seven existing related rule groups: **48/48**, and the actual offer-mail creation/closed-ID assertions: actual exit0 (`related-*.log`, `offer-pids.log`). Other shared-harness probes were not duplicated.
- One independent **STRICT=1, SEED=19, TEAM=6**, end2029 three-season run: **passed with actual process exit0**, reaching January1,2029 in487seconds (`strict3.log`). It reads compiled engine SHA-256 `662dc2c1c40291bd679fb17a4754f6f8182c84d5a3d8ee8f7f9eedd8288883a5`; no duplicate season run was started.

The independent engine probe is reproducible with `CONTACT_BASE_ENGINE=<pre-edit-engine.js> node tools/check-contact-coach-invariance-1123.cjs`. The captured BBA engine SHA-256 is `976b5188c50250ffae5ab1a97c49be36e28834a37d227c63fbe26c754664cc95`.

No new-feature note is added for this bug-fix-only scope; all main entries remain unchanged. Full common CI is pending, with no thresholds changed or failures waived. Historical original-branch results are not current-base receipts. The original fd535 preparation made no remote push. The latest-main refresh uses only the separately authorized normal branch push; no external cafe post, ready transition, PR merge or deployment is included.

The year-boundary assertion was added only to the independent test after the product freeze and rerun successfully against the same compiled engine. No product/engine input changed during the strict or related runs. The original final documentation/test commit changed no product bytes. Core/module manifest and all notes from the latest merged main are preserved.
