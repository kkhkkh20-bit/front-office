# Friendly manager prototype — current implementation

This change adds a single-game manager mode to the ladder's existing friendly entry points. Official ladder schedules, results, rankings and scores do not consume these sessions. A manager may choose the batting order, defensive positions and starting pitcher, then resolve one plate appearance, a half-inning or the rest of the game. Automatic tactics can be delegated to the AI.

## One outcome engine

`simGameSteps0` in `src/engine/matches/06_game.js` is the canonical generator. Ordinary synchronous `simGame0` drains it without decision frames. A friendly session pauses that same generator before unresolved native decisions; it never simulates a completed result and then presents a recording as an interactive game.

Frames contain only resolved score, outs, bases, lineups, pitching use, PBP prefix and legal actions. Substitution bookkeeping is shared with the existing automatic paths in `47_mgr_style.js`. Manual intentional walks use the existing walk/run accounting and are represented as zero-pitch intentional walks in `07_pitch_records.js`.

Supported commands are normal hitting, bunt, steal, intentional walk, pitching change, pinch hitter, pinch runner and defensive replacement. Eligibility comes from the native frame, including side/phase, availability and no re-entry. Substitutions do not consume a plate appearance or outcome RNG. A steal resolves a runner play; a pickoff or passed ball may precede the intended action.

## Private context and continuation

`04_uladder_manager.js` owns each generator, private world, seeded RNG and caches in a WeakMap behind an opaque public handle. Every start, advance and replay installs its private context synchronously and restores the career context in `finally`. Nothing remains installed while the browser waits for a click or loads a scene.

The friendly baseline has a separately scoped fixed world seed. It neither reads nor replaces `LADDER_WORLD`. The ordinary three-game `ulExhibit` path uses the same isolation boundary. Preserved context includes G, main RNG, active roster/view memos, rules, park, simulation day, home/clutch/BIP settings, RSP0, minimum salary and spoiler state. Derived caches retain their existing world/object identity guards.

Public APIs:

- `ulManagerStart(me, opponent, {seed, home, order, starter})`
- `ulManagerAdvance(session, {to, cursor, command})`, where `to` is `command`, `pa`, `half` or `end`
- `ulManagerRoster(session)`
- `ulManagerSave(session)` and `ulManagerRestore(spec)`

Deck inputs and returned frames/rosters are independent snapshots. Only authorized cup snapshot fields enter the private world. Commands reject extra keys, invalid types, wrong-side choices, unknown IDs, stale cursors and re-entry before consuming progress or RNG.

A save contains immutable authorized entries, seed/options, original-player-ID command log, cursor, resolved-prefix digest, RNG count/hash and the canonical build's complete 64-character `FO_ENGINE_HASH`. It contains no future result or live generator. Restore reconstructs and verifies only the accepted past boundary. Tampered or incompatible saves fail without changing the career or the stored specification.

## Interface and rendering

The existing challenge-deck and friendly-result screens open the manager interface. The pregame screen edits nine unique players/positions and the starting pitcher. In play, one compact action selector offers native legal choices, with player choices where needed. Local saving, replay restore, delegation, reset and return are available.

The existing Match3D scene receives explicit authorized rosters and resolved current-state positions. It does not look up or temporarily replace career players/games. Current scene integration updates the field at resolved boundaries; a full animated pitch/batted-ball playback bridge is a later step. A fallback field remains available when 3D cannot initialize.

Controls are scoped to this interface: 32px on desktop, 40px on narrow screens. Position labels remain readable at 320px. Recent commentary uses the existing native PA classifier and labels the PBP RBI field as RBI.

## Verified source evidence

- Frozen released simulator versus ordinary drain and paused frames: 24 actual games, complete game/world objects and every RNG value identical, including extra innings, walk-offs and runner outs before a PA.
- Native pitching, eight tactics, shared batting replacements and pinch-runner inherited-run accounting are covered by separate regression suites.
- Session tests cover alternating private games, real career interleaving, legal pregame choices, invalid inputs, replay/version tampering and throwing setup/resume recovery.
- Actual Chromium UI: 38 checks at 1366×768, 390px and 320px, all eight commands, real Match3D actors, exact local save/restore and unchanged career/main RNG through reset/return.
- Initial normal world on integrated main039: 1,533,544 draws and SHA256 `01d1484edf4586aa57b8ace5078a8afe19c99850abc05c86b7de747d06bd6f5d`, excluding only the observed `amBootMs` timing measurement.
- Canonical HTML/engine equality, static checks and source-module checks pass locally. The dedicated workflow runs all eight native suites and the actual UI check; these local results do not claim production deployment or complete remote CI.

Screenshots and raw local evidence are kept outside Git under `/dev/shm/front-feedback-1124-evidence/manager-ui-final039`. The portable browser check exports its screenshots to `artifacts/friendly-manager` in CI.

Before ranked use, measure manual-versus-automatic competitive advantage and define server authority/timeout rules. Pitch-level instructions, advanced shifts and the full animation bridge remain outside this friendly prototype.
