# Status

Updated 2026-12-11.

## Coach pool (12-11, branch coach-pool-1211, pushed, no PR)

- Owner 12-07 living staff world stage 1: `src/engine/staff/91d_coach_pool.js`. G.cpool (<=40) / G.cptr (<=40) compact people; pro market drop-outs, HS coaches stepping down and undrafted trainees feed HS vacancies (schNewCoach swap after the original draws) and the HS director's candidates; a few return to G.cmarket each winter. HS coach dv (cpHsDv) moves school strength and growth. Overseas = stage 2.
- 12-11 review fixes (7f8d6b29): pool returnees (c.cpx) use a hashed monthly leave draw; pool-origin HS coach keeps the original pick as shadow c.sh {age,rep,ob} and schYear draws on it (own 66+ retirement: hashed cpHsRetire); swapped-out ex-player held with alt hsx; one HS candidate rule cpAltFor (AI cpHsSwap + director cpDirSwap). Main R() count equals main through next opening (seed 11).
- Quick same-output baseline rewritten: excluding cpool/cptr it matched main exactly. FULL baseline not rewritten (winter differs by design).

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
- codex/engine-rules (engine-1201 base 2354abd, 9544492 prospect assignments; portraits/logos): see HANDOFF.md and assets/v24_logos/README.md.

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
