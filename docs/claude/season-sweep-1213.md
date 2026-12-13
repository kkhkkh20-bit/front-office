# season-sweep-1213

`node tools/season-sweep.cjs` (on demand; build dist/engine.js first). Default: seeds 11/22/33 with every delegation on (all AUTO_AREAS, scoutAuto, every event kind) + seed 11 with all off, new game -> opening day two seasons later (2026 season, winter, 2027 season, winter). Options: `--runs 11:on,22:off --seasons N --jobs N --out file.json`.
Per day (observers checked RNG-free): advance exceptions, days that do not advance (blocker), console.error, makeup games retried 3+ days, NaN/very negative cash, NaN/negative salary, roster > 68 or < 45 in season, active 1군 < 9 position players / 8 pitchers, id/key mismatch, ids in both G.players and G.arch, FA pool players on a club, draft picks not on the drafting club. G.simFail does not exist in the engine (sim failures surface through console.error and the makeup queue).

## Result (main a295ceed, ~450 s per run)
All 4 runs complete, no crash, no stall, 0 console.error kinds, no NaN, no postponement loops, no short active rosters, no unsigned picks.

| seed | date | symptom | cause |
|---|---|---|---|
| 11 on | 2026-12-06.. | 3 foreign players in G.players and G.arch | a foreign player who left (dropP archives him) and came back keeps the archive entry. By design: every record reader skips the archive copy when the player is live. Excel export (exlWorkbook 기록 sheet) did not and listed those seasons twice -> fixed |
| 11 off | 2028-01-01 | 대구 74/68 for one day | AI draft past round 3 with a full projected roster still takes prospects better than its worst domestic player (aiDraftChoose); picks join on Jan 1, AI trims to 68 on Jan 2 (2 of the picks among the 6 cut). By design, no block; left as is |
