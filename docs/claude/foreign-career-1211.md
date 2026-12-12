# Foreign candidate club histories (2026-12-11)

Branch: `fcareer-1211`, based on `origin/main` at `c36e1d5188df31db19989e66a6bd6eec472a7f9b`. No commit or deployment.

Foreign candidates originate in `newForeign` or enter the market from `ovpP`, overseas alumni, and the overseas roster inquiry flow. The previous competition level is stored in `prevLvl` and the overseas season lines. `foreignClubHistory` reads those sources and resolves missing affiliations from the player ID against the corresponding existing club list. Age bounds the synthetic history. Real roster and season club IDs take priority. A league without clubs in the overseas catalogue retains its level label.

For Australia, the existing international tournament club list supplies names.

The market shows the most recent club and its existing badge. The candidate's scouting report and signed player's career tab show season ranges. The same player data serves every club. History is derived when read, including for older saves, so there is no saved-state backfill or RNG consumption.

## Verification

- Static check passed. `git diff --check` also passed.
- The new `ONLY="12-11 외국인 경력팀"` cases passed (2/2), including the Australian club list, save reload, user/AI parity, and main RNG isolation.
- The opening-world comparison against the starting `origin/main` engine passed. Full initial state hash `dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11`, 1,511,372 main RNG calls, next value `0.6247502127662301`.
- Playwright passed on the final build at 1366×768 (no page scrolling) and 390×844 (no horizontal overflow). The market row rendered a club name and badge. The scouting report and signed-profile rendering displayed the history.
- Standard Bash build was blocked by esbuild's parent-directory traversal in the Windows sandbox. A workspace-only resolver allowed the repository build to write the HTML and engine. The baseline source was read separately with a command-scoped Git safe-directory setting. No project build scripts were changed.
- `ONLY="11-09b"` and `ONLY="외국인"` are running locally. At handoff, 3 and 11 cases had passed respectively. The full results are pending.
- `check-same-output.cjs` is running against the rebuilt starting `origin/main` at `c36e1d5188` and against `9d20fbb02` with the same injury changes in both comparison engines. These longer comparisons started before the Australian club-list addition to the read-only projection. Logs and browser screenshots are in `artifacts/foreign-career-1211/`.
