#!/usr/bin/env bash
# Only called after check-ui-ci-scope.cjs proves the explicit UI allowlist and engine equality.
set -euo pipefail
cd "$(dirname "$0")/.."
export CHROMIUM_EXECUTABLE_PATH="${CHROMIUM_EXECUTABLE_PATH:-$(node -e 'process.stdout.write(require("./tools/node_modules/playwright").chromium.executablePath())')}"
node --test tools/test/ui-ci-scope.test.cjs
bash build.sh
bash build.sh --engine-out dist/engine.js
node tools/check-static.js
ONLY='11-09b' node tools/check-logic.js
node tools/check-remove-list-search-1122.cjs
node tools/check-fa-grade-reason-1122.cjs
node tools/check-fa-former-uniform-1122.cjs
python3 tools/gen-faces-v21.py
git diff --exit-code -- src/ui/assets/00m_faces_v21_data.js
node tools/check-face21-photo-recolor-1124.cjs
node tools/check-face21-photo-resolver-1124.cjs
node tools/check-face21-photo-ui-1124.cjs
node tools/check-staff-photo-hd-1124.cjs
node tools/check-foreign-photo-1124.cjs
node tools/check-roster-dropdown-search-1123.cjs
node tools/check-roster-count-ui-1120.cjs
node tools/check-player-status-assets-1123.cjs
node tools/check-public-rosters-1124.cjs
ROSTER_UX_OUT="${ROSTER_UX_OUT:-artifacts/roster-ux-1123}" node tools/check-roster-ux-1123.cjs
node tools/check-face-cooldown.cjs
QUICK=1 HIDDEN=0 W=1366 node tools/check-ui.js
QUICK=1 HIDDEN=0 W=390 node tools/check-ui.js
node tools/check-experience.cjs
node tools/check-touch.cjs
