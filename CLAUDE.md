# Front Office (프런트야구) — agent guide

Korean KBO GM web game. Players are Korean; answers to the owner in Korean (fact-based, concise). Files only agents read (this file, memos, agent prompts, code comments meant for agents) stay in English to save tokens.

Current state / open PRs / pending replies: `docs/claude/STATUS.md` (read it first, overwrite it at session end, keep < 4 KB).

## Build & check
- Build: `bash build.sh && bash build.sh --engine-out dist/engine.js`. `index.html` is a local build output and is NOT committed (owner 12-09: the 77 MB file made GitHub pushes fail). Build it before browser checks; the site deploy builds from source. When merging an older branch that still changes `index.html`, keep it deleted (`git rm --cached index.html`).
- Site for browser checks: `node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`.
- Static: `node tools/check-static.js`. Rules: `ONLY="<name part>" node tools/check-logic.js` (full run is slow; CI runs 32 shards balanced by `tools/data/rule-test-seconds.json`; `RULE_SHARD=i/32 RULE_SHARD_LIST=1` lists a shard).
- New rule tests go INSIDE the template string, right before "`);\ntry{ env(T); }". Helpers: `fresh()`, `ok(cond,msg)`.
- Browser checks: `CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; in a worktree symlink `tools/node_modules`. Owner PC (Windows): Playwright Chromium 1248 is installed. Scripts without an explicit path run directly; most default to `/usr/bin/chromium`, so set `CHROMIUM_EXECUTABLE_PATH=C:\Users\알랑\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe` (backslash path; chrome.exe with forward slashes fails with spawn UNKNOWN).
- Refactor guard: `node tools/check-same-output.cjs` (3 seeds to 40 days after opening, ~2 min; `FULL=1` adds first season end + winter). Pure refactors must print `PASS same output`. Rewrite the baseline (`--write`, `FULL=1 ... --write`) only on a known-good tree and only for intended behavior changes. It cannot see changes that leave stored state identical in that window.

## Game rules (never break)
- User team and AI follow the same rules (parity).
- Never add/remove main RNG `R()` calls; use `withRng(rngHash(...))` for new randomness.
- New-game world must stay identical to main: gate new behavior off during `buildWorld` if it touches pre-season sims.
- Old-save migrations: idempotent, RNG-free. `ONLY="11-09b"` must pass.
- Never weaken tests. Fix scenario setup, or update a world-dependent baseline with an old→new comment.
- UI: PC has no page scroll; 390px has no horizontal overflow.
- Patch notes (src/ui/media/75_patch_notes.js): Korean, new features only; no bug-fix lines and no minor numeric/balance tweaks (owner 11-05, 11-27); never the string "KBO". New entries go ABOVE every already-deployed entry (the popup shows entries above the last-seen one).

## Git / deploy
- Branch per change, draft PR, CI = 32 `rules` shards + 6 `browser-and-sim` (~25-30 min, mostly runner queue). Refresh shard timings from CI logs with `node tools/rule-timings-update.cjs [--browser] <job logs>` when shards drift. No force-push/rebase; bring main in with `git merge origin/main`.
- Merge only when all 32 rules shards pass and browser failures are known ones (see STATUS). Set draft→ready before merge.
- Deploy = merge to main; verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- No model IDs in commits/PRs/code. Never commit secrets; never change/hardcode the CUP_ADMIN secret.
- Ladder/transfer responses never expose account ids, tokens, device ids, emails or IPs.

## Token discipline
- Do small fixes directly; use a subagent only for long independent work, give one complete brief, avoid repeated resume/interim reports.
- Model choice (owner 11-27): game logic, balance, bug root-cause and anything touching RNG/world/save rules -> opus. Simple work -> sonnet: lookups, log greps, conflict-free merges, text/name lists, patch-note wording, test-setup fixes, small UI tweaks. Prefer doing small fixes in the main session over spawning. Max 1-2 subagents at a time. Subagents still read this file.
- CI logs: download, then grep `FAIL |AssertionError|Error:` and section headers `== `; never read whole logs.
- Read files by range/grep, not whole large files (`src/` files have very long lines).
