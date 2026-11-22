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

## Recent records / entries 11-22
- Branch codex/recent-records-entry-followup-1122, base371ce701. Four reports + mobile duplicate filter-copy fix. Red8 → new11pass, existing24pass, browser24pass, STRICT seed19/team6 to2029 passed468sec. Engine121b3b718729e95ac731a2a1e7fb88e671211474e7840326b28a5b32022b3b7f. Old missing/ambiguous doubles/HBP stayunknown; TB/SLG retained. Docs updates/2026-11-22-recent-records-entry. QUICK/fulllocalunrun. No main merge/deploy, no CI failure waiver. PR pending.
