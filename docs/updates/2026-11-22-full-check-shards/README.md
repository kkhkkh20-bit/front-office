# Full browser-suite shards

The full route runs the unchanged `check.sh` node checks across three independent GitHub runners. The UI-only route still has one runner. The 16 rules shards, independent strict three-season job, Node24, installed Chromium executable export, full timeout and final `needs` gate are preserved. GitHub's browser matrix aggregate must succeed before the existing final gate can pass; fail-fast is false, so a failure does not cancel its companion checks.

`check.sh` sources a shell-local node wrapper only when validated `CHECK_SHARD=i/n` is supplied. POSIX `cksum` assigns each exact argv plus its explicit seed/team/action/width/quick/strict/long-play/rule context to one runner. All inherited configuration still reaches the selected command. Build subprocesses remain ordinary child shells: the wrapper is explicitly not exported. Every runner builds its own outputs, then executes its assigned scripts atomically in their original order. Unset CHECK_SHARD leaves ordinary execution unchanged. Assigned-elsewhere commands are explicitly logged as such; each shard reports only its own assigned checks as passed.

No test assertion, numerical threshold, script argument or existing check command was removed or reduced. No test is run concurrently with another check on the same runner. Scope/helper/build changes remain full-route changes.

## Verification

Five test groups failed before implementation and pass after it. A fake-node PATH executes the actual `tools/check.sh`, including loops, argv expansion, environment assignments, optional rules, all three non-quick season seeds and optional long-play. For both quick and non-quick modes, the multiset of actual node argv and execution contexts exactly equals the union of the three shards, including repeated commands; 1/1 also equals unsharded execution. Every runner's build child remains unwrapped and runs exactly once.

An injected existing static-check failure makes exactly its selected shard nonzero; malformed shard values fail before any command; a truly missing node script fails its assigned shard rather than passing silently. Workflow checks retain all three full groups, one UI group, no continue-on-error, fail-fast=false, and the aggregate browser result in the final gate. Actual full browser checks and GitHub execution are not represented as passed by this scheduling coverage test.
