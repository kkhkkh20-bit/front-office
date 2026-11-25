# Status

Updated 2026-11-24 (Claude session). Deploy = merge to main; owner verifies release.json.

## Merged 11-22~23 (Claude)
- #377 patch notes 78283db · #378 player talk bba1277 · #379 trade lock/star day/pledge 5a84c9f · #380 fielding records e4034bc
- #382 review x4 (obs list members, NT projection cache, OB support, past-NT club names) 2ce803f
- #386 retiring manager successor hire (mgrDone) 8e9f875 · #391 archive keeps fielding + SP role 583cfba · #387 foldable inbox two panes (ibWide) 5e7dbad
- #381 engine calibration c9af499: DP/SB/GB errors + pickoff/PB/SBE/OFE via separate RNG (cR, gated off in buildWorld), skill-scaled (calSk). Probe: E92 DP117 A1334 SB85/CS32 PKO6 PB7 FPCT.982 R/G 5.45. Deployed (owner verified release.json c9af499).

## Open
- claude/ai-recall-1125 (draft): daily '주축 복귀' recall in entryManage (entryRecall, 03_depth) + entryStaleFix migration. Cafe 리아네트 11-25 (AI ace stuck in 2군 after suspension/injury). Tests [2군복귀].
- claude/third-squad-1125 (pushed, no PR yet; built on #457 claude/ability-drop-1125): derived 3군(잔류군) tag 육성/재활 (03c_third_squad, nothing persisted), 잔류군 coaches primary for tagged players' farm development, roster/sheet pill, staff coverage. Tests [3군 11-25], tools/check-third-squad-1125.cjs. Plan docs/plans/2026-11-25-third-squad.md.

## Known CI
- browser-and-sim fails on every PR (known). `related` (remove-list-search) fails on any engine diff (prints the diff). Merge rule: rules 16/16.
- PR CI runs on the merge ref with main: shard contents shift when main adds tests; reproduce locally after merging main.

## Pending replies
- 리네르 (Samsung Internet title menu): waiting for info.
