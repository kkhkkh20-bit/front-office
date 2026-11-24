# Friendly manager mode: read-only architecture and prototype boundary

Base: released main `20b6298116fd11b76437d694f02c659a31aba019`. Local branch: `local/friendly-manager-prototype-1124`. The initial architecture commit was read-only. The subsequent local phase-0 patch fixes friendly RNG/context isolation only; it adds no manager controls, UI, ranked result, submission or backend behavior.

## Product boundary

Add an explicitly experimental friendly single game using an existing local/publicly visible deck. Before play, choose the legal batting order, defensive lineup and starting pitcher from the selected registered roster. During play, offer pitcher changes, pinch hitting/running, defensive replacements, bunting, stealing and intentional walks; advance a plate appearance/half inning or delegate to the existing manager. Keep the current 3D broadcast.

Official ladder seasons, rankings, reward/progress records and server submissions remain disconnected. A completed friendly result cannot be submitted through the ranked path. The session uses immutable copies of the already authorized deck snapshots, not a full career save or additional public player/account data. No new API/storage migration is needed for the prototype.

## Existing seams and measured gap

- `src/engine/uladder/01_uladder.js:ulExhibit`: current three-game friendly entry, using `ulSlim` and `cupMatch`. `src/ui/uladder/03_uladder_v3.js` selects the displayed opponent and renders friendly results.
- `src/engine/cup/01_cup.js:cupMatch/cupInstall`: validates entries, maps player IDs, installs teams into the isolated lightweight world, invokes the real `simGame` with `options.sides` and restores the career world.
- `src/engine/ladder/01_ladder_pool.js:ladderSwap` restores `G` and spoiler state. `02_ladder_series.js:ladderWorldJson/ladderSide` builds/caches the common world and supplies real side/order/bench/pitcher structures.
- `src/engine/matches/06_game.js:simGame0`: synchronous full-game function. `half` owns outs, runners, inherited/earned-run ledgers and related closures; its `while(outs<3)` is the PA loop. The outer inning loop calls both halves. No resumable boundary exists.
- Existing automatic helpers include the local `bringIn`, `47_mgr_style` substitutions and ordinary steal/bunt/BB resolution. These remain the authoritative baseball mechanics.
- `src/ui/matches/21_cast.js`, commentary/pitch-board panels and `src/scene3d` render the current game's PBP. They are presentation seams, not an alternate outcome engine.

The current `ulExhibit` comment claims it avoids career RNG, but it calls `cupMatch` without a private RNG scope. A controlled cold-cache friendly consumed 170007 draws from the usual source while preserving the career `G` JSON. This is a source audit measurement, not a public ladder result. `friendly-manager-architecture-audit.json` in the external evidence directory records the sample. World preparation and match draws must both be isolated before adding interaction.

## One canonical outcome engine

Use a canonical resumable generator for the existing simulation statements, and keep `simGame`/`simGame0` synchronous return contracts by draining it in ordinary calls. The automatic lane must retain every existing decision, random draw and statement ordering. A yield itself must consume no randomness or mutate stats. Do not add an independent PA/outcome simulator, change a finished result or recompute a future game after showing it.

The first proof should expose PA/half-end frames with every control delegated. It must match the frozen ordinary simulator exactly before tactical controls are added. No existing career/ladder caller opts into interactive mode by default. WORLD_BUILD continues through the ordinary drain path with byte-identical initial world and RNG counts.

Timing needs particular care: automatic pitcher selection, steals that can end a half without a PA, pinch hitting and batter-order advancement already have a specific order. Do not move them to provide an earlier UI preview. A control boundary must describe what is actually known; if the next scheduled hitter may be pinch-hit for, label that fact. Early `continue`, caught stealing, walk-offs, skipped bottom halves, extra innings and emergency pitching all need explicit frame coverage.

## Session isolation and persistence

