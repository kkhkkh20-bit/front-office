# Defensive tactics board — 2026-12-11

Branch `tboard-1211` starts at `94278e46b19caf8fce18613062d323e440341380` (`origin/main`). The worktree changes are uncommitted.

## Behavior

- The defensive game-plan tab previews team formations and individual depth and shading on the field. Individual instructions follow the actual fielder when he changes positions. The choices enter the existing manager agreement.
- Explicit instructions activate the board for both clubs in the user's regular-season and postseason games. The opponent uses the same automatic selector with its own manager's existing defensive style. Old saves and new games without a board agreement take the existing simulation path. Build-world, farm, and replacement-side games are outside the board path.
- Automatic alignment prioritizes late close games with a runner on third, then a first-base double-play opportunity, then late leads without runners in scoring position, then a pull shift. The shift uses up to 250 recorded spray angles from the current and previous seasons. A standard manager requires 30 angles and a 48% pull share. An aggressive manager uses 42%. The switch-hitter UI shows field-side totals because the stored points do not carry batting side per ball.
- Formations and player shifts change only starting coordinates in the batted-ball model. Existing manager-mode in-game instructions can override the board. No migration or added main RNG call.

## Season measurement

Run `node tools/measure-tactics-board-1211.cjs SEED base|in|in-full|shift`. The harness runs all 720 first-season scheduled games with the game engine for each seed and formation. Each matchup uses an independent seeded stream and opening rosters. The schedule fixture holds availability and off-field development fixed between games to isolate positioning from season-long injury and roster changes. Both clubs use the measured formation. The infield-in run uses it from the seventh inning in a one-run game or tie with a runner on third, fewer than two outs, and the bases short of loaded. The shift run uses the pull-side shape for each batter. Ground-ball BABIP is hits per recorded non-bunt ground ball. Infield-in BABIP is measured on eligible ground balls, and third-base scoring is the share of those ground balls on which that specific runner scored.

Seeds 11, 22 and 33 each ran 720 games in each of four configurations, for 8,640 games. The `in-full` configuration placed the infield in on every plate appearance to measure the ground-ball BABIP effect with a larger sample. The `in` configuration measures runner scoring under the selected late-game rule.

| Metric across all seeds | Base | Formation | Difference |
| --- | ---: | ---: | ---: |
| Ground-ball BABIP | 27.3% (13,081/47,935) | 31.6% (15,798/49,990) | +4.3 pp |
| Runner on third scores on an eligible ground ball | 55.5% (111/200) | 47.1% (96/204) | -8.4 pp |
| Hit rate on pulled ground balls | 32.0% (8,726/27,292) | 24.2% (6,715/27,776) | -7.8 pp |

| Seed | Ground-ball BABIP, base → in-full | Third-base scoring, base → in | Pulled ground-ball hit rate, base → shift |
| --- | ---: | ---: | ---: |
| 11 | 27.4% (4,283/15,603) → 31.9% (5,183/16,228) | 45.7% (32/70) → 37.8% (28/74) | 32.3% (2,864/8,875) → 25.0% (2,264/9,060) |
| 22 | 26.8% (4,331/16,157) → 31.3% (5,290/16,890) | 65.8% (52/79) → 57.7% (45/78) | 31.7% (2,879/9,087) → 24.2% (2,210/9,144) |
| 33 | 27.6% (4,467/16,175) → 31.6% (5,325/16,872) | 52.9% (27/51) → 44.2% (23/52) | 32.0% (2,983/9,330) → 23.4% (2,241/9,572) |

Situational infield-in yielded 29.5% (59/200) → 28.9% (59/204) BABIP on only 200–204 eligible ground balls per configuration. The whole-game infield-in comparison isolates the ground-ball hit tradeoff with roughly 50,000 balls per configuration.

Forcing pull shifts for all batters yielded 27.3% (13,081/47,935) → 32.1% (15,750/48,992) BABIP on all grounders. The pull-side gain came with a larger cost on other ground balls in this stress test.

## Verification

- Static checks passed. The full new-game state and all 1,511,372 main RNG calls matched the stored start-world baseline.
- `ONLY="12-11 전술판"` passed 4 cases. `ONLY="게임 플랜"` passed the actual-game integration case. The existing `ONLY="12-06g 경기 운영 계획"` default-plan case also passed.
- `tools/check-gameplan-1208.cjs` passed in Chromium at 1366×768 and 390×844, including movement, menu, agreement, desktop page height and mobile horizontal fit. The menu is positioned within the game-plan frame to keep it clear of the mobile header.
- Both local artifacts were built. The standard esbuild resolver hit a sandboxed ancestor directory, so the local build used the project manifest with workspace file reads and the unchanged 3D bundle from the last committed standalone HTML. The baseline engine uses the `origin/main` versions of the engine sources and the same core bundle.
- A direct `origin/main` comparison passed for 40 opening matchups per seed (11, 22 and 33). The comparison covered the game records, box scores, full fixture save hash, main RNG call count and next draw.
- With the exact `check-same-output.cjs` runner split by seed and engine, all five career checkpoints matched `origin/main` on seeds 11, 22 and 33, including 40 days after opening. The state hashes, serialization lengths, calendar days, main RNG counts and next draw matched.
- All 22 distinct `11-09b` cases passed across the original, sharded and individually filtered runs, including the full-season foreign-departure case.
