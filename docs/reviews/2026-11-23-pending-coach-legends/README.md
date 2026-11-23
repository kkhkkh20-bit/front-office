# Pending battery coach and current-club legends

The two supplied reports reproduce independently against main8d92 (the reported52/35 functions are unchanged fromb830). Test files were added before product changes.

Battery: future jy/cs and current training absence for both user andAI returned a non-vacant bonus (e.g.+.1386 vs-.2). Six actual numeric cases fail before; afterward10 cases pass, retaining finite active values and0 main RNG calls. The independent actual-game reference compares a pre-change compiled engine with active coaches and the updated engine: complete game output and every RNG value are equal for user/AI. Updated future-coach games also exactly equal vacancy games/streams. No formula/coefficient changes for a working coach.

Legends: actual clubFm renderer at1366/390 showed the previous club and omitted current/multi-club careers; six of eight assertions fail before. Use the existingobMine/obMineC helpers so membership and sort WAR both follow the current club. All8 cases pass after, including legacy records withouttys and empty lists, and rendering does not mutateOB data. The career switch is prepared by changing engine state; it is not a full UI career playthrough.

Only engine52's vacancy guard and UI35's filter/sort are changed. The existingcoachActiveNow rule also makes a currently absent coach a vacancy, consistent with existing training rules. No module/save format/R-call changes, unrelated run-coach formula changes, balance tuning or feature notes are introduced.

Evidence: /workspace/work/pending-coach-club-legends-1123/. The baseline-engine.js is an uncommitted receipt, not shipped. CI reconstructs the actual PR base engine for the active-game/RNG reference. Final latest-main integration and independentSTRICT3season still need completion before merge. Build/static and focused regressions passed on the initial isolated base. Literal QUICK/fullcheck.sh and deployment are not claimed.