Every resume is synchronous inside a private session context. Install its world and private RNG only for that call, then restore career `G`, its RNG source and all mutated match globals/caches in `finally`. Never leave the career world swapped while waiting for a click, animation or Promise. Inventory at least `LRULE`, `PARK`, `SIMDAY`, `HOME_ADV`, `CLUTCH`, `LBIP`, roster memo lifetime, side memo ownership, deferred split/spray writes and any temporary PA context.

World setup must use a separately fixed seed/cache from match progression. A cold world cache must not consume the match stream or replace the official ladder's cache. A paused friendly must survive a career game played between resumes without changing either game's state or draws. `createRandom` uses no cached Gaussian spare; its injected `FO_RNG` source still needs exact scoped restoration.

A JS generator cannot be serialized. Persist a compact friendly specification instead:

- protocol/engine version and immutable deck hashes/snapshots;
- stable seed, home side, rules and pregame lineup/SP choices;
- ordered accepted decisions with side, stable boundary number and original roster player IDs;
- delegation settings, current boundary cursor and a prefix digest.

On reload, reconstruct the private match and run the same engine through the accepted log to the saved boundary. Compare its prefix digest; reject incompatible or corrupted continuation without altering the stored log. This replay restores an unfinished simulation, not a precomputed final result. Invalid/stale commands must change neither cursor nor RNG. Never fetch a newer opponent deck for an existing session.

## Tactical mechanics and legality

Introduce small shared intent/transition seams, not copies of scoring code. Manual pitcher entry must reuse the real entry/exit/used/box bookkeeping and preserve inherited runners. PH/PR/defensive substitutions must maintain batting slots, one player per position, bench/out/used sets, no re-entry and current runner identity/responsibility. Validate roster membership, health and action phase before accepting a command.

Manual bunt/steal requests should use the existing resolution probabilities after the intent is chosen. Intentional walks should share ordinary walk/base-advance/scoring logic with appropriate zero-pitch and intentional-walk metadata. Do not force outcomes by changing ratings, RNG return values or a finished PBP row. An unchanged automatic/delegated game must retain the old draw sequence; an explicit tactical command may naturally alter later draws and outcomes.

The first control slice is pregame lineup/SP plus pitcher changes. Add PH, PR and defensive replacements after substitution/earned-run tests pass; add bunt/steal/IBB after their shared resolution and PA-boundary tests pass. All requested controls remain on the prototype roadmap, with no claim that the first slice implements them all.

## Existing 3D, without future information

Feed the existing renderer only committed PBP/pitch/event prefixes and current score/lineup snapshots. A paused match has no final box, final score or unseen event list to expose. Animation completion must not advance the simulation by itself unless auto mode was chosen; render speed must never affect decisions, RNG or score. A UI adapter can translate a committed frame to existing broadcast structures, but cannot choose or rewrite results.

## Staged proof gates

1. Freeze released-main ordinary-game fixtures and initial-world/RNG fingerprints. Measure isolation on both warm and cold caches.
2. Private friendly context: career JSON/main-source draws unchanged, globals restored on success/error, cache independence and stable matchup across reload.
3. Delegated generator vs old synchronous engine: exact score, box, innings, pitching/fielding decisions, PBP, pitch counts and RNG draw sequence over diverse seeds/rules; include all early exits and pitch-record options.
4. Persistence: uninterrupted vs save/reload vs interleaved career play reach the same boundary and final result. Invalid/out-of-phase/re-entry commands are side-effect free.
5. Each tactical action: legal IDs/slots, pitcher responsibility, runner/earned-run attribution, strikeouts/walks/pitches, walk-off and inning-end behavior. No-action and explicit auto/delegation continue to match the old engine.
6. UI at 1366/390/320: pregame choices, legal action availability, PA/inning/auto progress, pause/reload and3D prefix rendering, without PC page scroll or horizontal overflow.
7. Only after the independent friendly prototype is reviewable should any wider ladder design be proposed. Official competitive integration is a separate decision and is outside this branch.


