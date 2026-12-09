# Status

Updated 2026-12-10.

## Team meetings (owner 12-07) — this session
- Branch `claude/wizardly-dijkstra-fad730` (harness-assigned; task brief said `meetings-1210`). Draft PR, do not merge.
- Extends the 12-08 meetings in `src/engine/career/53b_team_meetings.js` + `src/ui/career/53b_team_meeting.js`:
  review = staff faces + good/bad from season stats, 2 priorities + 육성 방침; FA = budget/cap, shortlist (≤5, uses faRzInt) + per-target max (gate in faUserBlock); draft = need vs best boards, basis need/bal/best + profile HS/COL.
- Hooks: tradeSuggest0 slot order, tpPropose user fallback focus, setGoals youth goal (explicit youth pick only), teamMeetingFaIds.
- Tests: `ONLY="구단 회의"` (12-08e, 12-10). UI: `tools/check-team-meetings-ui-1210.cjs` (1366/390 pass).

## Earlier notes (kept)
- User patch files: `PATCH-1208.md`, `PATCH-FILE-GUIDE.md` on `cx-patch-1208`. `cx-req-1209`: foreign-veteran farewells, expansion protection (HANDOFF.md).
- Batch 2 `cx-batch2-1208` (CODEX-BATCH2-1208.md); game plan review `cx-gp-review-1208` (REVIEW-GAMEPLAN-1208.md); save restoration `codex/fix-save-1206` (FIX-SAVE-2026-12-06.md).
- Do not commit artifacts/, long11old.txt, long22.txt or notice-draft-1129.md. Other agents share the owner PC: never switch/reset/stash/clean their folders.
- Known older failures: RNG goldens #980, earned-run RNG compatibility/errors, #864; #962 batting; tournament kits; cafe 11-25 player screen; overseas-roster checksum/critical-warn timeout; ladder worker CRLF/LF schema (3).
