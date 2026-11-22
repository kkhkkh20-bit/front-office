# PR354 current-main integration

Normal merges preserve the published independent head `7d43f5a2`, main `ed21d3a7` and main `b16440b1`. No original feature is bundled into this PR. Relative to live main, product changes remain exactly `35_abroad.js` and `25_gm_events.js`; no module/save schema or extra RNG calls are introduced.

Current artifact receipts: `/workspace/work/posting-deadline-main-1123/`.

- Single HTML and engine builds, static and generated HTML consistency: actual exit0.
- The five original return-deadline rule cases: 5/5, actual exit0.
- Actual 390px inbox adjustment rejection on the last day: actual exit0, displayed/actual deadline1068, retained rights and two choices, no page errors.
- Main350/351/353 is included. The two PR354 product files are unchanged from the published independently tested version. The engine also includes upstream main29c/29d fixes, so the earlier standalone engine hash is not the current combined artifact.
- Current engine SHA256: `f5f5bc47f94699a2f0ba15dae728f8910f51bb8cf16ef834927ce4573a58d367`.
- One `STRICT=1 node tools/check-sim.js 2029` process is running on those frozen bytes. Its terminal result is not yet known and is NOT claimed as passed. No duplicate simulation was started. Root will record the actual result in the PR before merging.

The first setup command used a nonexistent build wrapper and stopped before any simulation; the real engine build command was then run successfully. No failed test, threshold, seed or assertion was removed or weakened. Common CI and literal local QUICK/full check.sh are not claimed as passed. Remaining risk: a deadline fix affects the shared event-expiry helper; zero/default/positive expiration and old-save/idempotency boundaries are included in the five focused tests. No operational deployment is claimed by this integration receipt.
