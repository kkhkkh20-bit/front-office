# Stale favored-player request: separate follow-up

Branch `codex/mpick-stale-target-1122`, based on freshly fetched main `ae56ee97cfe6c5b9099da0940f9bcc2e7ecb20b0`. This work is **not part of release369** and is not merge-ready until the remaining safety gates below pass.

## Baseline and duplication check

Compared main with pending `4678320a833cd05e6fdc03399eaa939d15a3e690` before editing. Their `EVH.mpick.pick` handler is identical. That file's pending difference is only the approved 100-pitch instruction text; this patch does not touch it.

The original real path was reproduced: generate `mpickPlan()` and its decision mail, release its target with `releasePlayer()`, then accept that pending mail through `evPick()`. Main changes manager relation60→64, the released player's morale60→65, and twenty retained same-position players60→57. The existing normal recommendation and manager-context rule checks passed before the change; new stale-request checks were RED.

## Narrow fix

Only `EVH.mpick.pick` changes. At decision time, it checks authoritative `G.players[id]` ownership and the same structural recommendation eligibility: current club, domestic, age≤26, not a development player, already joined, and not away. It also requires this season's active plan and current employment. Existing manager-identity protection is retained.

Only still-valid requested IDs can receive support, morale, or create rival penalties. Invalid IDs are removed from the backing plan. With no valid targets, the event is void and neither acceptance nor rejection changes manager relation or anyone's morale. A mixed request still gives the original effects to valid targets and their actual competitors. Normal acceptance/rejection and repeat-mail idempotence remain unchanged.

No new `R()` calls, new random sources, statistics tuning, schema, migration, load-order change, UI refactor, feature, or asset is introduced. This is a bug fix, so no in-game feature note is added.

## Callers, shared state, and old saves

Reviewed `src/modules.json`: rules/roster and events load before relations; delegation and AI parity load later and call the same registered handler at runtime. `evNew`'s generic ownership guard only handles `data.pid`; mpick uses `data.ids`, so that guard does not protect this multi-target event. Manual mail answers and delegated/default answers both reach `EVH.mpick.pick` through `evPick`.

The fix reads current player objects rather than trusting a cached roster or the mail snapshot. It retains the existing `G.mpick` shape, prunes IDs, uses the event system's existing `void` flag, and survives JSON save/reload without migration or RNG. `mpickMult`, trade handling, and manager reports already consume `G.mpick.ids`; pruning prevents a removed target from later inheriting unearned growth support. AI plans choose and approve immediately without a delayed mail, so that code is unchanged.

## Focused verification

Evidence: `/workspace/work/mpick-stale-target-1122/`.

- Baseline existing checks: normal recommendation1/1 and `11-09m` manager lifecycle1/1 passed.
- New rules cover all released, mixed live/released, cached roster, normal acceptance/rejection, invalid rejection, season expiry, actual release plus save/reload, and eligibility changes (development/future join/military/age/other club/missing/employment).
- Final Node24: all9 new rules, existing normal1/1, manager lifecycle1/1, static9,108 declarations, and independent mail replay15/15 passed.
- Independent replay uses naturally selected two-player recommendations at three seeds, actual releases, JSON save/reload, real mail choices, all-stale accept/reject, mixed, and normal accept/reject. Every decision asserts no main RNG consumption. It independently fails on main (manager64 instead of60).
- Node20 also passed all9 new rules and independent mail replay15/15. The final nine-rule set against the unchanged main engine reproduces7 failures while both normal controls pass; the independent replay against main fails60→64. These expected baseline failures are not waived final-check failures.
- No generated `index.html` is included. The scoped build used `bash build.sh --engine-out dist/engine.js` only.

## Required unfinished gates

QUICK/full `check.sh`, required migration/full rule shards, full browser checks, and strict long-season validation have **not** been run for this follow-up. No deployment or high-risk completion is claimed. These are deliberately staged for the separate follow-up review after the active release's heavy CI; no unrelated heavy season simulation was duplicated. Root owns review, final rebuilt HTML, separate PR/CI, and any later merge/deployment.
