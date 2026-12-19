# Regular-season tiebreaks

- Branch `tiebreak-1212-ready`, based on main `ca82ed02e`. To configure independent eligibility pools, pass `{name,teams,places}` entries in `G.cal.postseasonGroups`. Main currently uses a single domestic ladder.
- [Rules, regression results and captures](tiebreak-1212.md). Reproduce the captures with `node tools/capture-tiebreak-1212.cjs` after building the page.

# Expansion nicknames handoff

- Branch: exp-nick-1212-ready, based on main 1ee9b38ac. The nickname draw and its main RNG boundary stay in 89_league_expansion.js.
- Regenerate nickname and fallback imagery with tools/gen-badges-v23.py. The eight illustrated kits accept every new and legacy nickname; first two kits retain their approved marks.
- [Designs, captures and check results](exp-nick-1212.md).

## 2026-12-12 — Player portrait age and build

- Ready branch: `face-age-wt-1212-ready`, based on main `e6082bbe6`. Source integration: `34ca9fd65`.
- Derive four age and four build appearances at crop time from the original cells. Age/build participate in the crop cache, with the same assignee, uniform and image loading schedule. No engine changes or save migration.
- [Thresholds, byte counts, verification and screenshots](face-age-wt-1212.md). Use `tools/gen-face-life-landmarks.py` to rebuild the coordinate table and `tools/capture-face-life-1212.cjs` to reproduce captures.

# Balance harness handoff

- Worktree branch: `codex-balance`, based on local `main` at `7fca2e7`.
- Run the default three worlds for twenty seasons with `node tools/balance-harness.cjs`. Pass a comma-separated `--seeds` list and `--seasons` to change the run. An optional `--label` keeps test files separate.
- The harness starts an existing-club career and resigns before the first game. It uses the engine's spectator path and fixed random seeds. It disables pitch-by-pitch replay storage for the measurement.
- Finance is sampled after season settlement and before winter roster turnover. Cap ratios use the engine's cap charges and the nominal league cap. The top-40 sums use players' contracted annual salaries, including imports. Cash of exactly KRW 10 billion is flagged. Exactly 70% of cap is within the requested cutoff.
- Retirement counts use the retirement record hook. Stars are the top 40 by recorded career first-team WAR among rostered players at year-end and players who retired that year. An empty star cohort is reported as unavailable.
- Winter FA markets can stay open into January. End-of-year metrics are captured separately, and a season row is only published after its corresponding FA market has closed. The tool also rejects stalled dates, overdue settlement, and invalid financial values.

## Verification

- `node tools/balance-harness.cjs --seeds 1 --seasons 2 --label smoke` completed for 2026–2027. The two raw rows matched the corresponding rows of the twenty-season run exactly.
- Multi-seed aggregation was checked with two input worlds, including the 70% and KRW 10 billion boundaries and empty star cohorts.
- The complete sample belongs in `artifacts/balance/2026-12-01.json` and `artifacts/balance/2026-12-01.md`. The harness updates those two files at each completed season. Result files stay local as directed by the repository status notes.

## Sample result

- Seed 1 completed all 20 seasons (2026–2045). JSON and Markdown were validated against the raw rows, retirement distributions, and anomaly cutoffs.
- The cap ratio averaged 44.8% in 2026 and 65.0% in 2045.
- Payroll below 70% of the cap was observed in 93 of 200 club-seasons. Cash of KRW 10 billion or more was observed in 4 club-seasons.
- Peak cash was KRW 10.99 billion at 고양 스톰 in 2044.
- The sample logged 2390 retirements, including 59 top-40 career-WAR retirees, and 916 contracts among 1037 FA market entrants.
- This is a single-seed sample. No gameplay source, deployment configuration, or release was changed.
# Handoff

## 2026-12-01 — Engine substitutions and bunt rulings

- Branch: codex/engine-rules, based on engine-1201 at e36db4a. Engine commit: b5f8b62.
- Fixed manual pitcher eligibility, false emergency substitution reports, empty-base bunt outs, bunt-hit advancement in reconstructed innings, squeeze earned-run reconstruction, and home-plate squeeze fielding and scoring.
- Verification: all six new cases failed against the original engine and passed with ONLY="엔진 결함 12-01". ONLY="감독 모드 11-25" passed 6 cases, ONLY="승계" passed 16, and the pitch and commentary tests passed 17.
- Static check passed. Full new-game state and main RNG matched the e36db4a engine (1,511,372 draws and the same next value). Rebuilt index.html and dist/engine.js.
- Browser playthrough and a full-season simulation were outside this verification. No merge or deployment.

## 2026-12-01 — Season and postseason recovery

- Branch: codex/engine-rules. Engine commit: e2a5f16.
- Preserved retry queues across snapshot failures, assigned stable IDs to legacy retries, retried regular-season close atomically, and shared wild-card advancement rules with save recovery.
- Verification: ONLY="시즌 진행 결함 12-01" passed four new cases. #528, #546, #548, #566, PS원자정상, and PS원자재시도 passed 11 cases total. ONLY="11-09b" passed 13. Static review and full new-game state/RNG baseline passed.
- Ran the real-career spectator path using seed 1201 and advance("day"). The final engine recorded 720 regular-season games (144 per club), 18 postseason games, the same winner and series results as the original engine, season settlement, and FA close on 2027-01-25.
- The full-season run disabled pitch-by-pitch replay storage. Browser playthrough and other seeds were outside this verification. Rebuilt the tracked HTML. No merge or deployment.

## 2026-12-01 ? Three-seed rain and save/resume verification

- Branch: codex/engine-rules. Engine commit: 199addd.
- Resuming after the first game of a regular-season makeup doubleheader could drop the second game's rest adjustment and admit a third game that day. Resume now includes already committed games when allocating slots.
- Added two rule tests under ONLY="Rain resume 12-01" for the interrupted makeup doubleheader and a postseason rainout carried through reload to exactly one completed game. The doubleheader test failed on the previous engine and passed after the fix.
- Real-career spectator runs used seeds 1201, 1202, and 1203, with engine day advancement and no pitch-by-pitch replay storage. Resumed from persisted JSON immediately after the first regular rainout on the rebuilt engine. Saved and reloaded again during the postseason, after postseason rain where applicable, and during open free agency. Reloads preserved standings, schedules, rain, the FA pool and results where present, and the seeded RNG.
- In Chrome, saved a seed 1202 postseason rainout to an actual local slot, reloaded the page, verified the recovered league state, and advanced one day. No browser errors or deployment.

| Seed | Regular games | Regular rainouts | Postseason games | Postseason rainouts | FA close |
|---|---:|---:|---:|---:|---|
| 1201 | 720 | 38 | 18 | 2 | 2027-01-25 |
| 1202 | 720 | 36 | 14 | 1 | 2027-01-25 |
| 1203 | 720 | 35 | 15 | 0 | 2027-01-25 |

All clubs played 144 regular-season games. The three run summaries matched the previous engine, including postseason series results and reload checkpoints.

Checks passed: static, full new-game state and main RNG (1,511,372 draws), Rain resume 12-01 (2), season progression 12-01 (4), rain scheduling (8), #546 (1), postseason scheduling (7), and postseason atomic retry (2). Rebuilt index.html and dist/engine.js. The full rule suite was outside this run.

## 2026-12-01 ? Match replay and simulation consistency

- Branch: codex/engine-rules. Change commit: f2f6aa1.
- Give synthesized audio and visual effects private random streams, include pickoff and other runner-advance throwing or fielding errors in the replay totals, and resolve 3D scoreboard names from the game record. The end card now uses the same team error total as the box score, including pitcher errors.
- All three browser regression checks reproduced on the previous build and passed on the new build. Chrome also passed check-match.cjs at six viewport sizes with WebGL disabled. The scoreboard data was tested directly.
- The standard full build did not finish during verification. Rebuilt index.html with the four changed UI modules, verified the existing engine bundle matched dist/engine.js, and reused the unchanged embedded 3D bundle. Parsed the updated UI bundle. Static and full new-game state/main RNG baseline checks passed. No deployment.
- Rule checks passed: ONLY="감독 모드 11-25" (6), ONLY="투수 정보" (6), and ONLY="공별 기록" (6).

## 2026-12-01 — WebGL replay controls

- Branch: codex/engine-rules. Change commit: eea2054.
- On the previous build, pausing while a scored play was being announced reverted the visible score from 1-0 to 0-0. Playback now advances its cursor past a committed play when pausing or changing playback mode, and canceled animation callbacks are bound to their original scene. A new next-inning control seeks to the first recorded event of the following inning and pauses there.
- Rebuilt the HTML with the changed UI modules. The engine and embedded 3D bundle were unchanged. Static and new-game state/main RNG baseline checks passed.
- The new browser test uses a native simulation fixture with 70 recorded events and Chrome WebGL on an Intel Direct3D 11 renderer. It covers pausing during pitches and after scoring, resuming, and skipping under active playback with a pending callback.
- Full WebGL playback reached the final card through the normal replay loop. The recorded 2-0 score, 6-2 hits and 0-1 errors matched the 3D board after all 70 events. The renderer recorded 5,006 frames and 48 field camera shots. The full-game test accelerated animation time. The active-skip controls test, check-match.cjs at six viewport sizes, and the two targeted rule cases for pitch-record RNG and walk-off runner movements also passed. No deployment.

## 2026-12-01 — Batting motions and follow-through grip

- Branch: codex/engine-rules. Change commit: 63cc5eb.
- Retargeted the four owner-supplied FBXs to the existing player rig. Added two swing variations, one alternate stance, and one walk-in clip. The plate-appearance key chooses the swing without touching the simulation RNG. The walk-in is used for selected first appearances in full replay.
- A right-handed hitter carries the bat in the left glove throughout the swing, with the right hand supporting the bat until contact. Switch hitters use the mirrored rig. Running or a home-run bat flip waits for the swing follow-through.
- Full HTML and 3D build completed. Static, full new-game state and main RNG, and the pitch-record RNG rule check passed. The new Chrome WebGL batting test verifies all three swing choices, 30 right- and left-handed poses, the alternate stance, and the walk-in. The previous build failed the left-hand grip assertion.
- Normal Chrome WebGL playback reached the end after all 70 recorded events with a 2-0 score, 6-2 hits, and 0-1 errors matching the box score. It rendered 5,184 frames. No deployment.

## 2026-12-01 — Broadcast crowd and fielding continuity

