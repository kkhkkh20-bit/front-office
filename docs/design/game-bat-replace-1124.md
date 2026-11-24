# Shared batting substitution bookkeeping

`gameBatChoices(side, outId)` returns legal incoming bench IDs in bench order. It is a pure query: no side/world mutation, randomness, manager preferences or selection quotas. `gameBatReplace(side, outId, inId)` returns a boolean and performs the shared bookkeeping only after all eligibility checks pass. A rejected call leaves the side and career world unchanged.

The outgoing ID must identify a unique active non-pitcher with a valid batting/fielding position, absent from the departed-player records. An injury does not prevent removing that player. The incoming ID must identify a unique healthy non-pitcher on the actual bench, absent from the active order, departed players, `outI`, `subIn` and existing box entries. Departed starters and substitutes cannot re-enter; an active substitute may subsequently be replaced. Ordinary sides require both players to belong to `side.tid`. Native `farm`/exhibition sides use authoritative order/bench membership because NT/ASG squads intentionally contain players from different clubs.

The replacement keeps the original mutation order:

1. Record outgoing batting slot in `outI`.
2. Record incoming slot in `subIn`.
3. Replace that `order` entry with the actual bench player object.
4. Assign its inherited `posOf` position, retaining the outgoing position history.
5. Append the outgoing player to `out`.
6. Remove the incoming player from `bench`.
7. Add a fresh `bz()` box line for the incoming player.

The helper does not refresh defense/traits, increment `phN`, move the batting cursor, add events/change records, or alter live runners and their run/earned-run ownership. Those remain caller responsibilities. `defSub`, `blowSub` and `phSub` retain all existing catcher, quality, inning and usage gates before calling the helper; their refresh/counter timing remains unchanged. Manual PH/PR/defense commands may impose their own situational rules before using these common primitives.

`tools/check-game-bat-replace-1124.cjs` covers native legal and rejected calls, incoming health, unique IDs, ordinary ownership, mixed exhibition membership, no re-entry, replacing a substitute, exact mutation order, preserved box/position history, and query/rejection RNG/world purity. It binds the frozen `20b62981` simulator to the frozen automatic substitution functions as well as comparing direct native def/blow/PH selections, so both sides of the proof do not silently call the new helpers. It compares whole game/S, world and every RNG value over 24 native games and an additional native ASG game. A native mixed-owner ASG automatic bench-change control covers the exhibition ownership exemption.

The test assembles source with `build({write:false})`; it writes no index or engine artifact. `BAT_HELPER_ENGINE` may optionally point to an isolated engine snapshot while unrelated shared UI sources are under construction. Normal integration should use the default validated source build.
