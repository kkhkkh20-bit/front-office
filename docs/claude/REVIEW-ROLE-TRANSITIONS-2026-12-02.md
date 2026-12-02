# Role transitions review ? 2026-12-02

Review only on codex/engine-rules, starting at 43219ad. Four additional confirmed findings (48?51), 51 cumulative. No source changes or deployment.

## 48 ? P3: Departed player's career-choice mail remains actionable

src/engine/players/47_two_way.js:67-69: the departed-player branch calls twApply before reading T.ask.mid. twApply deletes T.ask. Consequently twMailClose never executes. Full-engine fixture: twAsk creates the three choices; after moving the player to another club, twPick correctly applies the AI choice but all three old mail actions remain. Capture the message ID before applying the decision. Verify departure and unemployment as well as the ordinary choice path. No unauthorized player control was demonstrated.

## 49 ? P2: Role change aliases batting and pitching form

src/engine/players/47_two_way.js:55: twSwap saves the outgoing sf object in T.v, but only replaces p.sf if the incoming role has one. If it has none, both sides reference the outgoing object. Full-engine fixture with sf={y:current,v:2,m:1}, empty incoming v: after swapping, p.sf===p.tw.v.sf. Changing current m to -2 also changes the archived role's m. Unlike use/gl, the missing incoming sf is not cleared. Preserve independent role state, including the absent-value case; test modifications before and after JSON save/reload, since serialization removes the shared identity.

## 50 ? P2: Career changes erase learned fielding positions

src/engine/players/47_two_way.js:53-55 drops p.pexp on a move to pitching without saving it in T.v, and never restores incoming pexp. TW_VK explicitly recognizes secondary pexp, but twSwap's transfer list omits it. Full-engine round trip: learned CF experience 99 becomes 0 after batter -> pitcher -> batter. A secondary stored experience also disappears. These are two reproductions of ONE defect, not two findings. Role changes were invoked directly to isolate storage, not through the once-per-year UI gate. This is permanent data loss across legitimate changes in different eligible years. Save/restore the fielding state with its role and test the round trip with realistic transition dates.

## 51 ? P2: Two-way batting cannot qualify for individual batting titles

src/engine/players/83_stars.js:24-28 titleBoard filters by the primary isP flag and reads only primary seasonTotal. A full-engine controlled two-way player with 60 HR in tw.hist is correctly read as 60 by twSeason, but is absent from titleBoard(year,'hr',false,false). Thus secondary batting cannot win the HR title; the same filtering excludes other batting titles. This is distinct from issue 47's team/league totals: titleBoard constructs its own candidates rather than reading y1Rows. Include role-specific candidates and reconcile identity when assigning awards.

## Evidence and checks

- Final node artifacts/review-role-transition-repro.cjs passed all assertions proving the four current defects. Script and JSON intentionally uncommitted. Complete dist/engine.js, seeded new world and founding draft, no helper stubs. Controlled state changes, no actual games or browser actions in this batch.
- An additional completed-contract-option candidate failed its initial fixture precondition and was removed; it is NOT counted or considered confirmed.
- Static PASS (10797 declarations); full newGame/main RNG baseline PASS main16c369cd (1511372 calls).
- ONLY="?? ??? ??" rule test: 1/1 PASS. Existing test covers ratings and history membership, not these state fields.
- No full suite, multi-season run, UI/save-reload verification or source fixes. Browser test save remains May 1, 2027. Node localStorage experimental warning only on successful repro/baseline runs.
