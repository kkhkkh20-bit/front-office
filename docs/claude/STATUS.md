# Status

Updated 2026-12-11.

## Ready branches (12-11)

- postreview2-1211-ready: post-deploy review items 1-9 (parity, holiday counts, foreign career, kept injury mail, title fit). Tests `ONLY="postreview2"`. 12-11 group fails 10 that also fail on origin/main 50f6f814 (meetings x2, 사진·로고, 구장 메가 x3, 수비 규칙, 부상 2단계 risk parity, 겨울 시상, 재정 추이).

- postreview-fix-1211-ready: post-deploy review fixes A 견제 강화 / B 미국직행 설득 / C 4만 석 구장 / D 리그 관중·최근 우승, one commit each with rule tests. Same-output equals origin/main (main already differs from the stored baseline at open+40).
- cx-light-1211-ready: deferred stadium and display assets. See HANDOFF.md for measurements and checks.

- drules-1211-ready: merge `bab71fda33e6`, all requested local checks passed; see HANDOFF.md. Push only the ready branch; no main/PR/Actions.

## UI fix 12-11
- Branch `ui-fix-1211` (no PR): audit items 5,7,8,15,18; images `docs/claude/ui-fix-1211/`, via `tools/capture-ui-fix-1211.cjs <index.html> <dir> <before|after>`.
- `--dim` was already #8591a0 (12_title_typography overrides 00_layout_shell); only the dead #5d6b79 was aligned.
- Pre-existing on main too: check-cast-portrait-hud fails at 844x390 ('field or horizontal overflow'); check-continue times out at smkGo.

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
- Evidence: docs/reviews/prospect-portrait-age-1203.md/.json.
- Previous completed identities: 98 overseas + 58 high-school + 25 university logos and portrait-cap integration. Eight reserve club sheets remain originals only. See assets/v24_logos/README.md and HANDOFF.md.
- Ladder review/proposal: REVIEW-LADDER-BOUNDARIES-2026-12-02.md, docs/design/ladder-manager-expansion-2026-12-02.md.

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
