# Status

Updated 2026-12-09.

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
