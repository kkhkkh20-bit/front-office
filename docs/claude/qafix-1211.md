# 2026-12-11 QA fixes

Branch `qafix3-1211`, base `94278e46b` (local `origin/main`). No commit.

- Broken playing-time promises honor the same one-per-year and 120-day trade-request limits. The original follow-up reports whether a meeting actually opened.
- Capped candidates remain in the seasonal weighted event lottery. Only a selected candidate spends the old lottery slot. The actual meeting date stays separate, and older saves fall back to y/n/last without a migration or RNG calls.
- Trade history uses the shared display-scale helper for current overall ratings.

Static checking, the full initial-world/main-RNG baseline, and Playwright at 1366×768 and 390×844 passed. Rule filters: `12-11 QA` 4/4 and `트레이드 요청` 9/9 passed. All 22 `11-09b` save-compatibility cases passed, counting the first four cases from the direct filter run (including the full-season foreign-renewal case) and the remaining 18 from three supplementary shards.

Both standard bash builds failed because esbuild could not read sandboxed ancestor directories. Verification used an engine bundled from current sources through an esbuild loader and standalone HTML built with the existing 3D bundle.
