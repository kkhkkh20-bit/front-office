# Status

Updated 2026-12-11.

## Long-run balance partial report

- Branch: measure-longrun-1212-ready. Measurement base: main d32833e835ec712d4a426ba3f0fe7fc9c5411cd4. Collector commit eb5cd419e7459bfb06f2d55f65188e308887be55 is included.
- Owner explicitly stopped further measurement and requested exactly the previously confirmed 39 seasons: seed 11, 20 seasons (2026-2045); seed 22, 19 (2026-2044). Other 61 planned observations are marked unmeasured in a complete seed/year coverage matrix. No new simulation was started.
- Reconnecting revealed six additional stored observations from the old background run. They are excluded as requested and disclosed in the report. The earlier polling cancellation had been mistaken for process cancellation. No measurement process remains running.
- Report: docs/claude/longrun-1212.md; included raw data: longrun-1212-data.json. Includes all requested season/club tables, retirement distributions, actual rank paths/expansion records, important signals with candidate causes and unimplemented proposals. Only two independent worlds; no extrapolation to five.
- Game source, modules.json and build.sh exactly match the pinned main. Simulation/observer source text exactly matches eb5cd419. Added only a report-only CLI path and pure report processing; no engine is loaded in that path.
- PASS: syntax of both tools; static 13,921 declarations; 39 original rows unchanged; regular games/hits/history coverage/finite finance and FA/closed winter markets; exactly 61 unmeasured cells; 19 Markdown table shapes; byte-identical report generation. Full 100-season completion intentionally fails. No new-game/world or season simulation rerun.
- Signals: repeated negative settlement cash (parent support/timing is distinct from debt); weak initial expansion clubs; save payload and engine time growth; one-world OPS/ERA drift; falling foreign WAR share with user-delegation policy confounding. Proposals only, no fixes implemented.
- Push only measure-longrun-1212-ready. No main push, PR, Actions or deployment. Do not commit dist/, index.html, node_modules or private full-save checkpoints.
