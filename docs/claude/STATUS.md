# Status

Updated 2026-12-11.

## Ready branches (12-11)

- drules-1211-ready: merge `bab71fda33e6`, all requested local checks passed; see HANDOFF.md. Push only the ready branch; no main/PR/Actions.

## Injury body map

- bmap-1210 redraws the squad, player and current-injury thumbnail maps as SVG regions. See HANDOFF.md for verification and the local commit bundle.

User patch files: see `PATCH-1208.md` and `PATCH-FILE-GUIDE.md` on branch `cx-patch-1208`.

## Two leagues (12-10)
- `expand20-1210` (two leagues, ready to deploy): 20 clubs, two-league vote at 14-16 (old saves get it next Dec), 144-game schedules, east/west divisions at 10+10, per-league postseason and awards; single league 11-15 clubs 140-144 games ending after the draft; staff pools scale clubs/10. Tests ONLY="양대리그", "12-10", "스태프풀"; UI tools/check-two-leagues-1210-ui.cjs. Next stage (population trend setting, more cities, youth participation) is local in the expand20 worktree. Known: postseason series run one after another.

## Medical dept (12-09)

- `medical-staff-1209` on `injury-1209`, draft PR to `injury-1209`; ships with it. Code `24m_med_staff.js`/`34e_med_staff.js`.

## Cafe requests

`cx-req-1209` adds foreign-veteran farewells and expansion draft protection. See HANDOFF.md.

## Working mode
- GitHub suspended: local checks and commits only; no push/PR/CI.
- Deploy only when owner asks, from the designated front-office checkout. Never deploy a worktree or a branch missing current main. Other agents share this PC; do not switch/reset/stash/clean their folders.
- Do not commit artifacts/, long11old.txt, long22.txt or notice-draft-1129.md.

## Save restoration
- `codex/fix-save-1206` starts at main `5c7433b`. Implementation `00a1725` fixes deterministic legacy r68 roster fill, preservation of opening foreign quotes, and one-pass retired pitcher postseason restoration.
- See `FIX-SAVE-2026-12-06.md` for verification and `HANDOFF.md` for handoff. The owner explicitly requested a push of this branch.

## Previous Codex branch
- codex/engine-rules fast-forwarded to requested engine-1201 base 2354abd; latest implementation 9544492 removes age-inappropriate prospect assignments. No deployment.
- Previous completed identities: 98 overseas + 58 high-school + 25 university logos and portrait-cap integration. Eight reserve club sheets remain originals only. See assets/v24_logos/README.md and HANDOFF.md.
- Prior 56 review findings: REVIEW-LADDER-BOUNDARIES-2026-12-02.md.

## Other checkouts
- front-office/ engine-1201 is the integration checkout; this task used its requested 2354abd base. Verify newer changes before integration. Preserve engine/scout patch-note entries.
- fo-scout, fo-cap and codex-balance may have independent uncommitted work. Verify live status; do not switch or clean them.

## Verification and cautions
- Run filtered check-logic sets; full run takes hours. Always static and world/RNG baseline. UI uses installed Chrome when documented Playwright executable is absent. No PC page scroll or 390px horizontal overflow.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout. Ladder worker tests previously had 3 CRLF/LF schema comparison failures.
