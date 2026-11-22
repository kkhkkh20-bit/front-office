# Monthly attachment with unplayed clubs

Separate follow-up based on verified `origin/main` `ae56ee97cfe6c5b9099da0940f9bcc2e7ecb20b0`. The affected snapshot/report/scatter path is also unchanged in pending release head `4678320a`.

After three actual simulated and applied regular-season games, the user and opponent have numeric rates while eight clubs have `null` OPS/ERA. `tdScatter` accepts null through coercing `isFinite`, then calls `fmt3(null)`. The exception reaches `ibAtt`'s catch, so the report and remaining attachment sections disappear.

The fix is local to the report consumer in `19c_team_report.js`:

- Plot only clubs with both numeric rates. Empty paired data gets an explicit unavailable message.
- Calculate each rate's average/rank from its recorded numeric population.
- Display unavailable own/league rates as `기록 없음`; omit unavailable metrics from summary rankings.
- Preserve genuine numeric zero, existing numeric formatting and the saved snapshot.

The shared formatter/scatter helper, engine, save schema and PR369 are unchanged.

## Validation

`tools/check-monthly-report-missing-data-1122.cjs` uses three actual `simGame` → `applyGame` → `gameRecord` results per viewport, with a hired analyst and eight unplayed clubs. It renders the production inbox attachment at 1366 and 390 pixels and checks chart points, means, all report sections and absence of swallowed attachment warnings. Additional boundaries cover partial/missing/legacy rates, genuine zero, all-numeric rates, basic reports, the three-game threshold, JSON restoration and a saved report after changing clubs. Repeated report reads preserve the complete game/snapshot JSON and consume zero gameplay RNG calls.

- Original main: **RED**, actual exit 1; the real three-game fixture is valid at both widths and produces the reported `toFixed` error/missing attachment.
- Final source: **GREEN**, actual exit 0, **64/64 checks**.
- Existing `check-logic.js` cases selected by `ONLY='월간 보고서 첨부'` and `ONLY='월간 분석'`: 1/1 each, actual exit 0.
- Syntax and whitespace checks passed.

Artifacts: `/workspace/work/monthly-report-missing-data-1122`. `red.log` records the original failure; `final.log`/`final/results.json` record the completed run. The final folder includes real inbox screenshots of the report header, OPS/ERA card and attachment footer at both widths. `after.html` is a local review build only.

Command: `TRP_HTML=<review-build.html> TRP_OUT=<output-folder> CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-monthly-report-missing-data-1122.cjs`.

No long-season/full-suite run, remote PR, merge or deployment is claimed. Generated HTML is excluded from the handoff; the parent owns separate PR review and integration.

## Mixed-axis review

A club with recorded OPS and unavailable ERA belongs to the OPS caption population but cannot be plotted. The original paired-only crosshair then described a different mean. The focused mixed fixture reproduced this at both widths (two failed assertions, exit 1 against d4af). The report now suppresses shared mean lines only when the paired and individual metric populations differ, and explains that plotted clubs need both rates. Independent caption averages remain truthful; normal and fully missing-club cases retain their mean lines. The final confirmation run completed 64/64 checks with actual exit 0 (`mixed-confirm.log`, `mixed-confirm/results.json`).
