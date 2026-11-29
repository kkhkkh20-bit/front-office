# Status

Updated 2026-11-30 morning (PC session).

## Working mode (GitHub account suspended)
- No push / PR / CI. Commit locally on main, deploy from PC: build site (`node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`), copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` minus lines 6-8 (`build` block) into a scratch folder, `npx wrangler deploy` there. Verify `https://fronttime.kkhkkh-20.workers.dev/release.json` `"commit"`.
- Checks: `node tools/check-static.js`; start world `node tools/check-foreign-market-baseline-1124.cjs` (PASS line); `ONLY="11-09b"`; `ONLY=` tags + browser checks for what changed. Windows Chromium path in CLAUDE.md.
- Do not commit: long11old.txt, long22.txt, notice-draft-1129.md (owner's cafe notice draft), artifacts/ (test output).

## Deployed
- e284b4b (11-30): growth ceiling (potShape), AI never rebuilds (aiBuildCap), staff market aging, key-position defense (posOpsBar), foreign refusal card, overseas roster KBO-willingness column/filter, extension pricing (EXT_PRE_PREM), per-ability potential removed, DV_PTS floor 25, cloud X-Save-Base, military tab phone scroll, FM inbox (face in message head), contract tab one band + personality moved to 상황판, 3D fly outs caught inside the wall (Match3D.inPark).

## Known failing checks (also fail on c0613c1, not caused by e284b4b)
- rule `[검수 11-18 #962 자격]` (FA fund obligation).
- `check-overseas-league-rosters-1123` G.wps checksum (world level change in c0613c1; needs a reviewed baseline update).
- `check-critical-warn-1121` timeout, `check-more-menu` assertion.
- rule `[카페 11-25 선수 화면]` s-ext table check (table moved to 39e in a5721a8; s-ext is now the contract card id) - recheck/fix test.

## Step 0 (AI spending) findings, 11-30 - owner decision pending
- Snapshots seed 33 (2033, 2035) and seed 11 (2035) at 11-01, simulated through FA (scratchpad snap-an.cjs).
- FA market clears every winter (only 33+ year-olds left). After FA, AI payroll 40-99% of cap; rosters full (65-68 of ROSTER_MAX 68).
- Two causes: (1) many clubs are cash-poor (cash at the ~5억 floor, spendable negative after FA); (2) a few rich clubs (profit owner or hoarders, 30-110억 cash) have full rosters and nothing left to buy.
- Cap is flat since ~2032 (rises only when 5 clubs >= 90%).
- Fix options to propose: salary-dump trades (poor club sells a paid star to a rich club with room), richer clubs pay more for imports, cap that can also fall. Not implemented.

## Next (roadmap memory roadmap-1129)
- Step 0 fix after owner picks an option; 1a left: pitcher fielding a ball stopped beside him (3D); 1b season recap; 2 prospect overhaul; 2b FM contract window; 2c finer/mental ratings.
- Star oscillation (cafe 노르디 1.5->4.5->1.5 stars): cause not found; repro script scratchpad star-osc.cjs.
- Agent worktrees under .claude/worktrees (aa147, adcd, ae1b, af85) left in place; contents not reviewed.
