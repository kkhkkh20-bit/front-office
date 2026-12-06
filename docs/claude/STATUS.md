# Status

Updated 2026-12-06 (dynasty pressure, branch claude/post-title-1206).

## claude/post-title-1206 (cloud, draft PR, not merged)
- 12-06d: winner's ask (29e winAskMul: salary talks/extensions/FA, max +10%, +15% with domPrem), wantOut mark from trade demands/requests
  (no extension, always files FA, no re-sign with that club, chemistry/mood drag, heals after 120 calm days), new 'sal'/'dir' grievances,
  aiDeadlinePush (06_ai_trades). Probe: tools/check-dynasty-1206.cjs (10 seasons x seeds 11,22,33, STRONG=6, ~37 min/seed).
- Measured effect is modest: core statements 0.27->0.8/season, demands 0.03->0.2, AI-AI trades 10.5->10.8, deadline-push trades 0.5/season,
  distinct champions 5.33->5.0 (noise). Autopilot STRONG user club collapses after ~3 seasons in both runs, so it is a weak proxy for a
  skilled dynasty; picks never appear in AI-AI trades (0%, pre-existing).
- PASS: static, world baseline (check-foreign-market-baseline-1124), 11-09b 20/20, 12-06d 7/7, 기분 47/47, 연봉 222/222,
  트레이드 194/194, FA 272/274 (시장가 formula test updated old->new and passes; #962 다구단 fails on main too).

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

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
- Earlier manager/workspace and match lineup/bench/bullpen design work is separate; coordinate with engine-1201.