## Phase 0: implemented isolation proof

`ulExhibit(me, op, {seed})` retains its existing result shape and adds the actual unsigned32 seed for replay. The existing two-argument UI call chooses a fresh device seed through `ulSeed32`, never the career source. A protocol/hash-scoped match stream includes both immutable deck hashes and the seed. A deterministic match key replaces wall-clock formatting variation. This does not promise identical outcomes between engine versions.

`ladderWorldBuild` extracts the existing lightweight preparation without changing its statement/RNG order for ordinary callers. The friendly context caches its own serialized baseline under a fixed, separately scoped world seed, then supplies it as the optional internal fourth argument of `cupMatch`. It never reads or replaces `LADDER_WORLD`. No official pool, season, ranking or result code opts into this cache.

`ulExContext` suspends active career roster/view memos and restores them plus LRULE/PARK/SIMDAY/HOME_ADV/CLUTCH/LBIP in `finally`. The existing `ladderSwap` owns the G/spoiler swap and derived world-cache invalidation. The context is synchronous; it does not leave a world installed while waiting for UI. It currently starts a private stream for the whole friendly. A future resumable adapter must install a session-owned stateful RNG per resume instead of restarting this seed every PA. No06 game engine changes are included in this phase.

`node tools/check-friendly-isolation-1124.cjs` exercises45 assertions against actual three-game simulations: seed extremes, cold/warm/evicted setup, official-cache identity, immutable snapshots, invalid rosters/seeds, device-seed replay, active career memos/nondefault globals, setup/game exceptions and no loaded career. It also runs actual simGame+applyGame career games with and without intervening cold/warm friendlies: the complete games, postgame career JSON and all1,710 main RNG values match exactly. Every friendly path consumes zero main-source draws. This is local test evidence, not a live ladder result.

The frozen released source comparison and native build/static evidence are stored outside the repository under `/dev/shm/front-feedback-1124-evidence/friendly-*`; fixtures and reports are small and source-only in Git. Existing official cup tests remain authoritative.

Frozen20b comparison: normal buildWorld/claimTeam(6)/hireMgr(first,3) consumes1,533,544 draws and retains SHA256 `01d1484edf4586aa57b8ace5078a8afe19c99850abc05c86b7de747d06bd6f5d` after removing onlyamBootMs. The unmodified official three-game cup path retains its full result hash `cbf53518b812f3d3a5c304b9bd2f468c7befb48a76c3384dee8d814835c37531` and167,994 draws including its cold preparation. These are exact frozen-source comparisons, not substitute simulation engines.


A follow-up context inventory found two additional proven writes:06 assigns `RSP0` at each PA, and cold2026 world preparation calls `syncMinSal`, otherwise leaking30 into a2027+ career expecting33. The friendly context now preserves both and installs `minSalOf(2026)` consistently for cold/warm private worlds. The future-career regression starts in2028 with an active RSP0 marker, and thrown setup/game callbacks deliberately replace both values before failing.

Other inspected match-helper caches do not require speculative snapshots: `_sideMemo` and `_mtC` are WeakMaps keyed by the private side/manager objects; `_ak` (arsenal bonus) and `_pn` (pitch count) are invalidated by the existing worldReset before/after each swap; `_rkC` checks world identity plus year/day; `_pkN` checks world identity and stadium dimensions. Deferred split/spray writes stay inside the returned private game's W and are never applied to career players. The existing G/spoiler finally owner remains ladderSwap; no global reset strategy or06 statements are changed here.


## Private session adapter (source prototype)

`src/engine/uladder/04_uladder_manager.js` adds a friendly single-game adapter around the same `simGameSteps0` generator. It does not compute a finished game before showing a frame. The public handle is a frozen metadata object; its private world, generator, stateful RNG, memo and temporary match globals live in a WeakMap. Every start/resume/replay enters and leaves the isolated context synchronously. Only actual resolved prefixes cross the UI boundary.

