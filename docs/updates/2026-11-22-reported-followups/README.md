# Reported decision and statistics follow-ups

Separate stacked change based on release369 candidate795103fa. It does not alter that release branch. Retarget to main after369 merges, verify the new base/source identity and all latest-head checks before merging this follow-up.

## Changes

- `36_relations.js`: revalidate the current recommendation season, manager, club ownership and original candidate eligibility at decision time. Only valid IDs receive support/rival effects; all-stale requests end without morale/relation changes. Normal decisions retain their effects.
- `19c_team_report.js`: missing club OPS/ERA remains unavailable, excluded from metric populations and invalid scatter points. Complete monthly attachment remains visible. Normal numeric zeros/formatting remain; mixed incomplete populations omit the misleading crosshair and explain paired plotting. No global formatter change.
- `74_game_results.js`, `19_inbox.js`, `05_home.js`: extract existing pure team-box totals and reuse them for mail/home performers. Former-club season records cannot become current-period stats. Existing display thresholds/scoring remain. Unavailable or partial historical boxes produce no invented totals. Saved mail body and original club context remain frozen.

No new game feature, fee, main RNG call, migration or save schema. New optional `e.void` uses existing decision handling. Modules/load order unchanged; shared function declarations are available after the UI bundle loads. The changed manager-decision handler was instrumented through a real seeded full newGame:0 invocations during world generation.

## Reconciliation and validation

The rule-test append conflict preserves every795 test group plus the9 new rules. Status kept the parent checkpoint until this report was written. Each source repair has an independent RED/control and normal paths; see component reports.

- Root build outputs, static9162, all201 unit tests(no skips) passed.
- Root new manager rules9, real mail replay15, existing competitor-morale control1 passed. Component Node20 also9+15 passed.
- Root monthly PC/mobile64 passed, including missing/partial/legacy/zero/numeric/no-analyst/saved-transfer and complete production attachment. Existing monthly cases2 passed in component.
- Root digest PC/mobile30 passed after a partial-box guard; actual waiver/games reproduce RED,0 new-club PA, one real new-club game, mixed-club dates, saved mail and record/RNG purity. Existing modules/save-transfer13 passed in component.
- Required migration11-09b passed4/4. Local full/QUICK check.sh and a final long simulation are not claimed complete. Full common16rules/browser3/strict3 and a new focused workflow are required; new focused scripts are also added to common checks.

## Limits

Tests prepare dates/period snapshots and rosters; they do not represent a complete season played through UI. The adjacent digestDiag advice path has no stored original-club ID in G.dig, so a synthetic mixed-club diagnostic issue is left outside this performer patch; no employer identity is invented. Google remains disabled withoutClientID and rejected328 remains outside both changes. No remote merge/deployment has occurred for this follow-up.

Component reports: ../2026-11-22-mpick-stale-targets/README.md, ../2026-11-22-monthly-report-missing-data/README.md, ../2026-11-22-digest-waiver-attribution/README.md.
