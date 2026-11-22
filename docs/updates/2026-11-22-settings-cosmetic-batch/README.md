# Settings, cosmetic drafts and PNG export integration

Branch: `codex/settings-cosmetic-batch-1122`.
Base: main `4893d6ba` (the released FA UI bundle).

This branch merges original PR #350 (`a53be0c8`) and #351 (`0e9daf3b`) without replacing newer main helpers. Both original commits remain ancestors. Only the status document conflicted; current main status was preserved during both merges. Generated HTML was rebuilt from the merged source.

## Ten corrected reports

| Report | Behavior after integration | Production path |
| --- | --- | --- |
| Player name draft crosses copied slots | Drafts are scoped by game identity and slot; switching saves clears editor state | `src/ui/players/72_cosmetic.js`, `src/ui/shell/01_layout.js` |
| CSV face succeeds but uploaded photo remains | Successful template replacement clears the uploaded-photo override; name-only and rejected edits retain it | `src/ui/players/72_cosmetic.js` |
| FA protection SP/RP filter follows stamina instead of role | Filters use current pitching role and keep selected player IDs | `src/ui/contracts/10_requests.js` |
| Easy-to-normal setting disappears after reload | Difficulty changes trigger saving | `src/ui/actions/40_actions.js` |
| Editing GM profile loses age freeze | Existing age/tenure/anchor metadata survives profile updates | `src/ui/career/71_gm_me.js` |
| Other GM photo candidates erase typed name | Input changes and photo refresh preserve the unsaved profile draft | `src/ui/career/71_gm_me.js`, `src/ui/assets/77_assets_ui.js` |
| Decorative-photo toggle erases team-name draft | Team-name input is captured before redraw | `src/ui/components/55_interface_help.js` |
| Shared-card PNG ignores uploaded logo | Export reuses the applicable screen badge, contains non-square images and retains built-in fallbacks | `src/ui/career/66_team_card.js` |
| Valid long player name overlaps PNG rating | Export truncates names to the allocated width before drawing rating numbers | `src/ui/career/66_team_card.js` |
| Chart recent-use order disappears after reload | Chart loading saves the updated use order | `src/ui/actions/40_actions.js` |

The released FA uniform logic in `77_assets_ui.js` is unchanged. Engine, core, module order, simulation rules and save schema are unchanged. Final engine SHA256 is `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`, byte-identical to base. Frozen HTML SHA256 is `125e03e1d9b9a125f86d05a062541331584e6bd9282689e8fd94887514f76c9f`.

## Before and after evidence

The three existing PR regressions were run against actual base main before merging:

- Cosmetic/protection: all six report checks failed across PC and phone.
- Settings/profile/chart: all ten report checks failed across PC and phone.
- Actual PNG export: uploaded logo and long-name containment failed at both sizes.

The same unchanged scripts passed after integration:

- `check-cosmetic-protection-1121.cjs`: 6/6, including actual copied-slot loading and persisted names.
- `check-settings-drafts-1121.cjs`: 10/10 packaged-site checks, including immediate browser reloads.
- `check-team-card-png-1121.cjs`: real downloaded PNG checks passed at 1366/390, including uploaded/SVG/default/invalid logos, containment, readable names, rating coordinates, share-code roundtrip and save/RNG purity.

Existing related checks passed: cosmetic rules, cosmetic UI, team identity, save slots, save failure (31 checks), save import, orphan-slot handling (28 checks), review 11-17e cases 1/4/5/8, `11-09b` 4/4 and the age-freeze rule 1/1. The already released search, FA grade and FA portrait tests passed again (46 + 20 + 22 assertions). Both builds, static analysis (9,112 declarations) and source whitespace checks passed.

The first packaged settings attempt stopped before browser assertions because temporary disk space was exhausted. The first review command omitted the required Chromium path and did not launch a browser. After freeing generated outputs and setting `CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`, both unchanged tests passed. Initial failure logs are retained separately; no product or test assertions were changed to bypass these setup errors.

## Strict simulation receipt and remaining gates

A separate `STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029` invocation printed `문제 없음` through 2029-01-01 in 447 seconds. Its shell immediately captured the node success branch and appended `CHECK_EXIT=0`. However, the tool session's final wrapper status reported 1 without diagnostics. The original shell had no subsequent diagnostic command that explains this discrepancy. **The complete local strict-run receipt remains unverified**; a fresh required strict-simulation CI job must establish the final result. The engine before and after this run has the identical SHA above.

Local logs are under `/workspace/work/settings-cosmetic-batch-1122/`. Full/QUICK `tools/check.sh` were not run. No remote PR, main merge or deployment was performed by this integration task. Final current-main synchronization and the explicitly scoped related CI route remain the parent agent's responsibility.

## Current-main release integration

Root integrated this batch on main `87a5c2ab58bf0461479ac622afec2e62ef7ebdc7`, retaining the deployed compact grade badge, former-uniform FA portraits and search removal. Original #350/#351 histories are preserved. CI profile `fa-settings` requires both UI regression sets plus a separate strict three-season job; missing/skipped/failed settings-season blocks the final check. All other full/unknown/engine checks remain fail-closed. Current integrated-head local/GitHub results will be reported in the PR body. The ambiguous local long-simulation tool receipt remains unverified until the required independent CI succeeds.

## In-game release notes and final UI integration

The owner requires deployed new features and visible UI improvements to appear in the in-game patch notes in the same release. `75_patch_notes.js` now records the already deployed #365/#366 FA grade explanation, former-club portraits and removal of name-search fields. Pending features are not advertised. Pure corrections remain in the ten-report table above. This exact content-only UI path is recognized by the FA CI profile; unknown media files still select full CI.

Root rebuilt both outputs and passed static checks (9,112 declarations), the 12 scope/gate tests, and quick UI at1366/390 with default hidden-exception detection enabled. The selected CI runner now retains this default detection too. The actual latest patch card, new-update popup and mark-as-seen behavior passed at1366/390. An initial broad check found an old duplicate `2026-11-17-photo` ID also present in unmodified main; this release adds a unique ID and does not change those historical entries. Full `QUICK=1 bash tools/check.sh` and full `bash tools/check.sh` remain unexecuted for this unchanged-engine UI batch. The required independent strict three-season GitHub job must pass before merge.

## First integrated CI failures (not waived)

Frozen58ac CI passed the independent strict three-season run through2029-01-01 (395sec) and the settings/PNG workflow. Cosmetic review case8 failed twice in its dedicated job, although the common job passed that same case. A local diagnostic reproduced the failure: keyboard focus, the trusted activation, file action and proxy input were correct; the native chooser event was not observed. Playwright enables chooser interception asynchronously on the first subscription. Registering its listener before navigation/boot removes the race without sleeps, retries or changes to Enter/Space/file-application assertions. Three isolated diagnostic runs and the unchanged review cases1/4/5/8 passed after this fixture initialization. The CI Chrome-for-Testing download is blocked by this local environment's domain policy; the local Chromium patch version differs, so it is not an exact CI binary reproduction.

The common job subsequently failed the final large-tablet landscape scroll-return assertion (325 to0). The original large-tablet-only script passed both orientations locally. The next revision explicitly waits for the detail screen to close and the roster to become visible before retaining the original three-pixel scroll assertion. It does not wait for a matching scroll value or relax the tolerance. The precise first-run scroll failure mechanism remains unconfirmed; a fresh complete related CI run must pass. No game UI/engine source was changed in response to these two test observations. Initial failures and job logs remain visible; the failed head was not merged or deployed.
