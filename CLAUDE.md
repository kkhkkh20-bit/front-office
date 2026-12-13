# Front Office (프런트야구) — agent guide

Korean KBO GM web game. Players are Korean; answers to the owner in Korean (fact-based, concise). Files only agents read (this file, memos, agent prompts, code comments meant for agents) stay in English to save tokens.

Current state / open PRs / pending replies: `docs/claude/STATUS.md` (read it first, overwrite it at session end, keep < 4 KB).

## Build & check
- Build: `bash build.sh && bash build.sh --engine-out dist/engine.js`. `index.html` is a local build output and is NOT committed (owner 12-09: the 77 MB file made GitHub pushes fail). Build it before browser checks; the site deploy builds from source. When merging an older branch that still changes `index.html`, keep it deleted (`git rm --cached index.html`).
- Site for browser checks: `node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`.
- Static: `node tools/check-static.js`. Rules: `ONLY="<name part>" node tools/check-logic.js` (full run is slow; CI runs 32 shards balanced by `tools/data/rule-test-seconds.json`; `RULE_SHARD=i/32 RULE_SHARD_LIST=1` lists a shard).
- Local rules: `JOBS=2 ONLY="<name part>" node tools/check-logic.js` runs two local shards and prints the combined results in registration order. The default is `JOBS=1`. Use `RULE_CACHE=0` to bypass the fresh-world cache.
- New rule tests go at the end of the `scenarios` template string. Helpers: `fresh()`, `ok(cond,msg)`.
- Browser checks: `CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; in a worktree symlink `tools/node_modules`. Owner PC (Windows): Playwright Chromium 1248 is installed. Scripts without an explicit path run directly; most default to `/usr/bin/chromium`, so set `CHROMIUM_EXECUTABLE_PATH=C:\Users\알랑\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe` (backslash path; chrome.exe with forward slashes fails with spawn UNKNOWN).
- Refactor guard: `node tools/check-same-output.cjs` (3 seeds to 40 days after opening, ~2 min; `FULL=1` adds first season end + winter). Pure refactors must print `PASS same output`. Rewrite the baseline (`--write`, `FULL=1 ... --write`) only on a known-good tree and only for intended behavior changes. It cannot see changes that leave stored state identical in that window.

## Game rules (never break)
- User team and AI follow the same rules (parity).
- Never add/remove main RNG `R()` calls; use `withRng(rngHash(...))` for new randomness.
- New-game world must stay identical to main: gate new behavior off during `buildWorld` if it touches pre-season sims.
- Old-save migrations: idempotent, RNG-free. `ONLY="11-09b"` must pass.
- Never weaken tests. Fix scenario setup, or update a world-dependent baseline with an old→new comment.
- UI: PC has no page scroll; 390px has no horizontal overflow.
- Patch notes (src/ui/media/75_patch_notes.js): Korean 합니다체; state what was added and how to use it, no "의견이 많았습니다/제보가 있었습니다" openers; new features only; no bug-fix lines and no minor numeric/balance tweaks (owner 11-05, 11-27); never the string "KBO". New entries go ABOVE every already-deployed entry (the popup shows entries above the last-seen one).

## UI rules (owner review of 12-12 and 12-13)
Read [UI-FRAME.md](docs/claude/UI-FRAME.md) before changing a screen or adding a new feature. It contains the shared frame measurements, controls, rating scale, person header, and verification commands.
1. Shell/layout decides placement and available height only; it never rewrites content meaning or visibility.
2. Required info (conditions, units, results) stays visible in the body; add the shared help (i) button explicitly only for secondary notes. Do not rely on markHints() auto-converting .small/.muted text.
3. Mobile omissions are opted in per item; never hide info via .small/.muted/.chipn style classes.
4. Buttons: shared default / dense / inline sizes only; touch target set in the shared component (no .btn.small.small.small or !important height fights).
5. Use shared filled tabs for navigation and select chips for list filters. The active tab uses a brighter surface, without an accent stripe.
6. Cards use the shared header/body structure; spacing from 4/8/12/16px.
7. Type sizes via --ui-heading/--ui-body/--ui-caption; state colors via --good/--warn/--bad.
8. Tables go in one shared wrapper that owns scrolling, sticky header and optional first-column pin; no per-screen viewport math.
9. PC: app frame and screen controls stay fixed; only the designated body panel scrolls (min-height:0 + inner scroll).
10. 390px: titles and toolbars wrap (no global nowrap); only wide tables/charts/tabs scroll horizontally inside their wrapper.
11. Overlays use the shared sheet/dialog (position, layer, max height, focus return).
12. Check changed screens at 1366x768 and 390px with long names, many tabs, wide tables and open modals; check both page scroll and clipped content.
13. No dead space: on PC no panel may leave empty space below its content taller than 30% of the viewport; detail pages pack panels by content height (shared layout class), merge tiny panels, no fixed 3-column grids with uneven content.

## Git / deploy (owner 12-11, replaces PR/CI flow)
- No PRs, no GitHub Actions/CI (account was suspended for CI). Pushing to main deploys. No force-push/rebase; bring main in with `git merge origin/main`.
- Builder checks its own branch before saying "ready": merge origin/main, build, check-static, its feature rule group, ONLY="12-11", ONLY="11-09b", one at a time (never parallel heavy runs); UI changes: screenshot at 1366x768 and 390px. Then push the branch and report "ready <hash>".
- Orchestrator does not re-review (no Codex reviews). It merges origin/main, builds, runs static + 11-09b + the feature group, pushes to main, verifies `https://fronttime.kkhkkh-20.workers.dev/release.json` "commit". One branch at a time; the owner-named top priority (now: roster) always goes first.
- On a failure fix only the failed step and rerun from that step; never restart checks that passed. A feature bug goes back to its builder; move on to the next branch.
- Patch-note merge conflicts: rebuild 75_patch_notes.js as the origin/main file plus only the entries the branch added, on top (never git union: it duplicates entries).
- Non-critical review leftovers ship in the next deploy; only save breakage, crashes or main R() changes block a deploy.
- No model IDs in commits/code. Never commit secrets; never change/hardcode the CUP_ADMIN secret.
- Ladder/transfer responses never expose account ids, tokens, device ids, emails or IPs.

## Token discipline
- Do small fixes directly; use a subagent only for long independent work, give one complete brief, avoid repeated resume/interim reports.
- Model choice (owner 11-27): game logic, balance, bug root-cause and anything touching RNG/world/save rules -> opus. Simple work -> sonnet: lookups, log greps, conflict-free merges, text/name lists, patch-note wording, test-setup fixes, small UI tweaks. Prefer doing small fixes in the main session over spawning. Max 1-2 subagents at a time. Subagents still read this file.
- CI logs: download, then grep `FAIL |AssertionError|Error:` and section headers `== `; never read whole logs.
- Read files by range/grep, not whole large files (`src/` files have very long lines).
