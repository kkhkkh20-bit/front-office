# Status

Updated 2026-12-13. Work stopped at the owner's request.

## main-green-1212-stopped — partial, not all green

- Requested remote main-green-1212-ready already has divergent c1a83f225; preserved without merge/overwrite. This checkpoint is delivered separately.
- Main base: 3c0f0addb (initial 525e42ea7). Source changes through 57b875a02; serial collection support 44b9706b8. Delivery includes the report and persisted logs in docs/claude/main-green-1212/.
- Restored/guarded rule fixtures and UI source dependencies, corrected scenario setup and independently reproduced stale exact goldens, removed identical roster-origin/easy patch-note duplicates. Full causes/fix commits: main-green-1212.md.
- Actual bugs: new roster rows no longer counted as existing edits; budget migration defers lazy sponsor initialization; unclaimed preview load skips human goals; read-only club charts recover archived single-role pitchers and secondary two-way pitching logs. No new save fields or main RNG sites.
- Final builds/static (14,961 declarations), harness (8/786), fresh-world full state/RNG and raw same-output vs actual main (3 seeds x 5 stages, no STRIP/baseline write) passed. 11-09b passed 35/35 after migration fixes; the later chart-only query change does not alter loading.
- Latest 4,682-test catalog: shards 1..7 each 147/147 pass. Shards 8..14 completed with 13 unresolved failures total. Shard 15 was interrupted by the owner after 58 passing tests. Shards 16..32 unrun. Completed: 2,038 pass / 13 fail / 2,051 cases. Do not claim ready/all-green or treat the partial shard as complete.
- Raw logs, catalog, summary, unresolved list and final world/same-output proofs are persisted under docs/claude/main-green-1212/. Earlier /tmp runs are exploration only.
- To continue discovery after rebuilding the identical engine: RULE_RUN_DIR=docs/claude/main-green-1212 node tools/run-main-green-shards.cjs --resume --collect-remaining. Fix and rerun failed shards without that flag; engine/universe changes require fresh full coverage. No PR, Actions, deployment or main push.

Other branch reports remain in docs/claude/HANDOFF.md and individual session reports.
