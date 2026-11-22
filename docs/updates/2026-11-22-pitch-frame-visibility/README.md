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
