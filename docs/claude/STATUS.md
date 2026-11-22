# Status

## Release notes requirement (owner, 2026-11-22)

Include every deployed new feature or visible UI improvement in `src/ui/media/75_patch_notes.js` in the same release. Use a unique newest-first entry, actual release date and concise player-facing copy. Keep pure bug fixes in implementation reports. Pending branch notes are not proof of deployment.

Updated: 2026-11-22. Local child branch `codex/management-ui-batch-1122`; no remote actions by this child. Root owns PR #367 and the final single integration PR, CI, merge and deployment. Production was last parent-confirmed as `87a5c2ab` (#365/#366); do not infer later deployment from this file.

## Current combined management UI batch

- Original #347 tip `3411c8c6` merged with ancestry via `11bf8ed0`; follow-up `7059df12` restores existing high-knowledge handedness/pitch repertoire and independent regression. Current settings/test-stability head `b589c66f` merged via `15577abd`, without changing product bytes.
- Selected remaining #348 density/scout/test commits only: `63a5b297`, `d2e8a561`, `239ae639`. Excluded old cup probe and already superseded search changes. No #328 or #349 integration here.
- Compact roster summaries, higher staff candidate lists, folded movement/role help; remaining bulk editor search removed while scope/CSV/edit controls remain.
- Newest patch notes record actual management/overseas improvements, preserving previous FA notes.
- Engine/core/modules unchanged. Engine SHA256 `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`; builds/static9113/whitespace pass.
- Before-red evidence: density at 4 viewport widths; bulk search visible + stale query hiding 58 players on PC/phone; #347 missing route/tools and removed deep report.
- Combined after: density 4 widths; bulk20; FA/search94; cosmetic6; settings10; actual PNG PC/phone; review1117e1/4/5/7/8; large-tablet portrait/landscape touch; overseas abilities PC/phone, cards3 widths and five-league hub PC/phone passed. All three browser streams completed with actual exit0; final bundle hashes unchanged.
- Preserved current FA contract/network/player-card/pager files and current startup/save/slot-draft/CSV-photo helpers. Review case7 meaningfully follows remaining controls; Enter/Space case8 unchanged from inherited fixture fix.
- Full/QUICK checks and a new long-season simulation not run for this UI batch; final integration CI remains root-owned. Earlier settings strict3season output/wrapper mismatch remains locally unverified, not waived.

## Instructions and evidence

Keep changes narrow, use task branches, never push main or force merge. Do not skip failed checks, weaken assertions or publish cafe replies. User authorized parallel work and eventual merge; root owns remote actions.

Reports: `docs/updates/2026-11-22-management-ui-batch/README.md`, `docs/updates/2026-11-22-overseas-ui-release/README.md`, `docs/updates/2026-11-22-settings-cosmetic-batch/README.md`.
Evidence: `/workspace/work/management-ui-batch-1122/` and the earlier report-specific directories.
