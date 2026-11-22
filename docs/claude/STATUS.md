# Status (overwrite each session end; keep short)

Updated: 2026-11-22. Live: 6199b69 (#338). Merged 11-21: #315-#345 (batches #327, #341, #352) + #342, #344, #338.

## Open / next
- Owner chose: manager requests (감독 요청) must NOT be delegatable to the secretary (option 2). #338 merged the "reason text" version only; follow-up PR needed: remove 'mgr' from AUTO_AREAS, idempotent migration turning old delegation off, note in 업무 권한, update tests.
- Roadmap (owner order): lag → errors → refactor → 3D. Lag stage 2 done (#317). Next: error sweep (flaky list below).

## Merge rule (owner 11-21, CLAUDE.md edit was blocked; follow this)
- Each PR needs its own CI: rules 16/16 + only known browser fails. Check browser logs for `FAIL |AssertionError|Error:` AND `문제 N건` lines.
- Batch PRs of already-passed PRs: merge after local check-static, ONLY="11-09b", ONLY filters for conflicted files; don't wait for batch CI. A PR that never got CI needs CI first.
- Union merges drop patch-note `]},` closers and can duplicate a function edited on both sides: check each conflicted function by hand.

## Known flaky/browser failures (not blockers)
trade listing "same-player normal/listed/urgent"; scouting #77; cafe-1119 button height; check-feedback-operations 96≠92; check-contract-input; calendar "Space로 중단"; check-sens "능력치 반영 점검: 문제 3건" (every run); check-gameplay in-game `assert.ok(fit)`; offer review "공정한 실제 제안 생성" (random world); check-touch (tablet-portrait restore, small-landscape); check-cast-face-redraw 390 (timing); community-rules; check-save-store-682 & check-cloud-save-ui fail on main (not in check.sh).

## Cafe replies ready to post (all deployed)
FC서울 (aging, upset final rank, posting-return pay/retire) · 야구화이팅 (2nd-draft comp player ×2; delegation: say 감독 요청 will be direct-only next update) · 고기고 · beeseo · 뚜땅 · 랄프111112 · 리아네트 · 세쪽이 · 질수없뜸 (draft order + 대졸) · 전자포 (Asia→foreign slot) · 마스터쉐프 (save slots: lost bodies not recoverable).

## Notes
- `git fetch origin` (all refs) is slow; fetch branches by name. Worktrees need `tools/node_modules` symlink for build.


## Current Codex worktree — PR #357

Updated 2026-11-22. Worktree /workspace/front-office-strength-posting-link-1121, branch codex/strength-posting-link-1121, synced main371ce701.
- Scope26 reported defects plus posting deadline #354 and100-pitch management #356 combined; no duplicate main merges. Close old drafts as superseded only after unified CI passes.
- Report/replies/evidence: docs/updates/2026-11-22-confirmed-ui-contracts/{README.md,cafe-replies.md,preview.html}. No cafe posts.
- Engine5f12bf164cc8cda87b71f3be3879bbf469142e2d9386cab87e0d7d1664d2ead9. Builds/static9111, pre-push11-09b4/4, main delegation1rule/actualPC+mobile passed. Remaining final related/UI/3-season runs ongoing; not yet passed at this commit.
- Previous c5 phase engine93a53d through2029 passed434s, independent starter11 and real-game16 passed,147UI+posting2 passed. Do not reuse those results for5f12.
- Preserve repository notes above. Current user explicitly requires CI/no failure bypass: never skip a new failure merely because listed as flaky. Global workflow/protection unchanged. Fixture/async-settle fixes are in five check tools and preserve decision assertions.
- Latest HEAD GitHub runs must all pass (16rules, browser-and-sim, finalcheck, relevant workflows). No main push/merge or production deployment authorized in this batch; await final approval per user safety rule.
- Local QUICK/full check.sh and years-long full UI playthrough unrun; actual related UI/strict season runs and GitHub checks are separate. tools/node_modules symlink/artifacts are not source changes; never stage.
