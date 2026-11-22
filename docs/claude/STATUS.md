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

# Status (this worktree only)

Updated: 2026-11-22 Asia/Seoul. Branch codex/strength-posting-link-1121. Base main c5cd0b5cd416c1ec296c08efb952f40de9207795.

- PR #357 remains draft: 21 reported issues (original 13 + college odds/mail links/radar/number collision/batch homonym/card year/join sort/guide save).
- Production changes are minimal; no module order/schema migration/main R() call count changes. New tcData st.y is optional in v1 share codes. No guesses at lost historical contract facts.
- Final local: 54/54 focused rules incl 11-09b 4/4; 132/132 real UI assertions; two builds/static 9102 declarations; strict SEED7 TEAM6 through 2027 (102s); independent SEED19 TEAM0 three seasons through 2029 (413s). Engine SHA256 39ca4d8a347dfb046f0a001c7033ce8d464cbe4bb875b2b7090191278cf10b75.
- Failed GitHub first run investigated. Dedicated season job missing npm ci fixed. Trade reference wrapper + fixture tests corrected without changing game trade rules or common workflow/protection. Latest GitHub run must still be checked after push.
- Report/evidence: docs/updates/2026-11-22-confirmed-ui-contracts/README.md, preview.html, cafe-replies.md. No cafe posts. Posting reply includes existing post-signing non-FA extension route, verified by real UI.
- Local QUICK/full check.sh and multi-year all-UI playthrough unrun; related checks and 3-season sim replace no tests in GitHub.
- No final merge/deploy approval. No main push/merge or production deployment. #354/#356 are separate drafts undergoing latest-main/CI follow-up. Do not touch unrelated PRs or automations.

Latest sync: main 371ce701 (#338/#358). Preserve the repository notes above. For this task the user explicitly requires CI, so do not bypass any current failure merely because it appears in the flaky list. #354/#356 changes are now combined into #357; no main merge/deployment yet.
