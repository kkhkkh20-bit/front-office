# Status

Updated 2026-12-03 (prospect portrait age audit).

## Working mode
- GitHub suspended: local checks and commits only; no push/PR/CI.
- Deploy only when owner asks, from the designated front-office checkout. Never deploy a worktree or a branch missing current main. Other agents share this PC; do not switch/reset/stash/clean their folders.
- Do not commit artifacts/, long11old.txt, long22.txt or notice-draft-1129.md.

## Current Codex branch
- codex/engine-rules fast-forwarded to requested engine-1201 base 2354abd; latest implementation 9544492 removes age-inappropriate prospect assignments. No deployment.
- Reviewed 366 school sources (including 300 AM_FACES) and 260 amateur FACE21 sources. New exclusions: 32 school/pro + 86 amateur; existing 27 duplicate exclusions retained. Stable source indexes, only excluded saved slots repaired, drafted identities and kits preserved. No staff-route leak found.
- PASS: static 11357; full initial-world/main-RNG baseline 1511372 calls; ONLY="11-09b" 15/15; portrait tests 11/11; both builds. Actual Chrome before/after captures 58 schools/1512 roster entries/all 255 draft candidates; all after contact sheets visually inspected; zero excluded slots, errors or staff-route calls. PC 1366x768 and 390x844 fit checks pass.
- Evidence: artifacts/prospect-age-1203/index.html (uncommitted); docs/reviews/prospect-portrait-age-1203.md/.json. Exact reported Han Seo-jun save unavailable; slot 41 -> 272 proof uses a controlled fixture. White-cap recoloring edges predate this age-selection fix.
- Previous completed identities: 98 overseas + 58 high-school + 25 university logos and portrait-cap integration. Eight reserve club sheets remain originals only. See assets/v24_logos/README.md and HANDOFF.md.
- Prior 56 review findings and ladder proposal remain separate; not all fixed by these visual changes. See REVIEW-LADDER-BOUNDARIES-2026-12-02.md and docs/design/ladder-manager-expansion-2026-12-02.md.

## Long rule groups 12-05 (cloud, branch claude/long-groups-1205)
- Test-setup fixes only (12-02 three budgets, 12-04 indie 영입 money, owner 11-28 re-sign fund, sponsor auto-sign, UI stubs). All 13 groups pass except:
- #962 다구단 (a): loading a save with a pending sponsor book draws main R() during migrateDraft (b3Migrate->b3Of->b3Pool->spendable->budget0->sponInit). Not fixed.
- (a) cold budget reads mutate saves: b3Of creates team.b3 on first read, so read-only queries are impure when the current-year record is missing. #917 기간경계 (gmMealFunds) and 교육연수 '권한 상태 조회는 저장' (delegStatus) fail for this; purity checks kept as is (Codex cross-review 12-05). Not fixed.
- 감독: #903 golden drift; 11-25 squeeze 31/32 > .95; 12-04 lineup user rests fresh starters 2.1% (AI 0.7%). Manager-AI owners to judge.

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
- Earlier manager/workspace and match lineup/bench/bullpen design work is separate; coordinate with engine-1201.
