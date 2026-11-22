# Status

## Optional account integration candidate (2026-11-22)

- Branch `codex/account-save-integration-1122`, base `b589c66f1e0e8ceca0572123bef90c1b536f6020`, merging original #349 tip `24f71ba0a8e381ed212b4dcbe720e095e5409ec5` with ancestry.
- Local candidate only. Google Client ID is unavailable; real Google login is functionally blocked until external configuration and real two-browser validation. No account configuration, live endpoint write, migration or deployment performed. Do not announce Google login as released in patch notes.
- Save merge retains current missing-body recovery (`options.lost`) and the account validity check before confirmed slot replacement. Generated HTML rebuilt; gameplay engine source unchanged, shared core network code and generated engine bytes changed.
- Reproduced and fixed pre-token guest queue loss across reload with a durable anonymous-device receipt. Account selection/logout invalidate it; copied queues and stale creation cannot adopt another owner. Final source 88/88, storage 16/16, modules 6/6 and static 9128 checks pass; browser receipts are recorded in the report.
- Readiness, exact setup guide, test receipts and limitations: `docs/updates/2026-11-22-account-save-integration/README.md`. Existing `tools/node_modules` symlink is untracked and must remain unstaged.

## Release notes requirement (owner, 2026-11-22)

- Include each deployed new feature or visible UI improvement in the in-game `src/ui/media/75_patch_notes.js` in the same release. Add a unique newest-first entry with the actual release date and short player-facing copy. Keep pure bug fixes in the implementation report; do not advertise pending or unverified features as released.
- This release records the already deployed #365/#366 FA grade explanations, former-club portraits and name-search removal. The settings/cosmetic fixes below remain pending until their integration CI, merge and production release receipt succeed.

Updated: 2026-11-22. Integration branch: `codex/settings-cosmetic-batch-1122`, based on main `4893d6ba` (#365 FA UI release). Parent has since merged #366 into main `87a5c2ab`; deployment verification is parent-owned and not asserted here.

## Current local integration

- Original #350 tip `a53be0c8` and #351 tip `0e9daf3b` merged with ancestry. Merge commits `60365db8` and `8d228c4d`; generated HTML rebuilt, current FA jersey helper retained.
- Ten reports: cross-save player draft, CSV uploaded-photo override, protection-role filter; difficulty persistence, GM age metadata/draft, team-name draft, exported logo/name width, chart-use order.
- Eight UI source paths only. Engine/core/modules diff empty; engine SHA256 `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd` unchanged.
- Actual base-main before tests failed: 6 cosmetic/protection +10 settings/profile/chart checks and PNG logo/name assertions. After integration the same scripts passed (6/6 +10/10 +actual PNG at1366/390).
- Existing cosmetics/UI, team identity, save slots/failure/import/orphans, review1117e1/4/5/8, migration4/4, age freeze1/1 passed. Released FA/search UI88 assertions passed. See report for all results and limits.
- Strict3season node output says success through2029-01-01 in447sec and shell-captured CHECK_EXIT=0, but tool wrapper reported1 without diagnostics. Whole local strict receipt UNVERIFIED; required independentCI strict job remains a gate.
- First settings/review launches failed on disk capacity / missing Chromium executable respectively, before assertions. Environment corrected; unchanged tests passed. No test/threshold weakening.
- Source/test builds frozen; no remote push/PR/merge/deploy by child. Root reviews then synchronizes current main and explicit settings CI profile `54da0dfe`.

## Instructions

- Keep changes narrow, preserve current-main helpers, never push main or force merge.
- Do not waive failed checks. UI-only related CI requires proven engine/core/modules equality; engine changes retain full checks. No user/cafe posting.
- Owner authorized parallel work and eventual merge; root owns final GitHub and deployment actions. Do not close #350/#351 before verified integration.

Report: `docs/updates/2026-11-22-settings-cosmetic-batch/README.md`.
Local evidence: `/workspace/work/settings-cosmetic-batch-1122/`.

## Gameplay integration preparation 2026-11-22
- Branch `codex/gameplay-integration-1122` merges original #357/#360/#361/#277 on b589c66f; preserve current FA/search/settings UI.
- `docs/updates/2026-11-22-gameplay-integration/README.md` records narrow WORLD_BUILD compatibility gate, original arm failures, and seeded full-world/RNG compatibility evidence.
- Related rules/UI/strict three-season checks ongoing; root owns combined CI and all remote/deploy actions. No failed check waived.
