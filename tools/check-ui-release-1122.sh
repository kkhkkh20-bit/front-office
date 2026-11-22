#!/usr/bin/env bash
# Only called after check-ui-ci-scope.cjs proves the explicit UI allowlist and engine equality.
set -euo pipefail
cd "$(dirname "$0")/.."
export CHROMIUM_EXECUTABLE_PATH="${CHROMIUM_EXECUTABLE_PATH:-$(node -e 'process.stdout.write(require("./tools/node_modules/playwright").chromium.executablePath())')}"
case "${UI_CI_PROFILE:-}" in
  fa) run_fa=1; run_settings=0 ;;
  settings) run_fa=0; run_settings=1 ;;
  fa-settings) run_fa=1; run_settings=1 ;;
  *) echo 'Missing or unknown proven UI profile' >&2; exit 1 ;;
esac
node --test tools/test/ui-ci-scope.test.cjs
bash build.sh
bash build.sh --engine-out dist/engine.js
node tools/check-static.js
ONLY='11-09b' node tools/check-logic.js
if [ "$run_fa" = 1 ]; then
  node tools/check-remove-list-search-1122.cjs
  node tools/check-fa-grade-reason-1122.cjs
  node tools/check-fa-former-uniform-1122.cjs
  node tools/check-face-cooldown.cjs
fi
if [ "$run_settings" = 1 ]; then
  node tools/check-cosmetic-protection-1121.cjs
  node tools/check-settings-drafts-1121.cjs
  node tools/check-team-card-png-1121.cjs
  node tools/check-cosmetic.cjs
  node tools/check-cosmetic-ui.cjs
  ONLY='1,4,5,8' node tools/check-review-1117e.cjs
  node tools/check-team-identity.cjs
  ONLY='나이 고정:' node tools/check-logic.js
  node tools/check-save-slots.cjs
  node tools/check-save-failure.cjs
  node tools/check-save-import.cjs
  node tools/check-save-orphan-1121.cjs
fi
QUICK=1 HIDDEN=0 W=1366 node tools/check-ui.js
QUICK=1 HIDDEN=0 W=390 node tools/check-ui.js
node tools/check-experience.cjs
node tools/check-touch.cjs
