# Status

Updated 2026-11-22 19:00 KST. Root candidate: `codex/release-integration-1122`.
Production remains main `87a5c2ab` (#366; release receipt verified). No combined release has shipped.

## Integration

- Source `fa87e8b5` combines settings #350/#351/#367; gameplay #277/#354/#356/#357/#360/#361; media #353/#355/#359; stadium/cast/sound #326/#336/#337; management #347/#348; optional account-save #349.
- Current root builds 2/static 9,161 pass. Unit196/196 pass after loading the real sound-owner helper in the contact fixture. Final combined CI is not yet passed.
- Root367 b589 was NOT merged: CI caught tablet scroll324->0 even after actual close. New39/52 reading-position fix has independent viewport-clamp/player/manager RED->GREEN and is in this candidate. The final combined actual touch sequence still failed384->0; this remains a merge BLOCKER. Exact trigger is unconfirmed; follow-up capture-before-DOM-write investigation is active.
- Component gameplay strict3season through2029 passed, 432 managed starts/0 illegal new PA above100; world state/main RNG preserved except intended record columns. Other component passes/limits are in linked reports. These are not substitutes for final combined CI.
- Face pipeline historical-world drift was repaired with independently proven frozen inputs/transitions; root344 identity/map/bust assertions pass. Do not blindly rewrite fixture or weaken SENS thresholds.

## Pending scope/configuration

- #328 ORIGINAL IS HOLD: owner rejected verbose proposal. Revised limited preview49a12e7b (training/mobile care/funding only) is prepared in docs/updates/2026-11-22-mobile-care-preview/comparison.html in its own worktree; not part of this candidate or deployment approval. Preserve original dirty mobile worktree.
- Google public Client ID is missing. #349 code is optional-off; actual Google login/E2E is not ready. Use durable Worker Secret GOOGLE_CLIENT_ID when owner configures it. No live D1 changes were made. Guest local saves and legitimate pending-result reload ownership have focused tests.

## Rules

- No main push/force merge or failed-check waiver. All final checks, reviews, conflicts and exact HEAD must be checked before ready+expected_head_sha merge, then verify actual release commit.
- High-risk final engine/core/modules changes require independent regressions and long-season validation. Full/QUICK local checks are not claimed passed.
- Each deployed new feature/UI improvement must be in src/ui/media/75_patch_notes.js in the same release. Pending Google configuration and rejected previews must not be advertised as live.

Root report: docs/updates/2026-11-22-release-integration/README.md.

Historical Claude carry-over: manager requests must become non-delegatable (TODO outside this18-PR release); full original notes preserved in docs/claude/CARRYOVER-2026-11-22.md. No cafe posting authorized.

## Futures RNG diagnosis (327192ab)
- `codex/futures-rng-diagnosis-1122`: approved #277 real-runs hook, not #356/Node, explains the old checksum failure. Identical full inputs and five controlled replays prove the first divergence at third-inning53pc/4RA/2ER. Existing assertion and engine remain unchanged.
- Report: `docs/reviews/2026-11-22-futures-rng/README.md`; auditor: `tools/audit-futures-rng-1122.cjs`. Root owns the reviewed test repair and combined CI.
