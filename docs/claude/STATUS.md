# Status

Updated 2026-12-11.

## ptime-ui-1212-ready

- Roster 출전 시간 / 만족도 made distinct (UI only): purpose line, summary tiles, reordered 만족도 columns (overall first, then 불편한 점 + reasons), content-width tables, zebra rows. Not merged: 만족도 has no promise/actual/target data, 출전 시간 has no pay/club/manager data.
- Passed: build, static, 11-09b (24), player-tabs-1127. 12-11: 51/52, the failure (stadium-40k note not at top) also fails on origin/main. squad-status-1127: 390 seg button 14px type-scale fail also on main (global mobile !important rule).
- Screenshots: docs/claude/ptime-ui-1212/.

## Ready branches (12-11)

- drules-1211-ready: merge `bab71fda33e6`, all requested local checks passed; see HANDOFF.md. Push only the ready branch; no main/PR/Actions.

## Injury body map

- bmap-1210 redraws the squad, player and current-injury thumbnail maps as SVG regions. See HANDOFF.md for verification and the local commit bundle.

User patch files: see `PATCH-1208.md` and `PATCH-FILE-GUIDE.md` on branch `cx-patch-1208`.

## Medical dept (12-09)

- `medical-staff-1209` on `injury-1209`, draft PR to `injury-1209`; ships with it. Code `24m_med_staff.js`/`34e_med_staff.js`.

## Cafe requests

`cx-req-1209` adds foreign-veteran farewells and expansion draft protection. See HANDOFF.md.

## Batch 2

- Branch `cx-batch2-1208` starts at `b1fef04e9`. See `CODEX-BATCH2-1208.md` for the five task commits, rate measurements and verification.
- The standalone build and linked worktree needed local sandbox workarounds documented in the report.

## Game plan review

- Base `0a293f873`, requested branch `cx-gp-review-1208`. See `REVIEW-GAMEPLAN-1208.md` and `HANDOFF.md` for fixes and verification.
- Worktree Git metadata lives outside the sandbox. The review commits are in `artifacts/cx-gp-review-1208.bundle`; the original branch ref needs integration.

## Working mode
- GitHub suspended: local checks and commits only; no push/PR/CI.
- Deploy only when owner asks, from the designated front-office checkout. Never deploy a worktree or a branch missing current main. Other agents share this PC; do not switch/reset/stash/clean their folders.
- Do not commit artifacts/, long11old.txt, long22.txt or notice-draft-1129.md.

## Save restoration
- `codex/fix-save-1206` starts at main `5c7433b`. Implementation `00a1725` fixes deterministic legacy r68 roster fill, preservation of opening foreign quotes, and one-pass retired pitcher postseason restoration.
- See `FIX-SAVE-2026-12-06.md` for verification and `HANDOFF.md` for handoff. The owner explicitly requested a push of this branch.

## Previous Codex branch
- codex/engine-rules fast-forwarded to requested engine-1201 base 2354abd; latest implementation 9544492 removes age-inappropriate prospect assignments. No deployment.
- Prospect portrait exclusions preserve stable source indexes and drafted identities. Static, world/RNG, migration, portrait and browser checks passed.
- Evidence: artifacts/prospect-age-1203/index.html (uncommitted); docs/reviews/prospect-portrait-age-1203.md/.json. Exact reported Han Seo-jun save unavailable; slot 41 -> 272 proof uses a controlled fixture. White-cap recoloring edges predate this age-selection fix.
- Previous completed identities: 98 overseas + 58 high-school + 25 university logos and portrait-cap integration. Eight reserve club sheets remain originals only. See assets/v24_logos/README.md and HANDOFF.md.
- Prior 56 review findings and ladder proposal remain separate; not all fixed by these visual changes. See REVIEW-LADDER-BOUNDARIES-2026-12-02.md and docs/design/ladder-manager-expansion-2026-12-02.md.

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