- Branch: codex/engine-rules. Change commit: a9c122e.
- Separate the crowd reaction from audio gain. Deep balls trigger a low-key anticipatory response. A confirmed homer or deep catch resolves it for the batting or fielding side, and ordinary hits and scored runs get different intensities. Attendance, colors and movement now use the same location for overlapping crowd meshes.
- Tie delayed outfield pursuit and pickup audio to the current scene. Scene changes clear crowd and dugout reactions.
- References for the timing and contrast between air time and the outcome. [Freeman walk-off field view](https://www.mlb.com/video/field-view-electric-crowd-reaction-of-freeman-s-slam) and [Mullins warning-track catch](https://www.mlb.com/news/cedric-mullins-robs-homer-hits-game-winning-homer-vs-mariners).
- Full HTML/3D build, static checks, the new-game/main RNG baseline, and the walk-off runner movement rule check passed. The original build completed the 70-event full-game playback with the recorded 2-0 score.
- Chrome WebGL targeted checks used recorded away home-run and deep fly-out plays. Away crowd and dugout reacted while muted, the defending side reacted after the catch, and inning skip cleared the previous reactions. The six-viewport dashboard check also passed.
- The updated build also finished all 70 events in Chrome WebGL. Its 2-0 score, 6-2 hits, and 0-1 errors matched the recorded box score. No deployment.

## 2026-12-01 — Between-pitch replay records

- Branch: codex/engine-rules. Change commit: 691130f.
- The old WebGL replay assigned a home-plate tag to the third baseman, left multiple runners stationary on a wild-pitch advance, left a picked-off runner on base, and showed the reliever before a change at the first recorded event. All four reproduced in the new regression fixture on the previous build.
- Replay now animates the catcher tag at home, moves every recorded runner, removes picked-off runners, and uses the recorded starter until the incoming reliever enters. The plays commit to the score and base displays at the same time.
- The first fix exposed a second scene synchronization bug. A runner model could retain a queued exit from the previous play after a seek and overwrite the recorded movement. Scene reset now clears exit timings and the old visibility state.
- Full HTML build, static checks, and full new-game/main RNG baseline passed.
- Chrome WebGL regression passed all five cases using controlled replay rows on a native game fixture. The basic dashboard passed six viewport checks. The rule check for caught stealing and pitcher outs passed.
- The final build completed all 70 recorded events in Chrome WebGL. Both score displays matched the box score at 2-0, with 6-2 hits and 0-1 errors. No deployment.

## 2026-12-01 — Completed-play dashboard consistency

- Branch: codex/engine-rules. Change commit: 67ac9ce.
- Reproduced four issues in Chrome WebGL on the previous build. The inning-by-inning totals lagged after a run, switching the roster brought back the last pitch and overwrote the result, the 3D board capped the third out at two, and the runner name appeared in the pitcher slot on a steal.
- Update the dashboard from the committed play immediately. A result snapshot preserves the current offensive half and excludes substitutions from the next play. The roster toggle redraws only the roster. Use the active pitcher for the corner scorebug and show the actual third out on the physical board.
- Full HTML and 3D build, static check, and pitch-record RNG rule check passed.
- The four Chrome WebGL transition assertions now pass. The five prior baserunning and pitching-change assertions, six-viewport dashboard checks, and the full new-game state and main RNG baseline also passed.
- The final build also played all 70 events in Chrome WebGL. The 2-0 score, 6-2 hits and 0-1 errors matched the game record. No deployment.

## 2026-12-01 — Extra innings and final replay records

- Branch: codex/engine-rules. Change commit: 091faeb.
- Reproduced four issues before the fix. Text playback skipped only half an inning. The physical board hid inning columns after the twelfth. Partial replay data left the final innings, hits and errors inconsistent with the saved summary. The final indicator still showed the running-broadcast label.
- Share the next-inning rule, render up to 15 actual columns with a rolling window in longer games, and use the authoritative saved score, inning totals, hits and errors only after the replay ends. The score-flow endpoint and the hits-by-inning chart now match the final record.
- Full HTML and 3D build, new-game state and main RNG baseline, and walk-off runner movement rule check passed.
- Targeted Chrome tests passed for 15th and 18th inning columns, the archived partial replay fallback and graphs, and text navigation. Previous transition and six-viewport dashboard checks also passed.
- The final build completed all 70 replay events in Chrome WebGL. Final score 2-0, hits 6-2, and errors 0-1 matched the box score. No deployment.

## 2026-12-01 — Situational player reactions

- Branch: codex/engine-rules. Change commit: 788240e.
- Add an original pitcher fist pump after a scoreless, inning-ending strikeout with a runner in scoring position and the score within two runs. After a triple or a qualifying double, the batter-runner settles on the recorded base and raises a hand toward the batting team's dugout. Doubles use scoring, late close-game context or a deterministic replay hash to limit repetition.
- Reactions start after results commit, during the existing caption time. The moving camera gives a brief close-up. Fixed-camera mode keeps its view. Skips clear the animation, and game-ending celebrations take priority.
- References for the moment and direction: [Castillo's inning-ending strikeout](https://www.mlb.com/news/luis-castillo-throws-seven-scoreless-innings-against-pirates) and [Boston's dugout-facing reaction after a double](https://www.mlb.com/redsox/news/red-sox-hit-celebration-roman-anthony-tiktok).
- Full HTML/3D build, static check, new-game state and main RNG baseline, and the rule filter `투구 기록 생성은 경기 난수` passed. Chrome WebGL `--reactions` passed with controlled replay rows using a seeded game roster. It verifies the committed result, planted feet and hand lift, safe base, dugout-facing pose, fixed-camera setting and seek cleanup. Broadcast viewport checks passed at 1366×768 and 390×844.
- The full Chrome WebGL replay passed pause/resume, inning skip and all 70 recorded events. The final score was 2-0, with 6-2 hits and 0-1 errors, matching the box score. No deployment.
- The broad viewport scan reported clipped select controls in `staff:scouts` at 390×844. Both controls also clipped in the parent build under the same focused viewport check.

## 2026-12-01 — Defense, baserunning and broadcast variety

- Branch: codex/engine-rules. Change commit: da71744.
- Add seven situation-driven reaction clips: outfielder shows the secured glove, catcher shows the ball after a home tag, receiving fielder acknowledges an inning-ending double play, runner brushes off dirt after a steal, pitcher looks toward a late home run, and batters react differently after a called or swinging strikeout. Keep late strikeout batters visible through the result caption. The shared close-up entry point respects the fixed camera.
- Turn suitable recorded double plays after a sliding infield pickup. A fielder who ranged away from first can carry momentum and turn through a reverse-direction throw. Charging outfielders can slide into a low catch. On eligible shallow air singles, two outfielders and a middle infielder converge, the ball drops between them, and backup fielders stop at staggered points.
- Animate pursuit, pickup and recovery throw after a fielding error. A throw on a recorded runner out starts from the actual recovering fielder. Add hook and head-first slides to running plays, using the arrival window at the selected playback speed. Highlights can include late double plays and close or home steal attempts.
- Reviewed all three owner-supplied Honeycam clips for the view of the full infield and continuity of pickup, relay and baserunning. Other references: [OOTP replay documentation](https://wiki.ootpdevelopments.com/index.php?title=OOTP_Baseball%3AScreens_and_Menus%2FLeague_Menu%2FScores), [MLB The Show 26 presentation](https://blog.playstation.com/2026/02/03/mlb-the-show-26-gameplay-revealed/), [Swanson's reverse throw](https://www.mlb.com/cubs/video/shota-imanaga-in-play-out-s-to-geraldo-perdomo-dpup6n) and [three-fielder convergence on a shallow hit](https://www.mlb.com/cut4/chris-carter-drops-double-in-between-three-white-sox-fielders/c-129720972).
- Full HTML and 3D build, static check and new-game state/main RNG baseline passed. Rule filters `투구 기록 생성은 경기 난수`, `도루 실패로 잡은 아웃` and `끝내기 주자 이동이 중계 기록과 같으며` passed.
- Chrome WebGL `--situational-reactions` and `--fielding-motions` passed. They use controlled play rows with a seeded real roster and exercise all seven new reaction clips, six fielding or running situations, results, highlights, fixed camera and seek cleanup. The 1366×768 and 390×844 broadcast viewport checks passed.
- Full Chrome WebGL replay passed pause/resume, inning skip and all 70 plays. The 2-0 final score, 6-2 hits and 0-1 errors matched the record. The `--baserunning` check also passed home tag, multi-runner advances, pickoff, seek and opening pitching change. No deployment.

## 2026-12-01 — More fielding and runner variants

- Branch: codex/engine-rules. Change commit: b855bb7.
- Select a leaping catch on a recorded fly out near the fence and a diving stop on suitable lateral infield ground-outs. Add the low catch and one-bounce ball path for a first-base scoop, plus pitcher coverage when the first baseman ranges away from the bag. The animations use the existing player rig.
- Wait for the actual catch before releasing the scoring runner on a recorded sacrifice fly. Allow second baseman or shortstop coverage on second-base steals and vary the runner between feet-first, headfirst and hook slides.
- Baseball references: [leaping catch and diving stop](https://www.mlb.com/news/michael-bourn-makes-leaping-catch-at-wall/c-148802584) and [first-base scoops](https://www.mlb.com/glossary/positions/first-baseman).
- HTML and 3D build, static check, new-game state/main RNG check, the rule filters `끝내기 주자 이동이 중계 기록과 같으며` and `도루 실패로 잡은 아웃`, and 1366×768 / 390×844 broadcast viewport checks passed. Chrome WebGL `--fielding-motions` verified all six new situations using controlled play records. It also verified the existing sliding double play, reverse throw, outfield slide, bloop, error recovery, third-base slide and seek cleanup.
- Full Chrome WebGL replay passed pause/resume, inning skip and all 70 events. The final 2-0 score, 6-2 hits and 0-1 errors matched the game record. No deployment.

## 2026-12-01 — Unified broadcast HUD and batter readiness

- Branch: codex/engine-rules. Change commit: 4aba7c4.
- The previous HTML never showed the existing runner name list at the reviewed PC and mobile widths. It also duplicated team scores, outs, and pitcher information. The header now displays a single score and B/S/O, three visible base slots with runner names, and one compact matchup row. The latest pitch and replay controls sit below the field. Pitch location and history open from the pitch-detail control. The lineups and player detail cards default to closed and respect explicit preferences.
- The supplied batting frames matched a backward gaze in the alternate stance and early portions of the imported swings. The alternate stance also leaned roughly 35 degrees. Limit excessive torso lean in readiness, line up the gaze with the mound, and ease back into the swing tracking after the load.
- HTML and 3D build, static check, full new-game state/main RNG check and rule filter `투구 기록 생성은 경기 난수` passed. Chrome tested the HUD at 1366×768, 390×844 and 844×390 with both 2D fallback and WebGL. Tests assert zero to three named runners, scoreboard and third-out agreement, viewport fit, and the optional pitch view. The pitch history/old-save checks and WebGL `--transitions` also passed.
- WebGL `--batting` passed 30 readiness samples across both handednesses, two stances, and three swings. It also checked the lead-hand grip at 30 swing frames, trail-hand release, and the walk-in clip.
- Full Chrome WebGL replay passed all 70 events, pause/resume, and inning skip. The 2-0 score, 6-2 hits and 0-1 errors matched the saved record. Two local screenshots under `artifacts/hud-review/` show the final desktop and portrait layout. No deployment.

## 2026-12-01 — Desktop field HUD and scoring graphics

- Branch: codex/engine-rules. Change commit: 7d3867f.
- Desktop defaults to compact away and home lineups. One score/count/runner/matchup HUD sits inside the field at top left. It includes the batter's game line and the pitcher's innings, strikeouts and pitch count. On mobile and when switching to records, move the same DOM nodes back to the header.
- Update the scoring team's number and display a short home run or scoring notice from the committed score difference. Seeking clears the notice and reads the score from the requested play.
- HTML/3D build, static check, new-game state/main RNG and rule filter `투구 기록 생성은 경기 난수` passed. Chrome WebGL `--crowd` confirmed a recorded away homer kept the pre-play score during ball flight, then updated the physical board and HUD with the matching run delta. `--transitions` verified ordinary scoring, the third out and seek cleanup. The 2D/WebGL HUD check passed 1366×768, 390×844 and 844×390 including lineup toggles, named runners and pitch details. No deployment.

## 2026-12-01 — Broadcast field corners and contact data

- Branch: codex/engine-rules. Change commit: 20e27cd.
- Based on the owner's supplied broadcast images, place the game type, batting slot, historical season average, pitcher line, scoreboard, numerical count and occupied-base diamond in a custom lower-left PC HUD. The three named base slots remain visible.
- Place the catcher-view strike zone in the lower right. On contact with a stored physics record, show recorded exit speed, launch angle, distance to the recorded point and a miniature landing/fielding plot. Seeking clears the contact card. Mobile keeps the pitch chart in its optional panel.
- HTML/3D build, static, new-game state/main RNG and `투구 기록 생성은 경기 난수` passed. Chrome `--crowd` verified a real recorded home run's in-flight metric values and score commit, plus seek cleanup. The pitch-record browser check and both renderers' HUD checks passed at 1366×768, 390×844 and 844×390. Local captures `broadcast-corners-pc.png` and `broadcast-contact-pc.png` show the two states. No deployment.

## 2026-12-01 — Light scoreboard and persistent pitch location

- Branch: codex/engine-rules. Change commit: 976ac50.
- Use a compact light scoreboard with team-color rows and a muted translucent pitch overlay. Keep the outlined, numbered last-pitch marker in the rightmost strike-zone panel when contact analytics appear beside it. The marker uses the stored coordinates. Extreme locations stay visible at the outer plot edges with the original coordinates available in the DOM.
- HTML and 3D build, static check, new-game state/main RNG and `투구 기록 생성은 경기 난수` passed. Chrome `--crowd` verified that the real home-run frame shows both the contact metrics and the visible final pitch at its recorded coordinates. The pitch/old-save check and HUD checks passed at 1366×768, 390×844 and 844×390. No deployment.

2026-12-01 | codex/engine-rules | 9fbdc8a. Broadcast HUD uses primary club colors, B/S/O lamps and base occupancy. Pitch tracking switches only after a recorded HR is scored. Passed static, start-world/RNG baseline, ONLY="투구 기록 생성은 경기 난수", check-pitches, check-cast-portrait-hud (2D/WebGL, three sizes) and check-match3d-playback --crowd. Local only.

2026-12-01 | codex/engine-rules | 70d38a7. PC reference HUD: 160x126 score, 148x188 speed/zone graphic. Layer opacity visually estimated from flattened JPEGs. Static, new-world RNG, pitch RNG rule, portrait HUD 2D/WebGL and check-pitches passed. Concurrent first check-pitches run failed the fixed-delay detail-return assertion; standalone rerun passed. Local only.

2026-12-01 | codex/engine-rules | fc796c7. PC count lamps 9px, inning 20px with 9px arrow, numbered pitch marks 18px with bold 12px text. Verified local Chrome screenshot, 2D/WebGL HUD at three sizes, static, world/RNG and pitch RNG rule. No deploy.

2026-12-01 | codex/engine-rules | 5f6b205. Click scoreboard to open current game data or pitch tracker to inspect all revealed pitches with location. Fixed fallback retry-button overlap, and synchronized the detail-return test with content readiness. Passed static, start-world, pitch RNG rule, check-pitches and HUD in 2D/WebGL at three sizes. Local only.

2026-12-01 | codex/engine-rules | eeac629. Reduced background opacity on desktop score, pitch/contact, score notification and commentary overlays. Verified WebGL screenshot, HUD 2D/WebGL at three sizes, static, world/RNG and pitch RNG rule. Local only.

2026-12-01 | codex/engine-rules | 5cf93e9. Grouped available broadcast view controls and removed the scoreboard zoom button. Verified WebGL screenshot and state, fallback/WebGL HUD at three sizes, static, world/RNG and pitch RNG rule. Local only.

2026-12-01 | codex/engine-rules | 8aece7e. Solid settings menu, lower opacity 3D caption backgrounds including home run animation. Verified Chrome screenshot, 2D/WebGL HUD at three sizes, static, world/RNG and pitch RNG rule. Local only.

2026-12-01 | codex/engine-rules | 475cf26. Opaque commentary row between field and pitch dock, including home run flash. Passed geometry regression on three sizes in 2D/WebGL, --crowd home run, static, start-world and pitch RNG rule. Local only.

2026-12-01 | codex/engine-rules | ddfdfd1. Cast-only subheader removal adds 32px of field at 1366x768. Opaque score bug and live AB/H for both lineups. Passed static, start-world, pitch RNG and HUD 2D/WebGL at three sizes; screenshot verified. Local only.

2026-12-01 | codex/engine-rules | 2a9053c. Both field lineups now show order, position, name and live batting line; full name available on hover. Passed static, start-world, pitch RNG and HUD 2D/WebGL at three sizes. Local only.

2026-12-01 | codex/engine-rules | 917d149. Applied bat-body clearance across stance/swing clips after pose corrections, with trail elbow clearance. Both sides sampled every 0.08s: 92 intersecting poses before, zero after. Passed --batting (including grip/release), portrait HUD 2D/WebGL, static, start-world and pitch RNG rule. Local only.

2026-12-02 | codex/engine-rules | 67338d9. Recorded short infield singles keep the pickup location and play the throw to first, with pitcher coverage for 1B. Regression failed on old build and passed on final WebGL --fielding-motions; static, world/RNG and pitch RNG passed. Portrait audit in one new game: 616 club players, 295 distinct assigned faces. No deploy.

2026-12-02 | codex/engine-rules | c41646b. High-school player details use adult portraits from six generated faces and 60 existing professional photos, styled with fictional school uniforms. Stable identity through actual draft selection and converted member IDs. Chrome checked all 58 schools and 66 source faces plus cropped before/after images. Static, start-world and amateur record draft filter passed. Local only.

2026-12-02 | codex/engine-rules | 13b1c6e. No lettering on school/pro portrait uniforms. 54 of 58 schools have at least one documented color, 36 have both; unverified fields use a neutral palette. References in HIGH-SCHOOL-UNIFORMS.md. Chrome verified the 58 school routes and Wonju preview, static, start-world parity and amateur draft filter passed. Local only.

2026-12-02 | codex/engine-rules | 30e5a9c. Replaced six generated school portrait sources with deeper cap fit and preserved luminance through cap and fabric recoloring. Existing 60 source poses remain in the rotation. Verified browser comparison against active domestic roster photo, static, start-world and amateur draft filter. Local only.

2026-12-02 | codex/engine-rules | 761ebc5. Adds 12 adult amateur photos to AM_FACES (78 school source identities total) and ports the school roster and profile photo slots from 0fabfcb. When merging engine-1201, keep the one AM_FACES fallback after face6Src so the school uniform path wins. Preserve school and college metadata on the roster portrait descriptor. Chrome verified 58 schools, 78 source IDs, a draft selection, and roster/profile rendering at desktop and mobile widths. Static, start-world and amateur draft rule filter passed. Local only.

2026-12-02 | codex/engine-rules | dc3af4b. Added 288 generated adult portrait assets (366 total). Saved roster-aware assignments prioritize unused school slots and least used league slots. Chrome counted 1,512 players at 58 schools, zero within-school repeats and 4–5 uses per source. Actual draft preserved the slot; a separate Chrome pixel check confirmed face pixels match across uniforms. Portrait unit checks, static, world/RNG and amateur draft filter passed. The combined browser flow hit a wait timeout after the allocation and draft assertions. Existing saves receive a balanced assignment on first use. Local only.

2026-12-02 | codex/engine-rules | ae117a6, 24d2cd1, 23d6920. Added 64 foreign and Asian-quota portraits (544 total); pre-existing v27 identities frozen on load. Excluded 27 similar school sources after face-crop review, with saved non-excluded IDs untouched. Chrome checked 58 schools / 1,512 players / 339 sources without in-school repeats and actual foreign signing with identical face pixels and changed fabric. Portrait tests (5), static, and start-world/RNG passed. The broad overseas-return filter was stopped after passing cases; it was not used as a completion gate for the portrait UI. Local only.

2026-12-02 | codex/engine-rules | local verification audit (commit containing this entry). No src changes or deployment. Fixed site v21/v23 metadata extraction on CRLF with two LF/CRLF regression tests, and repaired the playthrough harness to use the current delegation control and await asynchronous progression including confirmation.
- PASS: static (10,797 declarations), full newGame/main RNG baseline (1,511,372 calls), engine build, rule filters 12-01 (18), PS원자 (8), 11-09b (13), 승계 (16). Site packaging and two new parser tests pass.
- PASS: portrait browser suite 40 checks (signing, kits, identity, custom photos, actual save/reload), 2D/WebGL HUD at 1366x768 / 390x844 / 844x390, WebGL pause/resume/scoring/inning skip. Fielding planning: 12 games, 916 PA, 618 in-play. Full-storage IndexedDB fallback/reload/slot recovery/deletion pass.
- PASS: actual Continue playthrough, 24 interactions per case. Phone seed 7 reaches 2026-04-26 (26 games), PC seed 3 reaches 2026-04-30 (28 games); reports, roster/profile navigation and actual save/reload pass with no page errors. This is not a complete season or exhaustive rule run.
- Module suite on Node 26.13.1: 229 tests, 216 pass, 13 unresolved. An audit-only ESM path hook under artifacts was needed for Windows absolute imports; no assertions were altered. Remaining: missing bash (2), SQL CRLF comparisons (6; normalized SQL matches independently), workflow LF-only regex (1), Windows symlink privilege (1), missing cFieldStart in contact-timing fixture (1), old display-curve expectations in modules/cup-worker (2; owner-requested current curve confirmed). Do not report the module suite as green.
- Local evidence: artifacts/validation-report.json, validation-*.log, validation-play-verified/*; intentionally uncommitted.

2026-12-02 | codex/engine-rules | manual play review (commit containing this entry; reviewed build 4ac0cc5). Documentation only, no deployment.
- Played through the real UI: new Gwangju game, manager appointment, Cody Johnson negotiation/signing, owner target, opening-game WebGL highlight playback to final (Changwon 4:1 Gwangju; H 9:4; E 0:1), pause/inning/score seek, player detail return, and save/reload. Final result and 0-1 standings survived. Captured console error/warn: none. Not every pitch was watched.
- Reproduced open P2: foRec recommends USD 990k as minimum after agent quotes USD 980k; manual USD 980k signing succeeds. 67_delegate.js:62 adds 1.005 safety factor absent from foOffer. Difference KRW 14m in this case.
- Reproduced open P2: data-view highlight replay (1st-inning Ju Jaehyeon HR) seeks and plays while remaining in data view; requires separate field-tab click. 40e_actions_cast_league_trade.js:17 does not switch view.
- UX opinions: easy progression still requires discovering separate stop conditions; tall manager candidate cards impede comparison; patch popup precedes initial onboarding. These are not engine defects.
- Evidence: artifacts/play-review-2026-12-02.md and play-review-2026-12-02-result.jpg (uncommitted). Two bugs remain unfixed. No src changes; previous static/world/rule results apply to the unchanged build, not a new test run. Scope is one PC game, not complete-season/mobile/animation coverage.

2026-12-02 | codex/engine-rules | management play review (commit containing this entry; reviewed 448e4b5). Documentation only; no deployment.
- Actual UI: continued Gwangju 2026-03-28 save, medical program/hospital approval and budget check, recovery-first training, scout focus additions, roster injury restriction, trade search/detail/offer/rejection. No page console warnings/errors captured. Mobile training width 390px has no document overflow.
- New open P2: first weekly-plan panel is blank on PC/mobile; its only empty-state explanation is hidden by markHints (69b_week_plan.js:5, 23_trade_compare.js:128, 06_cast_misc.css:95).
- New open P2: scouting headline 393 candidates, only 60 rows, all 60 unavailable in the broad SP search; no paging. The intentional top-60 disclaimer is also hidden by markHints (33g_rec_focus.js:23). Unavailable entries themselves are valid when the open-only filter is off.
- New open P2: mixed-club trade search starts Lee Juntae, An Hyeonjun, Lee Jisu; detail navigation says 1/2 and next actually skips An to Lee Jisu. peopleGroup/peopleCapture/peopleInfo restrict captured lists to the selected player's club (07_relation_map.js:72-87).
- UX only: high medical risk with no specific factors; unitless trade valuation 2208.6 vs 5.7; unclear remaining-attempt label; training mail wording. Do not count these as engine defects.
- Evidence: artifacts/review-management-2026-12-02.md and review-management-training[-mobile].jpg. Three new defects remain unfixed; two prior gameplay issues remain. No src changes or new automated rule run. Scope is these UI flows, not full season/mobile coverage.

2026-12-02 | codex/engine-rules | operations play review (commit containing this entry; reviewed b388ceb). Documentation only; no deployment.
- Actual UI: Gwangju 2026-03-28, military application/reservation/cancellation, squad planning vs position diagnosis, academy purchase, indoor facility construction, budget changes. No captured console warn/error. Military next-opening count 59->58->59 passed; actual enlistment and facility completion dates were not advanced.
- New open P2: academy purchase and current-level card omit recurring fee amounts (levels 1/2/3: KRW 80m/180m/300m yearly). Level 1 purchase showed KRW 300m, but acquisition funds fell 9202m->8858m while cash fell 4000m->3700m. Recurring-cost projection explains the extra reduction; not a double-charge claim. UI 97_spring_camp_ui.js:79-89 omits ACAD.y; engine 97_spring_camp.js:231 defines it.
- New open P2: facility cash route does not disclose its actual cash/owner-budget split. Actual indoor project 4000m used cash 3700m plus 300m owner budget, leaving cash 0 and support room 4858m. Label 61_fac_routes.js:5 says cash; guard 41_guard_boot.js:46 lists balances but no split. spendPay in 94_second_draft.js:36 intentionally books the remainder to etc. This is misleading disclosure, not broken accounting or bypass of special capital-investment approval. Zero-cash weight-room purchase dialog also reproduced, then canceled.
- Improvement, not counted as confirmed engine defect: current CF Jo Dogyeong (60 overall, CF comparison 55) is excluded from plan candidates, which show Lee Seungho 38 and weak starter. planCol/candidates require main/sub position >=50 experience, whereas makeLineup allows same-outfield conversion. Show current players and conversion options separately. Funding-card season-spend label also excludes facility capital expenditures; narrow the label or add separate investment spending, do not double-book costs.
- Evidence: artifacts/review-operations-2026-12-02.md and review-operations-{academy,funding,plan}.jpg (uncommitted). Seven open UI issues across all three reviews; no fixes. No new automated tests on unchanged src. Test save now has academy level 1 and indoor construction, cash 0 / funds 4858m; military booking, academy level 2 and weight project were canceled.

2026-12-02 | codex/engine-rules | expanded review (commit containing this entry; reviewed 19af268). Documentation only; no deployment. Five additional P2 findings, twelve open across review batches; no fixes.
- UI reproduced: coach role menu refuses Kim Jihan -> farm pitching because Ji Seongjae dislikes the reverse move, but separate promotion confirms and swaps both. Salary 115m->130m. promoteTerms in 24_coaches.js:153 does not share preference guards from 89e_coach_role_pref.js:37-45.
- Isolated production-function reproduction: A moves pc->bc; A's direct next move is refused by rmY, but unmoved C can swap into A's role, moving A to ap again in 2026. coachMoveTerms checks c.rmY but not old.rmY. Equal-skill same-level fixture; real preference/terms/mutation functions, side-effect helpers stubbed. Not claimed as a UI reproduction.
- UI reproduced: Han Geonho extension requires >=2 years. Select 1 year then demand autofill: it still writes 1 year/2085m and calls that the agent demand. Submission refuses duration and consumes a round (3->2). 54_contract_neg.js:12 and 40a_actions_core.js:85 preserve selected years rather than making the minimum valid demand.
- UI and isolated function reproduced: Josh Williams AAA current line has g=0 with outs=1 (0.1 IP). ovsPart in 35a_ovs_league.js:171 independently rounds games/outs; valid g=62, outs=198, fraction=1/162 reproduces it.
- UI reproduced: Gwangju 0-1 is joint 6th in header/performance, 9th in standings and analysis prose. rankOf uses live tied ranks; 16_league.js:206 and 34b_staff_fm.js:77,92 instead use array index+1.
- Evidence: artifacts/review-expanded-2026-12-02.md, review-expanded-*.jpg, review-expanded-repro.cjs/json. `node artifacts/review-expanded-repro.cjs` reproduced two defects, not a passing regression suite. No captured console warnings/errors; no new static/world/full-rule run on unchanged src.
- Test save remains March 28: coach promotion applied, Josh watched, Han has one rejected offer, Chae waiver application pending March 29, bank loan 1000m taken (cash 1000m / funds 5492m). Auto approval rejected the attempted 333m early repayment as an unauthorized costly action; it was not executed or bypassed. Repayment/settlement and waiver resolution remain unverified.

2026-12-02 | codex/engine-rules | authorized loan prepayment follow-up (commit containing this entry; reviewed baed5db). Owner explicitly approved the previously blocked simulated repayment. No source changes or deployment.
- Actual local game UI: paid 333m on the 1000m bank loan on March 28. Cash and outstanding principal both 1000m->667m; projected interest 25m->17m; available funds 5492m->5167m; bank room 9400m->9733m. Next settlement principal remains 333m.
- Reloaded page, continued saved game and reopened finance/loans: all resulting values persisted, with no captured console warnings/errors. Earlier repayment blocker is resolved.
- loanRepay (19b_fin_report.js:84-86) reduces bal/cash; loanDue (:88) keeps the original annual principal until the remaining balance is smaller. This payment does not exempt the next instalment. No new confirmed defect added; actual annual settlement and accrued interest after elapsed days remain unverified. No fresh automated suite on unchanged src.
- Evidence: artifacts/review-loan-prepayment-after.txt and review-loan-prepayment-reloaded.txt. Test save remains 2026-03-28 with cash/principal 667m, funds 5167m; earlier review changes remain.

2026-12-02 | codex/engine-rules | extended season play review (commit containing this entry; reviewed ef3299c). Documentation only, no fixes or deployment. Detailed reproduction/source references: REVIEW-LONG-PLAY-2026-12-02.md.
- Real UI advanced the existing Gwangju save March 28 -> November 5: waiver acquisition, recovery, rain postponements, September draft (8 selected / 3 skipped), facility completion, all 144 regular games (72-68-4, fifth), wildcard 2-0, semi-playoff elimination 1-3, league champion November 3 and annual settlement November 5. Real 3D broadcasts checked with pause/inning/end seeks; not every pitch watched.
- Four additional confirmed issues (16 open total): P2 important-notification row disappears on read before its article is shown; P2 expired extension still advertises two offers and enabled submission; P2 opponent preview truncates to 40 games before filtering, falsely saying no schedule; P3 college fourth-year decline labeled third-year decline. All have UI observations and isolated production-function reproductions. No fixes in this review.
- Annual settlement and actual reload passed: cash/principal 667m -> 334m, instalment 333m, interest 18m, operating deficit 4339m covered by owner; next interest forecast 15m. Earlier annual-settlement verification gap is resolved. Last captured browser warning/error list empty.
- Clarification: military reservation cancellation restored the previous Sangmu application, so the April result is expected. Postseason MVP and today's player use box-score versus WPA scoring; different winners are not counted as an engine defect.
- `node artifacts/review-long-repro.cjs` reproduced four existing bugs (not regression passes); evidence in review-long-*.txt/jpg/json, intentionally uncommitted. No fresh static/world/rule/build suites on unchanged source. FA deadline, January rookie joining, multiple seeds and new mobile coverage remain unverified. Test save is November 5 after settlement/reload.

2026-12-02 | codex/engine-rules | winter play review (commit containing this entry; reviewed e83d59d). Documentation only; no fixes or deployment. Details: REVIEW-WINTER-PLAY-2026-12-02.md.
- Owner approved local test-save changes after automatic approval blocked the simulated Lee Dohyeong acquisition confirmation. Block resolved. Continued actual UI November 5, 2026 -> February 9, 2027: Oh Siu quick bid/counter/final offer/signing (4 years, 685m/year), Han Geonho departure, Lee Dohyeong compensation pick, protected 25, Kim Jihyeok sent as compensation; Seo Wonhui development signing; salary batch and existing delegation through January closure.
- Eight drafted rookies joined January 1. Four age-limit enlistments completed: Yun Juhwan, Lee Ijun, Park Junu, Son Donggyu; military total five. Formal roster/opening projection both 62/68, development 1/15. FA closed with 18 recorded contracts out of 19 announced; last two incumbent contracts January 25. Final unsigned player's disposition not independently reconciled.
- Five new issues (21 open total): P2 compensation default sort leaks hidden true overall; P2 holdout demand acceptance skips salary-cap approval; P2 FA terms editor replaces existing simple bid with demand; P2 next agent report can be scheduled after decision deadline; P3 clipped mail subject splits the first body word. Source references and suggested regression cases in the review. Cap bypass is isolated production-function reproduction, not a live-save exploit.
- `node artifacts/review-winter-repro.cjs` reproduced all five current defects (not passing regression tests). Evidence review-winter-*.txt/cjs/json intentionally uncommitted. Real reload preserved February 9, payroll 8463m / cap payroll 7704m, Oh's contract and salary closure; final captured warn/error list empty.
- Fresh checks: `node tools/check-static.js` -> problem-free, 10797 declarations; `node tools/check-foreign-market-baseline-1124.cjs` -> PASS full newGame state and main RNG match main16c369cd (1511372 calls). Node localStorage experimental warning only. No src/build/rule changes; no full logic suite, new mobile coverage or three-seed run. Live holdout/arbitration paths remain unverified.

2026-12-02 | codex/engine-rules | spring/opening review (commit containing this entry; reviewed e9606fc). Documentation only; no fixes or deployment. Details: REVIEW-SPRING-PLAY-2026-12-02.md.
- Authorized local UI advanced February 9 -> March 28, 2027: camp closure (first team 1-3, futures 0-3-1), foreign negotiation rejection, exhibition period and opening two games (1:17 loss, 8:4 win). Reload preserved date and results, 2 played / 142 remaining. Captured final browser warnings/errors empty. Individual exhibition box scores not reconciled.
- Four new findings (25 open total): P2 foreign preview says signable below minimum package and consumes a rejected attempt (live UI); P2 AI replacement releases incumbent before package rejection; P2 automatic independent-club camp booking ignores unpaid commitments; P3 extension-demand mail labels last-season fallback as this-year record (live UI). AI replacement and independent-club cases reproduced with extracted production functions and documented stubs, not live saves.
- `node artifacts/review-spring-repro.cjs` reproduced three defects (not fixed regression passes); foreign preview verified by actual submission. Evidence review-spring-* remains uncommitted. Fresh static PASS (10797); world/RNG baseline PASS main16c369cd (1511372 calls). Node localStorage experimental warning only. No source/build/rule changes, full suite, new mobile check or multiple seeds.

2026-12-02 | codex/engine-rules | roster/recovery review (commit containing this entry; reviewed 7ca9c1b). Documentation only, no fixes/deployment. Details: REVIEW-SEASON-ROSTER-2026-12-02.md.
- Actual authorized local UI March 28 -> May 1, 2027: 30 games, 13-17, seventh. Inspected injuries/recovery and entry management; Yun Sinu returned in April, 19 first-team innings by May 1. Registered development player Seo Wonhui formally on May 1; current/next-opening roster 62 -> 63, development 1 -> 0, first-team stayed 29. Reload preserved date/counts; final captured warnings/errors empty.
- Three new P2 defects (28 open total), reproduced in full production-engine fixtures without helper stubs: completed exposure hides injury losses still held by annual growth cap; AI development promotion admits a 69th next-opening player while manual promotion rejects; third-squad share credits pre-call-up appearances against the latest demotion window. These exact edge cases were not observed in the live UI save.
- Fixed-seed `node artifacts/review-season-repro.cjs` reproduced all three existing bugs, not fixed regression passes. Script/JSON/UI evidence review-season-* uncommitted. Fresh static PASS 10797; world/RNG PASS main16c369cd, 1511372 calls; `ONLY="[3군 11-25]" node tools/check-logic.js` 4/4 PASS (existing cases miss re-demotion history). Node localStorage warning only. No source/build changes, full suite, mobile or multi-seed season run.

2026-12-02 | codex/engine-rules | training/fielding/contract review (commit containing this entry; reviewed 9347221). Documentation only; no source fixes or deployment. Details: REVIEW-TRAINING-FIELDING-2026-12-02.md.
- Six new P2 findings, 34 open total: season fielding drops PB/PK; focused training grows during boycott; stale club training commands silently reject an identical new request; hit-and-run LD double play records an extra putout; SNT funds gate requires nonexistent compensation; mid-inning defensive replacements inherit predecessor innings.
- Complete production engine, fixed seed 20261202. Twelve ordinary games produced PB/PK; one manager substitution game confirmed 0 vs 1 out for the outgoing LF and 27 vs 26 for the replacement; fourth hit-and-run game showed 25 PO vs 24 outs. Other cases use controlled state with real production functions, no helper stubs. UI save untouched (May 1, 2027).
- Final node artifacts/review-training-fielding-repro.cjs reproduced all six existing defects, not corrected-behavior passes. Source checks PASS: static 10797; baseline main16c369cd / 1511372 calls; ONLY="[카페 11-23 사인 앤 트레이드]" 1/1 and ONLY="[수비 기록 11-22] 경기마다" 1/1. Node localStorage experimental warning only. Early fixture entry initialization failures resolved with founding draft/setEntry, not counted as bugs.
- No src/build changes, browser/mobile checks, full suite or multi-seed season run. Raw evidence uncommitted. Earlier review-expanded raw filenames were accidentally reused; original written report/screenshots survived, and its two isolated cases were reconstructed and rerun at the legacy paths with explicit reconstruction labels. New evidence uses distinct review-training-fielding paths.

2026-12-02 | codex/engine-rules | draft/military/postseason/scouting review (commit containing this entry; reviewed 347894c). Documentation only; no source fixes or deployment. Details: REVIEW-DRAFT-MILITARY-2026-12-02.md.
- Six new P2 findings, 40 open total: second-draft current registration fails to lift trade lock; transferred enlistment cancellation revives old club holdout; pitcher deduction grace period uses dates instead of games; two-way postseason batting/pitching stats merge; scoring LD double-off loses RBI; direct GM observation double-counts scouting confidence.
- Full production engine, seed 20261202; five controlled-state/box fixtures without helper stubs and 32 complete simGame games to reproduce the scoring LD play (one run, SF 1, RBI 0). Search games share a fixed date and are not a continuous season. Reproduction script asserts existing defects, not fixed behavior. Raw script/JSON: artifacts/review-draft-military-repro.cjs/.json, uncommitted. UI save unchanged May 1, 2027.
- Fresh checks PASS: static (10797 declarations); world/main RNG baseline main16c369cd (1511372 calls); ONLY="카페 11-21 2차 드래프트 트레이드" 1/1; ONLY="리뷰 11-02e" 4/4; ONLY="검수 11-08 스카우팅" 2/2. Node localStorage experimental warning only. No src/build/rule edits, browser/mobile check, real rainout sequence, full suite or multi-seed season run. Review report links scoring-rule evidence and states the limits of the historical salary-rule reference.

2026-12-02 | codex/engine-rules | contract/record review (commit containing this entry; reviewed 916bd82). Documentation only; no fixes or deployment. Details: REVIEW-CONTRACT-RECORDS-2026-12-02.md.
- Seven new P2 findings, 47 open total: unsigned-FA home discount becomes a surcharge (470 outside / 860 home); AI compensation-funds bypass (cash 0 -> -2000); one-game AVG qualifies for an irreversible 500 option payment; two-way batting career lost on archive; FA closure raises last ask 470 -> 850; closed-market repair erases 1800 compensation rights; active two-way batting omitted from team/league totals. Amounts are million KRW.
- Full production engine, seed 20261203, two complete games: opening hitter 4 PA / 3 AB / 2 H; configured two-way DH 5 PA / 4 AB / 1 H / 1 BB / 1 RBI. Team actual 42 PA versus aggregate increase 37 PA. Other cases use controlled contract/market/legacy state and real functions without helper stubs. AI signing is an entry-point parity test, not autonomous search; archive/deletion is direct, not natural retirement. Script/JSON artifacts/review-contract-records-repro remain uncommitted and assert existing defects, not corrected behavior.
- Fresh checks PASS: static 10797; world/main RNG baseline main16c369cd, 1511372 calls; ONLY="구단주 11-26 미계약 FA" 1/1; ONLY="계약 1단계] 옵션은 종류별" 1/1; ONLY="검수 11-17 #369" 2/2; ONLY="검수 11-23 은퇴 수비 기록" 1/1. Node localStorage experimental warning only. These existing tests do not cover the reproduced edge cases.
- UI save unchanged May 1, 2027. No source/build/rule edits, new browser/mobile checks, full suite or multi-seed season run. Postseason year-turn and futures fielding-compaction candidates excluded after inspecting their normal paths.

2026-12-02 | codex/engine-rules | role-transition review (commit containing this entry; reviewed 43219ad). Four new findings, 51 cumulative; no fixes/deployment. See REVIEW-ROLE-TRANSITIONS-2026-12-02.md. Departed choice mail stays actionable; role-change form aliases; learned CF experience 99 -> 0 after career round trip; two-way 60-HR hitter omitted from individual title board. Full-engine controlled fixtures, no helper stubs or new browser play. Static/world baseline PASS; ONLY="진로 교환은 능력" 1/1 PASS. Failed option-candidate setup excluded. Raw evidence artifacts/review-role-transition-repro.cjs/.json uncommitted.

2026-12-02 | codex/engine-rules | continuous lifecycle/persistence review (commit containing this entry; reviewed 18bf83e). Documentation only, no fixes/deployment. Details: REVIEW-CONTINUOUS-LIFECYCLE-2026-12-02.md.
- Two confirmed additions, 53 cumulative: military proof repair discards payroll service dates (45.7% -> 100% pay fraction); two-way DH consumes pitching rehabilitation and writes NaN into secondary batting ratings. Full simGame/applyGame reproduced the latter both with controlled ledger and production elbow-inflammation/recovery functions. Position conversion during boycott extends issue 30, not another count.
- Three isolated browser seed/device playthroughs (7 phone, 21 tablet, 3 PC), all 144-game regular seasons through January 2027 and date-preserving reload, all PASS. Combined 323 advances / 42 mail reads / 214 result batches / 110 confirmations. Original UI save untouched. Founding draft/administration use production helpers; normal progress uses real controls. FA closure, natural user postseason and 3D not certified.
- Fresh checks PASS: static 10797; world/RNG main16c369cd, 1511372 calls; ONLY="카페 11-27 병역 특례 복구" 1/1; ONLY="이도류 선발 투수는" 1/1; save-orphan 29/29; save-validate 6/6; postseason-main single-file UI 55/55. Raw reproduction scripts assert existing bugs, not fixed behavior; artifacts intentionally uncommitted. Installed Chrome used because documented Chromium was absent. Initial localhost sandbox denial and ASCII fixture transport failures are environment issues, excluded from bug count. Corrected historical filter spellings in earlier docs and reran previous role fixture successfully.

2026-12-02 | codex/engine-rules | ladder boundary review/design (commit containing this entry; reviewed 6bbeeff). No fixes/build/deployment.
- Three additions, 56 cumulative: two-way career DH loses batting role in exported ladder deck (career 5 PA, exported three games 0 PA); friendly three-game action consumes 2126 main RNG calls despite unchanged G; season recap promises tier retention while v1 resets tier 3 -> 2. Full-engine games and local Worker/SQLite + Chrome renderer reproduction; controlled state, no live service changes. See REVIEW-LADDER-BOUNDARIES-2026-12-02.md.
- Owner-facing proposal docs/design/ladder-manager-expansion-2026-12-02.md: preserve current rules; add pre-series preparation and decision/result recap using existing manager controls. Cosmetic-only rewards; future competition limits explicitly optional. No feature implementation.
- Actual manager UI PASS: registration -> direct games 1/3 -> eight tactic classes -> resume/replay -> series and league completion -> one local server result. PC/mobile fit PASS. Static 10797 and full world/main RNG baseline PASS; ONLY="래더 v3(사용자 11-17" 1/1 PASS (does not actually assert exhibition RNG consumption). Seven worker/client test files: 41 PASS / 3 FAIL / 0 skipped, 44 total. Failures are migration 0004/0005/0006 LF/CRLF strict text comparisons, independently equal after normalization. Tests unchanged. Windows import adapter and raw evidence kept uncommitted under artifacts/review-ladder-*. No 3D or live PVP verification.

2026-12-02 | codex/engine-rules | traditional school crest originals (commit containing this entry).
- Added 12 transparent PNG originals and school-traditional-12.json with reference URL, design prompts and integration status. User requested one Hanja only and close references to actual Korean school crests; all twelve use a single High-school character. Round/anchor, triangle/wings, shield/flame, standalone letter, flower, rays, pine, square seal, pinecones, ribbon, laurel and vertical seal silhouettes are deliberately distinct.
- Visual comparison PASS: node tools/preview-school-traditional-v24.cjs; artifacts/school-traditional-12-proof.png (uncommitted). Source reference sheet downloaded from the public image URL recorded in the manifest to artifacts/school-ref-tournament.jpg. Preview tool needs this local reference file and installed Chrome. All twelve compared against the reference; names remain outside the logos. Built-in image generation used.
- ORIGINALS ONLY: these twelve are not wired into BADGE_SCH yet. Broader overseas/school/reserve logo redesign, portrait-cap fixes and UI integration remain uncommitted and unfinished. Existing generated badge data/index.html still contain the previously rejected procedural draft artwork; do not deploy or merge those drafts as final. No deployment, engine change or fresh gameplay verification in this asset-only checkpoint.

2026-12-02 | codex/engine-rules | completed club/school identities and portrait-cap integration (commit containing this entry; initial 12-school checkpoint a3ca35a). Supersedes the earlier partial/draft warning.
- Added and visually reviewed 181 transparent PNG originals: 98 overseas clubs, 58 high schools, 25 universities. Generated BADGE_OV/BADGE_SCH 64/128px WebP and palettes; connected standings, club cards/home/roster affiliations, transfer/news headings, school lists/headers and player alma mater. Eight reserve club identity sheets contain crest, cap monogram and home/away kits, originals only, excluded from modules and the generator. Assets/recipe/reference mapping: assets/v24_logos/README.md and SCHOOL_REFERENCES.md. Rejected procedural drafts moved under uncommitted artifacts/rejected-v24.
- Cap root causes: school-photo painting had no crest-compositing path, and the generated-photo dye threshold excluded very dark navy crowns. Added masked crest placement, existing native anchors, delayed-image handling and failed-mark portrait fallback. Domestic 10 plus two expansion palettes retain the face slot; overseas foreign-portrait addresses now carry current club colors/marks, including the added portrait family. Existing SCHOOL_PORTRAIT_KITS colors and all source faces/saved assignments remain intact.
- PASS: node tools/gen-badges-v24.cjs (181 originals; all alpha-bearing; data 1,337,189 bytes); node tools/build.cjs; node tools/build.cjs --engine-out dist/engine.js; node tools/check-static.js (11323 declarations); node tools/check-foreign-market-baseline-1124.cjs (PASS full newGame state and main RNG match main16c369cd; 1,511,372 calls). Baseline redirected PowerShell run emitted a Node localStorage warning after PASS; this is not a baseline mismatch. Final index growth versus pre-logo HEAD: 1,374,000 bytes, below 1.5 MB.
- PASS: node --test tools/test/portraits27.test.cjs tools/test/foreign-photo-catalog.test.cjs (8/8); node tools/check-badges-v24.cjs (37 checks). Actual Chrome: 1366x768 and 390x844; overseas standings, club overview and roster tabs, school and player screens, no PC page scroll, no mobile horizontal overflow, no uncaught errors. All 362 WebP exports decode at declared dimensions. Five photo slots across three source families receive marks without changed pixels below the crown; saved-face stability, overseas kit transitions, failed-mark fallback, preserved school colors and full-name news matching covered. No engine rule filters/full rule suite or season simulation: this change is UI/assets only.
- Evidence (uncommitted): artifacts/logos-v24/report.json, cap-pixels.json, drafted-caps-12.png; overseas/club/club-roster/school/player-{1366,390}.png. Expansion portraits use two renderer fixtures, not a simulated expansion draft. Originals contact sheets artifacts/logo-review/logos-{0,24,48,72,96,120,144,168}.png; reserve-{0,4}.png. All 366 school source crops visually inspected in photos-{0,96,192,288}.png: no legible school names/crests observed. No photo regeneration or face replacement.
- Reference scope: user approved close traditional school references with one Hanja, superseding the original avoidance brief. Twelve specific school crests compared against the cited tournament chart; remaining high schools extend those families and university marks are fictional athletic interpretations, not claims of 83 verified official reproductions. Canonical new-world names are in AREA, but existing saves store school-name strings in several records; future renaming needs aliases/migration (documented, not added here).
- No push, PR, merge to main or deployment. Assets and fixes are on this branch for the owner's designated integrator.

2026-12-03 | codex/engine-rules | prospect portrait age audit/fix | implementation commit 9544492, based on engine-1201 2354abd (fast-forward merge).
- Root cause: the 366-slot school family reused 60 general-pro photos without an age-appearance exclusion. Visually reviewed all 366 school sources (including all 300 AM_FACES) and 260 amateur FACE21 sources. Excluded 32 mature-looking school/pro slots and 86 amateur slots (7 mature, 79 too juvenile for the requested early-twenties look). No catalog reindexing or source deletion; all 27 previous duplicate exclusions retained. Lists: docs/reviews/prospect-portrait-age-1203.json.
- Saved eligible assignments remain unchanged. Only excluded assignments repair deterministically; drafted alumni keep their repaired identity. Removed stale roster-object cache guard; preserved school/team kits and amDep identity. faceSVG persona gate and actual 255-candidate routing probe found zero coach/staff route calls. No main R() change.
- PASS: both Node builds; static 11357; full newGame state/main RNG baseline (1511372 calls); ONLY="11-09b" 15/15; portrait tests 11/11 (six new); browser before/after complete 58 schools, 1512 roster entries, 255 draft candidates (195 school/60 amateur), zero excluded after-slots/errors; PC1366x768 no page scroll, 390x844 no horizontal overflow. Every after-school/draft contact sheet visually reviewed, not sampled. Details: docs/reviews/prospect-portrait-age-1203.md.
- Uncommitted captures/index: artifacts/prospect-age-1203/index.html and before/after directories. Controlled old-save proof slot41 ->272 is not the exact reported Han Seo-jun save; that save was not provided. Existing white-cap recoloring artifacts are visible and outside this age-selection fix. No push, PR, main merge or deployment.

2026-12-06 | codex/fix-save-1206 | implementation 00a1725 on main 5c7433b
- Fixed legacy r68 fill without main RNG calls, initial foreign quote preservation, and one-pass retired pitcher postseason restore. Added three save regression tests and rebuilt index.html.
- PASS both builds, static (12249), full newGame and main RNG baseline (1511372 calls), ONLY="12-06s" (3/3), ONLY="11-09b" (20/20), and ONLY="[외국인시장 11-24] 옛 저장 보정" (1/1). The review's 2029 JSON snapshot verified zero main RNG calls and identical state on repeat restore.
- Browser slot/cloud restore and the full rule suite were outside verification. See FIX-SAVE-2026-12-06.md.

2026-12-08 | cx-gp-review-1208 | implementation 0c4113f5e and 68f72764e on base 0a293f873
- Fixed save-inning entry and duplicate substitutions, agreed bullpen order and empty setup, unavailable-player display, two-way DH matchup lineups, stale draft interactions, batting approach cache, and repeat manager feedback.
- PASS static (12712), full new-game state and main RNG baseline (1511372 calls), ONLY=12-06g (17/17), and Playwright at 1366x768 and 390x844. Follow the serial rules and same-output logs identified in REVIEW-GAMEPLAN-1208.md for remaining checks. Standard esbuild invocations hit sandbox directory permissions; generated output uses the unchanged embedded base bundles.
- Original Git metadata is read-only here. The alternate branch commits are in artifacts/cx-gp-review-1208.bundle. No deployment.
- Follow-up 6d5822877 retains the legacy chase fallback. The commit containing this update also reserves the acting closer for the ninth. ONLY=12-07 passed 18/18. Remaining rule checks run serially in artifacts/gameplan-rules-remaining.log.
- Final tagged regressions passed 8/8 on the rebuilt engine at 2fc659187. Static, complete initial world and desktop/mobile browser checks passed.

## 2026-12-08 · cx-batch2-1208

- Code head `bc5f6b4d4`. The five task commits and rate measurements are in `CODEX-BATCH2-1208.md`.
- Calendar advance, rookie draft automation, seeded club setup, automatic posting eligibility and postseason pitcher recovery were updated.
- Static, six new rule cases, the initial world/RNG check, same-output across three seeds, Playwright at 1366 and 390 pixels and `11-09b` 20/20 passed. The base and final engines had the same three failures in `PS원자` 5/8.
- Commits used an alternate index because the linked-worktree index is locked by sandbox permissions. `git diff HEAD` or the alternate index reflects the actual committed tree.

## 2026-12-08 · cx-patch-1208

- Code head `f842ea903` on worktree base `5c9f21fd4`. Added staff and identity editors, staff workbook editing, and bounded `.fopatch` export, preview and import from the title or active save. See `PATCH-1208.md` and the Korean guide.
- PASS static (12815), full default new-game and main RNG baseline (1511372 calls), `12-08h 패치` 3/3, `에디터` 10/10, `12-08g` 3/3, and browser round-trips at 1366x768 and 390x844 on independently generated worlds. `11-09b` passed 20/20.
- The pinned deploy reference `b40f3c4a4` differs at setup in all three same-output seeds. The original worktree reproduced the final setup hashes and RNG counts in all three. The standard esbuild run and the linked index lock hit sandbox permissions. Rebuilt with the unchanged embedded core/3D bundles and committed using `artifacts/patch.index`. No deployment.
## 2026-12-08 to 2026-12-09 — cx-batch4-1208

- Base: `19d0baa60`. Source commits: `172d4e279`, `8aeb40f9f` (non-school draft entrants), `c4738d6d7` (pitching and futures diagnosis), `eac3753a8` (tracked defense baseline), `3e0c07444` (postseason relief-to-start rest), and `4c3cd8de0` (talent audit and Korean report).
- The linked Git index and branch lock writes were denied. The same-named branch is in `artifacts/batch4.git`. The portable bundle is `artifacts/cx-batch4-1208.bundle`.
- Passed static checks, full initial-world/main-RNG comparison (1,511,372 main draws), `12-08d ndraft` and `12-08d diagnosis` (1 each), and Playwright at 1366×768 and 390×844. `11-09b` passed 20/20, and each `12-08d` filter (ndraft, diagnosis, defense, postseason and talent) passed 1/1.
- The stored season sample has effectively zero league OAA and FRV and maximum OAA of +22.05 to +25.42. The fresh 720-game defense rule sample was centered and had a +17.85 OAA leader. The paired 36-run postseason sample went from 22 to 23 first-seed titles. See `CODEX-BATCH4-1208.md`.
- The all-AI pilot and continuity check passed 31 seasons (2026–2056). Seed 1 had no domestic 90+ or 80+ overseas departures. Mean league top-ten OVR was 70.23 in 2026–2028, 71.90 in 2042 and 69.38 in 2052–2056. The harness and raw rows live under untracked `artifacts/`. No salary or cap changes. No deployment.

## 2026-12-09 — cx-req-1209

- Code commits `6a523b704` and `eccebc7af` on `deploy-1209b` (`355631671`). Added foreign-veteran retirement notices, suggestions and ceremonies with overseas retirement closure, plus save-backed expansion draft protection for existing-club GMs.
- PASS static, full starting save/main RNG (1,511,372 calls), `12-09 요청` 4/4, `11-09b` 20/20, same-output against the rebuilt deploy engine (three seeds through opening +40), and Chromium at 1366×768 and 390×844. Report and screenshots are under untracked `artifacts/req-1209/`.
- Sandbox blocked standard esbuild ancestor reads and the linked index lock. Used the unchanged embedded core/3D bundles for the build and a workspace index to write the commits and update the actual branch. No deployment.

## 2026-12-10 — qafix2-1210

- Uncommitted per owner request. Fixed expansion-ready pitcher velocity RNG, tournament eligibility for postseason-deferred players, and legacy trade recovery by logged trade ID through the retained cutoff date.
- Static and syntax checks passed. In an isolated source harness, all three `12-10 QA` cases failed before and passed after. The full initial-world/main RNG comparison and engine rule filters `12-10 QA` and `11-09b` require the missing `dist/engine.js`. See `artifacts/qafix-1210.md`.

## 2026-12-11 — drules-1211-ready

- Source `ec43a0d458aa`; merged origin/main `acd247e2142a` using git merge, merge commit `bab71fda33e6`. No rebase or main/PR/Actions.
- Patch notes: exact main file plus only defense-rules entry at the top (formal Korean, feature only, no forbidden league name). The pre-existing main duplicate legacy id `2026-11-17-photo` is unchanged; no new duplicate ids. Both conflicting rule-test blocks retained.
- PASS both builds, static, ONLY="12-11" 37/37, ONLY="11-09b" 24/24, ONLY="수비 규칙" 7/7. No failed checks or engine fixes.
- PASS gameplan browser checks and screenshots at 1366x768, 390x844, 844x390; no card clipping or overlap. PASS complete newGame state and main RNG against rebuilt origin/main (1,511,372 draws and same next value). Local logs/screenshots are under /workspace/work, uncommitted.
- Delivery target: drules-1211-ready only.

## 2026-12-11 — cx-light-1211-ready

- Continued `6ab2fcf86` and merged `origin/main` at `461314179` in `0c9826d6`. Implementation `989ba0c1`.
- The site serves a small title page and loads the game bundles on a menu action. The renderer and GLBs load at match entry. The standalone HTML packs the renderer and large image tables in inert templates. Portrait catalogs append their generated data in the original order on first access. The game engine is byte-for-byte identical to the merged main.
- Built site and standalone HTML sizes and cold headless Chrome 159 measurements follow. Each timing is a single local, unthrottled run per viewport, from navigation to enabled title with decoded artwork and to the first played regular-season game (March 28). The script selected takeover and Gwangju through the UI, then applied repeatable routine decisions and advanced real game days. External fonts and telemetry were stubbed and the optional cup APIs returned empty local responses.

| Build | Standalone HTML | Site document | First title requests, raw |
| --- | ---: | ---: | ---: |
| Main `461314179` | 77,589,589 B | 10,847 B | 11,398,900 B |
| Resumed branch after merging main `0c9826d6` | 72,119,759 B | 18,619 B | 212,827 B |
| Ready | 71,689,324 B | 7,552 B | 211,838 B |

| Viewport | Title, main → ready | First game day, main → ready |
| --- | ---: | ---: |
| 1366×768 | 0.460 → 0.271 s | 19.595 → 16.892 s |
| 390×844 | 0.385 → 0.154 s | 19.272 → 17.293 s |

The resumed branch took 0.319 s to the title and 18.528 s to the first game at 1366×768.

- PASS both builds, static, `ONLY=12-11` (47 passed initially and the stale stadium notice index passed on its isolated retry), `ONLY=11-09b` (24), and all three site tests. The stadium notice check identifies its existing entry by ID because the subsequent roster release moved it out of the first slot. The notice text passed its existing assertions.
- PASS `check-same-output.cjs` with a rebuilt main as `BASE_ENGINE`, including all three seeds, five stages and the next main RNG value. The separate initial-world comparison matched the entire state and 1,511,372 main draws. PASS the eleven portrait checks and the startup, progress and retry checks.
- Chrome rendered the first game's stadium in both viewport sizes with no console errors or failed responses. The browser requested the renderer and all five GLBs only upon match entry. The standalone HTML kept the data packed at the title and rendered WebGL from its embedded payload over local HTTP. The configured Chromium's headless graphics returned blank screenshots, so the measurements and rendered screenshots use a locally unpacked Google Chrome.

## 2026-12-11 — savant-pitch-1211-ready

- Started at `a61c1ce7` (pitch-engine2-1211-ready), source `03f69b3a`, tested integration `2815419b`. Merged the stage-2 deployment `004a6529` and used `c1bae7d8` as the main comparison.
- Player Analysis records first-team regular-season pitching percentiles from simulated deliveries at game commit. Spin is recorded at delivery. Legacy traces are excluded. Stage 2 remains off by default per the deployed engine.
- PASS builds, static, `세이번트 투구` 2/2, `12-11` 82/82, `11-09b` 26/26, `투구 엔진` 6/6, and pitch broadcast checks. Final rebuilt engine matched the tested engine byte for byte. Full newGame state and main RNG matched the rebuilt main engine (1,511,372 calls, identical next value).
- PASS Playwright at 1366×768 and 390×844 with actual game-generated samples, no PC root scroll and no mobile horizontal overflow. Screenshots are in Cloud shared downloads. See `docs/reviews/savant-pitch-1211.md` for the 720-game and real league distributions.

## 2026-12-11 — savant-pitch-1211-ready, traits and legends merge

- Merged origin/main `06d4050e` (including traits `42c9c3d4` and the legends deployment) in `c2ebba7a`. Preserved plate preference in the solve and its cache key. Spin is sampled from the same PA seed without an additional main RNG draw. The default selective engine path now contributes only its real pitches.
- PASS build and static, `세이번트 투구` 3/3, `11-09b` 26/26, and `투구 엔진` 6/6. Full fresh-world parity and a direct 24-game comparison with the rebuilt main engine passed across three seeds and both engine settings. Compared main calls, state and next draw, game records, and saves with the new pitch-only fields excluded.
- `12-11` passed 89/94. The five failures all reproduced with identical messages on main: team meeting development focus, meeting FA bidding RNG, photo patch player matching, injury-risk club parity, and winter-awards FA cap fixture.

## 2026-12-11 — fix-1211-tests-ready

- Based on current main `50f6f814`. The original five checks all passed at first-parent Deploy `ad96e48c` and failed at the next Deploy `06d4050e` (squad size). Fixture causes: growth-phase candidate selection, missing offseason FA-market initialization, a starting slot retired in the patch target draft, different medical recurrence conditions, and a winter award candidate already subject to the veteran salary cap. Existing assertions retained.
- Full coverage also found four stadium/hold checks that passed at `37679436` and failed at Deploy `e81fde13`. Kept legacy pending stadium reviews under test and added coverage for concurrent 30k fallback and its main draw. The hold check now observes the real cancellation side stream. Restored both finance-test host helpers dropped by Deploy `37679436`.
- Build and static checks passed. Rebuilt engine bytes match the pre-fix main engine exactly (SHA-256 `3e0f8009c9376aba7cfe702e8141f024b739a6554e7a8eb09c7cbfdfd16a03f8`). All fixes are in test code.
- Final sequential rule checks: ONLY="12-11" 110/110 and ONLY="11-09b" 26/26.

## 2026-12-11 — main-fails-1211-ready follow-up

- Built on main `372378f70`. The fixture fixes from `80b07c6d8` were already in merged main. See the `fix-1211-tests-ready` entry for the five failures first seen at `06d4050e` after `ad96e48c`.
- FA meetings `77119fdeb` put bonus bid draws on a side stream but could initialize the shared yearly market-price random value before the main stream reached it. That also changed the sequence of ordinary bids. Publish bonus bids after the ordinary daily pass and isolate preliminary price reads from the shared market draw. Restored the originally failing FA test byte for byte, including its uninitialized market.
- `#961` passed on `0a293f873` and failed on its direct child `f179496be`. The 9th-inning save substitution now runs ahead of the generic hook. The replay golden moved from `1927950885` to `3532069512`, and the RNG golden stayed `-1172709443`.
- The `12-05` defense comparison passed on `b40f3c4a4` and failed on the next first-parent commit, the `2540225da` batch merge. The test expected viable positional choices, and two active lineups in the current failing fixture had no natural first baseman. Prepare credible, distinct qualified fielders for the preference comparison. All-club batting-order checks still use the original rosters, and the original unfamiliar-position limit and RNG checks remain.
- `21f4dc71` routed ordinary games through the tactics board, and `eac4bc6c8` continues that path without populating the existing per-PA alignment field. Restore the depth markers consumed by the broadcast. The test checks actual infield-in events for the defending user club, since the board also logs other moves and opponent events.
- After the upstream merge, two other defense fixtures still replayed the schedule without the normal day loop or expected the old OAA values. Advance the actual schedule for the league aggregate check, and restore the OAA fixture's separate raw WAR and displayed OAA/FRV assertions from `0422255a`.
- Build, static and direct fresh-world/main RNG comparison against `372378f70` passed. `ONLY=12-11` passed 111/111 and `ONLY=11-09b` passed 26/26.
- The original FA fixture passed for all six seeds. Main calls in sequence were identical with and without the bonus (146, 143, 137, 137, 137 and 140).
- `ONLY=수비` passed 71/73 on the full run. After repairing the two remaining fixtures, their targeted reruns both passed.

## 2026-12-11 — player styles, latest-main completion

- Ready branch: `traits2-1211-ready`; source integration `2b958f0446b64f08f30e7e1e35721e9ffda56ec3`, merging main `33495467`. Final evidence is in the following documentation commit. Original `traits-1211-ready` remains unchanged.
- Keep main's deployed first/cut/pull/oppo implementation exact. Add six hidden-value-derived styles, scoped physical/run/steal/bunt/DP/contact effects, profile chips/scouting visibility, instruction warnings and real regular-season counters. The new third-base steal's follow-on draws also stay on the side stream; original/manual steals retain main draws. No pitcher styles, camp learning or persistent trait migration.
- Main review2 `mailById` injury handling, pitch velocity adjustment and Savant/OAA code remain. Exact-source guard covers the original four, PA outcome, physical spray, pitch engine, Savant files and injure0. `check-logic.js` is official main plus ten complete owned tests; all 4,425 T blocks parse at top level. Patch notes are exact main plus one unique styles2 entry. Four historical duplicate note IDs already exist on main (five extra occurrences); none were introduced here, and deployed entries were retained.
- Latest validation, sequential: both builds; static 13,921 declarations; feature 12/12; ONLY=12-11 127/127; ONLY=11-09b 27/27; full direct new-world/main-RNG match (1,511,372 calls, next .6247502127662301); active-style new worlds match main for seeds 11/22/33. Compatibility engine differs only by appended PLAYER_STYLES=0: main's four effects remain active, and all three seeds reach all five stages through open+40 with identical save hashes, RNG calls and next value. No errors, exclusions or baseline rewrite. Active six-effect game records intentionally change; per-decision draw preservation has feature tests.
- Fresh UI at 1366x768 and 390x844 passes chips, visibly expanded explanation, actual-match records, opposing instruction, PC page height and mobile width. Eight screenshots were regenerated; explanation/records were visually inspected.
- Paired 720-fixture comparison uses production full buildWorld, fixed initial ratings/fatigue and starter rotation, without applying results to the season. Initial league: 671 players, zero injured, 171 with nonzero fatigue. Eligible hitters 328; 0/1/2/3 styles = 156/64/68/40. OPS .78762 -> .78818; BB 9.087% -> 9.062%; K 19.600% -> 19.655%; SB/CS 665/191 -> 674/193. Steal-style attempts 19 -> 35; running-style sends 51.59% -> 55.45%; DP connections prevented 20; arm holds 9. Cohort ratings/opportunities differ; do not infer causality from with/without cohorts or long-season injury balance from this fixed-roster sample.
- Korean report, all ten prevalence rates, raw measurements and fresh screenshots: `docs/claude/player-traits2-report-1211.md`, `player-traits2-sample-1211.json`, `player-traits2-1211-ui/`. Reproduce UI with `tools/check-play-styles-1211.cjs`, calibration with `tools/measure-play-styles-1211.cjs 720 <file>`. Source tests and engine have not changed since validation; only evidence/docs follow. Push ready2 only; no main/PR/Actions.

## 2026-12-11 — main-fails-1211-ready remerge and 11-09zx

- Merge `a292d8e2` combines ready `63771bbe9` and main `4911fa01`. Kept the player-style bunt effect and the branch's per-PA broadcast depth markers. The three defense fixes are the branch's original implementations.
- `11-09zx` passed 2/2 on `ad96e48c` and failed on deploy `06d4050e` with 24 developmental players counted. The scenario already supplied 15 players and excluded one on military leave. The deployment added ten developmental players during world setup. Detach the pre-existing cohort from the test club, leaving the quota and military/duty assertions intact.
- The first defense run passed 73/74. The tracking fixture's sum left out archived and two-way rows. Read the league's regular-season record set and keep the same tolerance. The targeted rerun passed.
- Sequential build, static, 11-09zx (2/2), 12-11 (128/128, including six seeded FA comparisons) and 11-09b (27/27) passed. The fresh world matched the rebuilt latest main including 1,511,372 main calls and next draw. Across 30 paired games with both pitch engine settings, main RNG calls, state, next draw and scores matched. The broadcast gained 2,373 alignment rows. Main player-style source guard passed.

## 2026-12-12 — high-school league stage 4

- Ready branch: `hsl-stage4-1212-ready`, from main `0b3ae2c9b`. The live draft records careers for high-school graduates and admits eligible students to the existing college league. Those players enter the draft four years later under the same identity.
- The graduation table, school prestige and both candidate views share the career data. Legacy years remain unrecorded. New career, growth and press draws use side streams.
- Both builds and static checks passed. High-school rules 89, final added cases 2, 12-11 cases 128 and 11-09b cases 28. Direct same-output and the complete world comparison matched main. Desktop and mobile browser checks passed.
- Three seeds × five amateur seasons: 12,540 undrafted graduates and 94 eligible college returnees. Seven returnees were drafted, out of 1,650 total draft picks. The fifth-year control matched the main RNG with and without the incoming college class. See `hs-league4-1212.md` for the table and six browser captures.

## 2026-12-12 — review4-fix-1212-ready

- Source fix `64f234c74`, integrated with tested main `0b3ae2c9b` in `d9c26af38`. Both sides' rule tests and the main broadcast alignment update were retained.
- Replay the original PA follow-up decisions with scratch state on the main RNG, then apply the changed PA from a keyed stream. A renewed school shadow rolls its candidate even when the current director's published market card is reused. Freeze the overseas total at regular and injury-replacement signing. Legacy careers read stored observations and confirmed records without a migration or RNG.
- After merging main, both builds and static passed, along with review4 (3/3), `ONLY=12-11` (128/128), and `ONLY=11-09b` (28/28). Fresh-world comparison passed for seeds 11, 22 and 33, plus the full-world check (1,511,372 main calls, next 0.6247502127662301).
- The checked-in same-output baseline differs at setup for 11 and 22 and at foundingDraft for 33. Rebuilt main already has the seed-33 foundingDraft hash. Against rebuilt main all three first diverge at setup. Removing the four new `ovpSigned` snapshots per seed makes the setup save hashes identical, and the main calls and next draw already match. Opening and open+40 hashes differ with the saved snapshots and corrected game decisions. The baseline was left intact.

## 2026-12-12 — high-school league stage 5

- Work branch hsl-stage5-1212 starts at stage 4 ready commit `213ff29a3`. Merge `f950c9a93` brings in main `b078df67c`. Feature commits are `0d8e3fbae` and `795f571cc`.
- The school history tab uses actual school tournament results, school and player season honors, career lines for domestic and overseas alumni, and head-coach changes. It reads the existing records it can attribute on old saves. New seasons record all tournament rounds and retain the finished rankings and awards.
- The prestige calculation retains the stage 4 component totals. It reports the difference from the previous closing snapshot, and school preference applies a prestige weight once a live season has been recorded. Recruiting decisions use their displayed normalized probabilities and a keyed uniform side draw. New-game history generation stays outside the feature.
- Three seeds over ten seasons played 32,370 official high-school games. Annual standings top-ten turnover averaged 5.00, 5.56 and 4.44 schools. Six standings entries and four prestige entries differed from year 1 to year 10 in every seed. The report includes all 30 ranked lists and the UI captures.
- Both builds, static (14,033 declarations), the two stage 5 regressions, high-school rules (94/94), and 11-09b (28/28) passed. Playwright checked school history and recruiting odds at 1366×768 and 390×844. PC document height and phone horizontal fit passed.
- Full new-game state matched rebuilt main b078df67c, including 1,511,169 main draws and next value 0.45699127251282334. Three seeds also matched all pre-play hashes and main RNG through opening +40. New live history snapshots are intentionally present in the save during play.
- 12-11 passed 128/129. The directed-steal versus hold test failed with three uncancelled attempts on both this branch and a clean main b078df67c on targeted reruns.

## 2026-12-12 — pitch-calib-1212-ready

- Base main 7a5c7d85b, source/tools a4ad8b6b2. Full-engine-only chase x1.10 and strike-count whiff factors [1.25,1,.80], consistently used in draws, chain and CQ normalization. Cache distinguishes modes. Preserve original eye/contact/type effects and BB/K/HBP anchors. Default0/selective preferences/world build remain exact; no UI, storage or patch note. pePA and peResolve bodies byte-identical to main; no new draw sites.
- Serial verification: both builds, static14,252, ONLY=투구54/55 then failed old fixture1/1; own4 included and all pass; ONLY=12-11 129/129; ONLY=11-09b 29/29; full new-world guard; RAW direct same-output vs rebuilt main3seeds5stages PASS without exclusions/baseline rewrite. The old infield-in scenario also had4 opportunities on pristine main; only its120->360 fixed-seed sample setup changed, all8-minimum/scoring/IBB assertions kept.
- Six real seasons: three seeds per version, each720games, raw/type/both-role/standings audits and0warnings/0fallbacks. Pooled whiff20.53->23.73%, chase25.76->28.50%, swing46.03->47.01%; AVG+.0028, OPS+.0096, K-.11pp, BB+.11pp, P/IP+2.38%. All three target pitch-rate rows pass. Individual seed11 OPS+.0152 is slightly beyond .015, zone48.83 is .17pp below approximate49. Report discloses limits; no seed cherry-picking or artificial record scaling.
- Korean report and before/after raw counters: pitch-calib-1212.md and pitch-calib-1212-before/after.json. New collector preserves all arguments (old wrapper omitted preference); public/default GM choices, no date/error skipping. Optional private pair samples are not committed; probe computes Markov expectations only, never UI records. Push named ready branch only; no main/PR/Actions.

## 2026-12-12 — prospect-1212-ready

- Feature `1f4d87a86`, mobile reporting `b25466d29`, founding-state correction `55c5672ad`, season report `53c3a8458`. Final integration `25b9f1c37` merges main `284746033`. The prospect patch note comes first, and all prior notes and tests are retained.
- Assess young professionals from major and minor results, training and consecutive stalls. The late-bloom check uses a player-keyed RNG stream. Age-adjusted estimates narrow with the public combine, private testing and observations. Each club writes seasonal evaluation history during its annual review.
- Fifteen seasons on the corrected build based on main `8e2cd21c0` tracked 6,014 player-seasons and 29 new late-bloom events. The report includes one- to four-season WAR correlations and captures at PC and mobile sizes. In the measurement, the harness handled the projected military return roster blocker with the normal trim routine.
- Both builds, static (14,342 declarations), prospect (3/3), draft growth (5/5), combine (3/3), 11-09b (30/30) and both Playwright sizes passed on the integrated branch. The 12-11 run passed 127/129 before restoring the two injury test fixtures that the injury-rate deployment omitted. `dcf1baf34` restores the setup from `742fac8de`, with all assertions and game code intact.
- The full initial-world guard and direct fresh-world checks passed against `284746033`. Quick raw hashes match through setup and first diverge at opening (seeds 22, 33) or open+40 (seed 11) with the wider live scouting model affecting saved watch lists, observations and monthly growth snapshots.
- The restored weekly report passed in the subsequent 11-09b run. The restored AI rest case passed its targeted rerun.
- `LEGEND_CHECK=1 BASE_ENGINE=<284746033 engine> node tools/check-same-output.cjs` matched all pre-play hashes and main RNG counts and next values across all three seeds through opening +40.

## 2026-12-12 — staff-world-1212-ready

- Base main `c43f32cb9`. Staff-world code is in `22d529056`, `3583dd353` and `43eedbbc8`. The final UI date labels are in `1d11bfbe1`.
- The existing coach pool now connects one- and two-year training, high-school assistant jobs, winter recruitment after strong official school results, and first-team vacancies. Former pro staff can return to a school. Candidate selection and added contract draws use hashed streams. Founding cuts do not enroll trainees. The migration keeps historical terms and removes duplicate school employment from the waiting pool without RNG.
- [Measurement](staff-world-1212.md) covers official amateur seasons, drafts and pro personnel turnover with fixed pro game results. All three seeds end at 40 waiting, 24–25 in training and 8 school assistants. There were 39 candidate listings and seven futures contracts. First-team moves and returns to school were verified by targeted rule cases, with zero occurrences in the 30 sampled seasons.
- Main had a missing foreign retirement scenario helper, restored verbatim from `fb89e42b3` in `f4c66219e`. It also contained an obsolete school-shadow assertion duplicated alongside its approved replacement from `35e5638fa`. `a76c3c9c0` removes the obsolete copy and retains both current assertions.
- Serial checks passed on the retained cases: app and engine builds, static (14,400 declarations), new staff world rules (3/3), staff (34 passed initially and the outstanding case passed in the 4/4 foreign-retirement rerun), high-school (102 retained cases and both shadow reruns), 12-11 (129/129), and 11-09b (31/31). Both fixture failures were reproduced against pristine main. Direct same-output matched raw hashes and main RNG for all three seeds through opening +40, and the independent full newGame guard passed.
- [Desktop](staff-world-1212-ui/staff-world-1366.png) and [mobile](staff-world-1212-ui/staff-world-390.png) captures use the built site. The test covers layout bounds with long labels and page errors; the standalone static server returns the expected missing-worker 404 on its two public cup probes.

## 2026-12-12 — logo-hd-1212-ready

- Source `9e0b5f811`, merged and validated against main `b1506a586` in `5795ec079`. Club uploads use 256px at WebP 0.88 and a 64px derivative at 0.84 for badges up to 32 CSS px. The existing single-image save fields still work, and no migration is needed. Patch and spreadsheet archives regenerate the thumbnail at import.
- See `logo-hd-1212.md` for the 12-crest storage comparison and captured club screens. Chromium covered direct editor and settings uploads, legacy fallbacks, the shared editor dialog, the standings, and patch archive re-import at both viewport sizes.
- Both builds, static, roster 31/31, editor 16/16, and direct full initial-world guard passed. `12-11` 128/129 and `11-09b` 33/34, with the respective pickoff RNG comparison and missing overseas test helper reproducing on unchanged main.

## 2026-12-12 — trait-show-1212-ready

- Verified implementation 4246b55a2 with origin/main a918327c1 merged. All 40 traits have a sentence and a quantitative guide. Player cards, roster rows, tactics and the trait book reuse club-specific visibility. Trade and free-agent valuations read the acting club's known traits. School traits stay stable across observation and promotion. Founding setup and the simulated winter before real-club appointment run with trait discovery and valuation suspended.
- Both builds and static validation passed (14,524 declarations). The final eight new rule checks passed. Standard and real-club winter starts matched the entire normalized main save and the following main draw. The standard start consumed 1,511,372 main draws and the real winter start consumed 1,399,496 for the verification seeds.
- The full trait filter ran before the last initialization guards. Its one fixture failure was corrected by selecting a player with a positive trade value, and the focused rerun passed. The scout filter ran before the school-trait stability follow-up (114/116). The date filters returned 128/129 for 12-11 and 33/34 for 11-09b. The scout assignment, `fob1212Pl` undefined, defensive hold/steal draw comparison and `ovsPlateFixture` undefined failures all reproduced on pristine main 160c460ce. The final school, founding, loss and no-main-draw checks passed on a918327c1 plus the feature.
- The direct 40-day comparison matched all three seeds through founding and initial setup. Opening hashes differed once after-start scouting began. The opening main-draw counts matched for seeds 11 and 22. Seed 33 first selected a different AI trade package on day 741, when both builds still had 1,561,688 main draws. The different rosters were followed by the first main draw divergence on day 748. At opening there were 1,683,118 draws on main and 1,677,776 on the feature branch. Trait event draws stay on their keyed stream. The full gameplay trajectories and their cumulative RNG counts can diverge when AI decisions change.
- Final measurements ran three full 720-game regular seasons plus 15, 19 and 15 postseason games for seeds 11, 22 and 33. The winter trait step consumed zero main draws in each run.

| Seed | Gains | Losses | Mentoring | Postseason | Slump | Injury return | Aging |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 11 | 34 | 11 | 32 | 2 | 11 | 0 | 0 |
| 22 | 37 | 11 | 35 | 2 | 11 | 0 | 0 |
| 33 | 30 | 15 | 27 | 3 | 15 | 0 | 0 |

- The controlled winter rule fixture exercised injury-return and age losses. Reproduce the season counts with `node tools/measure-trait-show-1212.cjs`.
- [Browser captures](trait-show-1212-ui/) at 1366×768 and 390×844 cover the player card, roster and trait book. Playwright checked a long name, opened trait rows, hidden rival traits, a pinned first column while the roster scrolls horizontally, tactic badges in all three panels and an open tactic dialog. Reproduce with `node tools/check-trait-show-1212-ui.cjs [output-directory]`.

## 2026-12-12 · review89-fix-1212-ready

- Codex review 8+9 fixes (21 items, r8-rv6 and r9-combine #1 skipped), tests [review89 12-12] 20. Restored lost helpers fob1212Pl/winGame. Checks: build, static, review89 20/20, 12-12 incidents 4/4, 11-09b 30/30, 12-11 129/129; same-output vs 6e4656285: main RNG calls identical, seeds 22/33 differ at open+40 only by the r8 #4 ejection fix (batter who kept fielding is no longer ejected). Merged main 160c460ce (faWorthAll takes the trait market factor); after merge build/static/review89 pass.

## 2026-12-13 · main-green-1212-ready

- Baseline `2c87fde4a`, final main merge `d5ef9966e`. Contract 589/601 and FA 285/291 reached 601/601 and 291/291 after focused reruns. Expansion moved from 28/29 to 29/29. Final serial checks passed for both builds, static, 12-11 (133/133), migration (35/35), and the full browser traversal. Three seeds matched the complete new-game state and main RNG through opening +40 days. The later save hashes exclude only the new earned-run lists on scoring WP/PB rows. [Main regression report and captures](main-green-1212.md)

## 2026-12-12 — owner-real-1212-ready

- Verified engine `5abd1a6c9` based on main `c43f32cb9`. Both user and AI clubs use annual recruitment, operating and facilities balances with trust, amount and frequency limits for reassignment. Objectives close for all clubs before winter contract review. The rules, migration and captures are in `owner-real-1212.md`.
- Serial checks passed for both builds, static, feature rules (6), owners (7), budgets (16), 12-11 (129), 11-09b (30), full fresh-world identity and both responsive sizes. The finance group passed 31/32. The same midseason overseas-recruitment fixture failed on pristine main because it did not find a candidate. Raw same-output first diverged at opening because of the new saved budgets, goals and mail. All stage main RNG counts and final next RNG values matched across three seeds.
- Measured all 15 delegated seasons with zero logged engine warnings. One dismissal and one contract nonrenewal occurred. Regular-season trust median was 58 and settlement changes ranged from −22 to +4. Every observed season met at least three goals. The per-season data and screenshots are in `docs/claude/owner-real-1212/`.

## 2026-12-12 — owner-real2-1212-ready

- The calibration engine is `127270ceb` based on `owner-real-1212-ready` at `67a743436`. Final verification includes main `b40b14a1c`. Existing plans in old midseason saves retain their rules and initialization uses no RNG.
- [Report](owner-real2-1212.md) records 45 real delegated seasons per version. Goal success fell from 81.1% to 50.0%, perfect seasons from 37.8% to 15.6%, and dismissals rose from 11.1% to 15.6%. Good settlements gained 3–8. One failing season was already at zero trust before settlement.
- Both builds and static passed. Owner rule groups passed 3/3 and 6/6, settlement passed 11/11, 12-11 passed 129 cases plus its repaired fixture on a focused rerun, and 11-09b passed 34/34. Owner finance passed 9/10; case #852 fails identically on the unmodified comparison main. Three seeds matched full pre-play output and main RNG in all five tested stages. Both captures passed layout, transfer and modal checks.

## 2026-12-12 kit-crest-1212-ready
- 6ba6f7d6d on 525e42ea7. Eight SVG shield and home/away shirt variants for expansion and renamed clubs. Preserves explicit images and selected symbols. Portrait compositing unchanged.
- HTML +7,205 bytes, gzip -1,545. Build, static, 로고 9/9, 11-09b 35/35, newGame vs main and check-kit-crest-1212.cjs passed. Captures in kit-crest-1212/. Extra 12-11 130/133 with the known hold, coach pool and obsolete playStylesVisible failures. Engine byte-identical to main and rule files unchanged.

## 2026-12-13 — inbox-1213-ready

- Main base `68b7c32b2`, final main merge `75ad16263`, implementation `3e4beaf81`. Inbox rows use three priorities; summaries aggregate the day's nonimportant delegated mail without modifying the original mail IDs or stop behavior.
- Delegated-work features can use the generic `mail(..., {delegated: true})` option. Explicit `importance: 'important'` and actionable/deadline messages retain their individual rows. [Integration details, captures and verification](inbox-1213.md).
- Serial build, static, feature 5/5, 12-11 133/133, 11-09b 37/37 and both viewport checks passed. The recorded same-output baseline differs equally on pristine main and this branch; direct comparison passed all 5 stages on 3 seeds. Full new-game state and main RNG match.

## 2026-12-13 review2-records-1213-ready

- Base 588bc9685. Five fixes ec84eb3a4, sparse XLSX cells 7a077a35f. [Reproduction, captures and verification](review2-records-1213.md). No migration or deployment. Older restore index entries remain untouched.
- Serial builds/static, review2-rec 12-13 (6 + 1), split-site browser, bulk editor browser and rule, roster-easy (14), player screens (3), 12-11 (133), full world/RNG and direct same-output (3×5) passed. 11-09b initially 36/38. Both failures reproduced on main, then passed separately with restored FA fixtures. Extra spreadsheet fix followed engine checks and passed its own builds/static, regression and XLSX/CSV browser checks.

## 2026-12-13 cash-flat-1213

- Based on d841b42da. Implementation e731b131e. [Settlement audit and deferred scouting](cash-flat-1213.md). No deployment. The original reporter save was unavailable.
- Easy/default delegation completed 3 seeds × 10 seasons, 300 club settlements. Seed33 naturally held user cash at -24.28 for three years. Exact paired settlement replay matched original ledgers, kept AI ledgers and main RNG calls, and corrected five user outcomes. The after table is independent replay, not another continuous decade.
- Serial builds/static, four finance rules, 12-11 (133), 11-09b (39), full world/RNG identity and both viewport browser checks passed. Browser tests cover pending state, real controls, atomic apply, costs, cancel/navigation/save isolation and settlement tooltip. Raw observations/captures remain outside git in /tmp/cash-flat.
## 2026-12-13 stat-real-1213-ready

- Base 0d5a02b37, code 1356ffbb2. [Nine-season comparison, diagnostics and reproduction](stat-real-1213.md). Legacy departed Futures totals cannot recover unstored sacrifices.
- Serial builds, static, 23 record rules, 12-11 (133), 11-09b (38) and full world identity passed. Direct same-output differs at open+40 only in league PA and R/PA. All 15 comparison snapshots matched outside those fields. All nine season box totals and main RNG counts matched. No probability changes or deployment.
## 2026-12-13 — Save safety and recovery

- Branch `save-safety-1213-ready`, merged main `84c741994`. The save UI and recovery implementation is in `cb570f7c7` and `4802c9f74`.
- Load cards use the existing resume path. Overwrite needs the shared confirmation with the slot's club, date and season. Leaving setup clears the permission. Slot revision and storage stamp are checked again before writing a new game.
- Restore points preserve the timestamp and season of the packed body. Legacy index rows get verified against their stored bodies. A restore waits for a committed pre-restore point and cancels if that point cannot be written. Deletion from the save warning is limited to the oldest restore point and confirmed separately.
- Reproduced the absent live banner on the starting main by denying both save destinations. The old save survived and the storage error stayed internal until render. The new browser test forces quota and IndexedDB failures, verifies recovery and cleanup, exercises overwrite cancel/confirm and both restore destinations, and confirms that the existing `visibilitychange` and `pagehide` listeners flush queued progress.
- Engine bytes are identical to merged main. No game save migration or RNG calls were added. Browser captures stay in scratch.
- Serial verification passed for `check-save-safety-1213.cjs` at 1366×768 and 390×844, IndexedDB, mobile/iframe, save slots, failed writes (31 assertions), save actions (10), save validation (6), restore metadata (1), `12-11` (133) and `11-09b` (39).
- Repaired test-only gaps in inherited save tools by loading the actual codec and waiting in the iframe that owns the readiness mark. This exposed the missing automatic failure notification on the synchronous fallback, fixed in `6a9b71180`. Existing assertions were preserved.
- Exact fresh-world and three-seed quick comparisons against `84c741994` passed. The historical stored baseline reports the same three hash differences on main and this branch and was left unchanged.

- Remote branch e8ba66b91 already existed at push time. Merged it without force, retained its report as cash-flat-1213-prior.md and preserved its latest main changes. Unified the relief helper and kept legacy R consumption while checking post-relief cash for actual neglect effects. The original 30-season audit remains based on d841b42da. Merged build/static, six combined cash rules and both viewport browser tests passed. Common-rule and fresh-world guards are rerun after this merge before push.
- Final merged tree passed both builds, static (15,158 declarations), combined cash rules (6), browser 1366/390, 12-11 (133), 11-09b (39), and full fresh-world/main RNG comparison against e8ba66b91.

## 2026-12-13 · codex-qc-1213 · checkpoint 5284aa03c
- Base `a295ceed2`. [QC log, reproductions, checks and limitations](qc-1213.md). No deployment.
- Corrected cross-tab Continue and recovery, web title replay, quota backup, secretary senders and alternate-role scouting. Restored merged-out rule fixtures and local runner.
- First checks passed for static, main-relative world and RNG, save tabs/writer, startup, actual backup, two-way visibility and secretary at desktop/phone widths. Filters and first failures in the QC log. Extended validation in progress.

## 2026-12-13 · Front Office QC 1213 · first integration
- `codex-qc-1213` through `6f4fe1af1` on `6104832db`. [Reproductions, fixes, exact commands and follow-up](qc-1213.md). See the latest dated checkpoint there.
- Protect save choice and cross-tab writes, prevent duplicate winter draft cohorts and migration draws, mask unscouted second roles, use the saved secretary name, and fix menu hit targets, trade history and panel sizing. Added three QC scenarios and restored local checks lost in merges.
- Passed targeted browser save/transfer, roster, two-way and mail checks, static, world/RNG, cold winter reload and season saves. First UI sweep found issues, with focused replays after fixes. Direct merge requested by owner. Integration and remaining checks are tracked in the QC log. Public release verification is network-restricted here.

## 2026-12-13 · codex-qc-land-1213 · rule runner repair after ec2b4e593
- First QC merge `f2cee0f0e` was verified on remote main. [QC log](qc-1213.md).
- After the column editor merge, even listing rules failed with a syntax error. The new column scenario and an obsolete copy of the runner had landed inside the serial execution path. Kept the entire column scenario above the closing line of `const scenarios` and restored the working runner tail from `02977b7a0`. Fixed the obsolete insertion instructions in AGENTS.md.
- Verified the syntax failure on `ec2b4e593`, then passed `node --check tools/check-logic.js`, the six command/shard tests, and a list comparison against all 4,774 previous registrations in order plus the new column case. No game source changed in this repair.

## 2026-12-13 · codex-qc-1213 through 26a3a1957 on adb9d41a7
- [QC history, reproduction and checks](qc-1213.md). Three-way help now matches the season trade hold. Approval mail retains the press grade and fan comments. Removed a duplicate in the toast. Repaired portrait fixtures, packaged-site startup, three-way selection and receipt checks.
- Static, world/RNG, trade hold and sanity rules, the three long-career checks, column and at-bat checks, packaged WebGL retry, trade UI at 1920/1366/390 and Node 244/244 passed. Full-suite results and public release status are separate checks.

## 2026-12-13 · codex-qc-1213 through 0127d11de
- [Reproduction and verification history](qc-1213.md). `3652e8855` fixed truncated rule lists piped to other commands. The seven runner tests passed and all 4,784 names at that revision matched the file output.
- `7cad9f8f9` cleared obsolete profile-table number conflicts and club color errors. Verified before/after typing and undo in Chromium. New roster, patch and ratings changes are included through `69fbc64a2`. See the last checkpoint in the QC log for the final revision and results.

## 2026-12-13 · codex-qc-1213 · floating editor isolation
- `72f34fef2` stops an unapplied name in one slot from being applied to the same player ID in a different save. Editor windows and menus also close on title or a locked screen. In-game navigation keeps the draft. Reproduced before the fix on desktop. Verified after at 1366 and 390 with disposable slots. [QC history](qc-1213.md).
- Earlier integration on `edc84bd11` passed static, world/RNG, cold first winter, 40 migration checks, four roster editor and three detailed rating cases, both roster screen sizes, save tabs and all 252 unit tests. See the latest checkpoint for later branches and publication.

## 2026-12-13 · main merge 3eda8d40c
- [QC history, first-parent revisions, repro steps and test results](qc-1213.md). Pushed and verified directly on main with parent `e79413516`. Both HTML and engine built, static and world parity passed. Latest draft, editor and profile cases passed. Local build `6e99a21894ba9936` verified. Public Worker version unavailable from this network.
- Full rule run anchored to `3eda8d40c` with 4,808 registered cases. Reproduce with `RULE_SHARD=i/32 JOBS=2 STK=1 node tools/check-logic.js` using a number in place of i. Check the end of the QC history for results and any newer base.

## 2026-12-13 codex-ready-merge-1213

- Merged asst-renew-1212-ready e0ba945b4 at 294210714 from a295ceed2. Compared ONLY=코치 on both trees. All 189 results matched, including four existing errors in promotion, external offer 11-09zv item 13, playing-coach acceptance and high-school staff selection. ONLY=11-09b passed 39/39. All four individual checks passed on the later edc84bd11.
- Synced main 1f86e02a8 in b707b402c, then integrated mobile-fix-1213-ready fdc205094. Preserved main plus one leading staff-renew patch entry. Both builds, static checks, byte-identical engines and newGame/RNG comparisons passed. ONLY=12-11 133/133 and ONLY=11-09b 40/40 passed.
- The extra native swipe check reproduced report 916 on the 40-card trait book. Constrained its container at phone widths so the inner list owns scrolling. Rebuilt both outputs, checked static and engine identity and verified the last trait and player via touch. Home checks switch the desktop scoreboard to leaders and cover 2 columns plus the long-name fallback on mobile.
- Both supplied browser scripts and Chromium checks of staff, roster, inbox, home and box scores passed at 1366×768 and 390×844. Exercised single/bulk renewal and emulated touch settling. No physical iOS or Android device. Captures stay out of Git.
- Mobile merge 04407731c. Main 3eda8d40c brought a per-save floating player editor. Its opt-in flow, save isolation and hard/online locks are retained behind one roster toggle.
- Rechecked both builds, static, the per-save floating editor scenario, full world/RNG identity and both phone and desktop scripts on this merge. Also checked first-use consent, editing the tapped player, turning off edit mode, extra swipes, long and short names, and box-score pagination.

## 2026-12-13 · codex-qc-1213 through c85207f4d

- [Reproductions, original merge hashes, tested revisions and commands](qc-1213.md). Based on `17801f3ca`. The league fan breakdown now requires the current club to span the full comparison window. The selected phone subtab, filter text and wide fan tables stay readable. Use `node tools/check-fan-window-1213.cjs` on the built game.
- The first broad check found two failures in 151 titles on `3eda8d40c`. Focused replays passed for pitch calibration (4/4), sponsorship (7/7) and the separate high-school tournament identity check. Preserved all 4,814 incoming titles and added one. Also passed two builds, static, full new-game identity, the 252 Node tests and desktop/phone save and staff probes on the respective candidates. See the latest checkpoint in the log for wider coverage. Public Worker release lookup is still blocked from this environment.

## 2026-12-13 · codex-qc-1213 · f268ccff5

- The manual restore point now keeps its own verified body even if another tab saves next. Recheck state after async readback before any retry or change to the saved marker. See [the reproduction and verification log](qc-1213.md). Five receipt cases and both account guards passed. The earlier fan merge passed its five cases, 40 migration checks and the display checks at three widths.
- Integrated the six new school cases from 63a0cf92b in order. Use the last entry of the linked log for combined QA and public version status.

## 2026-12-13 · codex-qc-1213 · ec921621a and dc7529b0f

- On top of 63a0cf92b, school decisions now retire stale renewal and transfer buttons by school and issue date. Kept all incoming tests plus two new regressions. The [QC log](qc-1213.md) records the red/green save and school cases, 257 passing Node tests, the three viewport checks and the exact engine comparison.
- 183 distinct rule passes including 11-09b, 12-11 and the school and fan groups. Ladder save and rollback passed 76 browser assertions. The site package has 3,790 assets and five models. Public Worker version still unverified.

## 2026-12-13 · codex-qc-1213 · 5446732c0

- Main `f55605875` verified on GitHub. Compact headers now keep the date, club name and Trade readable with large negative cash. Cash and fan browser checks passed including 320, 390 and 1366. Node 257/257, build and static passed.
- `1a219fb37` isolates the detailed ratings change in #864 and #980. Same engine, two reference modes. Cold `임시복귀검수` 11/11 and `래더덱검수` 17/17. See [the QC log](qc-1213.md) for the frozen `dc7529b0f` audit, verified merges and remaining work. Public Worker revision unverified.
- `25770ee25` also fixes the four destinations in the old three-column Trade strip. The new cash display browser assertion turned green. Checked 52/52 real tab changes at 13 widths.

## 2026-12-13 · codex-qc-1213 · 9d79d256c

- Verified main `5c555d111` at 18:45. No engine changes since `dc7529b0f`. Public revision still unverified. Keep the [frozen audit and replays](qc-1213.md) separate.
- `fa96f7b61` restored the real walk-off and both result controls. `PS원자` 8/8 and `PS우승원자` 4/4. `5e95c1d7f` and `9d79d256c` restored eligible two-club trade cases. Both cooldown and delegation passed, plus `매물 조건` 3/3 and `트레이드검수 trade-sanity-1213` 2/2. All cold, 19 distinct. The 4,822 titles are unchanged. Cash-only offers were rare in the first-day sample, with no balance adjustment.

## 2026-12-13 · codex-qc-1213 · dd6fa506b

- Verified main `95d5053c5`. `9f304c68e` and `dd6fa506b` repair the no-rest, spring exhibition and winter preview controls for detailed ratings. Same game engine. Cold `감독회의검수` 17/17, `1071` 4/4, `창단 드래프트 준비 속도` 1/1. Browser setup 71/71 including Worker parity, winter onboarding passed both widths.
- See [the QC log](qc-1213.md) for 288 first passes and six corrected replays across all 294 remaining names from old shards 31 and 32. The 4,822-case audit is separate and still in progress. Public Worker revision remains unverified.

## 2026-12-13 · codex-ui-1213 · 644ddf7b8

- Integrated main `13f05b221`, including `fefa054a5` with both requested release branches. The UI branch includes P2 `6afc1076d`. Five skins, independent backgrounds, shared profiles, front office and analyst boards, roster, trade, winter actions and club-colour facility illustrations. See [UI rules](UI-FRAME.md), [checks and reproduced failures](UI-QA-1213.md) and [unpublished cafe notice](UI-NOTICE-1213.md).
- Builds, static, byte-identical engine, full world and main RNG matched. `11-09b` 40/40, `12-13 프런트` 5/5, `staff-ui 12-13` 1/1, `12-13 에디터` 2/2 and `cash-display 12-12` 1/1. The single `12-11w 기록 표시` failure in `12-11` passed after `9c7a609c0` supplied the missing formatter. The four original `코치` failures matched main exactly.
- Chromium desktop and emulated touch covered 122 routes per size, interrupted swipes, final list items, hiring, previews, purchases and map links. Fixed the 844px map legend and scroll destination, late portrait redraws and offer line breaks. Physical iOS and Android remain unverified. Local captures are excluded from git. The cloud network denied the public Workers manifest during the first rollout, so a Git push alone does not verify the live commit.
- `a2ab7cd57` is the last game UI change. After a runner timeout, `644ddf7b8` keeps the same interaction assertions and gives a map tap as much time as a facility link. Both sizes passed all 16 facilities. The offline gallery loaded 488 references to 481 unique captures. The QC merge `53ca074b3` preserves all concurrent controls and changes no site sources.
- `cc5342aa7` integrated `53eb530b2` before push. The defense list keeps the new batting-order column and sorting, position hints and shared condition symbols. Main provides all seven engine changes. Patch notes match main plus the one top UI entry, 815 unique IDs. Recheck `node tools/shot-lineup-order-1212.cjs` on both sizes when editing this table.

## 2026-12-14 · codex-ui-1213 · 77f736bd3

- The deployment jobs confirmed `fefa054a5968` and `767742d21090` against the live manifest. The subsequent `64bf0bcd3323` includes both. For the GitHub connector, query commit runs with event `push`. The default filter omits these runs. See [production comparisons and regression history](UI-QA-1213.md).
- `77f736bd3` corrects the loopback SVG MIME type. Four identical files failed to decode as generic bytes and passed as SVG. Packaged field, tab selection, sort, venue comparisons, both 18-page passes and photo controls passed on Chromium. No game source changes. Physical phones remain untested.
- Rechecked earlier controls on `767742d21`. Stock roster 1/1, `카페 11-28 뤼롱` 5/5 including season totals and recent rivals, and coach depth 17/17. The four initial coach failures were identical on main and on the renewals merge and passed individually on `edc84bd11`.

## 2026-12-13 codex-match-broadcast

- From 44e186125. 43b1b70b5 adds recorded defense, team calls, GM highlights, uniforms, crowds, ballparks, school practice and audio. c939ab6ad fixes foot contact and loading. f53ff572e isolates decisions from subsequent main draws. 9a41068bf covers 11 natural game situations. d6486d33f syncs close plays, scores and captions. cf58425a8 sets explicit reliever changes in the old 11-09zt test fixture.
- Read optional field plans in `g.pbp[k][24]`. Old records retain the fallback. 주요 장면 is the default. Players share a 3D face mesh with saved skin tone and body dimensions. Team art supports 20 clubs. The league size limit is unchanged. School grounds show practice with four umpires. There are no pitch logs for historic school tournaments.
- Both build targets, static, 79 targeted unit tests, WebGL (34 field checks and a full 88-play replay matching 5–6 runs, 11–10 hits and 1–1 errors), phone/desktop, 2D fallback, highlights, sound, cutoffs, title and roster checks passed. Passed filters include 중계 (42), 중계 수비 12-13 (7), 경기해설검수, PS원자, 사구, 11-09zt, 병살, 승계, 공별, 투수 정보, 견제, 수비 기록 11-22, 12-07b 해설, 11-09b, 12-11, 12-12 선수 특성3, 고교 운영, 신구장, 스폰서 and 유니폼. Three seasons (seeds 908–910) and 5,000 sampled games (918000–922999) yielded 5 triple plays, 696 rundown outs and 60 escapes on error. All 382,423 pitcher outs matched putouts by team.
- The fixed 1124 baseline is stale. Direct comparison against 44e186125 passed (c0740254, 1,511,372 calls). Existing failures also reproduced on base in 정상 RNG, 정상난수, 자책, 12-13 (review2-money), 창단 and 달력경기교육검수. The full unit set passed 284/289. Five require absent CI workflow files. Chromium used software WebGL and emulated screen sizes. No live deployment or device checks.
- 2026-12-13 follow-up on `codex-match-broadcast`, af4ac7c89. A scored homer shows the batting club, hitter, distance, exit velocity and launch angle. The same values appear in the five recent plays. Both views require a matching flight in `pbp[k][20]`. No save or simulation changes.
- Both builds, static, direct 1124 comparison to f567bc01e (identical engine), 39 focused unit tests, rule filters `12-07b 해설` (2), `타구 물리 11-24` (1), `12-11` (133) and `11-09b` (39) passed. Chromium highlights, 3D crowd and HUD checks passed after fixing open pitch history overlap. A local sample matched all 571 homers across 278 simulated games, including a 195 m outlier. No physical phone or live deployment tested.

## 2026-12-14 · codex-qc-1213 · 1a42b5bf3

- [QC history and verified production commits](qc-1213.md). Merged upstream through `830bfa42c`. The main game changes are `e5e42171c` (Asian quota re-entry), `f1f336344` and `df12a1f6c` (extension reasons), `88e69ae62` and `9a369ade1` (visible sorts and fast reversal), `6629ee21b`, `6030f77dd` and `2486cbeb8` (map, zoom and investment links), `7f8bce596` (department candidates), `8bcc85d06` and `1a42b5bf3` (inbox and closed menu state).
- A returning typed Asian quota player must retain existing ratings. The fix cannot recreate losses from earlier returns. Do not reapply the age cutoff to club-initiated extension offers. Agents can still initiate requests only through age 34. Check eligibility and active employment again before changing an OB's club.
- The frozen audit is on `dc7529b0f` (4,822 names). Keep first results, identical-engine retests and later-engine results separate. The current registry has 4,826. The same-output comparison uses `0edc14110` immediately before the department change. Compare the full new world to the incoming engine. See the dated sections in the QC log for commands and test counts.

## 2026-12-14 · codex-qc-1213 · 4282d0bfc

- [QC history and production checks](qc-1213.md). The release job confirmed `20ffee7d5cd7` on the live manifest. Integrated upstream through `93c7221a7`.
- On the game plan, scrolling now starts 200ms after reaching the visible edge of the cards. A held pointer that stops moving still tracks the card that will receive the drop. `a0dfa05b1` and `4282d0bfc` include touch coverage for the sticky tabs, decision bar and drag cancellation in both phone orientations.
- `e54bbd57d` checks the displayed avoidance rating. `9543d0360` covers the old and new Futures outcomes. Keep both rating modes. Frozen regression runs stay on `dc7529b0f` and updated tests are recorded separately. See the latest dated section of the QC history for exact coverage.

## 2026-12-14 codex-match-release

- Integrated main through `5bf4af97a`. See [the match branch](#2026-12-13-codex-match-broadcast) for the event fields and old-save fallback. A one-game recap keeps an inning-ending double play from the ninth on in a tie or one-run game. Replaying it reads the saved events without running the game again. The short matchup card shows previous at-bats and hits. The full commentary retains the opponent's home runs and strikeouts.
- `e98202a36` measures extra bases against normal relay speed. Reserve the maximum-effort direct throw for an actual contest. Keep both ratings modes in the Futures fixture. At `fd0f4f89c`, seed 921171 protects a runner held at third on a double and a rundown. For a natural 5–4–3 use 922357 after 922303 with the same clubs. Verify both with and without pitch logs. Compared with incoming main, the new world remains identical (hash prefix `c0740254`, 1,511,372 main draws).
- `c0b9132ce` holds the pivot cleat on the raised bag through the stretch, transfer and reaction. The 3D checks cover both glove hands. In a close-up from the saved game, the receiver turned through the play without losing contact. Fielding, reactions, 3D crowd, fallback, highlights, audio, HUD and mobile checks passed on software WebGL or the fallback as appropriate. Screen sizes were emulated. No physical handset test.
- `9e849d8e0` uses existing `G.sponAI[tid].c` contracts for active AI slots. Respect each sponsor's `s0` and `until`. An inherited contract takes precedence. Do not project new deals during playback. The broadcast and sponsor entries both remain in the patch notes.
- The [Korean cafe article](../cafe/2026-12-14-patch-notes.md) follows the simulated Seoul–Incheon game on April 1, 2026. The three viewing modes showed 13 / 72 / 376 pitches in this game. The owner posts to the cafe. The [posting kit](../cafe/2026-12-14-cafe.zip) has eleven full-size stills, cover choices, editable copy, preview, script and captions. Keep the video separate. The deployed app has the short note `2026-12-14-broadcast` with one 44,920-byte image. The media in `docs/cafe` stays outside the site manifest.
- The [40-second game cut](../cafe/2026-12-14-match.mp4) and [Korean script](../cafe/2026-12-14-script.txt) use the same game. Added score graphics, camera cuts and game sounds. No recorded narration. H.264/AAC, 1080p30, 1,200 frames, -15.9 LUFS and -1.1 dBTP. Continuous decode, three browser viewport sizes, five seeks and 31 frame comparisons passed. SHA-256 starts with 487d6ebdc926. The two optional stills outside the kit are the score graphic and a contract test.
- Both builds, site, static, main-relative identity, 91 targeted unit tests and a replay with the saved game unchanged passed. Rule groups passed for 중계 (42), 11-09b (40), 12-14 스폰서 (3) and 스폰서1213 (7). Earlier in integration 12-11 passed (133). The media kit is outside the site build. The owner will upload it separately.

## 2026-12-14 codex-mobile-1214

- UI through `fe4aad920`, main `8c613cb07` merged in `028749a47`, profile checks `bc54ac609`. The team skin keeps dark navigation and tints the title, selections and primary action. Presets, custom colours and photos persist independently. Phone roster, FA, trade, filters, hints, player comparison and uploaded cap marks follow [UI-FRAME](UI-FRAME.md).
- Both builds, static, identical engine and full new-game/RNG comparison passed. Filtered checks passed during integration for 구단 색 (4), 구단 로고 (1), 구단 주색 변경 (1), cafe-1213 (1), 선수 명단 (1), 트레이드 힌트 (3), FA 결정 기한 (1), FA 최종 (3), 12-11 (133), 11-09b (40), family-fix 12-13 (2), 12-13 프런트 (5), 12-14 카페 (2) and review11 12-12 (6).
- Browser suites passed after correcting star taps, stale hint dismissal, FA name targets and outdated selectors. The final 1366/390 smoke pass covered 27 checks including renewal buttons, end-of-list gestures, inbox swipes and box scores. See [QA and FA proposal](UI-QA-1214.md) for 210 frame checks, phone gestures, logo fallbacks (18 of 10,640), the January cash question and seven closing-date cases. No FA rules changed. Verified on Chromium and WebKitGTK. Physical iOS remains unverified. Branch handoff only.

## 2026-12-14 · codex-qc-1213 · 874de4716

- [QC history and confirmed releases](qc-1213.md). Production served `1f38df0d3358` before the sponsor and broadcast changes. The sponsor screen fix `874de4716` restores 전체 after a retired group loses its final contract. Keep the exact attendance threshold on offers, signed deals and receipts. Keep the offer grid within its panel, including narrow landscape (`1aa00a4e7`). Read the latest checkpoint for integration tests.
- The club in seed 121301 can win before the first settlement. Its 30-day sponsor rewards are distinct from Nov 10 bids (`73e44b726`). Recovery checks distinguish a player's own rating from club facilities (`436fb8036`). Contract transfer tests keep the trade ledger through Jan 1 (`4b4dd2bd4`). Ladder tests include both old and new first-base and relay timing under legacy ratings, as well as the untouched default series and complete holds (`ec02ff3be`).
- Continue recording frozen `dc7529b0f` first attempts separately from newer-engine checks. A pass on a later build does not alter an earlier result.

## 2026-12-14 codex-roster-pins-1214

- The earlier phone and skin branch landed in `6cb558b63`. Deployment verified `d86f7a22a26b` after the scout merge. This follow-up includes main `c47347850`.
- `62afbbe9c` keeps the visible phone header, home budget and satisfaction group counts in place. Fan mail and gallery links use the identified player in single-player posts. `2bee465bb` adds optional PC 목록 → 클래식, with device-local preference, grouped rows and unchanged default. See [UI QA](UI-QA-1214.md).
- Both builds, static, byte-identical engine, full newGame/RNG, 선수 명단 (1), 팬 게시판 여론 투표 (1), 카페 11-27 동명이인 기록 (1), 카페 11-25 선수 화면 (2), QC 12-14 스폰서 (2), 12-11 (133) and 11-09b (40) passed. The first 12-11 process was interrupted by a runtime restart.
- Chromium passed 210 frame checks on the phone fixes and 16 interaction flows on the combined UI. Fixed a missed gallery link and retested 클래식 with an unambiguous filter button and the same injured player before and after reset. WebKitGTK passed the phone pin, home budget and fan link checks. Inset and toolbar movement were simulated. No physical iPhone was available.

## 2026-12-14 · codex-qc-1213 · 6b67e6acf

- [QC history, verified production commits and reproductions](qc-1213.md). The previous sponsor merge reached production as `c47347850b6a`. Follow the current `main` and check its version before comparing a running game.
- `6b67e6acf` fixes an entry overflow introduced with ten-pitcher emergency registration. A normal 29-man entry with nine active pitchers should survive a load and an opponent's emergency unchanged. Keep the actual staff minimum for the depleted team. Run `ONLY="순연·투수 12-14"` and `ONLY="에디터 안전 12-13"`.
- `12afcaca8` keeps a marked FA poll linked when the board drops it after four more polls. It also guards stale board actions. Run `node tools/check-mobile-club-1214.cjs inboxNames`. `23f9a0664` keeps sponsor history on the full-width table when the current filter has no offers. Budget coverage uses phone home and PC trade.
- Frozen results on `dc7529b0f` and subsequent replays are counted separately. A partial group interrupted at 04:00 UTC had no completed lane.

## Colours 1214

Branch codex-rating-colors-1214. The colour picker for players and staff defaults to 이전 색. Keep explicit choices across skin changes and preserve the 20–80 display. Game settings provide grouped tabs and 기존 보기 with the same controls and retained drafts. Phone classic rosters in 0308da577 use independent preferences, group labels and 2군 badges. See [UI rules](UI-FRAME.md).

- Both builds, static checks, identical engine to 326f36b2c, full newGame and main RNG match. Rule groups 12-11 (133), 11-09b (42), stops, name entry, scale and coaching passed.
- Run check-rating-colors-1214.cjs, check-settings-tabs-1214.cjs and check-mobile-club-1214.cjs phoneClassic from tools after building. Settings and roster flows covered 1366 and 390, with roster edge cases at 320 and 412. The packaged settings draft test opens the game before editing. One image wait timed out and passed on retry. WebKitGTK covered ratings and pinned cells. Physical iOS is unverified.

## 2026-12-14 · work · b83da0d56

- Runtime through `d401224a3` on `64bf0bcd3`. Shared roster queries, season totals, lineup search and rollback. Reduced AI trade and Futures work, adjusted the calendar delay and queued one follow-up autosave. No history or format change. See [measurements and all filters](perf-1214.md).
- Both builds, static, 260 module tests, full new-game comparison and `FULL=1` same-output vs the old engine passed. Identical year-end saves and RNG at 1, 10 and 20 seasons. Desktop and mobile Chromium, calendar, slots, transfer, save failure and queue checks passed.
- Filtered rules passed 1,000/1,001 distinct titles including `11-09b`, `12-11`, `성능 12-14`, `트레이드`, `훈련`, `라인업` and `PS원자`. One old checksum under `정상 RNG`, `선발 순번` and `퓨처스`, plus the default November world hash, fail identically on the old engine. The captured Futures game and subsequent draw match. Full unfiltered suite and physical devices untested. No deployment.

## 2026-12-14 · work · 9da9ff473

- Merged production `326f36b2c` and the subsequent UI changes in `b04460a0d`. Kept both sets of core modules, rules and patch notes. `99757d78b` exposes only the original default handler to Wrangler. Local workerd rejected the exported constant `ALPHABET` on startup. Same bindings, routes, cron and storage schema.
- Both builds and static passed. The last UI merge did not change the engine bytes. Direct 1124 comparison (1,511,372 calls) and `FULL=1` against the production engine passed all 24 checkpoints. Seed 11/22/33 took 104/106/107 s vs 139/134/137 s to next opening. Rules passed `성능 12-14` (14), `11-09b` (42), `12-11` (133), `트레이드로 떠났다 돌아온` and `상무 복무 선수의 재활 기간`.
- Passed 51 site, save, server and lineup tests, save queue, 3D retry/playback, Wrangler 4.173.1 dry run and local KV, D1 and R2 round trips. The public Worker URL is blocked from this environment. Check the existing deployment job's live manifest result. No physical phone test.
- The final same-origin Chromium upgrade from `b04460a0d7b2` to build `55844063656cf16a` kept the 12-club May 2046 save through Continue, autosave and a second cold load. Desktop and phone menus, rating colours (1366/390/320), settings tabs, `phoneClassic` and four rating rules (waivers, historical trades, medical coaches) passed. Only HTML, engine, UI and title changed among the 3,814 manifest files.

## 2026-12-14 · work · 2035312ea

- Added the session-only editor finder (initial shortcut superseded below), movable pin, recent targets and reviewed multi-player fatigue, morale and recovery actions. Uses existing consent, online locks and edit transactions. Fixed live revert and staff targeting.
- Both builds, static, ONLY="에디터" (45/45) and tools/check-editor-finder.cjs at 1366×768 and 390×844 passed. The default foreign-market fixture expects dfe8b663, while both this build and clean 319c86af6 give c0740254. Engine files match byte for byte. FOREIGN_MARKET_BASE_ENGINE pointing to the rebuilt 319c86af6 passed the full newGame and main RNG comparison (1,511,372 calls). No deployment or full suite.

## 2026-12-14 · work · 98910ef53

- Integrated production through `10dd7595db77`. Shift+E edits the current target and Shift+F2 opens the finder. Ctrl+Shift+E still opens the schedule. Profile → 편집 → ⋯ keeps the old table shortcut. First use and Tools both offer an export before changes.
- Review and exclude pending edits, confirm presets, keep typed values on errors, and guard staff undo by identity. Added club section navigation. The movable pin, recent targets, and undo history are session-only. Undo does not clear the save's edited flag.
- Both builds, static, `에디터` 46/46, `11-09b` 42/42 and `12-11` 133/133 passed. The latter ran before the last production integration. Rebuilt `10dd7595db77` matches the new-game state and main RNG (c0740254, 1,511,372 calls). The original November fixture is stale as reported above.
- Chromium passed `check-editor-1206`, `check-editor-finder`, `check-editor-release` on the packaged site (320–2560px), `check-review2-records-1213`, `check-save-tabs-1213` and `check-save-queue-1214`. Use the deploy workflow's release.json check for production. No physical-device test, full rule suite, or usability study.

## 2026-12-14 · codex-qc-1213 · e8d3e67eb

- [Detailed QC notes, deployment checks, inputs and historical failures](qc-1213.md). The previous merge reached production as `3366e4a2eee8`. The original 4,822-scenario audit uses a fixed older revision. Record any replay on the actual revision separately.
- `e8d3e67eb` restores the live DH view in suspended-game snapshots, including old detached copies. Use `twAs` when crediting a departing two-way player's batting line. Keep pre-suspension stats once for the original club and replace an ineligible player on resumption. Previously finalized records and generated schedules are not reconstructed.
- `f29a62c9c`, `f836de69b`, `62a73fb54` preserve dates and matchups, balance the split leagues at 72 home games, and exchange whole series to shorten long expansion trips. Covered 308 calendars, all 91 shared-park placements at 14 clubs, and 190 placements across nine rotations in the 20-club divisions. See `QC 12-14`, `12-10 양대 리그`, `12-10 확장`, `서스펜디드` and `이도류 11-27`.
- `c6f760b8e` hides the next game derived from a still-held final result. The engine's tiebreaker must stay scheduled. For the visible and held states run `tools/check-calendar-counts-1054.cjs`, `달력경기교육검수`, `tiebreak-1212` and `PS스포일러검수`.
- Integrated performance, editor and home history updates through `ccb113b85`. Ran both builds, site packaging, static, new-game and three-seed comparisons, 317 unit tests, `11-09b` (42) and `12-11` (133) on the final engine. Rechecked home, calendar, two leagues, two-way player, save queue, cross-tab recovery, editor, settings and roster changes in Chromium across the integrations. The registry reached 4,903 tests. The frozen backfill and a full run against the later rules remain separate from these filtered checks. See the dated QC log for exact revisions and limits.

## 12-14 · Reserve list
- roster-depth-1214. The reserve count on the 1군 footer opens 전체 at 2군 under the active filters. 전력 구성 opens the matching reserve section. Default order and legacy switch in UI-FRAME.md. No engine, assignment or save changes.
- Built page and engine, static clean. 390/1366 depthFlow, phoneClassic and classic passed. Checked the boundary, jumps and legacy switch at widths 320/390/768/1366/1728 in Chromium. No physical iPhone check.
- Follow-up for cafe 961/962: customWatch covers overseas position filtering, player and report clicks, trim labels and saved mobile columns. Cap usage feedback is separate. No AI spending changes.

## 2026-12-14 · work · 0a52ebbed

- Editor update in ff52b431b, c1a79487a, 4f3ffaf41, c576235e7, d55291167, e5cf5c862. Shift+F2 or the pinned pencil opens one picker. The back button and Escape restore a hidden draft. The player summary links the real hidden values, selected grievances, service status and team budgets. Search portraits render after matching and cannot replace contract inputs. Checking the summary leaves the save eligible. Applying competitive changes or enabling global reveal still flags it.
- The adapters edit existing overseas records and high school rosters. Overseas teams have strength and player edits. Salaries appear for an active editable contract. School cash is the director's current account or the opening balance before taking charge. Preserve the read-only roster lookup, stable IDs for undo and club/coach identity checks.
- Both builds, packaged site and static checks passed. Filtered rules passed for 에디터 (53), 12-11 (135), 11-09b (42), 병역, 불만, 대출, 해외 복귀, 외국인 교체, 고교 운영 and 고교 부원. The first two groups ran before the coach-cycle merge. A coach promotion and stale undo check passed after c399d04ea. The roster merge has the same engine bytes.
- Chromium passed check-editor-world, check-editor-finder, check-editor-release, check-editor-1206, check-editor2-1208, check-editor-bulk-1212, overseas cards and ability checks, save tabs and review2 records. Tested widths from 320 to 2560, rotation, a reduced visual viewport and touch gestures. Both reserve and watch-list profile routes passed on the roster merge. Physical phones and first-time user testing are unverified.
- Checked all 4,473 indexed overseas and amateur records for identity, affiliation and a read-only round trip in one save. Simulated an edited 2026 season through January 1, 2027 with a midseason reload. Verified 44 new schools and 616 first-year members at rollover, plus an edit and undo on a new student.
- check-same-output matched bd6b252a5 for all three seeds and five stages through opening day +40. The merged roster build also passed depthFlow, customWatch, right-click and long-press, the pinned editor across five screens and a 915 x 1179 one-panel check.

## 12-14 · Preset tone
- skin-neutral-1214. Test the local 색감 switch, contrasts, preview, device storage and geometry via tools/check-ui-skins-1213.cjs. No engine change. Menu indication uses inset lines to preserve layout.

## 2026-12-14 · codex-qc-1213 · 5e1e53c88

- [Reproduction, rollout log and prior fixes](qc-1213.md). The previous merge reached production at `9fe230e1008a`. The audit of the older `dc7529b0f` registry is separate from the current release checks.
- `5e1e53c88` keeps a head or Futures coach's internal promotion and public market listing tied to one person. Search and the hiring list must show the same offer. Close the market row on either hire. Do not remove a namesake. Keep a signed successor reserved through installation, even if he becomes eligible for a different internal deal. The migration removes stale unsigned offers. Existing simultaneous manager contracts are left intact.
- Run `코치 순환`, `내부승격`, `카페 12-09 리아네트`, `11-09b` and `tools/check-coach-promotion-1214.cjs`. The browser check follows the market ID to confirmation at 1366, 390 and 320 px.
- `71bdd5986` adds a separate detailed-ratings overseas season trace while keeping the 953-draw legacy check. `2cfa3f6b7` tests the population setting across the title menu, first save and Continue. Both are test-only changes.
- Integrated through `f6d1c1052`. 235 distinct rules on the combined engine, 317 units and 15 same-output checkpoints passed. Final coach cycle and migration replays passed. `db2a14812` ensures the carry case has at least one unsigned candidate and tests retirement. `a2c970aea` waits for the exact manager mail row. `3ebeeaa40` checks both active tabs on the repainted overseas card. The combined rule inventory is 4,917, separate from the frozen 4,822.

## 12-14 · Pre-appointment club roster
- club-preview-1214. takeClubPreview records player IDs after real swaps or shuffle on the preview copy. The dialog reads those IDs from the matching winter or file world. No claimTeam while browsing, no change to payroll, draft or swap rules.
- check-take-squad-1214.cjs passed at 320/390/1366 including a shuffled appointment with 75 matching players. No physical iOS check. Weak start shows the pre-adjustment team.

## 2026-12-14 · work · 0508710be · mobile editor

- The mobile pencil opens the current target or finder. A second tap uses the normal close and draft guards. The menu shortcut remains available. The display choice in settings is stored on the device under `fronttime-editor-entry`. Existing consent, difficulty and online checks still apply.
- Both builds, the packaged site and static checks passed. The engine matched upstream byte for byte after merging 4e0978476 in 731799502. Rules passed for 에디터 (53), 11-09b (42) and 12-11 (135). The editor-lock, 12-13 에디터, scenario startup and logo filters passed separately.
- Chromium passed the editor finder, release, world, top bar, budget, mobile club, 210 frame cases and 22 scrolling cases. The budget and inbox checks now use the current phone home and PC sidebar. Extra touch runs covered 103 toolbar layouts, rotation, preference reload and the new 16-team scenario at 320, 390 and 844px. Physical phones and native keyboards remain untested.

### New game presentation · 12-14

Photo / previous at the top of new game. Covers the mode cards, scenario difficulty filter, round-two order hints and live founding order strip. No save or simulation changes. tools/check-start-view-1214.cjs exercises both layouts, reload, league16, order changes and opening the draft.

## 2026-12-14 · codex-qc-1213 · 1cc918d47

- [QC log, deployments and reproductions](qc-1213.md). The preceding merge reached production at `071c339a9509`.
- `1cc918d47` fixes Continue for new clubs outside the founding ten, renames and a newer tab’s committed slot. Use the same source for the name, date and destination. The founding list is a fallback for missing legacy names. Leave the body, active slot, revisions and writer lock alone.
- `a8c86b425` strengthens the September rookie test on a legal roster. The same rookie must remain after nine idle days and leave on day ten. A forced roster cut or a previous appearance can no longer decide the result. No engine or save-format changes in this group.
- Run `tools/check-resume-club-1214.cjs`, `tools/check-save-tabs-1213.cjs` and `tools/check-save-safety-1213.cjs` after building. Both name failures reproduced on `942da0509`. All three checks passed at 390 and 1366 px on `1cc918d47`, along with static, starting state, RNG, 317 unit tests and 30 additional legacy and custom name cases.
- Verified `12-05 확대 엔트리` (2), `league16 12-14` (1), `구단 이름` (15), `11-09b` (42), `12-11` (135) and the byte-identical engine vs `bc5718cd0`. On the separate earlier snapshot, 4,356/4,822 titles are accounted for at this checkpoint, with passing replays for all 23 exceptions. Remaining 466 and long-play checks are pending. Browser tests used disposable Chromium saves.

## 2026-12-14 · work · Calendar speed and large saves

- `79a4bfe65` plus integrations through `9cb5b1dbf`. Optional fast calendar, worker mode with day checkpoints, verified reuse inside complete saves, narrower playoff and signing backups and scoped roster/staff caches. Fixed approval dates and native random-sort drift in repeated Chromium runs.
- See [measurements and verification](speed-1214.md) for revisions, all rule filters, reproduction and limits. Both builds and static, new-game state/RNG, same-output, `빠른 진행 12-14`, `12-11`, `11-09b`, staff market, 39 recovery cases, save tests, desktop and mobile Chromium passed. Rechecked affected cases after integrations. Large worker transfers can be slower. Physical phones and the unfiltered rules remain untested.

## 2026-12-14 · codex-qc-1213 · bb79df386

- The `dc7529b0f` snapshot is complete. [Rule audit](qc-1213-rules.md) lists all 24 exceptions with their original rows, exact filters and passing replay revisions. Of 4,822 unique titles, 4,798 passed in the snapshot. All 24 others passed separately on later revisions. Keep those figures separate when comparing with a newer build.
- `bb79df386` strengthens the existing `FA 미계약 선수: 12월` check. All 14 otherwise available players in the reproduction were covered by the public tryout hold. Verify one blocked contract, then release a player from another club after publication and actually sign him. Also verify real FA offers in December and again on Jan 1. No game code changed.
- [QC and release history](qc-1213.md) records `b341f9e48` in production. `0557bc654` kept the Continue correction. Checked expansion and original saves on its split calendar site. For each, all three speeds produced an identical week, saved state and next draw. Retested the save worker, tabs, recovery and writer locks in disposable profiles.
- `bb79df386` passed the cold FA test, `12-13 트라이아웃 신청자` (1), `빠른 진행 12-14` (9), `성능 12-14` (14), `11-09b` (42), `12-11` (135) and 317 units. Builds, static, baseline and packaging passed on the identical upstream game source. The newer registry has 4,927 titles. Its complete run is a separate snapshot, pending at this checkpoint.

### Savant 1214

See also [staff opinions and manager conversations](#staff-talk-1214).

- 2026-12-14 · `savant-report-1214-ready` through `aa26e2d26` on `c2fa5fa42`. Player 분석 still opens the original view. Its optional 서번트 리포트 compares two players or seasons from the regular-season ledgers. Only the view persists. Switching saves clears the comparison. No engine, save or pitch collection changes. Tracking covers selected plate appearances. No rating fallback, xERA, extension or pitch run values.
- Both builds and static passed. Rule filters `12-11` (135), `11-09b` (42), `선수 분석` (7), `백분위` (11), `투구 지표` (4), `세이번트 투구` (3) and `기록 출처` (6) passed. The old pinned foreign-market world hash differs on main too. The engine file and fresh world with RNG matched a clean main build via `FOREIGN_MARKET_BASE_ENGINE`.
- Checked 10,017 metrics on 608 player seasons, plus 1,099 pitch-type rows. With 90,000 additional unrelated archive rows in a local fixture, two-year rendering went from 4.16–4.45 s to 0.26 s. Missing pitch ledgers stay empty. Browser tests cover 1366×768 and 390px, Korean composition and seven skins. 390px WebKitGTK passed. No physical iPhone test.
- `check-savant-report-1214.cjs` passed on both widths after fixing the test schedule to handle injuries and retain game records for the spoiler check. `check-ui-frame-1213.cjs` passed both widths for player bat/pit/foreign/story and roster status. The QC merge after these checks changed only docs and unrelated winter FA tests.

## 2026-12-14 · codex-qc-1213 · dc417a281

- [QC release log](qc-1213.md) records the live match for `c2fa5fa42`. Its separate 4,927-title snapshot is in progress. The first 308 titles had two failures. #1034 and the deferred game now pass cold with the real draft action dependencies (`7a6870eea`) and controlled match failure after emergency registration (`89d57db26`). The final-day retry also passed.
- `41309349c` lost the closing line of the knuckleball test during integration. The normal syntax check passed, but the nested test body no longer compiled. `dc417a281` restores that line. `dc0826ba9` tests the decoded body without requiring a build. All 4,929 titles register exactly once across 32 lists. Engine bytes are unchanged.
- Passed both builds, static, clean upstream world and RNG, 317 units, new pitch and 16-club tests, `11-08g`, `11-09k`, `11-09b` (42) and `12-11` (135). Checked Savant at seven widths, pitch playback at four and real pitch editing with undo and slot reload at 1366, 390 and 320 px. See the log for exact filters and revisions. Separate checks on inactive pitches and camp-learned pitches after editing are in progress.

## 2026-12-14 · codex-qc-1213 · c241831f2

- [QC record](qc-1213.md) includes the live runner repair at `facc4a001`. `c241831f2` now uses only active pitches for sinker, splitter and knuckleball effects. It also keeps edited camp repertoires within the existing cap and their usage at 100%. Preserve legacy oversized editor lists. Reordering and reducing them remains possible. New additions beyond the cap are blocked. No save rewrite on read.
- Four previously failing cases passed cold with `ONLY="QC 12-14 구종"`. Passed both builds, static, clean upstream new-game state and RNG, 317 units, `구종` (28), `투구 엔진` (10), `노화` (13), `땅볼` (16), `11-09b` (42), `12-11` (135). There are 4,933 registered rules at `48d903ec4`. The separate 4,927-title snapshot is still in progress.
- `48d903ec4` explains the old lists in the player popup. Use `node tools/check-editor-release.cjs` after building the split site. The PC and phone checks cover a real editor reorder, active effects, saved weights and undo. Also tested the standalone build with four new pitch types and the 16-club Continue slot at 1366/390/320 px.

## 2026-12-14 · codex-portrait-uniforms-1214 · fee7c2e9a + 90ea89914

- [Portrait guide](PORTRAITS.md). Keep a player's slot through school, signing, transfer, retirement and staff jobs. Resolve the cap and shirt from current employment. Honour optional appearance presets, explicit face choices and uploaded photographs. Field staff wear team kit. Office staff keep civilian clothing or a neutral alumni portrait.
- Both builds, static checks and Chromium passed. `check-portrait-uniforms-1214.cjs --all` ran on standalone and split builds at 1366 and 390. The expansion save covered 20 clubs, 153 schools, 45 colleges and 104 overseas clubs including six Australian market teams. Checked all 294 field staff on the 98 active overseas rosters and all 40 staff editor choices. Two contrasting kits passed the cap, shirt, centre-face and wall checks on all 1,711 list cells and all 1,711 large cells in each build. Six viewport widths passed a separate visibility and school relationship navigation check.
- Rule filters passed individually. `얼굴` 14, `cafe-1212` 4, `로고` 11, `코치` 192, `해외 복귀` 24, `12-11` 133, `11-09b` 42, `유니폼 12-14` 3, `고교4단계` 3, `역수출` 3, `외국인시장 11-24` 9, `#1068 관측왕복` 1, `고교 감독` 13 and `외국인 교체` 10.
- Passed face, cooldown, school age, FA, coach, scout, staff HD and controls, foreign market photos, crest, logo crop, badges, kit, editor, club navigation and broadcast redraw checks. The native crest guard kept 18 unsafe placements. The integrated path now uses centred photos of those ten people and passed both sizes. The Nov 17 face fixture also failed on the base build. Compared 352 identical people and all eight assignment maps before refreshing it. Repeat snapshots were identical. The pipeline now decodes all large PNG and WebP portraits.
- The default `check-foreign-market-baseline-1124.cjs` hash was stale on unmodified `319c86af6` and failed identically here. Kept its constant. With `FOREIGN_MARKET_BASE_ENGINE` set to the engine built from that commit, complete new-game state, 1,511,372 RNG calls and the next draw matched. Filtered rules only. No live deployment.

## 2026-12-14 · codex-portrait-uniforms-1214 · 2aa95328e

- [Career portraits](PORTRAITS.md). Added 1,764 fictional photos, civilian staff, age and variation guides, holds for returning players and assignments that survive changes of role, school or country. Preserve manual photos and saved slots. Automatic department duplicates and previously unsaved college or overseas choices can change once.
- Both builds, static, exact face fixture, editor, foreign market, staff HD and Chromium career and uniform checks passed. Standalone and split builds covered 322 kits and 3,259 wearable cells at two sizes. The 20-club sample used 643 player photos for 1,116 combinations and 276 staff photos for 540 combinations. Lookalikes remain possible.
- A local daily run from 2026 to 2034 sampled 41 rosters and 529 transfers. No player changed face or shared the exact slot and variation on an active roster. Same-club source reuse occurred in 405 of 29,863 observations. Separate tests covered 15 school cohorts, 20 years of offices and 32 international seasons.
- Filtered rules passed for 얼굴, 장기 얼굴 12-14, 유니폼 12-14, 프런트, 스카우트, 코치, 보직, 로고, 고교 감독, 고교4단계, 야구부 창단, 지도자 세계, 해외 구단, 해외 복귀, 외국인 교체, 외국인시장 11-24, 대체 외국인, 역수출, 11-09b, 12-11, 12-12 editor-lock, 프런트컵, 컵·래더 덱 and 검수 #985 해시충돌.
- Two issues reproduced on 319c86af6. The stale default world hash still fails. Direct comparison against that engine passed for the entire starting state and RNG. The local cup test passed player flows but could not find the admin cup tab after the shell moved the buttons. Admin steps after that remain unverified. No deployment.

## 2026-12-14 · codex-portrait-uniforms-1214 · 6743fd2d3 + 2a4f5572b

- A 20-season domestic run found a manager and a returning coach sharing a photo in season 12. Reserve the appearance of staff between jobs. In separate 20-season staff rotation tests, 1,033 rehires at 10 clubs and 2,049 at 20 clubs had zero identity changes or duplicate combinations.
- Integrated ratings and winning school coaches through `1197e6d48`. A market ID now carries the school identity. Verified the same slot at school, on the hiring list and after an AI signing. The club kit changes at signing.
- Passed both builds, static, the exact upstream world and RNG comparison, 16 photo units, the 352-case fixture, split career and uniform checks, and filters 얼굴, 유니폼 12-14, 장기 얼굴 12-14, 11-09b, 12-11 and 살아있는 야구계 12-14. The owner requested production. The current deploy workflow runs on main pushes and checks the live release commit. The older manual Wrangler guidance predates that workflow.

## 2026-12-14 · codex-portrait-uniforms-1214 · 8a99bb779

- Production [run 49299395068](https://github.com/kkhkkh20-bit/front-office/actions/runs/49299395068) confirmed `17b4799dca59`. Follow-up covers school graduates, including free agents and players abroad. Prefer another photo for a new pupil once all 33 variations are occupied. Preserve saved choices.
- A 20-club draft stress test keeps 1,116 active players, replaces 180 by draft and moves 80 each year. The version retaining every unsigned tryout reproduced one same-club collision at year 60. Rerunning with the new allocation passed 100 annual cycles both with regular tryout expiration and with the backlog. Each tracked 19,116 players and 8,000 transfers with no simultaneous exact matches or replacements. This tests roster turnover only. Similar faces can still occur.
- Both builds and static checks passed. The engine is byte-identical to `17b4799dc`. Two focused browser cases in `check-portrait-careers-1214.cjs` failed on that release and passed with the fix.

## 2026-12-14 · codex-portrait-uniforms-1214 · bf268f37a

- Production [run 49302306679](https://github.com/kkhkkh20-bit/front-office/actions/runs/49302306679) confirmed `cd65a461a70d`. Added 36 civilian portraits in slots 576–611. The old 20-club test reached a three-season minimum before reuse at 100 years. After adding the reserve, 1,200 monthly checks per league gave a minimum of five seasons with 2,347 people at 10 clubs and 2,604 at 20. The first 20 seasons matched the previous release. Existing office assignments survived reloads of 2046, 2066 and 2108 saves.
- Both builds, static, standalone career tests and all 36 new photo guides passed. No changes to the engine. In a separate 100-year field staff turnover test, 5,211 rehires at 10 clubs and 10,446 at 20 had no simultaneous duplicates or changes to returning staff.
- The daily simulation started before the staff fixes. From 2026 to 2046 the league expanded from 10 to 11 teams. At 101 checkpoints, 3,731 distinct players and 1,361 observed moves had no changes of identity or simultaneous exact player matches. Same-team source reuse was 2,445/76,993 observations (3.2%). The one returning coach collision was addressed in `6743fd2d3`.

## 2026-12-14 · codex-qc-1213 · 822cbc72a

- [QC history](qc-1213.md) records `30e2bc0bf` in production. `1717e219b` exercises actual AI roster shortage after emergency help is exhausted and the next-day recovery. `4a2323b6a` loads real visibility helpers in the calendar checks. The first 616 titles in the second snapshot had five failures, all with matching passing cold replays. The full audit continues.
- On ratings S1, `d64079b5c` uses the same scouted grades in the profile, compact sheet, radar and broadcast. The chart uses the displayed km/h and an active pitch. `efb59c7e0` prevents leadership or personality writes on player-detail reads. `822cbc72a` uses the visible average speed to rank strengths. No simulation or save migration changes.
- Verified 252 players on two scales with two report modes, 24 actual profile opens, 50 frame checks, pitch playback, two-way scouting and 679 plate appearances. Reproduce with `node tools/check-ratings-s1-1214.cjs index.html <output-directory>`. The tests cover hidden grade changes, exact and historical velocity rounding, scale changes, inactive pitches, strength rankings, fielding and data purity.
- `0f7b102dd` passed static, both builds, clean upstream world/RNG, 317 units and `살아있는 야구계 12-14` (1), `고교 감독` (14), `QC 12-14 코치 순환` (3), `12-14 능력치 S1` (1), `투수 정보` (6), `시리즈달력검수` (10), `11-09zn` (10), `11-09b` (42), `12-11` (135). The engine matches `1197e6d48`. The registry now has 4,936 titles.

## 2026-12-14 · codex-qc-1213 · 0404f9716

- [Owner's list of changes](qc-1213-list.md) · [QC log](qc-1213.md) · [Rule snapshots](qc-1213-rules.md).
- `bdc2a5681`, `50d583867` and `36e6dda40` align both recruiting explanations with the existing one-time prestige rule. Keep limits and dates visible. Check all displayed chances before, during and after fee relief in `tools/check-hs-heritage-ui-1212.cjs`.
- Integrated staff and player portraits through `3014ad014`. Both builds, static, the upstream world/RNG, 317 units and 210 distinct filtered rules passed. The QC log gives the filters. Both portrait checks, school recruiting and history, 20 player frame routes, ratings, 24 profile opens and the 252-player comparison passed. Follow-up needed for retained reports and the unobserved-player comparison on the last line of the log.

## 2026-12-14 · codex-qc-1213 · e64239239

- [Change titles](qc-1213-list.md) · [Test results and main releases](qc-1213.md) · [Rule snapshots](qc-1213-rules.md). Release `d9ed61f65` verified at 14:11:52 UTC.
- `209bd6a0f` and `7e5da9e98` use recorded grades for former players, leave unknown speed and role unknown, and compare the grades visible on either scale. Trade sorting, the roster, pregame and comparison share the report. To repeat, run `node tools/check-ratings-s1-1214.cjs index.html <output-directory>` and the rule filter `국내평가검수`. No save migration.
- Passed 317 units, 221 distinct rules, initial world/RNG, three seeds through opening + 40, both comparison layouts, roster, trade, two-way, match entry and player cards. `fe295e0de` restores the retirement notice fixture. `e64239239` checks real prospect stars at four sizes. The separate 4,927-title snapshot still has work pending. The next 20–80 issue is the amateur card's scale and upper bound.

## 2026-12-14 · codex-roster-studio-1214 · abb03e2a8 + dae7e67e0 + b4d09ff99

- [Creator guide](roster-guide-1211.md) and [round trips](roster-studio-1214.md). Save an edited roster as a new-game copy, combine selected players from Excel and another save, paste one player's seasons, merge clubs, share portable files and reuse visuals. Late photos now update in place while editing. Only fictional test data.
- Builds and static passed. Passing filters: 로스터 제작 12-14 (22), 기본 선수 목록 (1), 엑셀 (23), 패치 파일 (1), 구종 (28), 시작 전 우승 (4), 통산 WAR (3), 12-10r (2), 12-12 roster-easy (14), 11-09b (42), 12-11 (133), 스태프 사진 (3), 사진·로고 (2), 사진 묶음 (4), 보직 (40). Direct comparisons against 319c86af6 matched the initial world and RNG, plus three seeds through opening +40.
- Chromium at 1366/390/320: offline HTML, all three start seasons, 1,080 synthetic images, local hub worker (7 tests and 63 requests), old Excel plus edited save across ten human clubs, workbook import after third-party edits, undo and repeat start. The old Excel plus save case fell from 722 candidate differences to one intentional player edit. The imported 213 games, 3593 outs, 30.2 WAR and one 2026 title survived a reload and play through opening 2028. Editor 1206/1208, bulk, picture, guide, crop and delayed portrait controls (18 player and 26 staff checks) passed. Packaged site (dae7e67e0331) passed after using the lightweight title entry in both test visits. A standalone screenshot timed out once and the full standalone rerun passed.
- Also reproduced on unmodified 319c86af6: stale fixed hash dfe8… vs c074… (same RNG), the 11-08g postponed-game assertion under 로스터, and check-roster-start-1206's staff:train budget chip at 360/390. The creator's own files, physical phones and production services were not tested. No public upload or deploy.

## 2026-12-14 · codex-roster-studio-1214 · 7fd0b11db + 192d13cd8 + 6c2192372

- [Creator guide](roster-guide-1211.md) · [Korean reply and how-to](../cafe/2026-12-14-roster-ai.md) · [Maintenance](roster-studio-1214.md). Local prompts support opt-in groups of 20, team rosters, records-only copies, registration, prior standings and a separate champion. Public hub links work from both title screens.
- Fixed a previous winner supplied only through 우승 연도 being lost when saving a copy. The optional `rosterSet.defaultRanks` marker keeps missing ranks blank for that start year. An older roster with no postseason result uses a fallback without migration.
- Both builds, static, packaged site, title and hub worker checks passed. Passing filters include `로스터 AI 12-14` (12), `로스터 제작 12-14` (23), `11-09b` (42), `12-11` (133), `기본 선수 목록` (1), `시작 전 우승` (4) and `12-11h 로스터 지난 시즌` (1). The fixed foreign-market digest fails as on the original tree (expected dfe8…, actual c074…). Against `3a35fd94d`, full newGame and RNG match. A three-seed five-stage comparison also passed during development. No baselines changed.
- Chromium at 1366/390/320 passed offline and packaged imports, undo, 750 players and 1,500 records, 1,080 pictures, .fopatch reimport, new game, shared links and 66 local hub requests. The 390px packaged replay updated a pitcher's career from 213 to 215 games and kept both portraits matched by player, pitch usage, personality, salary and the 2026 winner through a different club start. No deployment, public posting, live AI, real-league data or creator's own workbook tested. Verify sources and reuse rights separately.

## 2026-12-14 · codex-roster-studio-1214 · 5baec0ddd

- [Guide](roster-guide-1211.md) · [Cafe reply](../cafe/2026-12-14-roster-ai.md). Missing career totals stay distinguishable from seasonal sums. Export a scoped records or registration worksheet, match photos by name and birth date, send one team with optional images and staff, or combine same-season files by club number with one undo.
- Both builds, static, `로스터 AI 12-14` (14), `로스터 제작 12-14` (27), `사진 묶음` (4), `사진·로고` (2), `스태프 사진` (3), `11-09b` (42), `12-11` (133), worker and title tests (11) passed. The pinned foreign-market digest still expects dfe8… instead of c074… on both revisions. Compared with `8b11b54bb`, full newGame and main RNG match (1,511,372 draws). The direct same-output check also passed three seeds at five stages each through opening +40.
- Chromium 1366/390/320 passed three start years, ten club files in reverse order (750 players), 1,080 images, duplicate names, worksheet round trips, transfer, rollback, 66 local hub requests and a fresh recipient starting a different club from .fopatch. Only synthetic data. No public listing or automatic external AI requests.
- Deployment requested. No Wrangler authentication or egress to api.cloudflare.com and fronttime.kkhkkh-20.workers.dev at handoff. Verify live ancestry before publishing from the integrated primary checkout and confirm the release.json commit afterward.

## 2026-12-14 · codex-roster-studio-1214 · 8c7f0c19e + 183f5440d

- Integrated main through 9f8691bdc including the updated appointment screen, editor finder and player reports. For the [creator reply](../cafe/2026-12-14-roster-ai.md), use Shift+F2 or the home pencil → 도구 → 새 게임용 로스터 저장.
- Passed both builds, static, 로스터 AI 12-14 (14), 로스터 제작 12-14 (27), 11-09b (42), 12-11 (135), 기본 선수 목록, 로스터 파일 12-13, QC 12-14 이적 평가, desktop/phone replays, 750 players, 1,080 photos, independent Excel/ZIP import, editor restart and shared links. The old fixed dfe8… digest still fails on the base. Direct comparison with 9f8691bdc passes for the full initial state (c074…) and all 1,511,372 main RNG calls.
- The previous Wrangler blocker applies to local access. On the owner's deployment request, checked the existing main deployment and live release.json verification on runs 530 and 531. Use a normal fast-forward push with current main included, check the resulting job and match its reported live commit. No local API token needed. No real roster or photos bundled and no live hub writes in tests.
- Follow-up b1113b674: kept 594337c27's default interview delegation. The interview test and packaged 390px home pencil, Tools and copy save passed. The subsequent ef918ba3e adds hashed school fields to the starting world. Compare to that current base, not a pre-school hash.

## 2026-12-15 · work · e215f8bf2 · scout editing

- Cafe 970 reproduced on a known scout. Update the three edited office offsets in the attached profile and any existing contact bio together. Undo restores both. Both forms show effective ratings and bounds. No migration for previously lost inputs.
- Passed HTML, engine, site, static, new-game RNG baseline, editor (58), 11-09b (42), 12-11 (135). Packaged Chromium at 1366 and 390 passed range rejection, apply, undo and slot reload. No physical phone test.

## Staff talk 1214

- 2026-12-15 KST, `savant-staff-talk-1214-ready`, through f6d8dad04 on d0f2434f5fca. Player analysis retains its original view. The optional Savant report has staff opinions, two-player and season comparisons, a manager handoff and follow-ups. Radar charts fill today's or the historical evaluation, keep the first-team reference, and drop the per-tool potential row.
- The manager's office offers topics and the earlier question list. Check `90c_manager_requests` for training observations (7 days, then 5 with rapport and completed cases), mediation or pep talks sharing one weekly limit, and non-binding one-use facility/FA endorsements. The club owns the cooldown. A new manager does not inherit rapport or a pending evaluation. No booking or expense on reading.
- All-Star club, league and poll mail uses publication-order IDs for body and table. Old mail uses season snapshots and follows replacements back to selection. Ambiguous or missing players stay unlinked. Scout exit uses the existing confirmation dialog with changes and network cost. Cancel preserves edits. Confirm rechecks the save, day and cost before resuming. Browser reload/close still uses its own unsaved-changes warning.
- Both builds, static, whole new game and main RNG comparison vs `d0f2434f5fca` (1,511,372 calls) passed. Builder filters passed: `12-11` 135, `11-09b` 42, `감독실 동행` 7, `구단주 요청` 2, `FA지원검수` 13, `잠재력 추정` 8, `감독 대화` 7, `기용 건의` 2, `백분위` 11, `세이번트 투구` 3, `출전약속검수` 10, `올스타 소식 연결` 2, `친분·화면 후속 11-22` 11, `스카우트 지역 정보망`, `12-14 능력치 S1` and `QC 12-14 이적 평가`. Rechecked changed high school cases after merging main.
- Browser checks: desktop 1366×768, touch 390×844, small screens and landscape. See `check-savant-staff-talk-1214`, `check-manager-requests-1214`, `check-allstar-mail-1215`, `check-cash-scout-1213`, `check-meeting`, `check-ratings-s1-1214` and `check-ui-frame-1213`. Reproduced a fast second tap dropped on the landscape player chooser, limited the exemption to navigation and passed the seven sizes. Packaged 1366/390 history back opened then closed the review twice in one event. Removed the second popstate handler and checked real back → stay → back → confirm. Return to Home if the phone has no previous tab. No physical iPhone test. Screenshots and cafe materials stay outside git.

## 2026-12-15 · codex-portrait-jaw-1215 · 9f397c95e + 739793596

- Reproduced Cafe 971 with hsPortrait 169 and f17 972. The five saved variation bits now affect only the eyes, nose and mouth. Preserved all slots and the original chin, sides and neck. Filtered crest edges by area and alpha, excluded the blue-grey wall on the older navy sets, and matched the player card on palette edits. [Reply and comparison](../cafe/2026-12-15-portraits.md) in d20f8e390. No cafe post.
- Both builds, static, full newGame/RNG vs 1d2e4371c, 얼굴 (16), 장기 얼굴 12-14 (2), 유니폼 12-14 (3) passed. The integrated engine is byte-identical to that base. No save migration. The 11-09b (42) and 12-11 (135) filters also passed on the preceding integration with d0f2434f5.
- Checked 6,804 guides × 32 variations on a test pattern, 330 real renders, 370 navy mattes, 352 assignments, crest, badge and sheet suites. Saved a reproduction in the pre-fix build and reopened it at 1366 and 390 in standalone and split builds. Both fixed builds retained the same slots and produced matching images. The reporter’s save and custom yellow cap artwork were unavailable.
- Standalone and packaged career and uniform suites passed. Checked 322 kits, including 20 domestic clubs, and 3,259 wearable photos across two kits at both sizes.
- The packaged Savant staff report also passed at 1366 and 390. Previewing an unassigned manager, coach or department employee left the save untouched and matched the photo at hire.

## Entrance 1215

- 2026-12-15 KST, `entrance-style-1215-ready` through `39cd72297`, integrated `e6726681c` at `f85f031cf`. Lightweight and full menus share the stadium, lit board, saved club and date, and classic switch (`fronttime-title-view` in browser storage, outside the save). Website progress drives the ball and three lights. Standalone loading never estimates a percentage. Reduced motion and retry stop the bounce.
- Passed HTML, engine, packaged site, static, new-game comparison to main (1,511,372 RNG calls), patch 12-12 and patch image 12-12 (1 each), 12-11 (135), 11-09b (42), site title selection (4), standalone, and neighbouring start/scenario/draft tests. Fixed horizontal overflow of the moving ball, then passed `CHECK_SLOW=1 node tools/check-startup.cjs` including failed download, retry and a changed active slot in another tab. Chromium menu checks passed at 23 sizes including 1366x768 and 390x844. No physical phone test.

## 2026-12-15 KST · codex-qc-1213 · scouting and editor snapshots

- [96 Korean change titles](qc-1213-list.md) · [reproductions, integration checks and deployment table](qc-1213.md) · [rule audit](qc-1213-rules.md). The first 19 QC releases have live commit matches in the table. Current tree includes the staff, radar, roster, portrait and stadium updates through `797df0e10`.
- `d3f3ea601` bounds scouting displays on the selected scale. `74baad234` uses visible grades in position diagrams and role comparisons. `00449699a` records normal estimates when an editor user drafts a player, loses one or moves a scout. Existing overwritten estimates are not reconstructed. `ae37edfb4` separates the recorded-school and fallback hometown test cases.
- Full world and RNG identical to the integrated base. Verified 318 units, 385 distinct selected rules, subsequent portrait checks, both screen sizes through a real IndexedDB reload, and standalone and packaged browser flows. Run `ONLY='QC 12-15 에디터 보관' node tools/check-logic.js` and `node tools/check-ratings-s1-1214.cjs index.html <output-directory>`. The 5,001-title inventory is a registration check. Keep it separate from the ongoing `c2fa5fa42` audit.

## Roster careers 1215

- 2026-12-15 KST · `codex-roster-studio-1214` · `668739abe`, `57bc986d8`, integrated with `f9646ee63` at `a52565a10`. [Guide](roster-guide-1211.md) · [Import rules](roster-studio-1214.md). Imported first-team seasons by club and an optional pre-start count now support the franchise cap rule. Affinity uses recorded seasons and titles. Added a scoped research template, owner names, service months, candidate preview, visible finance controls, missing-counter notes and protection against legacy name cleanup. Previously renamed and resaved names require the creator's source.
- Passed builds, static, full world and RNG vs pristine `f9646ee63` (1,511,372 calls, same hash and next draw, fixed archival hash predates upstream changes). Passed 프랜차이즈 19, 병역 73, 샐러리캡 23, 12-11 135, 11-09b 43 during integration. Final targeted checks passed 로스터 경력 12-15 (6), 12-11z 로스터 기록 (1), 호감 12-12 (5), 기본 선수 목록 (1), 로스터 파일 12-13 (1), 로스터 AI 12-14 (14), 로스터 제작 12-14 (27). Hub/title 11. Packaged Playwright passed tenure, studio and assist stress, collaboration, shared-file reuse, finance and budget at 1366/390/320. No private data or live hub post. No full unfiltered suite.

## 2026-12-15 KST · codex-qc-1213 · league history

- [102 linked Korean titles](qc-1213-list.md) · [evidence, commands and live checks](qc-1213.md) · [rule audit](qc-1213-rules.md). The 20th release `f9646ee63` was verified live. This pass includes roster career and import changes through `8d5fb9a9c`.
- `f0411b3a1` fixes dropped taps on 우리 구단 in 은퇴 선수 and 통산 순위. Verified 40 of 40 after 14 of 40 on the base. The game engine is byte-identical to upstream. `a979285fb` and `a59a87841` restore archive, retired-number and draft pick checks. See `tools/check-retired-club-filter-1211.cjs`, `tools/check-retired-navigation.cjs` and `tools/check-pick-trade-ui-1118.cjs`.
- 318 units and 345 distinct targeted rules passed. Separately, 1,077 of 4,927 titles ran in the second frozen audit. All nine exceptions have passing replays at this checkpoint.

## Roster service edits · 2026-12-15 KST

- `codex-roster-studio-1214` · `d3ea58afc` and `5ce929abb`, integrated with `080dba3c1` at `49348c4f9`. [Guide](roster-guide-1211.md) · [Cafe answer and cards](../cafe/2026-12-15-roster-tenure.md). Preview opens an independent one-club or all-club editing view. Existing custom saves can correct pre-start service on the contract screen or from finance before opening day. Keep FA and simulated service separate. Names in AI worksheets require opting in. All committed examples are fictional.
- The preceding import release `8d5fb9a9c` matched production in run 540. Checks for the follow-up include static, full new-game state and RNG vs clean `080dba3c1` (1,511,372 draws, identical hash and next value), 11 hub and title tests, 로스터 현재 경력 12-15 (2), 로스터 경력 12-15 (6), 프랜차이즈 (19), 12-11 (135), 11-09b (43) and targeted table, safety and popup checks. The empty filter 에디터 팝업 was replaced by 12-13 에디터 떠 있는 창 (1).
- Packaged browser checks at 1366, 390 and 320 px passed for a three-season workbook, optional service data, saving a copy, cap designation, player review, undo and hard-mode locks. The studio, assist and collaboration checks also cover reverse-order 10-club import and media round trips. Verified reopening an existing native save, editing two players, changes to the cap, exporting and reverting to automatic service.

<a id="editor-977"></a>
## 2026-12-15 KST · work · 7c523ca35 · editor viewport

- Cafe 977. The default club editor used raw viewport height under root zoom. At 3440×1400 the end of Apply was at 1783 even after scrolling. It now ends at 1363. Keep dragged windows within the remaining height when errors appear. Focus clears the sticky club selector. Resize positions the actual consent or finder without remounting the draft.
- Passed both builds, static, site, byte-identical engine and initial-world/RNG comparison with 9cac7e4a3. Rules passed for 에디터 (62), 11-09b (43) and 12-11 (135). After the roster merge at 99b8f2e99, also passed 로스터 현재 경력 12-15 (2), 12-15 에디터 (5), roster tenure and another packaged editor run.
- Packaged check-editor-release now covers consent resize, default club placement in settings, 4K wheel, end controls, facility apply/undo and dragged errors. Editor world, finder, settings tabs, wheel and focus passed. Additional Chromium checks covered 36 sizes, fullscreen, keyboard, touch swipes and rotation. No physical handset test.

## Frontdesk 1215

- 2026-12-15 KST · `frontdesk-1215-ready` · `4bd84b0f2` and `5e4aeab17`. The title now offers Ivory, Red and Classic. Keep `fronttime-title-view` values `stadium` and `classic`. An unset preference gets Ivory, independent of slots, scenario view and in-game skin.
- Shared by the lightweight site and bundled game. Only the main action has the new ball. The picker supports touch, arrows and Escape. Classic keeps the patch action at least 44px high and fits short desktop windows with a saved club.
- HTML, engine, packaged site, static, full newGame and RNG vs `9cac7e4a3` (1,511,372 calls), patch and photo 12-12 (1 each), 12-11 (135), 11-09b (43), title selection (4), slow/retry, standalone and start/scenario/draft passed. Short Classic windows initially scrolled at 1280×600. After the fix, resize checks passed at 44 sizes with all three views and actual menu round trips passed at 1366 and 390. Chromium touch emulation only, no device.

## 2026-12-15 KST · codex-portrait-gold-1215 · 6ad1819dd · yellow caps

- [Six pairs and draft reply](../cafe/2026-12-15-portraits.md). The first pair uses school slot 169, look 14 and a sample crest. No reporter save or uploaded crest was available. The reply has not been posted.
- Use the raw team swatch for storage and crests, then map yellow to warm cloth at draw time. Recover the brightness of the dark college set and protect the eye line on edited native caps. Keep the side probes clear on off-centre detail crops. See [Yellow fabric](PORTRAITS.md#yellow-fabric).
- Passed both builds, static and the full new-game and RNG baseline. Rules passed for 얼굴 (16), 유니폼 12-14 (3), 구단 주색 변경 (1), 남색 모자 (1), 11-09b (43) and 12-11 (135).
- Passed cap-crest, face21 recolouring (600), foreign-photo, portraits27, face-pipeline (352), sheet-face (five viewports and densities), careers and uniforms. The catalogue covers 3,259 photos in blue, red and gold at two sizes. A separate native scan caught three rejected detail masks on team 2. Added slots 187, 191 and 199 to the permanent test.
- After the fix, both sizes of all 4,320 native slots passed the colour, mark and eye checks. Loaded a save from `080dba3c1` in the split build at 1366 and 390. It kept the palette and both identities, updated the yellow photo and kept the blue photo byte-identical. Verified 3,866 release entries and 50 portrait sheet hashes.

## 2026-12-15 KST · codex-qc-1213 · profiles, sorting and touch

- [Fix titles](qc-1213-list.md) · [Evidence and continuation](qc-1213.md). `74196c8a2` fixes the trophy shelf and postseason-only club history. `1d3b8f8f8` fixes first and repeated sorts. `7bd422b52` keeps the same report, scroll position and focused element during a delayed portrait response. Reuse `check-profile-photo-1215` and `check-sort-interaction-1215` for player-sheet or table changes.
- `c9eca2389` follows the packaged title in touch and experience checks and compares committed save contents across import. The ten portrait and landscape combinations are Chromium emulation. Both builds, static checks, initial world and RNG, 318 units and packaged UI passed on `fe7fd62db` with the engine identical to `b42452c6e`.
- The first [full audit](qc-1213-rules.md) is separate. In the second snapshot at `c2fa5fa42`, 2,155 of 4,927 have run so far. All 15 exceptions have passing replays. Keep the two snapshots and targeted checks distinct.
- Integrated through `6f4919af9` at `0ee5b8c04`. The engine is byte-identical to that parent. All 374 selected rules passed, including the updated rain reconciliation. The 21 café checks, galleries, profiles, editor, roster tenure, coach role fit, uniform and photo controls and both sort builds passed. See `384e5a71b` for the tiebreak and poll checks.

## FA 979

- 2026-12-15 KST · `fa-name-979-ready` · `1f9ea5abd`. Other clubs' upcoming FA rows now stack when the actual panel cannot fit both columns. Long names and eligibility wrap. Desktop records keep a readable minimum width. No changes to FA rules or saves.
- HTML, engine, site, static, full newGame and RNG vs `2b6f545b5` (1,511,372 calls), FA 예정자 (2), 12-11 (135) and 11-09b (43) passed. `tools/check-fa-upcoming-1215.cjs` covered 8 widths, filters, full list, player links, long names and page bounds. A first diagnostic counted invisible touch padding as text. The final check measures the actual text bounds. Tablet portrait and rotation passed in Chromium. WebKit download returned 403, no physical iPad test.

## 2026-12-15 KST · codex-qc-1213 · extensions and FA decisions

- [Korean titles with commits](qc-1213-list.md) · [reproductions and commands](qc-1213.md) · [full audit by revision](qc-1213-rules.md). GitHub verified the previous release `2b6f545b5` live at 20:13:27 UTC on Dec 14.
- `af861a02c` enforces the protected extension floor in whole millions and recognizes a valid last-round counter including its incentives. `e56edad0e` separates the FA estimate from the service-adjusted contract price. Signed agreements stay unchanged. `aa45798df` keeps a single FA decision and exposes the competing terms on mobile. `a0b4670fa` keeps a late photo from interrupting annual pay entry or the open expense report.
- Preserve the setup `FA1215` from `63fd4ec55` beside its three registered tests. Reuse `check-profile-photo-1215`, `check-extension-floor-1215` and `check-fa-final-1124`. The previous entry explains how to keep the two full registry snapshots and current checks separate.
- At `ab735fcaf` the same engine and registry passed the 455-rule targeted rerun. The current browser builds passed the final-decision scenarios (21 each), all nine delayed-image checks, the contract test groups and both builds of the extension checks. Direct merges only. The repository deployment workflow checks live `release.json`.
- `8fe208dd3` integrates the FA 979 update above. Both FA checks passed on the standalone and packaged game. The upcoming list covers eight viewport sizes. Another 33 selected rules passed. The preceding comparison covered 122 routes at two sizes per revision. The 16-club replay reconciled 2,352 games across two full seasons and recovered the January 2028 save byte for byte.

## Night 1215

- 2026-12-15 KST · `first-night-1215-ready` · `92b56c7f6`. One stadium title for the website, the in-game return and the single HTML. The owner retired the title picker and both of its announcements. Ignore old title preferences and keep game skins, scenario and draft views, and slots intact.
- Passed both builds, static, packaged site, four title units, identical engine, newGame and RNG vs `9dab39655` (1,511,372 calls), 패치 12-12 (1), 패치 사진 12-12 (1), 12-11 (135), 11-09b (43). Startup including retry, standalone loading and start-view passed.
- Chromium passed 32 viewports, 744 resize checks and opening and returning from settings, saves and patch notes. A local probe initially counted the invisible 2px link extension. Text bounds, pointer behavior and taps passed. No physical Safari test.

## Portraits 978

- 2026-12-15 KST · `codex-portrait-tailoring-1215` · `8eb192efc` · [comparison and reply draft](../cafe/2026-12-15-portraits-978.md) from `15418f83b`. Integrated the contracts and title updates in `42a6bcd9a` and `01bc0f057`. [Portrait guide](PORTRAITS.md#cap-embroidery-and-jerseys).
- Keep native home images for badge edits. Fit the embroidery, visor shadow and fabric to the cap. Follow the actual neck and shoulders for trim, pinstripes and sleeves. Keep the badge in the club UI and on jackets. Static photos only. No face allocation, engine or save changes.
- Passed both builds, static, identical engine and full newGame and RNG against `5eacd97f5` (1,511,372 draws). Passed 장기 얼굴 12-14 (2), 유니폼 12-14 (3), 얼굴 (16), 구단 주색 변경 (1), 남색 모자 (1) and earlier 11-09b (43), 12-11 (135). Both standalone and split sites passed the uniform audit including 322 kits and 3,259 cells at two sizes in three colours. Checked all 1,580 neutral cap fits at both sizes.
- Passed portrait career, pipeline, crest, logo crop, badge, former FA and staff checks. Loaded a pre-change save at 390, 684 and 1366 px in Chromium and checked the trade list, profile and roster. The comparison uses built-in artwork and simulated club edits. The reporter's save, custom artwork and physical iOS devices were unavailable. No café post.

## 2026-12-15 KST · codex-qc-1213 · draft list and season totals

- [Fix titles and commits](qc-1213-list.md) · [reproduction steps](qc-1213.md) · [rule snapshots](qc-1213-rules.md). The deploy job verified the prior `6d2e30abd` live at 23:26:23 UTC on Dec 14.
- `77b25d685` keeps long school histories and combine measurements clear of draft actions. The new regression caught a 16.78 px overlap at 1280×720. Both the standalone and packaged site passed. Check `tools/check-hs-careers-ui-1212.cjs` both ways when changing candidate columns. `92049eea0` restores the roster, injury and meeting checks. Three older screenshot tools now accept `SHOT_DIR`.
- `f56fd19e0` checks regular game and player totals against standings and next January's history. Seven seasons (6,637 games) passed including the 16-team split league, archived players and two-way appearances. The two builds, site, static, 318 units, identical initial state and RNG, and 38 selected rule cases passed at `77b25d685`. Chromium only. The full registry progress is separate.

## 2026-12-15 KST · codex-qc-1213 · roster controls, college vacancies and cancelled gestures

- [Korean fix titles](qc-1213-list.md) · [reproduction, filters, deployment checks and long saves](qc-1213.md) · [rule runs](qc-1213-rules.md). The previous release job confirmed `7ea86d195` at 00:16:28 UTC.
- `a3f17bf74` keeps mandatory position and role in roster pickers, even in older pay presets. `b05ecfcd6` prevents a departing college coach from filling that same vacancy. Other appointments and later returns remain eligible. `b581a6aac` clears a cancelled swipe without changing normal momentum handling. Browser regressions include `f265d3505`.
- Against `5690517f8`, builds, static checks, 318 units, new-game and RNG identity, three seeded comparisons and 65 distinct rules passed. Filters include `QC 12-15 대학 후임`, `열 설정`, `다른 구단 선수`, `코치 풀` and `11-09b`. Checked roster controls, 28 public roster cases, meeting menus, statistics, college views and five Chromium touch profiles. Physical devices and Safari remain unverified. Two further expansion seasons reconciled through January 2033.

## Sky 1215

- 2026-12-15 KST · `mobile-logo-study-1215` · local proposal only, not deployed. Follow-up to [Night](#night-1215). `9c307ddd3` and `dc754f3de` adjust the portrait sky and title with a safe-area test. At 390 × 844 the visible wordmark starts at 82px instead of 44px. The menu stays put. No new title option or patch note.
- Passed HTML, engine, static, packaging, four title tests, newGame and RNG, 패치 12-12 (1), 패치 사진 12-12 (1), 12-11 (135) and 11-09b (43). The inset refinement kept the engine identical. Chromium passed loading and retry, 744 resize cases and 14 cutout scenarios. Both 1366 × 768 title captures match the previous design byte for byte. No physical iOS run.
- In-game controls were studied outside the game source only. Compared 26 browser pairs at 1366 and 390 with 1,659 unchanged target rectangles, actions and font sizes. The owner prefers continuity in play. Preserve the original controls as an option if pursuing a redesign. No screenshot, demo data or sample CSS in this branch.

## UI 981

- 2026-12-15 KST · `mobile-logo-study-1215` · integrated `4558d2646` in `4a65c8601`. Follow-up to [Sky](#sky-1215). Mobile title spacing, progress-driven rotation of the baseball and a still reduced-motion path. In-game button style is per device, independent of skins and rating colours.
- #981 · `7db17d102`, `e26d48b8c`, `baf0d18d2`, `fd14e6600`. Header and browser back close the active layer before stepping through menus. Opponent rosters keep the team ID. Only a second browser back at the root exits.
- `4d3b4f173`, `9fdc29c2b`, `fce615c92`. Phone and tablet squad lists lock the other axis at the first meaningful movement and keep native inertia. Re-check position after the preceding fling. Cancel, pinch or the next gesture releases the guard. `8554db9d5` draws the benchmark and its edge behind the opaque current skill polygon.
- Passed builds, static, site packaging, new-game and RNG identity, 12-11 (135), 11-09b (43), 선수단 첫 화면, 패치 12-12, 패치 사진 12-12 and 12-14 능력치 S1 (one each). Chromium: check-back-controls-1215, check-roster-pan-1215 (25 gestures, 390/768), PC 1366, budget widths, startup 178 close paths and check-ratings-s1-1214 at both scales. Four matched before/after SVGs retained the rating values and geometry. Emulation only, no physical Fold or iOS device.
- Final checks. `5a924fcda` restores the active colour under the button gradient. `796b9b550` puts both custom skin hints next to their button to recover 19px on desktop. Passed check-ui-skins-1213 (six widths), check-settings-tabs-1214 (146 controls at each width), check-touch (five devices in both orientations), check-mobile-cols-1212, check-fa-upcoming-1215 (eight sizes) and check-ui-frame-1213 for batter and pitcher. Screenshots and recordings stay outside Git.

## Roster import and club selection

- 2026-12-15 KST · `codex-roster-share-1215` · `8043e0fa7`, `27d17d6c0`, integrated main `1924e2fdb` in `af3c0c771`. The hub takes a checked roster straight to club selection. Warnings still stop there for review. Show the previous regular season and projected year separately. Imported ratings now weigh recent participation and separate major and minor league records. Reject ambiguous staff photo folders. No licensed data included.
- Passed builds, packaging, static, foreign market baseline, new game and RNG, same-output, logic filters `로스터 전력 12-15`, `로스터 코치 사진 12-15`, `로스터 경력 12-15`, `로스터 제작 12-14`, `12-09r`, `11-09b`, `12-11`. Hub and title node tests and Chromium hub, assist, studio, tenure, collab, take-squad, start-view and bulk photo checks passed. Checked a full-size local file, club order, mobile controls and staff undo. Production publishing and downloads were not exercised against live user data.

## Board-first roster mode

- 2026-12-15 KST · `codex-roster-share-1215` · `59be57049` with main `113b982b6` in `567f1b531`. New Game opens the board in one step. 받고 시작 stores the item on device. 파일만 받기 preserves original bytes. 로스터 만들기 has the workbook tools. 내 로스터 offers replay, preview and editing. A full .fopatch chosen from the board goes directly to club selection after validation. Warnings keep a review step and the classic interface is still available.
- Passed HTML, site, static, byte-identical engine, full new-game and RNG baseline, logic filters `로스터 전력 12-15`, `로스터 코치 사진 12-15`, `로스터 경력 12-15`, `로스터 제작 12-14`, `로스터 파일 12-13`, 11 Node tests, Chromium hub including byte comparison and local reuse, start view, studio, assist, collaboration, tenure and bulk portraits. Local 320/390/768/1366 layouts, invalid file, cancellation, clean direct file and board, back and replay passed. No public writes or real-data uploads to the game.

## Radar 1215

- Owner chose version B for the player profile. `7f1ba7b43` and `4f3231527` leave five colour bands visible and join the six public values with a white line. Draw the spokes first. Clip both dashed reference strokes to the region outside the line. Keep the same plotted values, labels and scale for observed, estimated and saved grades.
- 게임 설정 → 화면·표시 (표시 on phones) → 능력치 색상 → 이전 차트 restores the previous blue fill and exact-grade dots. The browser stores `fronttime-radar-classic` independently of the rating palette, skin and save.
- `47fe66e83` updates the coach frame check. Main also counted seven head coach ratings as base abilities at 1366 and 390. Assert all 21 base keys and all seven extra keys in their own groups. Game staff code is unchanged.
- HTML, engine, static and site build passed. Engine bytes, the complete new game and 1,511,372 RNG calls match clean main `113b982b6`. Use FOREIGN_MARKET_BASE_ENGINE for the comparison. The older pinned November world hash is stale on main. Chromium verified both views at 1366, 390 and 320. Pixel checks on the packaged build found 12 white vertices across a batter and pitcher, zero reference pixels inside and an unchanged previous chart.
- 2026-12-15 KST · `radar-line-1215-ready` integrated `5267a0809` in `e187e3281`. Identical engine and rule inputs. Passed 12-11 (135), 11-09b (43), 12-14 능력치 S1, 패치 12-12 and 패치 사진 12-12 (one each). The packaged player and settings screens passed mouse, keyboard and emulated touch checks at 1366, 390 and 320. No physical phone test.

## Game prep 1215

- 2026-12-15 KST · `codex-tactics-1215` from `e7d929cce` · feature `26d770d77`, review `99233d362`, UX and edge cases `55f0d6a85`, individual instruction check `51aa4a1f9`, palette check `7e9d6bdb4`. 경기 운영 → 경기 준비 shares the existing draft and agreement with all three boards. The manager and staff advise on the next opponent, lineup, running, fielding and bullpen. Only an agreed plan changes play.
- 소식함 → 전술 holds non-blocking pregame advice and a game-specific review with actual usage, outcomes and links to retained plays. No migration. Keep play links for the latest 8 games and box links for the latest 25. A 45-day run produced 38 meetings and 38 reviews for 38 games, including seven submissions and a save round trip. All 66 controlled game summaries matched the events and starter pitch totals.
- Passed both builds, static, full newGame and RNG against the original `e7d929cce` engine via `FOREIGN_MARKET_BASE_ENGINE` (1,511,372 draws), and 24 games across three seeds with identical play, RNG and non-tactical notices. Filters passed `전술회의1215` (9), `12-06g`, `전술판`, `불펜 가용`, `소식함`, `투수 정보`, `승계`, `PS원자`, `정상 RNG`, `정상난수`, `패치 12-12`, `패치 사진 12-12`, `12-11` (135) and `11-09b` (43).
- Chromium passed `check-game-prep-1215` at six sizes, including touch, drag, agreement, mail and the 2D and 3D replays at 390 and 1366 px. Passed UI frame, 19 packaged routes at both sizes, previous boards, inbox, phone close, match entry, highlights and trait checks. The site test now checks default eight-colour ink separately from the five grades. The legacy trait test now acknowledges first-launch notes and reads the current trait guide. No physical device or live deployment.
- Release integration, 2026-12-15 KST. Merged the roster board, staff ratings, college programs, player meetings and mobile controls from `5267a0809` in `4ad5be067`, then the radar choice from `29bd571cc` in `902b4d538`. Kept the original patch list in its published order below the new entry. Applied the Dec 11 release procedure in CLAUDE.md. The standard main deployment job verifies the public commit.
- Passed the two builds, static, full newGame and RNG against clean `5267a0809`, 전술회의1215 (9), 12-11 (135), 11-09b (43), 1366 and 390 game prep with 3D replays, and 19 packaged views per width. The radar update did not change the engine or the rule registry. The earlier 720 simulations compared five settings across the same 144 games against nine opponents. Review counts matched steal and bunt events, without attributing wins to an instruction.

## 2026-12-15 · codex-pitch-audit-1214

- From `a077bc36d` through `6cd073125`. Engine `4ff2d846d`, estimates `2f9bf0ca6`, checks `fc9bbc3ed`. Owner enabled pitch-by-pitch play through Futures. Automatic intentional walks and bunts stay separate. Only regular first-team games feed pitch ledgers. Keep the historical world and pre-appointment playoff guards.
- Reconciled traits, counts, archived and suspended games, two-way percentiles, hard contact and barrels. Pitch location now affects spray and launch before fielding. Hollow dots denote position-only estimates. Continuing fouls have counts only. Caught fouls are tracked outs.
- Passed build, static, newGame/RNG, same output, 14 prehistory worlds, 317 units, 1,050 distinct rules ([95 ONLY filters](pitch-audit-1214.md#실행한-규칙-검사) including `12-11`, `11-09b`, `공별`, `세이번트`, `파울`, `타구방향`, `퓨처스리그`, `PS원자`), Chromium 1366×768 and 390×844. Isolated field-play harness now loads the pitch module. No final failures.
- [Measurements](pitch-audit-1214.md) cover 2M controlled PAs and 12 seasons. All 1,241,338 ordinary PAs simulated. Three runs matched after excluding only `amBootMs`. One Futures skip reproduced with five eligible batters. Physical devices and cross-browser determinism remain unverified. Independent starts differed in an earlier build at `cmAiMonthly0`. Local commits only, no deploy.

### Pitch release integration · 2026-12-15 KST

- `codex-pitch-audit-1214` merged the live roster and Savant work in `cd0ac275c` and tactics in `4aca8df10`. `e030da55d` incorporated `6b69be471` with the same main tree as `1e6faf1d7`. Active-only pitch selection covers all 12 types. Savant shows each season's own hard-hit and barrel rules and counts native archived records. Checkpoints and comparisons in [the report](pitch-audit-1214.md). The 12-season series predates integration.
- Passed HTML, engine, static, 318 unit tests, 8,192 probability profiles, 160k drive trials, 4 winter worlds and full newGame + 1,511,372 draws against a clean main engine. The pinned November snapshot still differs on main. Use `FOREIGN_MARKET_BASE_ENGINE` for same-version comparison. Two integrated seasons (seed 11) passed 207,168 ordinary PA, 804,597 pitches, two resumed games, 1,200 Futures games and 14,053 restored percentiles.
- Passed Chromium 1366/390 spray (151 full-window hitter seasons), Savant, trait and tactical screens and 844×390 tactics. On a packaged mobile reload, enter the title again before checking the menu. The title caches the recent headlines and a separate ID list. Check for a single full entry in the patch-data asset. The 95 mph classification is much closer to the labelled sample. Exit speed and hard contact remain low vs US data and caught fouls skew high for some hitters vs domestic box scores. No blanket power adjustment.
- Passed rule filters `12-11` (135), `11-09b` (43), `공별` (44), `세이번트` (5), `구종 추가` (2), `QC 12-14 구종` (4), `전술회의1215` (9), `PS원자` (8), `파울` (7), `배럴` (1) and `타구방향` (13). `aeef58fd0` verified 35 regular games on old main and 35 on the update, retaining both pitch ledgers, the 152 km/h threshold and prior boxes. Run with `BASE_ENGINE=/path/to/1e6faf1d7/dist/engine.js node tools/check-pitch-upgrade-1215.cjs`. Real devices, a full rule-suite run and unobserved leagues are outside these checks.

## Roster hub

- 2026-12-15 KST · `codex-roster-share-1215` · `3d7144996`, `851bd932c`, `0f1061212`. [Board](#board-first-roster-mode) · [Hub reference](roster-hub-1213.md). New spreadsheet players use their entered birth date for the first patch key. Read portraits once per archive. A matching local selection can reopen its checked preview. On a long phone list, keep progress, cancel and failure feedback visible. Cancel stops the download and pending image batches.
- Builder passed HTML, engine, site, static, `로스터 경력 12-15` (6), `로스터 파일 12-13` (1), `패치 사진 12-12` (1), `로스터 제작 12-14` (27), `12-11` (135), `11-09b` (43), same-output (3 seeds × 5 stages), 11 Node tests, studio and bulk photos. Local Worker and Chromium hub checks covered editor and title at 1366/390. A clean browser restart reopened a saved roster with the hub offline. Tested cancel and unavailable posts at six widths from 320 to 1366. No public posts or real-league assets in the game.
- Integrated pitch work in `c3deb320e` and FA work in `376fa1309`. Rebuilt and passed static, full new game and 1,511,372 RNG draws against clean `fad0ad9a5`, the three roster and photo filters (6/1/1) and `11-09b` (43). Verified both start years with the packaged site, including all ten club choices in the second year and saved-game reload. Live hub writes were not tested.

## 2026-12-15 KST · codex-qc-1213 · GM suggestions, personal schedule and career verification

- [Korean titles](qc-1213-list.md) · [tests, reproduction and confirmed deployments](qc-1213.md) · [full rule coverage](qc-1213-rules.md). The release job verified `4558d2646` after the previous merge.
- `983ce07d1` and `b5d0fd41d` isolate temporary GM names and portraits, including legacy profiles and cancelled successors. `a2b52ab82` and `a9ee6a996` prevent previews and stale player links from replacing the weekly calendar. Scheduled attempts keep their original order. The latter correction fixed the initial opening-save mismatch. No retroactive save changes.
- On `9959f3abc`, all 15 unfiltered same-output comparisons passed against `a90cb0c60`. All 79 distinct rules passed, including `QC 12-15 단장 일정`, `사비`, `개인경력검수`, `11-09b`, `로스터 전력 12-15` and `로스터 코치 사진 12-15`. `83999bd20` checks championship games against the following January. The 10-season set passed, including the 2033 split league.
- Integrated the talk menu, roster hub entry and chart from `113b982b6`, `5267a0809` and `29bd571cc`. Builds, static checks, 318 units and full new-game and RNG identity passed. The browser checks used local Chromium and emulated touch. Physical phones and Safari remain unverified.
- Both complete sweeps on `9959f3abc` passed (273 PC and 252 phone panels, 784 total actions). `5662c8841` merged tactics `1e6faf1d7` with identical content upstream at `6b69be471`. Both builds, site, static, 318 units, new-game and RNG identity, `전술회의1215`, six preparation layouts, actual trait explanations and all 15 unfiltered same-output stages passed. `03acd0fc5` and `25bfadbb6` restore position and overseas portrait dependencies in isolated watchlist tests. All 25 cases in `관심명단검수`, `관찰 명단` and `12-06y 관찰명단` and both `customWatch` browser sizes passed.
- 3D return from a selected play timed out in concurrent CPU-heavy tests. The original `GP_WEBGL=1` browser test passed at 1366 and 390 px with unchanged timeouts when run between rule batches.
- After integrating pitch and FA changes through `fad0ad9a5`, `5f675b09a` passed the 83 focused rules, 318 units, world, all 15 comparison points and both GM and play-style browser checks at 1366 and 390 px. A pre-update season continued for 35 games with matching totals of 18,287 pitches. See [reproduction details](qc-1213.md#checks-after-the-pitch-and-fa-updates) and [Korean titles](qc-1213-list.md).
- `54c645367` and `7c6aa5e79` restore the medical staff UI test and normal, fixture and five-season measurements. Use the exports from `tools/lib/headless-season.cjs` for headless setups. See [commands and tested revisions](qc-1213.md#repaired-medical-staff-and-season-tests--dec-15-utc).
- `dbd281c99` integrates `6fa747459`. Three initial worlds and next draws match, all 318 units and 10 focused checks pass, and the 1366/390 roster flow passed 68 local API requests. [Shared QC history](qc-1213.md#roster-sharing-integration--dec-15-utc) · [184 Korean titles](qc-1213-list.md).

## Icon

- 2026-12-15 KST · `app-icon-1215-ready` · `7f0b1983e`, `0f4612c49`, `5a09a2e92`. The owner chose the embroidered 프 for the app and tab. Run `node tools/make-app-icons.cjs` with ImageMagick to export the five PNGs from `assets/app/icon-source.png`. Keep the cafe badge and title wordmark independent.
- The single file embeds the tab and Apple artwork. The site and web manifest reference hashed icons and retain the old 192/512 paths, scope and start URL. The tab crops only cloth. The embroidery fits inside 37.6% of the maskable width from the centre.
- Passed 12-11 (135) and 11-09b (43) on the builder. Merged `c2642affd` and passed both builds, static, fresh-world and RNG comparison, 패치 12-12 (1), 패치 사진 12-12 (1), 11-09b (43) and five site/title tests.
- Chromium checked 1366×768 and 390×844, standalone icons, installability and a same-profile update from `6fa747459`. The previous and new icon bytes differ and local storage survived. No physical launcher test.

## 2026-12-15 · codex-qc-1213 · Library and inbox recovery

- [Reproduction and checks](qc-1213.md#library-and-inbox-recovery--dec-15-utc) · [Korean titles](qc-1213-list.md) · [Second full audit with replay commits](qc-1213-rules.md#rule-audit-at-c2fa5fa42). Of 4,927 titles at `c2fa5fa42`, 4,905 passed there and 22 passed on documented replays. The next registry is `c2642affd`, 5,080 titles.
- Roster imports now stop at a cancelled write. Library failures preserve recoverable data and allow retry. Inbox rows and shortcuts reveal the requested article after marking it read. Re-run `tools/check-roster-cancel-1215.cjs` and `tools/check-inbox-1213.cjs`. Integrated `a005f4d4b` at `e5ae64c2e`. Both builds, site, static, 318 units, 32 focused rules and both browser tests passed. The production engine is unchanged.
- The 16-team expansion career reached Jan 2038. The last four years passed regular and postseason reconciliation. The 12-season file passed the packer and all 34 available redraw comparisons. First entry into player views wrote manager cache data, under separate investigation.

## 2026-12-15 · codex-qc-1213 · Pitcher availability

- [Checks and reproduction](qc-1213.md#bullpen-availability-in-player-views--dec-15-utc) · [Titles](qc-1213-list.md). Player views and pitching plans use private manager memos. `f96857359` passed a fresh league and a 2038 file at 1366 and 390 px. `39fda1ced` passed game preparation and replay checks with WebGL both off and on. Main engine identical to `ccdf5ece7`. Keep `tools/check-bullpen-preview-1215.cjs` for future report changes.

## 2026-12-15 · codex-qc-1213 · Roster imports and earned runs

- [Evidence and commands](qc-1213.md#roster-import-recovery-and-earned-runs--dec-15-utc) · [Titles](qc-1213-list.md). `22830d71e` adds retry in table, club and in-game library pickers. `7c0fc41d3` adjusts two world checks for the new school metadata. All five game fingerprints stayed the same. The 5,080-rule audit of `c2642affd` is in progress. Keep checking the emergency-registration seed and the real-stat scope note in player analysis.

## Series 1215

- 2026-12-15 KST · `codex-tactics-1215` · `ca3e186f0`, `2881d306b`, `844b4458b`, `7e8bdd310`, `49fdb8731`, `3d799e86a`, `eb7b2290f`. Extends [game prep](#game-prep-1215). 소식함 → 전술 → 옵션 selects regular series or daily delivery starting next series. Our playoff games always get important prep and review mail without stopping play. The last review includes the round totals.
- 경기 운영 → 경기 준비 → 시리즈 회의 offers batting orders by opposing hand and temporary steal instructions by starter. Only agreed plans affect games. Keep manual orders when clearing temporary instructions at series end. Four presets, 12 club slots and six conditions per tactic. First match wins. Preserve individual restrictions, pitching rest and live controls.
- Keep the original forecast by playoff game number when dates shift. Old saves get official standings and the first measured game, with no backfill. Keep live spoiler checks on all nested links. The season ledger is independent of the 25 boxes and eight play logs.
- Both builds, static and 318 unit checks passed. Passed 전술 (42, including 시리즈전술1215, 전술설계1215 and 전술회의1215), 12-11 (135), 11-09b (43), PS원자 (8), 자책 난수 호환 and 자책 오류 난수. Integrated through 5588e4c8c and checked 규칙 분리 0단계, 선수 만나기 장면, 능력치 S3 and 투구 지표. Full opening state and all 1,511,372 RNG calls matched. Compared 24 regular and 10 playoff games with unchanged plans, play, other mail and RNG. A calendar run with 54 temporary orders gave 58 regular report pairs in 144 games, five playoff pairs and two round totals. All seven starter changes matched the boxes. Also compared the four presets and two custom plans over 192 games.
- `GP_SITE=1 node tools/check-game-strategy-1215.cjs` checks individual delivery. Add `GP_SERIES=1` for regular series or `GP_FALL=1` for playoffs. Chromium passed six sizes, 57 playoff card checks, 19 packaged routes and the five-width frame review. Verified 3D replays at 1366 and 390 px. Both widths loaded real IndexedDB saves from `a005f4d4b` in regular and playoff series, retaining old batting orders, a pitch cap and prior mail through a second reload. No physical phone or Safari checks. The WebKit download was blocked.

## Traits

- 2026-12-15 KST · `traits-text-1215-ready` · `f96ab8de3`. Profiles and the Settings catalogue share 40 plain-language effects. Keep triggers, trade-offs and synergies visible. Leave formulas, fit values and coefficients out of the UI and guide media. Retired two formula images from the Dec 12 note and updated its cafe draft.
- Both builds, static and site checks passed. Engine bytes, new-game state and RNG matched `43cfacd5a`. Passed `[특성` (8), `패치 12-12` (1), `패치 사진 12-12` (1), `12-11` (135), `11-09b` (43) and five site/title tests.
- Chromium passed `check-trait-show-1212-ui.cjs` and `check-play-styles-1211.cjs` at 1366 and 390 px, including actual game records. Profile ↔ book links and opponent discovery also passed at 360 px. All 40 previous texts failed the new guard. No physical phone or Safari test.

## 2026-12-15 · codex-qc-1213 · Player meeting notices and pitch-mode checks

- [Evidence and commands](qc-1213.md#player-meetings-pitch-modes-and-calendar-stops--dec-15-utc) · [Titles](qc-1213-list.md). `d215c8e6f` expires yesterday's player meeting result and cooldown notice. Current-day messages and the shell's repeated-tap protection stay in place.
- `c33ecd422` retains both original and new foreign registration checks. `bfcf5b509` covers original and full-pitch ladder series, a real agent stop and two complete weeks. Keep the old controls. The 5,080-title audit at `c2642affd` is still in progress. The first four failures have separate cold passing replays. Do not count later scenarios in that snapshot.

## Roster inputs

- 2026-12-15 KST · `codex-roster-share-1215` · `75ecd7605` and `adf8c78dc`, integrated at `09e88178f`. Creator workbooks, AI requests and profiles now carry seasonal workloads, opponent splits, pitch shares and speeds. The estimator respects the level, season, role and sample size. Manual values take priority. The first camp uses prior pitching roles and relief workloads only for applicable roster starts. See [creator guide](roster-guide-1211.md). No third-party rosters or images are bundled.
- Both builds, static and split site passed. Against `origin/main` at `fa8046d5f`, the full new-game state and RNG matched, as did same-output through opening +40 for seeds 11/22/33. Use a current base engine to compare gameplay. The archived November fixture already differs upstream.
- The passing logic filters included `로스터 기준 12-15` (8), `로스터 전력 12-15` (2), `로스터 AI 12-14` (14), `로스터 제작 12-14` (27), `로스터 공유소 12-13` (1), `로스터 경력 12-15` (6), `로스터 현재 경력 12-15` (2), `투수 정보` (6), `[보직]` (1), `구종 추가 12-14` (2), `QC 12-14 구종` (4), `12-09r` (6), `12-11` (135), `11-09b` (43). The full unfiltered suite was skipped.
- Chromium checks during integration passed for `check-roster-{splits-1215,assist-1214,studio-1214,collab-1214,import-list-1215,cancel-1215,tenure-1215}.cjs` plus profile and records pages on desktop and mobile. Both sample years opened and reloaded for all ten team choices. No live hub writes or physical-device testing.
- 2026-12-15 KST · `codex-roster-share-1215` · `4a9a6a724`. The repeat tenure test on `47627ec05` caught a missing automatic-value hint when clearing an existing count. Restored it without changing stored values. The season pitch mix now accepts line breaks in both the table and a full-width detail field. Passed both builds, static, site, identical engine bytes, main new-game state and RNG, `로스터 기준 12-15` (8), `check-roster-tenure-1215` and `check-roster-splits-1215` with three lines at 1366, 390 and 320 px. Local hub with mock storage and `ROSTER_STRESS=1` assist checks also passed during this round. No live test submissions.

## Cap uploads

- 2026-12-15 KST · `codex-portrait-logo-1215` · code `d2be075eb`, [comparison and cafe draft](../cafe/2026-12-15-cap-uploads.md) `3f175b1b3`, integration `36ebded1d`. A detailed upload used to be replaced by initials. Registered artwork now wins by default for every domestic club. The browser-only automatic option retains the old selection rule. The editor shows the cap and honours patch priority. Keep complete uploaded portraits intact.
- Passed both builds, static, identical engine bytes and full start-world/RNG comparison (1,511,372 calls). Rules passed for `11-09b` (43), `12-11` (135), `얼굴` (16), `로고` (12), `유니폼 12-14` (3), `남색 모자`, `구단 주색 변경`, `패치 12-12`, `패치 사진 12-12` and upstream `겨울 리뷰 12-02 FA 결정 기한` (one each).
- Chromium passed `check-portrait-uniforms-1214.cjs --all` (3,259 cells per size, 400 colour swaps), split-site uniforms and careers, cap anchors including the ten reviewed fallback poses, settings tabs/drafts, logo crop, FA and FACE21. Checked previous saves, patch removal, 20 simultaneous logos, 320–1536 px and blocked preference writes. Test artwork only. No reporter assets, physical iOS test or public cafe post.

## 2026-12-15 · codex-qc-1213 · Partial pitching records

- `6f082c747`, `bf7718041` validate implicit AB and season counts before updating roster history. Keep unknown optional values blank, and check split totals over all clubs for the same season and tier. Reproduce with `ONLY='QC 12-15 상대 타수' RULE_CACHE=0 JOBS=1 node tools/check-logic.js`. `feb8dccbf` tests clearing service years on a copy with the upstream automatic hint.
- Integrated `93a3f4e98`, checked engine identity, 318 units, 64 distinct rules, browser paths, 16 seasons and the next January save. [Evidence and commands](qc-1213.md#roster-season-totals-and-partial-edits--dec-15-utc) · [Titles](qc-1213-list.md) · [Rule audits](qc-1213-rules.md).

## 2026-12-15 · codex-qc-1213 · Partial batting records

- `2b99173f2` prevents impossible PA totals when a creator omits season AB. Preserve unknowns and aggregate by season and tier across clubs. Run `QC 12-15 타자 타석` and `QC 12-15 상대 타수`. `9963eeb18` checks every exported history cell against a re-import into a blank copy. Passed 139,083 rows from 25 generated saves. `ccbb1d5d3` checks queued signings before chart inspection.
- [Reproduction, coverage and commands](qc-1213.md#batting-totals-and-season-checkpoints--dec-15-utc) · [Titles](qc-1213-list.md) · [Rule audits](qc-1213-rules.md).

## 2026-12-15 · codex-qc-1213 · Confirm before refresh

- `1c53e348d` protects the update notification and 3D fallback refresh against lost edits. Keep `saveCurrentConfirmed()` and the game and slot checks. A started write can still fail. Use `node tools/check-update-reload-1215.cjs` and `node tools/check-3d-fallback.cjs`. Verified on top of `d24baf3c8` with identical engine bytes.
- [Failure reproduction and follow-ups](qc-1213.md#refresh-protection--dec-15-utc) · [Titles](qc-1213-list.md) · [Rule audits](qc-1213-rules.md).

## 2026-12-15 · codex-qc-1213 · Transfer input

- `b6be32d3c` preserves a typed transfer code and active selection through a redraw. `6ffdf5fbc` checks the actual storage help and offline availability. Transfer 20/20, integrated #691 4/4, HTTP Worker flow, 319 units, eight `저장복원검수` rules and world/RNG passed. File URL navigation is blocked in this Chromium. Run the default check on a file-enabled browser.
- [Reproduction, exact commands and limits](qc-1213.md#transfer-code-entry--dec-15-utc) · [Titles](qc-1213-list.md) · [Rule audits](qc-1213-rules.md).

## Gallery 1215

- 2026-12-15 KST · `work` · `edf8f432b` · [Korean examples and public sources](../community/2026-12-15-gallery.md). The latest six club boxes supply article titles, gallery posts and links to scored half-innings. Club articles, the hub and the league share replies. The existing PR mail links back to hot posts. Hold results during the broadcast.
- Daily chatter includes 30 original/follow-up pairs, 60 selectable posts and game questions. Reader exchanges live in memory per open career, outside saved data, PR and the simulation RNG. The daily update records polls and rumours. Viewing the board only reads them.
- Both builds, static and full newGame/RNG vs `e7d929cce` passed (1,511,372 draws). Filters passed during the work — 갤러리 (7), 기사 댓글 (4), 팬 게시판 (2), 12-05k (10), 여론 투표 (1), 12-08 커뮤니티 (1), 11-09b (43) and 12-11 (135). News context (33), boundaries (8), context UI, gallery/list, league news and inbox checks passed.
- `FULL_SEASON=1 node tools/check-fan-gallery-1215.cjs` checked 144 games with seed 121523. All 144 titles differed and 115 links in 104 games matched actual scoring frames. Late portrait loading had detached the selected comment. The gallery now keeps it in place and the chooser closes after posting. Chromium passed standalone and packaged (build `30255e1ef3957df6`, `SITE_DIR`) at 1366×768 and 390×844, plus long names in the standalone at 360, 412 and 1280 px.
- Research used archived gallery data and a separate highlight-comment sample. No live feed, multiplayer, real-device or Safari verification. Local only, no push or deployment.

## Rumors 1215

- 2026-12-15 KST · `work` · `e0a42599b` · [Examples and archived sources](../community/2026-12-15-rumors.md) · [Earlier gallery work](#gallery-1215). Trade inquiries and submitted offers feed league and club news, interviews and separate gallery threads. Actual two- and three-club trades, AI deals and the first regular-season rematch bring the same fans back.
- Blind Korean initials lead to a next-day reveal. Rival claims are judged independently for a review, contact or a move by a deadline. Public history covers 45 days, up to 18 tips. Three active writers retain two verdicts each through the offseason. Repeated targets only link to the old verdict after disclosure. Reader choices stay in the current session.
- Both builds, static and newGame/RNG identity vs `6aad4bbd0` passed (1,511,372 draws). Rule filters during development passed — `12-15 이적설` (17), `갤러리` (7), `12-05k` (10), `팬 게시판` (2), `기사 댓글` (4), `리그 뉴스` (3), `트레이드 11-17` (3), `삼각 트레이드` (4), `AI끼리 트레이드` (2), `AI 트레이드` (1), `11-09b` (43), `12-11` (135). Updated the two-club filter test for an explicitly named third club while keeping all blind tips out of club filters.
- `check-market-season-1215.cjs` with MARKET_BASE_ENGINE compared 387 days at seed 121523. Daily results, deals, 14 full state comparisons excluding community fields and boot time, and 3,262,424 draws matched. 81 blind tips, 41 two-name guesses, 30 disputes between sources, 16 recurring targets, 13 reunions and 294 distinct match headlines. See the guide for counts.
- `check-market-community-1215.cjs` and `check-fan-gallery-1215.cjs` passed in Chromium on the standalone HTML and local web package `6d841ac9f83ec39c` at 1366×768 and 390×844. The phone test now opens the three-way proposal panel with the actual select. News comment context, boundaries and UI, gallery 1208 and list, league news 1124, inbox and trade 1213 passed. No live posting, device or Safari test, push or deployment.

## Gallery release 1215

- 2026-12-15 KST · `work` · integration `eddbef093` through `cae3e3053`, tests `0247b77cb`. Kept the new series briefing, mobile navigation, safe refresh, transfer UI and all existing patch entries.
- Both local builds and static checks passed. Full new-game state and all 1,511,372 RNG calls matched the upstream engine. Passed filters `갤러리` (7), `12-15 이적설` (17), `11-09b` (43) and `12-11` (135). Later UI merges did not change these engine or rule sources.
- A changed draft and score invalidated the fixed test IDs and innings. Chromium passed both community journeys on the new six-game save at 1366×768 and 390×844, including the current eighth inning, both historical home-run links and an accepted real counteroffer. Safari and physical devices remain unverified. Use the main deployment job’s release.json comparison for live confirmation.

## Roster discussion board 1215

- 2026-12-15 KST · `codex-roster-share-1215` · `5926cb554` merged through `fdf433827` as `8419c59a4`. [API, moderation and editor flow](roster-hub-1213.md). D1 starts lazily. Publishing remains opt-in and only visible parent posts can be linked. Copies never write to a parent. Use test-only local data, never upload real rosters as part of release checks.
- Passed both builds and static, worker SQLite/R2 tests (11), hub (67 calls), thread and editor journeys (1366/390/320), file cancellation, deployment bundle, same-output and foreign-market checks. Passed filters 로스터 공유소, 로스터 제작 12-14 (27), 12-11 (135) and 11-09b (43). Rechecked builds, static, hub rule, 11-09b and full thread flow after integration.

## Cap initials 1215

- 2026-12-15 KST · `codex-cap-initials-1215` · `d4dd958b3`, `9e42c68c1`, `7fed0ef61`, integrated through `323efc0b6`. [Ten comparisons](../cafe/2026-12-15-cap-initials.png) and [rules](PORTRAITS.md). Unset `fronttime-cap-logo` uses the nickname initial A–Z. Keep explicit upload/auto choices, badges, native home uniforms and personal photos. Defer the v29 standalone additions until first use.
- Passed both builds, static, split manifest and full starting world including 1,511,372 RNG calls. Across integration rounds the rule filters `11-09b`, `12-11`, `얼굴`, `로고`, `유니폼 12-14`, `남색 모자`, `구단 주색 변경`, `패치 12-12`, `패치 사진 12-12`, `특성 AI 가치 제외 12-12` passed.
- Chromium standalone and split checks across this branch passed for uniforms (--all 3,259 × 2), careers, 352 face assignments in both modes, settings, logos, crops, sheet-face and match3d/state. Updated stale checks for WebP and composite PNG busts and decoded cap swatches. Additional QA covered 8,640 home player renders, 5,440 coach and graduate cells, 1,000 road renames and a `93a3f4e98` save at 684/390/1366. No physical iOS check or external café post.

## 2026-12-15 · codex-qc-1213 · Tablet, inbox and long career

- `862caa429` keeps recent subjects behind the spoiler gate, applies filters and reports the full decision count. `9706dc333` makes staff groups scroll separately on tablets. `512110195` exposes all Golden Glove seasons. See [inbox checks](qc-1213.md#tablet-and-inbox-checks--dec-15-utc), [career checks](qc-1213.md#long-career-continuity--dec-15-utc) and [award checks](qc-1213.md#golden-glove-season-access--dec-15-utc).
- `d9da68fb7` records caught errors and fails the run. One TypeError from the long game is being replayed from season 16. Use the 21 January files with `tools/check-long-history-1215.cjs`. 19,905 overlapping records passed. 329 units, world/RNG, eight final rules, inbox and tablet checks passed at `b908b802f`. Verified with Chromium at emulated widths, no physical device or Safari. [Korean titles](qc-1213-list.md) · [Rule audits](qc-1213-rules.md).

## Cap proportions 1215

- 2026-12-15 KST · `codex-cap-proportion-1215` · `e56d8af63`. [Before and after](../cafe/2026-12-15-cap-proportions.png) and [sizing notes](PORTRAITS.md). Size the mark from crown width and visor clearance. Retain the old symbol box for removal. Apply the same proportions to drawn portraits, previews, 3D caps and helmets.
- Both builds, static, split manifest, full starting world and RNG passed. Rule filters passed for `얼굴`, `로고`, `유니폼 12-14`, `남색 모자`, `구단 주색 변경`, `패치 사진 12-12` and `11-09b`.
- Chromium checks across this branch covered uniforms --all (3,259 × 2 × 3), 5,440 staff and graduate home cells, 400 patch and upload pairs, 52 crest examples, logo cropping, sheet-face, face pipeline (352), A–Z on all three reported poses at 390px @3x, trade and roster saves, and match3d/state. A 390px 3D resize check failed once under load, then passed alone and on the integrated build. No physical iPhone check or external post.

## Roster play styles 1215

- 2026-12-15 KST · `codex-roster-share-1215` · `fe8aea645` on `056bd9af2`, then `7c13ea6ad` through `080f9bb21` (engine byte-identical). See [the creator guide](roster-studio-1214.md#play-style-review-12-15) and [remixes](roster-hub-1213.md#posts-and-discussion-2026-12-15).
- Score on-field cues and completed-season records separately. Exact labels survive Excel, the in-game editor, hub copies and new games. Existing rows keep legacy behavior. Notes and source text stay in the local review. No real data, photos or user posts in builds, tests or fixtures.
- Built index, engine, split site. Static, 70 roster, 15 editor, 135 `12-11`, 43 `11-09b`, fresh-game RNG, 3-seed/5-stage identical outputs, site checks passed. Browser suites: traits, threads (local worker + note → save → reload → publish → byte check → download), hub, studio, assist, collab, splits, tenure, import-list and cancel. 1366/390/320. No production write probe.

## GG 1215

- 2026-12-15 KST · `goldglove-1215-ready` · `d6899ab82` through `dbf08b017`. Unified live projections, published ballots and archived results under league:gg. Reused season eligibility without a vote or a draw. Added toggleable award and All-Star fields, champion poster and gallery. Late portraits now update in place.
- Responsive pitching lanes and legacy spacing. The reserve list uses reqEntry after confirmation, reports a refusal or both roster moves and keeps draft edits. Fixed the single-player dropdown, duplicate alert and offscreen reply found on touch runs.
- Index, engine, split site and static passed. ONLY groups 골든포지션검수 (15), 경기 운영 (13), 콜업 요청 (2), 올스타 12-02 화면 (1), 패치 12-12 (1), 12-11 (135), 11-09b (43). Pre-integration three-seed snapshots matched across eight stages and again across five with the new archive. Chromium check-lineups-1215 and check-award-years-1215 passed, plus gameplan, All-Star, post-award/FA and touch runs at 320–2048 px. Tested the champion view from the winning side of a simulated season. With the runs-allowed merge, 투수 실점 기록 12-15 passed and all 22 Futures ERA / innings lines matched a saved season at 1366 and 390 px. Physical phones unverified.

## Roster copy stability 1215

- 2026-12-15 KST · `codex-roster-share-1215` · `512457c18` and `79b0b0fd1`, integrated through `3bfaabc15` at `760c3977d`. See [creator notes](roster-studio-1214.md#play-style-review-12-15).
- Preserve checked traits on a new note. Resolve conflicts and full slots deliberately, keep the inline editor above the mobile footer, ignore unchanged rows. Preserve entered tenths and zeroes after repeated copies and dependent grade changes.
- Passed index, engine, static and split site builds, 70 roster, 15 editor, 3 detailed ratings, 135 `12-11` and 43 `11-09b` checks. Matched 1,511,372 new-game RNG calls and the 3-seed/5-stage baseline. Browser checks for traits, a shared copy after restart and the studio at 1366/390/320 passed. The final merge also passed the feature, detail and fresh-world checks. Local worker only. No live post or bundled player data.

## 2026-12-15 · codex-qc-1213 · Season 21, tablet and roster imports

- The long-career exception above came from a released batter after a suspension. [Replay details](qc-1213.md#suspended-game-box-and-calendar-recovery--dec-15-utc) cover the original five seasons, day 8239 and the 2–1 result. `eda707591` records the box. `396ab1d50` restores missing past scores on load only with matching evidence from both clubs. Older missing boxes are left absent. Run `tools/check-season-totals-1215.cjs --history` on postseason files.
- `1798318f9` fixes the sinker and ground-ball rating conflict in `492c5a09b`. `b9741785a` protects blank potential estimates. `a2181c241` exposes every stored overseas standings year. `c9e147263` restores the tablet budget link and debt warnings. See [test changes](qc-1213.md#inbox-pitching-samples-and-roster-estimates--dec-15-utc) and the [Korean list](qc-1213-list.md). The full rule audits use fixed revisions. Check updated cases against the latest build separately.

- Same batch, [first load and first edit](qc-1213.md#first-load-and-first-edit--dec-15-utc). `7cce94a0d` makes r68 roster replenishment and school filling finish on the same load. `712346693` fixes the seven remaining detailed fields discovered in the first-edit probe. The 141,954-write replay passed and all 330 unit cases passed. Restore the original value manually only if a prior, already saved edit had lost its target.

## Roster preview copies 1215

- 2026-12-15 KST. `51be27066` integrated through `e930825c0`. Reuse verified preview content for opening a copy, retain independent editor data, and index player identity for bulk changes. Cancellation still restores the market, registrations and photos.
- Build and static checks passed. The roster, editor, registration and history checks passed (72, 15, 135 and 43). The two new targeted checks and 43 history checks passed on the final merge. Three seeds matched across five stages through day 40. Desktop and narrow-screen checks used the real workbook worker and local board fixtures. Check a stored same-ID replacement when changing the preview cache.

## 2026-12-15 · codex-qc-1213 · Save replay and delegation settings

- [Five-season replay and 47 two-load probes](qc-1213.md#suspended-game-replay-and-two-restores--dec-15-utc) · `360187f28`. The old raw 2046 save still flags the missing result. Use `check-season-totals-1215.cjs --history --reload` for load recovery. The independent rerun of the original faulty game kept one correct result with no exception and reached January 2047.
- [Delegation and desktop settings](qc-1213.md#delegation-and-desktop-settings--dec-15-utc) · `da07d56d6`, `011c57d2b`, `4b5131df1`, `844a5c8e7`, `ec825b454`. Build, static, world/RNG, 332 unit tests, the six browser checks and rules `카페 11-21 야구화이팅` and `12-08 구단 비교` passed. Third audit and longer careers continue separately. Device and Safari tests remain open. [Titles](qc-1213-list.md) · [Rule snapshots](qc-1213-rules.md).

## Roster imports, overseas history and team projections 1215

- 2026-12-15 KST. `d1351a09e` integrated through `6caf1421b`. Creators can set a two-way path on one domestic player, supply overseas aliases, affiliations, photos and history, and review rank components. Prior imported domestic top-level seasons now count for the 100 PA or 30 IP projection threshold. Existing games have separate opt-ins for two-way entries and overseas imports. No personal roster data is part of this build.
- Built and passed static checks plus a full new-game and RNG comparison with the pre-change engine. Final merged rule filters passed for rosters (76), overseas returns (24), replacing imports (10), returning foreign players (3), two-way players (32), predictions (2) and club comparison (1). The editor, owner goals, registration and history filters passed before integration. Ordinary games matched on three seeds at five checkpoints. Chromium verified the editor, sharing, threads, style proposals, cancellation, copies and a new synthetic round trip with affiliations and both roles at 1366, 390 and 320 px. Repeated the round trip after merging. Native mobile browser validation remains open.

## 2026-12-15 · codex-qc-1213 · Third audit complete

- [5,080 rule titles and verified replays](qc-1213-rules.md#rule-audit-at-c2642affd) · `c2642affd` passed 5,067 on the original revision. All 13 exceptions passed separately. `be92dd57a` passed the 144-case follow-up. `9df21b7e9` fixed the mentor UI harness, 7/7 with `멘토위임 UI`.
- [Evidence and remaining work](qc-1213.md#third-complete-rule-audit-and-comparison-screens--dec-15-utc) · `610122c79` passed club sorting at six widths, roster preview reuse/cancellation, rating colours and player tools. The 23 January club totals reconcile. A separate starter/relief chart discrepancy is being verified. [All titles](qc-1213-list.md).

## 2026-12-15 · codex-qc-1213 · Club pitching splits

- [Chart reproduction, fixes and 25-season evidence](qc-1213.md#club-pitching-charts-and-25-seasons--dec-15-utc) · `02fae4dbb` and `9a432e9ea` reduced 43 mismatches in 427 club observations to zero. Keep the `미분류` bucket for missing evidence, including older mixed-role saves. Recheck with `ONLY="QC 12-15 투수 보직"` and `ONLY="12-06v 구단 차트"`.
- `a57b5cfc8` restored all 17 club-record checks on the current WAR and standings paths. January 2051 and 25 seasons of records were verified. Follow up the owner warning text separately. [Titles](qc-1213-list.md) · [Full rule audits](qc-1213-rules.md).

## Finance 1215

- 2026-12-15, branch `work`, `9fe230e10..7618b0bd8`. Seasonal accounts, live FA reservations and top-40 limits, coach and import bidding, extensions and supervised sales or replacement. Replacement retains the league slot, schedule and contracts. No deployment.
- `c23e2c1a7` and `7618b0bd8` use the lower of financing and capital approval for construction. Cafe 993 had no save or capital balance. The Busan scenario assumes 27.56억 approved against 544.48억 financing and a 55억 project. Budget transfer and construction are separate decisions. A surplus in operations can cover the gap after upkeep. Signing funds need explicit approval.
- The GM sees recruiting and club operations first. `b3Left` already deducts annual costs. Marketing changes only consume the difference. Sales projections share the budget formula. Builds, static (16,252), full new-game state/RNG and the `마케팅 예산` filter passed. Chromium passed facility and planning checks at 1366/390/320, including the final 320 copy pass. Debt UI passed at 1366/390. Updated selectors for the collapsed ledger. The separate resolution UI suite was not rerun after this selector update.
- Earlier targeted passes included `12-14 재정`, `12-15`, `샐러리캡`, `상한`, `유보금`, `포스팅`, `재정결산검수`, `시설 예산`, `보직`, `스카우트` and `12-15 코치 재입찰`. Stale or failing cases in `모기업`, `외국인 교체`, `FA`, `외국인`, `코치` and `11-09b` were addressed and rechecked individually. The full rule suite was not run. A forced 20-club setup passed 60 budget rows, 20 transfers, 1,440 generated fixtures, controlled standings with native settlement and recovery/sale/replacement in the final slots. No full 20-club season was played.

- 2026-12-15, `work`, `87f1999f1` and `998abb61d`. Only growth above the opening recurring receipts forecast unlocks extra operations, capped at 10% of that base. Reconcile actual receipts once. Use `finFirstYear()` for a takeover that starts in autumn. Existing domestic salary is already funded. Changes to total pay and first-year pay on pending offers reduce transfer funds, separate from the top-40 limit. FA, negotiation, transfer and finance views share the same calculation. Old saves anchor to their existing roster on load. Sponsor rank handles missing standings and scales to league size.
- Both builds, static (16,278), full newGame/RNG (1,511,372 calls), `12-15 예상 수입`, `12-15 이적자금`, `12-15 FA 예산`, `예산 12-02`, `FA 1년 전·계약 마지막 해` and `12-05b 예산 #60` passed. The last two and the debt UI were rechecked after the missing-order fix and new spending expectations. Chromium passed planning, first-winter renewal/trade and cafe 993 at 1366/390/320, cash at 1366/390. Controlled native settlement with 20 ledgers passed, including a 12.49억 shortfall and repeat settlement. The 20-team fixture supplies standings and skips daily accrual. No full-season sweep, original cafe save or deployment.

- 2026-12-15, `work`, `79de30eae` / `d5c167673` / `a9729cb10` integrated through `3f89013c2`. The first winter shows the prior salary, current offer, change, WAR and demands with contribution, raise and refusal views. Guidance folds into the header. Apply the same minimum permitted salary in the approval preview, funds and arbitration. Imported production changes through `609a3734a`.
- Both builds passed. Chromium `tools/check-renewal-funds-1215.cjs` passed 1366×768, 390×844 and 320×640 including a custom offer. Targeted `12-15` filters for transfers, role bidding, coaching, FA holds, competition and forecast receipts passed in the integrated builds. The floor test initially used an unsettled current year. It passed using the actual opening-winter setup. Static and RNG passed through `a9729cb10`. Full rule suite and live deployment unverified at the time of this entry.

## scout-lock-1212-ready

- [Inquiry counts and assignment locks](scout-lock-1212.md).

## staff-world-1212-ready

- [Shared staff](staff-world-1212.md) training, school coaching, futures, promotions.

## editor-bulk-1212-ready

- 284746033 → 898159ef1. Single-club export, ID-only spreadsheet preview. Apply flags save, disables ladder. QA in HANDOFF.md.

## Sender photos 1215

- 2026-12-15 KST · `mail-portrait-1215-ready` · `7d7f9c549` through `3fafe01a1`. Removed the inline uniform-colour shadow on avImg. The saved uniform, image, frame and hit area stay unchanged. Keep minor visual fixes out of release notes per owner.
- White kit reproduction and fix at 1366 and 390 px, check-inbox-1213, check-photo-frames (10 screens at each width), check-profile-photo-1215 (9 cases), builds, static and 12-11 (135) passed. Browser emulation only.

## Finance and mobile header 1215

- 2026-12-15, `work`. Production run 49551172988 verified `0013726acc9f`. Initial world and 1,511,372 main RNG calls match `609a3734a`. All 43 `11-09b` cases passed in the earlier integration. The Busan cafe 993 recreation passed at 1366/390/320 with 36 boundary checks. The original save is unavailable.
- `c289be23a` fixes the 320px debt header overrun from integrating the phone back control. HTML build, static, `check-cash-display-ui-1212.cjs` (including back and progress targets) and `check-renewal-funds-1215.cjs` passed. No engine change. See [finance](#finance-1215).

## 2026-12-15 · codex-qc-1213 · Owner warnings

- [Owner warning evidence and pitching record checks](qc-1213.md#owner-warnings-and-legacy-pitching-checks--dec-15-utc) · [Korean titles](qc-1213-list.md). The warning text now follows season-end exceptions and the active threshold. Leave trust numeric for all decisions. Run `tools/check-owner-trust-1215.cjs` and `tools/check-ownership-ui.cjs` after changing these panels. Pitching roles on new saves should pass the strict check.

## 2026-12-15 · codex-qc-1213 · Postseason year selection

- [Bracket evidence and empty-bullpen rerun](qc-1213.md#bracket-years-and-bullpen-checks--dec-15-utc) · [Korean titles](qc-1213-list.md). Check both directions when changing the postseason selector. In a pre-opening two-league career with single-league history, open an old single-league year and return to the current projection. `QC 12-15 예상 대진` covers that path.

## 2026-12-15 KST · codex-club-ai-1214

- [Rival club policy and evidence](club-ai-1214.md). Gameplay through `bcfc1b064`, measurement tools through `832e73c5c`. Normal and hard after world creation. Eligibility, spending and competition still use the game's rules. No publication or deployment.
- `5fce77701`–`428bb3a30` cover roster projection, payroll, FA bidding, early extensions, released prospects, trade packages and regional foreign scouting. `5c42e0980` covers archived batters in suspended games. `c342afb72` covers winter courses, department assistants and expansion protection for national call-ups. `a6efbe8cf`, `ed95b41ce`, `436028c01`, `f62a50481` and `bcfc1b064` cover recurring medical needs, title rewards, early import changes, staff and prospect opportunities.
- Both builds and static passed. Local rule filters passed at the relevant checkpoints. Earlier checks included `12-11` (133), `11-09b` (42), `구단 AI 12-14` (101), `샐러리캡` (23), `트레이드검수` (8), `FA 레이즈` (8) and `AI 외국인` (8). The follow-ups passed `구단 운영 12-15` (19) plus 포상 (4), 빠른 외국인 교체 (3 within `외국인 교체` 17), 인선 (3) and 유망주 (4). Also passed `AI 동등`, `부상상태검수`, `AI 장기육성`, `구단주 12-03 우승`, `우승 포상`, `11-18 #489`, `AI 감독 선임`, `스태프 시장: AI 예산`, `코치 시장 경쟁`, `코치 보직 자유 제안: AI`, `AI 대행의 겨울 인사`, `감독 후보 12-14`, `유망주 기회`, `AI 동등·면담`, `카페 11-28 핵심 유망주`, `12-05p AI 유망주 육성`, `2군 주전 기용 요청: 쓰는` and `정원에서 보강할 때`.
- The pinned `check-foreign-market-baseline-1124.cjs` expects `dfe8b663` and fails on both baseline and update. Reran it with `FOREIGN_MARKET_BASE_ENGINE` built from `9fe230e10`. Full state `c0740254`, 1,511,372 main draws and next draw matched exactly. Left the pin intact.
- Playwright at 1366×768 and 390px covered the protected list, adjacent roster, advance contract card, player history and patch articles. Tested the Nov 6 and 19 submissions through reload and the actual Nov 20 pick. Replayed six winter reviews, 27 individual trade searches and 135 scouting boards. Career numbers in the report predate the final club improvements. The user's mixed-version 2035 save, full suite and human competitive difficulty remain unverified.

## 2026-12-15 KST · codex-club-ai-1214 · title races

- Gameplay `d8be0715f`. AI contenders move funds for actual FA offers and prioritize weak positions. Repeat contributors can ask for more at the next contract review. Sellers value cheap years of control when a strong rival gains a regular. [Matched markets, quotes and trades](club-ai-1214.md#contender-adjustments-december-15) used generated saves. Human title defense rates remain unmeasured.
- Both builds, static, syntax and 352 distinct rule cases passed across filters `우승 경쟁 12-15`, `12-06d 연봉`, `12-06d 왕조 연봉`, `FA 레이즈`, `독주`, `트레이드검수`, `샐러리캡`, `구단 AI 12-14`, `11-09b`, `12-11` and `구단 운영 12-15 유망주`. The first club run passed 98 of 101. Duplicate prospect fixture names caused three failures. `23696fb86` separated them and kept assertions intact. Reran the three failures using `현재 기량 기준에 못 미치는 고잠재`, `공시 중 선점·악성 계약` and `두 자리만 비어도 우수한`. All three passed.
- The default world check still fails on the stale `dfe8b663` pin. Direct comparisons against `9fe230e10` and `bab87a6ff` both passed with full state `c0740254`, 1,511,372 main draws and the same next value.
- The local Worker served all 13 requests including the exact engine. Wrangler dry-run passed. Production deploy stopped before upload without Worker credentials. Cloud network policy denies api.cloudflare.com and the live Worker. Check live release ancestry, deploy from the integrated tree and verify release.json when access is restored.

## 2026-12-15 · codex-qc-1213 · Cash, reports and postseason checks

- [Replays and browser checks](qc-1213.md#cash-offers-player-reports-and-postseason-links--dec-15-utc) · [Korean titles](qc-1213-list.md). These changes cover a valid cash offer fixture, mental scouting labels, postseason years, actual box-score navigation and broadcast masking. Production trade logic stays unchanged.

## 2026-12-15 · Roster file starts, biographies and blank personality

- The roster board has direct play and an editable copy, both for files and posts. The compact list and table share the same workbook, draft, validation and undo stack. Saving the first edit to a downloaded post creates a separate copy with the original post's attribution. The current game's roster remains opt-in under the editor.
- `22s_roster_careers.js` owns draft metadata, preseason medals, imported owners and manager candidates. Keep the workbook allowlist, editor columns, file export and preview in sync. Historical picks never grant service or a draft right. The game can show a historical winner without attaching the award to a player when a date of birth is missing.
- New roster rows retain the normal generation draws, then unprovided personality values are neutral. `rsMind` tracks those fields for display and blank export. Explicit inputs and the standard generated game keep their own behaviour. A user can opt into recovering older blank personality fields only for matching original domestic players. The isolated replay uses the original seed and requires two matches. A changed value is preserved. Matching a value the user set back to its initial draw is intrinsically ambiguous. Keep this option separate from normal photo imports, disabled by default and locked in hard mode.
- An explicit overseas preference can deter automatic offers for an established player. Manual listings still invite deals. Service and posting eligibility are unchanged. The batting estimator uses full first-team season lines to fit average and walks, and splits the contact tool between hits on balls in play and strikeout avoidance. Exclude career totals, underspecified lines and minor-level-only performance from that calibration.
- Checks include `ONLY="[로스터 이력" node tools/check-logic.js` and the browser suites `check-roster-quick-1215.cjs`, `check-roster-threads-1215.cjs`, `check-roster-world-1215.cjs`, `check-roster-traits-1215.cjs`, `check-roster-ranks-1215.cjs` and `check-mental-report-1215.cjs`. The new-game state and random stream match the parent. Three seeds also match through opening plus 40 days. Use synthetic input for public checks. External leagues, licensed artwork and personal sample files stay outside this repository and the public board.

## 2026-12-15 UTC · codex-club-ai-release-1215 · Production merge

- [Club decisions](club-ai-1214.md) · `e18402d67` reconciles FA reservations and actual foreign auctions. `9f5631a77` combines the expansion draft with league standings and explicit roster posting preferences from production through `dfb8d22ef`. The web title and full patch article both show all eight points, including national call-ups.
- Both builds, static, syntax, `12-15 FA 예산`, `12-15 영입 경쟁`, `우승 경쟁 12-15`, `12-15 이적자금`, `12-15 외국인 재입찰`, `12-15 외국인 총액`, `구단 운영 12-15`, `구단 AI 12-14`, `12-15 광역 연고`, `12-15b 양대리그 직접 제안` (176 cases) and `11-09b` (43) passed. The fallback test initially assumed the bidder won a public race. Verified the public bid, then repeated the cost check under a private scout lead. The failed case passed on its original seed. The integration run of `12-11` passed 134 of 135 immediately. See the population case below.
- Full initial state and next RNG match production via `FOREIGN_MARKET_BASE_ENGINE` (hash `75921637…`, 1,511,372 draws). The default November hash predates these builds. Local Worker dry-run, 13 requests, desktop and mobile web checks passed. Historical career comparisons predate this merge.
- Owner requested release via the active main push route. [Run 49570901724](https://github.com/kkhkkh20-bit/front-office/actions/runs/49570901724) verified `03e941c6aa15` on fronttime. The subsequent FA cap release `90148786f8b0` includes it. The two focused FA deadline and posting cap rules passed on that version.

### Expansion scores in the integration run

- Reproduced the same `12-11 인구 추세` failure on the pre-AI production engine `dfb8d22ef`. Removing Seogwipo eliminates the combined Jeju entry added by regional expansion. The other 20 entries retain their scores and order.
- The focused check now requires exactly that change, then requires the complete original table and unchanged RNG after migration. The failed title passed on its original seed. Across the integration checks and targeted reruns, 353 distinct titles passed. This follow-up only changes the test and handoff.

## 2026-12-15 · codex-qc-1213 · Forecasts and spending balances

- [Finance replay](qc-1213.md#operating-forecasts-and-header-balances--dec-15-utc) · [Korean titles](qc-1213-list.md). `78b785a73`, `253538e19`, `a5492040c` cover projected revenue, posted charges, settlement and the contextual budget header. The same 123-rule replay and seven header widths passed. In the 30-season replay the last five seasons accounted for all 5,760 regular games and 96 postseason games. The additional six cases in `1a13f67db` remove five unconditional assertions, including the single and split league odds check. These commits change checks only.

## 2026-12-16 KST · codex-roster-share-1215 · Roster starts and club history

- `f516cde2b`, `32a7e58a2`, `0a8592597`, `53cabe66b`, `b066e6e91`, integrated through `08257226d` at `a768c6fb9`. Tests in `e21515c63` and `f20478511`. Public changes are generic. Contributors supply the data and images. Do not ship the private test league.
- The start picker and GM screen use the selected club's optional panorama. The same image can belong to two clubs. Source workbooks and roster files carry the image and honor the photo opt-out. Historical events distinguish series winners, integrated titles, defunct clubs, legends and retired numbers. These do not give the GM wins. Existing games keep occupied numbers until the number change.
- Added 50/30/20 completed-season weighting by exposure, farm weighting, editable estimates, draft-order growth for younger players, the draft archive and defensive history. Explicit grades win. Overseas rows with a former team require a departure route. Posting and FA returns keep separate rights. Strong FA years can attract a Japanese offer.
- Both builds, static, packaged site, full new-game world + main RNG parity against the integrated upstream (1,511,372 calls), and Chromium quick/threads/traits/world/ranks/mental passed. Includes mobile 320/390, desktop, the worker with local storage, a closed comparison dialog, and file imports/exports. No public board posts were made.
- Passing filters include `[로스터 ` (93), `[에디터 ` (15), `영구결번` (29), `구단 역사` (4), `레전드` (32), `역대 우승` (1), `포스팅 복귀` (12), `해외 FA` (8), `해외복귀검수` (13) and `해외세계검수` (11). Earlier failures in legacy expectations were rerun after the fixes, including `경질 뒤 고교 운영 이사가 되면`, `전환: 지도·육성`, and the logo editor. The initial browser fixture lacked the departure route. It now verifies an explicit FA with and without photos.
- Merged-build `11-09b` passed all 43. Both private 10-club test books passed source ZIP → single file → import with matching fields, player images, awards, draft, stadiums and team history. Each season cycled through ten clubs on mobile. The optional broad `구단주` sweep started earlier in development is still running. No full unfiltered run.

## 2026-12-15 · codex-qc-1213 · Save switching and attendance

- [Verification](qc-1213.md#save-switching-chart-confirmation-and-star-attendance--dec-15-utc) · [Korean titles](qc-1213-list.md). On a career switch, release prior world caches and pending chart confirmations. On a roster change, draft or publicity event, update projected home and visitor demand. The funding change can affect subsequent AI hires, training and results. The linked seeded control reproduces the difference. Keep settled games and the original baseline intact.
- Follow-up checks cover treatment and recovery lists, owner goals, league expansion and the unfinished full rule pass. Use the commit IDs on each run when comparing concurrent updates.

## 2026-12-15 · codex-qc-1213 · Medical and recovery screens

- [Medical verification](qc-1213.md#injury-records-recovery-progress-and-medical-navigation--dec-15-utc) · [Korean titles](qc-1213-list.md). Private recovery and treatment rows, progress before completion, and recent returns now agree across layouts. Viewing those reports preserves historical records. Re-run the packaged medical staff check as well as the two recovery scripts. Keep testing chips after a desktop-to-touch transition.
- The January foreign-cap failure was a fired GM in the setup. The same-day notice is now checked against an actual released player. Hiring, meal, salary and FA rules are unchanged by the refreshed test fixtures. Additional checks on new clubs' prior-year ranks and the All-Star tab strip are separate.

## 2026-12-16 KST · codex-roster-share-1215 · Selection and workbook follow-up

- f4e76d34e and fb85ebef1 use the imported first draft order throughout selection and keep manager candidates distinct from same-name coaches when their ages differ. a3ad028ab and 86bec1aa7 support cancellable workbook reads, prepare the file's season during parsing, and take validated complete ZIP/XLSX starts to club selection. 7b1108bfa checks the expanded photo and history guide. Integrated a385e1545.
- Both builds, static, packaged site, 94 cases with `ONLY="[로스터 "`, and complete newGame / main RNG parity against a385e1545 passed (1,511,372 draws). Use `FOREIGN_MARKET_BASE_ENGINE` built from the current upstream for the last check. The older fixed hash differs on upstream itself. Earlier checks also passed `신인 드래프트 지명 순서`, `1년차 신인 순번`, `로스터 지명`, `12-11` (135) and `11-09b` (43).
- Chromium passed workbook, quick, ranks, cancellation, reuse, bulk photos, hub and threads checks including mobile. Board writes used the real worker with local storage only. Two private league books went directly to club choice from ZIP and single file, and saved editor copies reimported with player edits and staff intact. No private data or public test posts shipped.
- A wider finance check reproduced six failures identically on unmodified 08257226d and the follow-up branch. Filters were `피드백 11-18 FA 지원금`, `AI 규칙 동등 11-19 B2`, `구단주 11-26 유망주 장기계약` and `카페 11-27 FA 자금`. No budget or signing rules changed in this follow-up. The entire rule suite and physical phones were not tested here.

## 2026-12-15 · codex-qc-1213 · League goals and archived standings

- [League and expansion evidence](qc-1213.md#league-goals-and-expansion-records--dec-15-utc) · [Korean titles](qc-1213-list.md). Check an overall goal separately from one tagged for a league. The progress denominators differ. Do not classify a new club by its position at the bottom of the preseason list.
- In January, use the actual regular record, team run totals and postseason seeds from the completed year. A new division map is already active in a 20-club save, even if the previous year only had 18 clubs. The expansion and archived standings checks need a local compressed checkpoint. Production data and existing archives were preserved.

## 2026-12-15 · codex-qc-1213 · Injury edits and mobile controls

- [Treatment edits and actual returns](qc-1213.md#injury-edits-and-pain-treatment--dec-15-utc) · [Navigation and drag tests](qc-1213.md#mobile-game-plan-and-all-star-controls--dec-15-utc) · [Preference paste checks](qc-1213.md#table-preferences-and-combined-verification--dec-15-utc) · [Korean titles](qc-1213-list.md). Pending pain treatment needs explicit recovery before deletion. Previously deleted rows remain unavailable.
- Two adjacent deployments returned Cloudflare 10013. The existing workflow later verified the prior main `1f181d77b` at 18:28:38 UTC. Check the release of each newer main separately. Verification used local Chromium and generated saves.

## 2026-12-15 · codex-qc-1213 · Workbook cells, update notices and January archives

- [Blank cells](qc-1213.md#empty-workbook-cells-and-explicit-zeroes--dec-15-utc) preserve earlier totals. Explicit zeroes still apply. Already overwritten values require the original records. [Update notices](qc-1213.md#update-notices-in-a-running-game--dec-15-utc) preserve unsent form text and focus on arrival. A later release can notify a tab again after dismissal.
- [35-season totals and bracket checks](qc-1213.md#season-35-and-archived-totals--dec-15-utc) · [Korean title index](qc-1213-list.md). The updated long-history checker requires the generated January data. Use the unmodified career for the next season. The simulated playoff participant was a separate local fixture.
- Previous main `2f0821099` passed local verification. The [automatic promotion](https://github.com/kkhkkh20-bit/front-office/actions/runs/49616328541/job/152799173812) returned Cloudflare 10013. Verify the live commit in the workflow for the next main.

## 2026-12-15 · codex-qc-1213 · Prospect choices, menu controls and regional fan navigation

- Integrated the regional fan map from `83907e52c`. Read [menus](qc-1213.md#section-menus-on-touch-and-desktop--dec-15-utc), [prospect removals](qc-1213.md#manual-prospect-removals--dec-15-utc), [fan navigation](qc-1213.md#regional-fan-report-keyboard-navigation--dec-15-utc) and the [Korean title index](qc-1213-list.md).
- `abb6fb06d` uses optional `G.amAutoSkip` for manual removals during automatic following. `93518442a` retains focus and accepts quick, consecutive fan report choices. This batch leaves the incoming game engine unchanged. The [full rerun](qc-1213.md#verification-with-the-regional-fan-map--dec-15-utc) passed 1,356 checks in eight browser scenarios and 338 unit checks. Real phones and Safari are unverified.
- Follow-up work on regional shares before a season turn and previous season counts starts with four reproductions in `edcc850ac`. The workbook and update notice release `f5ca61de6` passed its automatic live version check at 19:38 UTC.

## 2026-12-15 · codex-qc-1213 · Fan archives, staff budgets and division races

- Integrated the stage 4 two-league AI changes from `45bbc8574`. Read [division races](qc-1213.md#division-races-and-the-last-wild-card--dec-15-utc), [training ground](qc-1213.md#training-budget-after-switching-staff-tabs--dec-15-utc) and [fan counts](qc-1213.md#fan-counts-at-season-close--dec-15-utc). `1702cdd34` and `a067a8e21` keep the rival in the club's own division or on the final wild-card line. Future AI choices in 20-club divisions can differ.
- `0cd854d49` keeps a winter-only `sea.fanMapClose` alongside the existing season count. Older saves have a fallback. Regional history that was never stored cannot be reconstructed. There is no change to the team's financial market ratio or to the applied city shares before the next annual update.
- [Trade checks](qc-1213.md#transfer-balances-and-salary-approval--dec-15-utc) cover the four failures reported on the stage 4 branch. [Career evidence](qc-1213.md#seasons-36-to-40-and-20-clubs--dec-15-utc) reaches January 2066 with 20 clubs. The [Korean title list](qc-1213-list.md) links each correction to its commit. Automatic deployment of `a493c45a1` was verified live.
- Separate follow-up on `codex-qc-trade-balance-1216` covers actual balances after successive midseason trades and transfers of players in military service. Reproduce both discrepancies with `ONLY="12-16 트레이드 이적자금" node tools/check-logic.js` on `da8348f97`.

## 2026-12-15 · codex-qc-1213 · Start screen and update retries

- This separate merge on `c178b7afd` preserves its handling of changed release files. `143a6e791` bounds automatic title retries and the manifest request and resets the counter on a successful start. [Reproduction and verification](qc-1213.md#start-screen-and-update-retries--dec-15-utc) · [Korean title list](qc-1213-list.md).
- Run `node tools/check-boot-retry-1216.cjs` on a freshly built site for the initial loader. Keep `tools/check-update-reload-1215.cjs` for save protection when updating an active career. The previous fan and league merge `bb57395b5` was verified on the live site.
- The independently tested transfer and service-year payroll changes are still being integrated on `codex-qc-1213` and `codex-qc-renewal-pay-1216`. Check the later entries for their results.

- 2026-12-16 codex-roster-share-1215 6920955e2. Owner titles only in dialogue, no meeting rule changes. Owner portraits match club and incumbent on live imports, preserve manual edits and export them. Passed build, static, site, full newGame/RNG against bb57395b5, ONLY="로스터 구단주", check-meeting.cjs (four viewports). Full suite not run.

### Search
2026-12-16 all-player-search-1216-ready f65766e14. Full pro directory via magnifier or league stats. Same-league current grades in UI only, potential still scouted. Build, static, 12-11, 11-09b, scouting and directory tests. Mobile Chromium emulation, no physical device.
## Schools 1215

- 2026-12-16 KST · work · 760dee931 through 1e7489efc plus alumni follow-up. Schools, U-league finals, regional aid, staff, practice, referrals, draft supply, school alumni and legends. See docs/design/{regional-baseball,hs-office}-1215.md.
- Pre-alumni builds, static, standalone/split UI, filters 12-15 지역야구/운영실/선수추천/선수수급 and 11-09b passed. Default world hash already stale at base. Direct comparison with 4b1e3cb7e passed. School-only 60 seasons passed. Stopped long pro trials early at owner request. No roster changes. Position shortages remain possible. Alumni data checked on 2046, 2046 school UI passed at 1366/390/320, long run not rechecked.

## Deployment guide 1216

- 2026-12-16 KST · `codex-deploy-guide-1216` · `abb20d8e8`. [DEPLOY.md](../../DEPLOY.md) supersedes the old local Wrangler directions. The owner keeps tests and reviews local. Reserve GitHub Actions for the requested production release and its live SHA check.
- Docs only. Both builds, static, world and RNG against `9bef2479c`, identical engine, GFM links and a local two-clone push rehearsal passed. Verified historical runs 49513517062 and 49671472804, including the final matching SHA lines. No gameplay filters or new production release for this documentation.

## 2026-12-15 · codex-qc-1213 · Trade funding, service years and season saves

- The [follow-up](qc-1213.md#salary-projections-for-trades--dec-15-utc) from the fan and division entry is integrated. `cdfab9108` projects dated moves on player copies. The trade quote uses the change in each team's rounded payable salary, including military service. The 100만원 boundary and unpaid days can change approval of future deals. Existing contracts and past transactions are unchanged.
- [Extension quotes](qc-1213.md#extension-rounding-for-service-years--dec-15-utc) use the same rounded club payroll in `5139a39c4`. A January contract for a player returning from service could leave -1 or refuse a fully funded signing. Repeat `ONLY="12-16 연장 이적자금" node tools/check-logic.js` and `node tools/check-renewal-funding-1216.cjs`. Use `tools/check-renewal-years-1216.cjs` for generated January saves. Existing service dates and signed deals stay as they were.
- [Unsigned signings](qc-1213.md#unsigned-players-and-tryouts--dec-15-utc) cover the remaining-season salary, full FA compensation and tryout spending for both user and AI. Recheck with `ONLY="12-16 국내 영입 잔액" node tools/check-logic.js`. The older full rule sweep on `609a3734a` was paused at a group boundary at the owner's request to wrap up. Check the final log for the coverage reached.
- Recheck with `ONLY="12-16 트레이드 이적자금" node tools/check-logic.js`, `ONLY="12-15 이적자금" node tools/check-logic.js` and `node tools/check-trade-funding-1216.cjs`. [Winter fixture](qc-1213.md#winter-transfer-budget-fixture--dec-15-utc) · [Browser evidence](qc-1213.md#trade-approval-and-continue--dec-15-utc) · [Korean title list](qc-1213-list.md). Automatic deployment of `bcafd89af` was verified on the live site.

- 2026-12-16 codex-roster-share-1215 c4f5c4268. Guided club work, missing data drill-down, version and description editing, attributed revision form. Passed builds, static, full newGame/RNG vs fd0096db2, check-roster-helper-1216 and check-roster-threads-1215 on desktop and mobile with simulated publication. Full suite not run.

- 2026-12-16 codex-roster-share-1215 1caf71706. Compact board, pinned instructions, compose, thread downloads and author attachment swaps. File pointers auto-create via 0011-equivalent bootstrap. Verified builds/static, full newGame/RNG vs fd0096db2, roster server tests (15), check-roster-threads-1215 and check-roster-hub-1213 (65 API calls after updated board label selector). Local mock uploads only. Full suite not run.

- 2026-12-16 codex-roster-share-1215 8c9875882. Dedicated main menu entry with board, library, creation and start settings. Retained new game shortcut. Passed builds, static, newGame/RNG vs fd0096db2, roster server 15 tests, check-roster-main-1216 (fresh build, PC and phone with/without resume), check-roster-hub-1213 (65 requests after updating sort label selector). Full suite not run.

- 2026-12-16 codex-roster-share-1215 1b8d9d41c. Board-first rows, top filters, bottom search and compose, file actions in library/creation, thread actions. Local builds, static, site, RNG, main 1366/390, threads, quick and assist passed. Hub desktop passed, mobile initially missed immediate click then passed instrumented standalone with settled tap and 44px buttons, forced 404. Full suite and production writes not tested.

### 2026-12-16 | work | 82e0f4458 | Alumni and school tradition
- Five prestige tiers, recent debuts, regulars, honours and US contracts, capped annual decline and permanent tradition. Staff candidates, gifts, FA stories and school History use the same data.
- Both builds, static, pre-change full state/RNG, 모교 성장 (1), 고교 운영 12-02 (6), 학부모 학기별, 포스팅비와 해외, 지도자 풀에서 (one each) passed. Targeted office checks replace the long full office run. 2046 save History + alumni passed at 1366/390/320. Controlled 60-settlement rise/decline check, not a full league simulation. No production release requested.

### 2026-12-16 | work | 5389fc9e3 | Founding appointments and GM contacts
- First three registered seasons, including reopening. Referrals and eligible local requests use personal ties. Includes 82e0f4458 and origin/main c906be0f6.
- Both builds, static, full state/RNG, 신생고와 단장 인맥, 2046 save with a simulated new opening at 1366/390/320 and mobile confirmation passed. Owner requested this release.

## 2026-12-16 KST · codex-overseas-gms-1215 · Overseas GMs

- [Rules, save boundaries and checks](overseas-gms-1215.md). `eabdadf2e` and `a5f6a2bf9` enable AI and direct GM appointments for 78 clubs, league calendars and playoffs, trades, staff, tactics and drafts. Triple-A shares picks with its parent. Running legacy seasons finish under their prior rules. `ec99c8e23` and `10b770f49` cover fast progress, portraits and resume.
- Build, static, pre-appointment world and next RNG draw against `c6ae9899e` passed. Standalone and packaged GM UI and speed checks passed, plus adjacent desktop/mobile pages, all 98 club rosters, historical tables, domestic appointments and portrait careers. Full careers passed for MLB ×2, AAA, NPB and CPBL, plus an 11-season overseas simulation and the 2026 to 2027 upgrade in `59a9851c6`.
- Passed filters include `해외 단장 12-15` (17), `해외 운영 12-15` (14), `11-09b` (43), `12-11` (135), `스카우트` (131), `보직` (52) and `코치` (216). The last two initially counted 21 same-role hires as transfers in both builds. `da21ac341` checks the actual winning terms and caught deliberate club and salary mismatches. `a21f3b8da` records the independent world and roster references.
- Other passing filters were `야인`, `job-offer-1212`, `해외 리그`, `ovs-league1-1212`, `해외 몰아`, `해외 대진표`, `외국인 OB`, `메이저 40인`, `해외 복귀`, `외국인 교체`, `역수출` and `공별`. The overseas ecosystem check passed all 14. Verification used filtered rule runs and local builds. No full unfiltered run or live deployment.

## 2026-12-16 KST · codex-overseas-gms-1215 · Calendars, service and career reputation

- `b66758dcf` adds [2026 calendars, contract and roster rules, local and global ratings, GM-only invitations](overseas-gms-1215.md). The source fixture packs regenerate byte for byte. Future seasons are generated. Opening service is estimated, Japanese amateur routes use draft age and winter negotiations are simplified. No push or deployment.
- Built both outputs. Static checks, the full new-game save and next RNG draw against `c6ae9899e` passed. Playwright passed at 1366, 390 and 320 for the GM workflow, career offers and player ratings. A full year passed with a July reload in each playable overseas league. `check-overseas-long-1216.cjs` verified a century of US and Japanese fixtures and 14,400 ratings over 480 player moves.
- Rule filters passed for `미국 일정·계약 12-16` (7), `일본 일정·선수 12-16` (5), `해외 단장 제의 12-16` (3), `명성 12-16` (7), `명성 12-02` (3), `해외 단장 12-15` (17), `해외 운영 12-15` (14) and `ovs-league1-1212` (3). `외국인 의향 11-25` caught a star with only recent minor-league rows. Accounting for earlier major-league appearances fixed it and all three tests passed.
- Also passed `외국인시장 11-24`, `review11 12-12 ovs-market`, `검수 #1063`, `검수 #597`, `해외 복귀`, `owner 12-01 해외 리그 경기 단위`, `해외 대진표`, `12-15 구단 기록`, `12-12 roster-easy 선수 창`, `야인 기간 하루`, `카페 11-26 야인 제의`, `job-offer-1212`, `검수 11-07 단장 경력`, `단장 돈·시설`, `카페 12-02 메이저급 FA`, `검수 11-09zb`, `우승하면 다음 시즌 관중`.
- `11-09b` (43), `12-11` (135), the June 2026 save upgrade through 2027 and the packaged calendar speed checks (1366 and 390) passed. No outstanding failures in those runs. The full unfiltered suite and a multi-decade game simulation were not run. Long-career eligibility was exercised with controlled season results.

### 2026-12-16 KST · codex-overseas-gms-1215 · Release integration

- Combined `af8daa35c` with `664aca030`. Kept all main tests, patch notes and modules, including split-league standings, new school appointments and Japan FA. Fixed an unavailable notice in the isolated high school role check. Blocked domestic actions and their inbox buttons now give the same reason to overseas GMs.
- Local builds, static and complete new-game comparison to `664aca030` passed (1,511,372 draws). The engine stayed byte-identical after the notice fix. The 100-year calendar and 20-season player tests, GM and player cards, contracts, invitations, saves and club operations at 1366/390/320 passed.
- In addition to the US, Japan, GM, operations, reputation and invitation filters above, checked `11-09b` (43), `ovs-league1-1212`, `양대리그 2단계`, `로스터 진출 12-15`, `코치 보직 FM`, `카페 12-14 뤼롱 → 대표 12-15`, `고교 이사 12-13 프로 권한` (passed after the fix) and `12-13 고교 개선 역할`. All 115 selected rules passed. See the deployment workflow for the live release commit.
- `e26179ede` passed packaged progression and partial-day save checks at 1366 and 390 following a fixture correction in `check-fast-progress-1214.cjs`. The `664aca030` and release browser worlds produced identical stops and next draws for position (521214), extension (521215), reinforcement (521221) and a full week (521232). All three speeds now exercise each case.

- 2026-12-16 codex-roster-share-1215 e1a494717. Protect club icons in trade paths, keep user-initiated exits. Built both outputs and site, static, RNG baseline, trade icons, fan backlash, AI trade UI and trade desk checks, plus private imported roster smoke test. Updated stale mobile selector and changed unsolicited fan test to explicit listing. Broad trade filter stopped early, full suite not run.

## 2026-12-18 · Waiver funding · codex-qc-1213
- c587e5a99 checks remaining domestic salary at filing and again at award for all clubs. No change to FA compensation picks or second drafts. Already awarded contracts are unchanged. See [QC](qc-1213.md#waiver-transfer-funds--dec-18-utc).

## 2026-12-18 · Second draft and FA compensation budgets
- a5bcf99e4 checks the net commitment before user and AI picks. See [QC](qc-1213.md#inherited-contracts--dec-18-utc). No changes to existing deals or cap thresholds. Use ONLY="12-18 승계 이적자금" node tools/check-logic.js.

## 2026-12-18 · Second draft returns
- See [return checks](qc-1213.md#second-draft-return-deadlines--dec-18-utc). The AI can still complete on the final day. A legacy wait missing its start date gets one window from first inspection. No historical transfers or payments are reversed.

## 2026-12-18 · Player meetings after transfers
- cafd10318 closes unresolved treq, pmed and pdem events for the departing player and removes their matching follow-ups from the former club. See [meeting checks](qc-1213.md#player-meetings-after-transfers--dec-18-utc). Applies at the time of a move. No reconstruction of previous stints.

## 2026-12-18 · Club disputes on departure
- d1cf150cf clears the active protest, promise escalation flag and refusal count at a change of club. It closes pending pboy decisions too. Do not clear actual suspensions, discipline settlements or career request history. See [checks](qc-1213.md#club-disputes-on-departure--dec-18-utc).

## 2026-12-18 · Training and pitching after a move
- [Transfer checks](qc-1213.md#training-and-pitching-after-a-move--dec-18-utc) cover first-week injury risk and returning pitchers. Keep accumulated training and completed courses. This applies on a new departure, without rewriting old saves.

## 2026-12-18 · Rest and game plans on departure
- [Quick return tests](qc-1213.md#rest-and-game-plans-on-departure--dec-18-utc) cover a player leaving and returning before the plan screen opens. Clear only that player's instructions, including parked club rest settings. Keep rest logs and position rules.

## 2026-12-18 · Manager assignments on departure
- [Manager checks](qc-1213.md#manager-assignments-on-departure--dec-18-utc) cover the old position bonus, observation time spent at another club and playing-coach salary on immediate return. Preserve completed reports, progress and same-club contracts.

## 2026-12-18 · Draft eligibility and ownership
- [Draft checks](qc-1213.md#draft-eligibility-and-ownership--dec-18-utc) cover GM changes before the showcase, invitees leaving the pool, conditional counts and a stale swap offer. Preserve completed attendance and recheck all pick owners before swapping.

## 2026-12-18 · Scouting rechecks after a move
- [Recheck tests](qc-1213.md#scouting-rechecks-after-a-move--dec-18-utc) cover club changes, departed candidates and AI priorities. G.rchk stores all clubs. rchkQ now returns the current club's eligible requests for display and capacity. Mutate G.rchk directly when cancelling.

## 2026-12-18 · Amateur watch lists and focus
- [Watch list checks](qc-1213.md#amateur-watch-lists-and-focus--dec-18-utc) cover signed players, the 80-person limit, priority keys and the re-selection notice. Keep historical standings intact. Check eligibility before evicting anyone.

## 2026-12-18 · Scout identities and field reports
- [Observation checks](qc-1213.md#scout-identities-and-field-reports--dec-18-utc) cover mixed ID types, missing players and signed prospects in game feeds. Distinguish scouts by ID even when names match. Filter missing players before ranking weekly highlights.

## 2026-12-18 · Personal test appointments
- [Booking checks](qc-1213.md#personal-test-appointments--dec-18-utc) cover mixed scout ID types, duplicate charges and a withdrawn player's cancellation notice. Keep same-day tests by different scouts independent.

## 2026-12-18 · Playing-coach club eligibility
- Live tenure fix: 3da208b52b05. Recorded current-club seasons only, while boot world keeps the legacy eligibility. Rule tests: playing coach 13, 12-11 135, post-deploy 11-09b 47; full new-game state and main RNG matched. Follow-up branch fix/playing-coach-staff-off blocks new contracts in staff-off mode without changing the annual AI roll or departure cleanup.

## 2026-12-18 · FA last-look stale mail and staff commitments
- FA fix deployed as 949cb2a63811. A wrong-club last-look rejection is read-only. Last-look rules 5/5, 12-11 135/135, 11-09b 47/47; full new-game state and main RNG matched.
- Follow-up: fix/committed-assistant-pay includes assistant salaries in their contracted fiscal years and only active current-year playing-coach allowances. Tested from the commitment forecast entry point for both club ownership paths.

## 2026-12-18 · Five-fix releases
- The first five-fix batch is live as 107a0dc6cf2c: assistant pay, two FA market cases, unemployed salary actions, and physical stadium identity. Five new rules, 12-11 135/135, post-deploy 11-09b 48/48, and full new-game state and main RNG matched.
- Follow-up branch fix/training-waiver-batch covers weekly training draft timing, former-club training requests, school visit cancellations, a military-adjusted FA contract end, and the December waiver minimum salary.

## 2026-12-18 · Paused games, release pay, scout familiarity and stadium
- Branch fix/rain-salary-scout-stadium-batch; code commit 7ba5e4b60: respect break dates and occupied game slots for suspended games, count agreed preseason release pay, count current AI scout assignments, and forecast remaining games in the venue open on each date.
- Five regressions fail on the base and pass with the fix. Static checks and full new-game state/RNG comparison passed. Targeted historical checks and the live commit are recorded by the release run.

## 2026-12-18 · Rookie and trade record corrections
- Branch fix/draft-and-trade-records-batch: count played import seasons for rookie tenure, keep secondary-draft players trade-locked until return is resolved, and run the January two-way review at a departed GM's former club.
- Attribute trade pick results only to the club that exercised the pick. Both roles count in new snapshots, with legacy trade baselines preserved, and compact archive rows retain the new basis.
- Five new rule tests passed; the full untouched starting-world state and RNG match. No patch-note entry for these fixes.

## 2026-12-18 · Posting returns, staff pay, fall league and position commitments
- Branch fix/contract-pay-and-fall-batch: measure each same-season failed posting's marginal cap charge without reusing the replacement slot; keep paying retained coaches until their successors take over; honor explicit end seasons for staff commitments.
- Paid fall league reservations follow the club when the GM becomes unemployed; a same-year position promise counts only starts since agreement. Five regressions were reproduced before the fixes and pass with them.

## 2026-12-18 · Roster advisories, former-club AI and draft clock
- Branch fix/roster-advisory-followup: identical same-day cap advisories stay single after reading; hard cap messaging explains that new additions are cut last rather than never.
- Former clubs receive the same salary holdout negotiations and injury treatment while the GM is unemployed. The draft timer ignores ineligible board names, and expired manual/timer actions cannot pick or pass for a former club. Five regressions started red.

## 2026-12-18 · Stadium, scouting, loans and territorial draft
- Branch fix/stadium-forecast-followup: date-specific premium, advertising and upkeep after a midseason ballpark opening; correct zero-revenue debt ratio display without changing debt rules.
- Legacy AI scouts accrue time after their first recorded day and transfers bank the previous region's stint. A last territorial draft slot no longer requires a college player outside its eligible region, including the mock forecast. Five rule regressions were reproduced before the fixes.

## 2026-12-18 · Refund accounting, protected cash, and league schedules
- Branch fix/budget-schedule-and-world-series: support-funded stadium refunds reverse the construction exclusion, and loan payoffs protect other commitments while crediting the actual reduction in the payoff loan's next principal.
- Suspended games skip dates already occupied by a shared stadium's other tenant. Japan's draft uses the current year's standings across the two circuits; a tied World Series uses the prior head-to-head, division, then league records.
- Five regression cases fail against the parent engine. Draft classes and existing selections remain unchanged; no player-facing patch note.

## 2026-12-18 · Valid game starts and former club controls
- Branch fix/rest-and-player-availability: consecutive starts follow the lineup that actually took the field; a game that fails before a result or suspension does not write the rest log or streaks.
- Old military actions cannot be exercised while unemployed. Rehab failure mail preserves the early-return risk it actually used, and an unemployed former GM cannot override the normal injury-retirement default.
- Five targeted rule regressions start red. These corrections need no player-facing patch notes and add no main RNG draws.

## 2026-12-18 · Draft room clock, NPB pinch hitters and deadline clarity
- Branch fix/draft-clock-and-overseas-pinch: pause the optional draft clock on room exit, resume the remaining time on return, and invalidate off-screen timeout callbacks.
- In NPB games without a DH, enter a queued pinch hitter only when he actually bats and replace the associated pitcher before he can pitch again. No box-score game is credited to an unused replacement.
- Keep sponsor auto-accept rules while explaining which offers expire before automation. Archive the actual seeds and safely read missing rounds when a supported shortened postseason skips preliminary series.
- Five regressions reproduce on the previous engine. Verified navigation and expiry at phone and desktop sizes; no patch-note addition.

## 2026-12-18 · Trade and FA deadlines, and live batting records
- Branch fix/trade-fa-and-broadcast-batch: stale trade offers cannot be revived through the counter or revert controls; late FA negotiation uses the last actionable day from the market's actual close schedule.
- Overseas walk-off hits cap scoring credit at the winning runner's advance; no-DH relief pitchers inherit the slot from the departed pitcher. Domestic two-way DH broadcast snapshots use the batting view and keep older saved batting-box rows authoritative over a mismatched pitching snapshot.
- Five rule cases were reproduced before these fixes. No release-note change.

## 2026-12-19 · Imported draft history (53)
- Branch tor53-20261219, based on 5429bdd72c2d. Derive the menu from available records, preserve distinct player IDs, link retired cards and filter by an active domestic or overseas club.
- Five regressions failed before and passed after, plus two roster rules. Verified draft history and the neighbouring board at 1366px and 390px; the compiled engine and seeded new-game state match main.

## 2026-12-19 · All-Star presentation (54)
- Branch tor54-20261219. Match the recorded league labels in the roster, MVP, boxes and awards; open the selected season from the history table; distinguish an unheld derby from missing data.
- Five rule regressions, static checks and desktop/phone All-Star and news navigation verified. No game engine or patch notes edits.

## 2026-12-19 · Retired franchise archive (55)
- Branch tor55-20261219. Keep the franchise marker separate from Futures rows. Old archives with only a marker retain verified first-team records without inventing the missing Futures records.
- Five targeted rule regressions and real retired-card checks at 1366px and 390px. The complete seeded new-game state and next main RNG draw match main.

## 2026-12-19 · Dynasty and GM timeline (57)
- Branch tor57-20261219. Use the completed season to select the middle-year GM; stop a personal five-year window at a franchise succession. Cite the club identity of the season in appointments, titles, departures and retired-number history.
- Five targeted regressions, actual timeline and dynasty navigation at 1366px and 390px, and exact seeded world/RNG match. No patch-note change.

## 2026-12-19 · tor61-chronicle-tenure-20261219

- Chronicle only: player milestones now use dated GM transitions instead of the year-end club. Unknown or same-day transition order stays labeled as club history. Explicitly GM-attributed MVP and franchise-star events survive an in-season move.
- Verified five failing-to-passing regression cases, eight adjacent career tests, both builds, static checks, identical seeded world and RNG, and desktop/mobile Chronicle plus neighboring dynasty view. This patch never changes a saved record or game rule.

## 2026-12-19 · tor62-profile-history-20261219

- Active and resigned GM career cards now use the recorded season for contract, standings, trade and settlement club names. Never display a successor's badge on a historical row. A missing rank stays blank in the compact profile.
- Five failing-to-passing rules, both builds, static checks, identical seeded world and RNG, and desktop/mobile active and resigned profiles plus neighboring dynasty screen.

## 2026-12-19 · tor63-genealogy-badge-20261219

- The previous GM summary and expanded season row reuse the historical club renderer in the genealogy view; do not imply a replacement's logo was the old club's crest. The current GM badge and saved ledgers are unchanged.
- Two intentional red/green checks and five adjacent profile rules passed. Built both outputs, verified static and identical seeded world/RNG, and checked actual genealogy plus neighboring chronicle in desktop and phone viewports.

## 2026-12-19 · tor65-historical-player-club-20261219

- Historical player and league championship records no longer use a current emblem for a predecessor era. The player season component keeps the military-service mark and current club badges. Pre-game champions are no longer highlighted as the current user's club when the franchise was replaced.

## 2026-12-19 · tor64-gm-champion-20261219

- GM card championship clubs use the latest winning year within each franchise era. Same-era wins still yield one club; a re-founded club using the same slot no longer takes credit for an old championship. No saved world or RNG changes.
- The three focused rules cover the old label and badge, distinct eras on one slot, and same-era dedupe with unrelated runners-up.

## 2026-12-19 · tor68-award-season-identity-20261219

- Season awards, Golden Glove finalists and older All-Star boxes respect the recorded club era. The active-season award race explicitly passes its own year so visiting past awards cannot replace its club name with an obsolete one.

## 2026-12-19 · tor67-manager-franchise-20261219

- Keep new manager records separate when the same manager stays through insolvency and re-founding. The historical table splits successor and predecessor records; old combined rows stay intact under a plainly labeled legacy heading. Missing legacy tie totals display as zero.

## 2026-12-19 · tor70-historical-home-highlight-20261219

- “Our club” emphasis in award cards/races and All-Star rosters/Derby now requires an employed GM and a matching franchise era. It does not change the MVP, winner or Best-12 markers, stored records or in-game results.

## 2026-12-19 · tor71-observation-selection-20261219

- The watchlist clears selection when filters or save slots change, prunes hidden rows, and limits bulk removal to visible picks. Individual removal also prunes selection; the success count reflects actual removals. School and overseas string keys continue to work.

## 2026-12-19 · tor73-japan-roster-20261219

- Japan active draft validates net registered places before any moves, including two-way exchanges. Farm walk-offs stop at the winning plate appearance; accelerated dates replay missing games before archiving and drafting. Registration changes use the previous and incoming organization. Past seasons show archived farm standings, not the current farm roster.
