# Narrow UI-release CI route

The owner explicitly requested parallel work and relevant checks rather than another complete engine simulation for byte-identical UI-only changes.

The scope classifier defaults to full CI. Only a pull request changing the exact reviewed FA/list UI files can accelerate. All three feature regression scripts must exist as ordinary files. Unknown files, build/dependency/module/core/engine changes, moved/copied/deleted files, malformed paths, missing scripts, docs-only changes and every main push retain the complete existing rules matrix and browser/simulation suite.

Before choosing UI, CI rebuilds the engine from the immutable base commit's engine/core/module inputs and compares it byte-for-byte with the actual current `build.sh --engine-out` output. Any proof error fails the scope job; it does not silently select UI. The helper's base reconstruction is independently tested against the normal build's engine output.

UI route: both builds, static check, migration 11-09b, three feature scripts (search removal, FA grade reason, FA former-club portraits), face cooldown, full quick PC and phone UI checks, experience/import checks, and touch/scroll restoration. `set -euo pipefail` preserves every selected failure. The rules matrix is accurately marked **skipped** for this route, not reported as passed. The final gate requires scope success plus selected browser success, and only permits rules=skipped when the proven route is UI. All other successful paths still require rules=success. Deploy workflows are unchanged.

No existing test was deleted, no engine/statistical threshold was changed, and full CI remains on engine/unknown changes and main pushes. Previously observed unchanged-engine failures remain failures on that full route; this change does not call them passing or bypass related UI failures such as touch restoration.

Validation: the new test failed before the helper existed. Unit groups cover route boundaries, forbidden file/status/path changes, main push, missing scripts, final-gate failure states, exact baseline build reproduction, retained full workflow and required UI commands. The integration branch must run the actual selected UI suite before merge.

## Settings/cosmetic profile

The classifier now names an explicit `fa`, `settings`, or `fa-settings` profile. Only the listed settings/cosmetic sources are added; unrecognized UI sources still retain full CI. The shared asset renderer selects both profiles. Missing any required test file for a selected profile retains full CI. The three settings regression scripts, original cosmetic/identity/age-fixed checks, real save-slot/import/failure/orphan checks and common responsive UI checks are required for settings. A separate parallel job must also pass strict seed-19/team-6 simulation through 2029. It is not reported as a substitute for actual save/load UI tests.

The final gate rejects missing/unknown profiles and requires the independent season result for settings or combined profiles. FA-only keeps its original focused suite and requires the settings-season job to be skipped. Main/full execution remains the existing complete route, with the additional settings-specific job accurately skipped.
