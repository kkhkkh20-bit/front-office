# Status

Updated: 2026-11-21. This shared worktree only: codex/google-cloud-login-1121, base main e011fbf971952aa7b844e9f29c3ef4f92ba6b0ce. Backend committed separately as a6f98d3f764f21e79ce8f69a8a770480eb116796. Frontend local commit follows; root will create a draft PR after review. No push/merge/deploy by this agent.

## Optional Google/account frontend
- Guest local play remains available. Explicit click loads GIS; disabled config is a guest-safe message. Nonce/login have no automatic retries; canceled/stale callbacks cannot adopt an identity.
- Login disables automatic cloud upload and requires local-upload vs cloud-download choice. Existing player identities/saves never merge. Device link/recovery flows remain.
- net generation and captured credentials guard old responses/401s. Result queue belongs to player ID; newly created guest rows have a cryptographic per-instance pending ticket. Unknown legacy queue is retained but quarantined, never adopted by key collision.
- Cloud list/upload/download/adoption and account changes are guarded. clApply now awaits async importText. Optional validity hook checks before write, after IDB body, before commit and metadata publication; stale IDB writes roll back old slot body/metadata. Existing non-guarded callers keep default behavior.
- Independent review found busy early-return, GIS remount and pending queue key collision; all reproduced and fixed. Reviewer rechecked source and focused21/21, no unresolved concrete findings.
- Report: docs/updates/2026-11-21-google-cloud-login/README.md. Setup: docs/server-setup.md section8, including exact Workers JS origin and no redirect/client secret.

## Evidence and limits
- /workspace/work/google-cloud-login-1121: client-server-final82/82 (no skips), actual GIS mocked PC/39016 cases, actual IDB body/commit races2, cloud UI two-device/409/recovery/devices, import and IDB default regressions, build2/static9044 passed. Completed pass logs have CHECK_EXIT=0. Initial *before* logs intentionally fail.
- Existing transfer UI HTTP8-request flow passed, but its final file:// navigation is ERR_BLOCKED_BY_ADMINISTRATOR. This is an explicit unverified environment limitation; do not claim the whole test passed or change browser policy.
- Startup regression passed (startup-final.log CHECK_EXIT=0): PC/tablet/phone background and logo decode, retry path and lazy3D preserved.
- Real Google ID unavailable (owner answered setup guidance needed). No real OAuth/remote Worker config/migration/deploy. Public web Client ID -> Worker GOOGLE_CLIENT_ID -> real two-browser login/save choice verification remain.
- Added focused .github/workflows/google-login.yml; existing check.yml unchanged. Actual GitHub checks not run. Full/season simulation unrun under current task scope.
- Only explicitly owned frontend/test/guide/workflow/artifact files may be staged; never git add -A, never stage other backend changes or tools/node_modules symlink.
