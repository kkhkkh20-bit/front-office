# Preserve mail reading position during a full redraw

Base: `523c74c5`. Branch: `codex/inbox-reading-return-1122`.

A user reading the same long mail loses the body position when the app redraws. The unchanged original `check-inbox-reading-feedback.cjs` reproduces 420px → 0px at 1024×5085. A separate lite-world browser regression also reproduces the loss at 1024×5085, 1366×900 and 390×844, with the same selected mail and no detail page. These are real scrollable body elements, not invalid layout fixtures.

`render()` already saves the original app before replacing its DOM. The early checkpoint added for standalone detail navigation was running again inside that full redraw, saving the new inbox body's zero over the original 420px. The minimal fix limits the standalone checkpoint to `!UI._rendering`. A direct `renderSheet()` still captures the visible source before detail DOM insertion; an outer `render()` owns its original checkpoint.

Product change: one condition in `src/ui/players/39_player_sheet.js`. No inbox business logic, mail actions, cache format, saved data, engine, module order or original test assertions change.

## Evidence

Logs: `/workspace/work/full-ci-harness-1122/inbox-*.log`.

- Original failing width: `inbox-original-before.log` (420 → 0).
- Independent before/after: `inbox-checkpoint-before.log`, `inbox-checkpoint-after.log`.
- Existing standalone detail boundaries: `inbox-detail-entry.log`, `inbox-detail-return.log`.
- Formal build commands: `bash build.sh` and `bash build.sh --engine-out dist/engine.js`, recorded in `inbox-build-formal.log`.
- Static declarations and whitespace checks recorded separately. Final original full-check results and exit status are reported in the handoff; running checks are not treated as passed.

The mistaken invocation of a nonexistent `tools/build-engine.cjs` did not execute a test; the formal engine build was run afterward. Generated `index.html` is excluded from the source-only handoff and must be rebuilt by the integration owner.

No QUICK/full `check.sh`, new long-season simulation, remote writes, merge or deployment is performed here. The integration owner owns the final GitHub checks and release.
