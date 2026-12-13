# Front Office (프런트야구) — guide for Codex and other agents

Korean baseball GM web game. The owner is Korean: answer the owner in Korean, short and factual. Agent-only text (this file, code comments for agents) stays in English.
Also read `CLAUDE.md` (same project rules) and `docs/claude/STATUS.md` (current state) before working.
For any UI or player-facing feature, read [UI-FRAME.md](docs/claude/UI-FRAME.md). Reuse the shared frame, controls and person header. Verify both the feature and a neighbouring page against [the review](docs/claude/UI-QA-1213.md).

## Situation (since 2026-11-28)
- GitHub is suspended: no push, PR or CI. Everything is verified locally and deployed from this PC with wrangler.
- Several agents share this PC. `front-office/` and the worktrees (`../fo-scout`, `../fo-cap`) may hold another agent's uncommitted work: never `git switch`, `reset`, `checkout --`, `stash` or `clean` in a folder you did not create; ask the owner which folder/branch to use. Bring main in with `git merge main` (no rebase, no force).
- Deploy only when the owner asks.

## Build
- `bash build.sh && bash build.sh --engine-out dist/engine.js` after any `src/` change. Keep the local outputs `index.html` and `dist/engine.js` out of commits.
- New `src/` files must be listed in `modules.json` (load order matters).

## Verification ("검수") — what to run
Full `node tools/check-logic.js` takes hours locally; run filtered sets instead. Always:
1. `node tools/check-static.js` → must print `정적 점검: 문제 없음`.
2. Start-world identity: `node tools/check-foreign-market-baseline-1124.cjs` → output must contain `PASS full newGame state and main RNG match`.
3. Rule tests for the changed area, by name filter (substring of the test title):
   `ONLY="<filter>" node tools/check-logic.js` → `규칙 점검: N개 모두 통과`. Run one filter per feature you touched, e.g.:
   - money/cap: `샐러리캡`, `상한`, `유보금`, `결산`, `포스팅`
   - overseas/foreign: `해외 복귀`, `외국인 교체`, `역수출`, `공별`
   - staff: `코치`, `보직`, `스카우트`
   - game engine: `PS원자`, `정상 RNG`, `정상난수`, `자책`, `투수 정보`, `승계`
   - date-tagged tests: `11-30`, `12-01` (any tag used in test titles)
4. Old-save migrations changed → `ONLY="11-09b" node tools/check-logic.js` must pass.
5. Pure refactors → `node tools/check-same-output.cjs` must print `PASS same output` (~2 min).
6. UI changes → browser check with Playwright. Set
   `CHROMIUM_EXECUTABLE_PATH=C:\Users\알랑\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe`
   (backslashes). Existing scripts: `node tools/check-*.cjs`. Check 1366x768 (no page scroll on PC) and 390px (no horizontal overflow).
- Shard a bigger run: `RULE_SHARD=i/n` is 1-based (`1/6`..`6/6`).
- Known failing tests unrelated to most work: #980, 자책 난수 호환, 자책 오류 난수, #864, #962, 대회 키트, 카페 11-25 선수 화면. Report any other failure.

## Writing tests
- Append new rule tests inside the `const scenarios` template in `tools/check-logic.js`, immediately before its closing line above `async function main()`. Preserve the file's line endings. Verify with `node --check tools/check-logic.js` and a filtered run.
- Inside the template string avoid `\n` in regexes/strings and backticks; helpers: `T(title,fn)`, `fresh()`, `ok(cond,msg)`.
- The rule environment has the engine only: UI functions (`src/ui/...`) are not defined there; check UI in the browser.
- Never weaken a test. If behavior changed on purpose, update the expectation with an `old→new` comment.

## Game rules (never break)
- User team and AI follow the same rules (parity).
- Never add/remove main RNG `R()` calls; new randomness uses `withRng(rngHash(...))`, `u01(key,id)` or `hn(...)`.
- New-game world must stay identical: gate new behavior with `WORLD_BUILD>0` checks if it could run during world build.
- Migrations: idempotent, RNG-free.
- Patch notes `src/ui/media/75_patch_notes.js` (CRLF): Korean, new features only, never the string "KBO" or real league names like "메이저리그"; new entries go at the top.

## Commit and hand-off
- Commit on your own branch (e.g. `codex-<topic>`), never on `main` and never in a folder holding another agent's uncommitted work. Deploying is done in one place only (the owner tells which agent): `wrangler deploy` replaces the whole live site, so a deploy from a branch missing main's latest work removes live features.
- When done, append a short entry to `docs/claude/HANDOFF.md` (create if missing): date, branch, commit, what changed, which checks passed/failed (with filters used), anything unverified. Other agents read this file instead of the owner relaying messages.
- Explicit file lists (never `git add -A`). Do not commit `long11old.txt`, `long22.txt`, `notice-draft-1129.md`, `artifacts/`.
- No model IDs in commits or code. Never commit secrets.

## Deploy (only when the owner asks; run from `front-office/`, worktrees cannot build the site)
1. `rm -rf site && node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`
2. Copy `site/`, `worker/`, `migrations/`, `src/core/*.mjs` to a temp folder; write `wrangler.jsonc` there without the `"build"` block (`sed '6,8d' wrangler.jsonc`).
3. `npx --yes wrangler deploy` in that folder.
4. Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"` equals the deployed commit.
