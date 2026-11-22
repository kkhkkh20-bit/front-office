# Pitch size uses the camera that draws the frame

CI on `4678320a` reported a portrait/right-handed pitch below the existing feasible pixel floor. An unmodified local run of the original sixteen actual WebGL samples passed once; this was not called a local reproduction of that intermittent CI failure.

The scene computed pitch scale before `setCamera(false, dt)`, then drew using the updated camera. A camera position or projection change in that same frame could therefore make the visible pitch smaller than its size calculation promised. The original GPU-free adapter used a no-op camera and did not cover this boundary.

The fix moves only the per-frame pitch scale calculation to immediately after the final camera update, before the existing single render. Flight coordinates, duration, contact, camera behavior, the initial release calculation and batted-ball scaling remain unchanged. The 1.45–2.4 scale bounds, 2.75px target and .03px tolerance are unchanged. No engine/core/module/save/RNG source or generated index is changed.

## Verification

- A new real-adapter camera-change regression failed on the original scene, then all five projection/adapter checks passed after the fix. It also covers a 46-to-65-degree projection transition and preserves motion and render-count assertions.
- The original sixteen WebGL samples remain intact. An additional actual WebGL probe starts the portrait frame with the prior desktop projection and lets the real `setCamera` finalize it. With the original scene and the same recorded-game fixture, the added probe failed: **1.832302991px**, below the feasible **2.257787861px** floor (scale 1.947714953, final FOV65). The full-world JSON remains unchanged by that probe.
- Ten independent motion, pitch and visibility unit tests passed.
- The final actual WebGL sixteen samples plus the additional projection probe passed (exit 0). The boundary is now **2.257787861px**, exactly its unchanged feasible floor, with scale2.4. Full-world JSON remains unchanged. Comparing the same recorded-game fixture before/after, all sixteen original ball positions, release/target coordinates, camera positions, duration, FOV and viewport heights are identical (maximum geometry delta0).

CI did not log the failing frame's numeric camera state, so its exact scheduling sequence cannot be proven retrospectively. The demonstrated same-frame projection defect is real; it is not repaired with a retry, sleep or looser pixel assertion. Full integration CI and long-season checks remain parent-owned; no duplicate long-season simulation was started here. The root integration must rebuild the generated index.

## Later CI: measure an actual draw atomically

On `7ed71fcd`, CI again reported the original 390px/right-handed sample below the floor, although the explicit projection-transition sample passed. The source already contained the camera-order fix above. The failing values (scale1.993625219, px1.832302991, cap2.205794317, final FOV65) have exactly the ratio `tan(23°)/tan(32.5°)` expected when a scale computed for FOV46 is inspected with FOV65.

The test used separate browser tasks to draw a frame and inspect mutable scene state. A native ResizeObserver can change camera projection between those tasks without drawing another frame. A diagnostic with actual WebGL deterministically demonstrated this: draw23 used FOV46 and measured 3.035851975px; after an actual desktop-to-phone resize, the draw count remained23, but the old observer reported FOV65 and 1.416755013px against a 2.344973814px feasible floor. The previous drawn frame itself remained readable. The original seventeen probes passed locally in that diagnostic run; the exact original CI scheduling sequence was not reproduced.

Only the test observer changes: projection values are copied inside the actual renderer call; each original sample must cause a fresh WebGL draw and use the requested desktop/phone projection. Viewport setup awaits native ResizeObserver delivery. The original sixteen motion samples, extra camera-transition sample, 1.45–2.4 scale bounds, 2.75px/.03px pixel assertions, score/record/world invariants and close/dispose assertions remain. The screenshot path no longer synthesizes an extra draw. A new negative control demonstrates that the old mutable observer misclassifies a previously drawn frame after native resize, while the captured frame stays immutable. There are no sleeps, retries, app/engine changes or generated-index changes.

Logs and screenshots: `/workspace/work/pitch-observer-1122/`. The GPU-free projection/adapter checks pass5/5 and independent motion/pitch/visibility tests pass7/7, plus athletic motion3/3. The full actual WebGL script passed (exit0): all seventeen original samples came from fresh real draws, both desktop/phone screenshots were captured, the native-resize negative control passed, the projection boundary remained at its unchanged feasible floor, and score/record/full-world/disposal invariants passed. Full integration CI remains parent-owned. No duplicate long simulation was run.
