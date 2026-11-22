# Stadium, broadcast and sound integration

This batch squashes the approved final source of PR #337 (`611dd3b4f3e4f609b2dc2f58feb3e721ff68b199`), including the earlier #326 stadium (`7eee4e18`) and #336 broadcast (`c655ddba`) work, onto frozen base `b589c66f1e0e8ceca0572123bef90c1b536f6020`. This is source integration, not a claim that those original PRs are already merged or deployed. The imported 11-21 reports are historical receipts, not results for this new candidate.

The current FA/settings changes are preserved. The patch-note entry describes completed venue styles, low backstop advertising behind the batter/catcher, compact PC broadcast cards with hover/keyboard details, small-screen pitch visibility, sound cleanup and three event photographs. The b589 FA patch-note entry remains. Both sides of the `check.sh` conflict are retained: management checks and all stadium/broadcast/sound checks remain required.

The rejected automatic swing-return experiment is excluded. The existing `motion.mjs`, `athletic-motion.mjs` and `scene.mjs` swing adapter remain byte-identical to b589. Stadium geometry adds only decorative resources; the scene module manifest adds `stadium.mjs` next to its importing scene entry. Engine/core module order, game rules, `R()` calls and save structures are unchanged. The rebuilt engine equals b589 byte-for-byte (SHA256 `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`). Unknown/module/3D/build changes continue taking full CI; no UI fast-route allowlist is expanded.

Sound ownership is transient UI state: one-shot sources, loops and scheduled cues are stopped on mute, pause, seek, speed/restart, player navigation and replay end. Game records are not rewritten by scenery or sound. Home-venue display reads completed home stadium metadata and retains legacy/open-stadium fallbacks. Decorative event photos respect the current default-hidden photo setting.

## Fresh verification

Logs are in `/workspace/work/stadium-cast-integration-1122/` during integration. Before applying production changes, the new stadium SVG check failed on missing venue kind; pitch visibility failed three assertions; sound ownership failed three assertions. Existing static checking, ten independent scene/motion/pitch unit tests and the existing PC/phone stadium audit passed on b589.

After integration, both builds, static checking, stadium SVG, home-venue/backstop geometry/cleanup, event art, four pitch-visibility checks, four sound-ownership checks, three real-rig swing timing variants and ten independent scene/motion/pitch tests passed. Real Web Audio rendering passed: isolated impact waveforms remain equal and stopped reaction audio has zero tail RMS.

The imported event-art VM fixture initially failed because it omitted the current `decorPhotosOn()` dependency. The fixture now loads the actual preference function and additionally verifies the disabled setting hides event photos, without changing production behavior or removing existing assertions.

Site packaging passed 1/1, including all three event-photo files and existing asset-size/runtime checks. The strict seed-19/team-6 simulation through 2029 was interrupted (exit 143) at the parent request to relieve shared resource pressure; it is not a pass. The original actual WebGL HUD script exited 0 for PC1440/1280 and phone390/844, preserving all existing UI/state/cleanup assertions. Direct screenshot inspection confirmed the PC dome render, but the phone captures were taken after resize before the software renderer drew again (labels/UI visible, field canvas dark). This is not evidence of a completed phone field render. The mobile fixture now waits for an actual additional scene frame, cleared dirty state and camera/host aspect agreement instead of a fixed 250ms delay. The parent authorized one bounded phone-only rerender using the same fixture and unchanged phone assertions. That rerender exited 0: 390px captured frame 4 with dirty=false and canvas 363×458; 844px captured frame 5 with dirty=false and canvas 581×291. Direct inspection confirmed the actual dome, stands, grass and players in both images. No runtime change or assertion relaxation was needed. The PC loop was not rerun in this phone-only diagnostic; its prior actual PC results remain the PC receipt. Native-clock 3D audio control and the 16-scene pitch-render scripts also remain unexecuted on this integration candidate. Legacy-save migration 11-09b exited 0 with all four checks passed. Full `tools/check.sh`, QUICK and GitHub CI are not represented as passed by these focused checks. Final integration CI, merge and deployment belong to the parent integration task.

## Remaining risks

Old game records without a venue-style snapshot use the current home-venue appearance when replayed. Dome roofs are a broadcast cutaway, not a new roof-opening rule. Real-device long-session GPU performance, heat and physical speaker listening remain unverified.

## Fresh render receipts

![PC actual dome and compact cards](previews/pc-1440.png)

![Phone actual dome after frame readiness](previews/phone-390.png)

![Phone landscape actual dome](previews/phone-844.png)

The fresh text receipts are in `checks/`. `strict-season.txt` explicitly records its interruption rather than success. Native-clock 3D sound controls, the 16-scene pitch-render script, QUICK/full checks and final combined CI remain unexecuted on this branch.