Public API:

- `ulManagerStart(meEntry, opEntry, {seed?, home?, order?, starter?})` returns `{ok, session, roster, cursor, frame, done}`. Home is a boolean, seed an unsigned32 integer. Order is nine `[originalPlayerId, position]` pairs; starter is an original authorized roster pitcher ID. Duplicate/unknown/injured explicit selections are rejected using common entry validation. Input decks remain immutable.
- `ulManagerAdvance(session, {to, command?, cursor?})` supports `pa`, `half`, `end` and explicit `command`. PA means an actual numeric-batter PBP event or a half-end when a runner out ends the inning before a PA. PC/CS-only yields do not masquerade as a PA. Command-only applies one intent: substitutions pause again without a PA/draw; steals resolve only their runner play; hit/bunt/IBB resolve their PA. Intent can be preempted by an actual native pickoff/passed-ball play. The UI labels each action explicitly.
- Manual commands are pitch/PH/steal `{type,id}`, PR/defense `{type,id,out}`, and hit/bunt/IBB `{type}`. IDs are private frame IDs; choices come exclusively from canonical `frame.actions`. Pitch/defense/IBB require our defending phase; PH/PR/hit/bunt/steal require our attacking phase. Unknown keys/types, stale cursors, wrong-side and re-entry choices are rejected before `.next`, leaving cursor, accepted log and RNG unchanged. The public frame masks rival commands.
- `ulManagerRoster(session)` returns `{ok, controlled, sides:{h:{name,club,players}, a:{name,club,players}}}`. Each player contains only the authorized cup snapshot fields, a private simulation `id`, and its `originalId`. Start/restore includes the same roster. UI labels and3D can use this map directly without swapping or consulting career G. Unknown entry/account/history fields and photos are excluded. Returned roster/frames are independent JSON copies.
- `ulManagerSave(session)` returns `{ok,spec}`. `ulManagerRestore(spec)` returns the same shape as start. The specification pins the full64hex `FO_ENGINE_HASH` supplied by the canonical build, protocol, separately prepared world checksum, both immutable entry hashes, seed/home/pregame choices, accepted progress and original-ID command log, cursor, prefix digest and RNG count/stream hash. It contains no live career/private world, generator or future result. World checksum excludes onlyamBootMs, an observed setup timing measurement.

Restore reconstructs the same actual game only through the saved cursor and compares the resolved digest/RNG state before publishing a handle. Incompatible/tampered input is rejected without editing the stored specification or current career. An unexpected generator error leaves the last successful checkpoint exportable/reloadable. A completed advance is idempotent. Completed results use the existing `cupGameOut` box/broadcast format; no ranked path consumes them.

`node tools/check-friendly-manager-session-1124.cjs` passes116 native assertions covering full native automatic equivalence, cold reload after a real career game, alternating private sessions, actual DH/opener selections, legal manual pitching, invalid commands, immutable snapshots/returned frames, version/hash/cursor/log tampering, and throwing resume recovery. The root's separate canonical-generator tests compare frozen20b vs ordinary drain vs paused frames, including every main RNG value. This adapter adds no second outcome engine and no06 or07 edits.


The tactical adapter follow-up stores both `id` and `out` as original authorized IDs and maps them back only in the reconstructed private game. `tools/check-friendly-manager-tactics-1124.cjs` passes117 additional native assertions across all eight command types, including zero-PA/zero-draw substitutions, real PR events/base replacement, actual native bunt and steal records, zero-pitch intentional walks, wrong-phase/unknown/prototype-type rejection, and per-type uninterrupted versus replayed complete game/RNG equivalence. The existing45 isolation assertions still pass. Existing immutability checks capture the raw canonical frame and its public masked view separately; rival-action masking must not be mistaken for UI mutation.
