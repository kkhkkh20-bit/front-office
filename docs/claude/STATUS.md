# Status

Updated 2026-11-23 (Claude session). Deploy = merge to main; owner verifies release.json.

## Merged 11-22~23 (Claude)
- #377 patch notes 78283db · #378 player talk bba1277 · #379 trade lock/star day/pledge 5a84c9f · #380 fielding records e4034bc
- #382 review x4 (obs list members, NT projection cache, OB support, past-NT club names) 2ce803f
- #386 retiring manager successor hire (mgrDone) 8e9f875 · #391 archive keeps fielding + SP role 583cfba · #387 foldable inbox two panes (ibWide) 5e7dbad

## Open
- #381 engine calibration (def-calib-1122): DP/SB/GB errors + pickoff/PB/SBE/OFE via separate RNG (cR, gated off in buildWorld), skill-scaled (calSk). Probe: E92 DP117 A1334 SB85/CS32 PKO6 PB7 FPCT.982 R/G 5.45. World-dependent baselines/setups updated with old→new comments. Merge after rules 16/16 + focused.

## Known CI
- browser-and-sim fails on every PR (known). `related` (remove-list-search) fails on any engine diff (prints the diff). Merge rule: rules 16/16.
- PR CI runs on the merge ref with main: shard contents shift when main adds tests; reproduce locally after merging main.

## Pending replies
- 리네르 (Samsung Internet title menu): waiting for info.
