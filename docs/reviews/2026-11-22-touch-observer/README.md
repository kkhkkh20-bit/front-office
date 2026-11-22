# Live roster touch observation

Latest parent7ed common run45028602537 browser1 job137227166593 failed small-landscape visible-player selection. The old locator.evaluate callback could retain an element replaced by render before its geometry was read. This is an observation mechanism, not an established product regression.

Original diagnostic small portrait/landscape passed locally; the natural CI timing was not reproduced. A controlled real render detaches the captured historical table and reproduces the old selection returning no IDs, zero geometry and connected=false. The current DOM is queried synchronously, and the exact original row-center/head/viewport inequalities are awaited with a bounded3s RAF condition before native tap. Persistent unavailable geometry still fails; no retries of a failed test, no added fixed sleep, no relaxed hit area.

All original native touch, scroll, date transitions, route, detail return, filtering, axis lock, calendar, save/reload and error assertions remain. The small-landscape control is retained in the script. Product sources, index, modules, game records and gameplay RNG code are unchanged.

Root receipts:
- Original diagnostic2orientations exit0: /workspace/work/release-integration-1122/touch-observer-before.log (not a natural RED claim).
- Controlled detach + repaired small2orientations exit0: touch-observer-after.log.
- Complete default5devices,10orientations exit0: touch-observer-all.log and touch-observer-all/ screenshots/results. Includes phone/tablet extra calendar/save/gesture checks.

Local Chromium156.8078.79 emulation, not physical Safari. Latest-head CfT GitHub rerun is required; the previous CI failure is not converted to success.
