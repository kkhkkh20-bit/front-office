# Status

Updated 2026-12-12 (scenarios-1212). Previous file had leftover merge markers; replaced.

## scenarios-1212-ready

- Base: origin/main + origin/winter-start-1212-ready (winter start is NOT on main yet; this branch carries it).
- Feature: "시나리오로 시작" 4th card on new-game screen; 5 scenarios (rebuild, crisis, dynasty, expansion, star). Engine `src/engine/progression/28c_scenarios.js` (G.scn, scnPicks pure, scnStart after claimTeam, scnSettle in settlementCore, scnDaily); UI `src/ui/home/07b_scenario_ui.js` (picker, home strip, owner block); CSS `66_scenarios_1212.css`. Failure = firedFlow (normal dismissal); success = trust +12, news, chron.
- Winter-start fix included: worldWinter's preview threw without G.proj in the pick world (picker stuck at 99%, realSw/preview lost). Now uses a temporary projected order.
- Checks: build, static, `ONLY="scenarios 12-12"` 4/4, `ONLY="11-09b"` 28/28, `ONLY="12-11"` 129/131. The 2 failures (postreview3 #1, post-review 12-11 미국직행 설득 old versions) also fail on origin/main: stale postreview3 tests kept beside their review6 replacements; main should delete the old copies.
- check-same-output with BASE_ENGINE = origin/main engine: PASS (3 seeds, 5 stages).
- Screenshots: docs/claude/scenarios-1212/ (tools/capture-scenarios-1212.cjs, SCN env).
- Open: balance of goals is first-pass (sims: dynasty/crisis often fail under autopilot; star scenario fails if the user approves the star's posting).
