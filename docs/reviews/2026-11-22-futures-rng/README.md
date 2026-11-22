# Futures normal-game RNG diagnosis

Investigated from integration head `327192ab933fba1276dcbd4a145872d53868fe64` on branch `codex/futures-rng-diagnosis-1122`.
No production engine, fixture input, existing assertion, threshold, workflow, or expected checksum was changed.

## Finding

The existing healthy-game checksum fails because approved #277 changes starter decisions from earned runs to actual runs allowed. It is not a new Futures lineup/recording defect, a #356 100-pitch change, or a Node-version difference.

The failure text `2710920388 / 1286378543` is the **actual game hash / actual main RNG state**, not actual/expected hash. The existing assertion expects hash `1329720789` and state `191801894`.

The unchanged test fails locally with exactly the reported CI output (`reproduce-normal.log`).

## Five controlled replays

`tools/audit-futures-rng-1122.cjs` observes actual `flPlayDay → simGame → needChange/bringIn` calls and preserves all game RNG calls. Every control begins with the exact same entire fixture G, SHA256:
`77e4ee7867a086fe55d4b3cf217b18afc22223e77b9b59ea5773e14337a21cf7`.
The instrumented current replay reproduces the unmodified failing test exactly, so observation has not changed its behavior.

| Replay | Game hash | RNG state | Main draws | Result |
| --- | ---: | ---: | ---: | --- |
| Current integration | 2710920388 | 1286378543 | 934 | Home6–Away7, 9 innings |
| Only hook input restored to x.er | 1329720789 | 191801894 | 1121 | Home11–Away10, 11 innings |
| Only old 95/100-pitch arm logic restored | 2710920388 | 1286378543 | 934 | Home6–Away7, 9 innings |
| Both old hook and old arm logic | 1329720789 | 191801894 | 1121 | Home11–Away10, 11 innings |
| Historical b589 engine, unchanged | 1329720789 | 191801894 | 1121 | Home11–Away10, 11 innings |

No random draws are inserted, reseeded, or skipped by the auditor. Restoring only x.er recovers the original expected **complete box/score/rotation checksum and RNG state**, not just a chosen statistic. Restoring arm logic alone changes neither result nor RNG.

## First divergence

All first 472 main draw values and their call paths agree. Before the third inning's top half, both have the same home starter356, 6 outs, 53 pitches, 4 runs allowed, 2 earned runs, one reached-on-error play, and 60-pitch build-up limit. `WORLD_BUILD=0`; the arm directive is false.

- Old hook: 2 earned runs does not satisfy the four-run early hook; starter356 stays.
- Approved #277 hook: `r >= 4 && pc >= lim - 25` is true (`4 >= 4`, `53 >= 35`); reliever359 enters.
- PBP row27 is old `[4,46,356,'K',…]` versus current `[4,'PC',359]`.
- Draw473 has the same numerical value `0.8507361663505435` in both, but the old consumer is the next plate appearance's `N/gauss`; the current consumer is `bringIn` relief deployment. Different pitchers and game length then naturally yield 934 versus1121 total draws.

This runtime change does not conflict with the separately verified WORLD_BUILD compatibility gate: this fixture is an actual regular game, not prehistory generation.

## Node comparison and reproduction

Native Node `v24.22.1` and Node `v20.20.2` produce identical results for all five controls above. The checked-in related workflow specifies `actions/setup-node` with `node-version: 20`. Direct live job-log retrieval from this child returned Forbidden, so no unsupported claim is made about the live runner's exact installed version.

Run after `bash build.sh`:

```sh
FUTURES_RNG_OUT=artifacts/futures-rng-node24 node tools/audit-futures-rng-1122.cjs
FUTURES_RNG_OUT=artifacts/futures-rng-node20 npx --yes --package=node@20 node tools/audit-futures-rng-1122.cjs
```

The auditor requires ancestor b589 for its untouched historical control. It asserts identical complete fixture inputs; the four-run/two-earned-run/53-pitch/60-limit boundary; the exact first draw call-path divergence; and both old and approved-transition checksums. It writes full boxes, PBP, RNG caller traces, a concise summary, and transition details.

Local evidence: `/workspace/work/futures-rng-diagnosis-1122/`, especially `reproduce-normal.log`, `replay-node24.log`, `replay-node20.log`, and each replay's `summary.json`/`transition.json`.

## Handoff

The existing checksum assertion remains failing and unchanged in this diagnosis commit. Do not restore the production earned-run hook to satisfy it: that would regress approved #277. A narrowly reviewed test repair can preserve the historical checksum in an explicit old-hook control, add the proven 4RA/2ER runtime transition, and specify the approved runtime snapshot with an old→new explanation. A blind replacement of the lone expected number would lose the causal guarantee demonstrated here.

## Reviewed baseline repair

Root independently reviewed and reran the current and old-hook controls on the combined branch. The normal-game assertion now pins approved runtime hash2710920388/state1286378543, retains its complete box/rotation checks, and includes the previous values and causal explanation in code. The unchanged Futures lineup group passed11/11 after repair. Both controls and the exact first-divergence assertions are mandatory in the recent-record workflow and the full common browser suite; shallow checkouts use `current old-hook`, requiring no historical git object. No production engine, game RNG call, threshold, or prior assertion was removed.
