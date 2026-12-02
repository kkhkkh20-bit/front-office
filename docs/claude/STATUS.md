# Status

Updated 2026-12-02 (club and school identities).

## Working mode
- GitHub suspended: local checks and commits only; no push/PR/CI.
- Deploy only when owner asks, from the designated front-office checkout. Never deploy a worktree or a branch missing current main. Other agents share this PC; do not switch/reset/stash/clean their folders.
- Do not commit artifacts/, long11old.txt, long22.txt or notice-draft-1129.md.

## Current Codex branch
- codex/engine-rules: complete 98 overseas + 58 high-school + 25 university logos and UI integration, school/drafted/overseas portrait cap fixes. 181 transparent originals and generated compact WebP data; eight reserve club crest/cap/home-away identity sheets remain originals only. No deployment.
- Final local checks: static 11323, world/main RNG baseline PASS, portrait tests 8/8, badge browser checks 37/37 at 1366x768 and 390x844. Full index growth 1,374,000 bytes. See latest HANDOFF.md entry and assets/v24_logos/README.md for files, evidence and reference limits.
- Prior 56 review findings and ladder proposal remain separate documentation, not all fixed by this visual change. See REVIEW-LADDER-BOUNDARIES-2026-12-02.md and docs/design/ladder-manager-expansion-2026-12-02.md.

## Other checkouts (last known, verify before integration)
- main last recorded 7fca2e7; fixes-1201 (../fo-scout) had 78dbd79, f0e4694, 20cf9a9 with scouting/money/staff work. Its foreign filter/deploy was pending; this chat has not changed it.
- front-office/ engine-1201 contains match-engine/broadcast work; this branch previously merged engine-1201 commit 832894a. Check later changes before integration. Preserve engine and scout patch-note entries.
- codex-balance: balance harness review pending.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when the documented Playwright executable is absent. No page scroll on PC, no horizontal overflow at 390px.
- Known older failures: RNG goldens #980, 자책 난수 호환/오류, #864; #962 타격; 대회 키트; 카페 11-25 선수 화면; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
- Remaining earlier design work includes manager/workspace compactness and match lineup/bench/bullpen presentation; coordinate with engine-1201 before touching those files.
