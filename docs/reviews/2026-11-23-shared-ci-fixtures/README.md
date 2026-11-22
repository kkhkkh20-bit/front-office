# Shared CI fixture corrections for independent releases

Base: main 9c911a07. Five test files only; no app, engine, module, schema, generated HTML, seed policy, balance coefficient or threshold changes.

- Trade reference: copy both current evalTrade0 and its public wrapper before disabling only urgent pricing. Test the rejection anchor as exactly25% of outgoing value; ordinary listings legitimately have their own exemption. Current-main old script reproduced1/22 RED; repaired22/22 PASS. Saved-state helper-only control proves the old comparison mixed ordinary listing and urgent exemptions.
- Scouting: original-report fixture is a22-year-old qualifying newcomer, not an arbitrary veteran; age22/29/35 same-state control proves why the old expected76 applies only to22. Cache tests use real recorded outs/AB before changing ERA/OPS and retain a zero-outs negative control. Current-main original15/15 locally PASS (natural CI age failure not reproduced); repaired16/16 PASS.
- Events: one actual home game charges only30 and consumes no theme cooldown; the existing80/110/160 assertions use a real date with at least2 upcoming home games. Current-main original and repaired complete marketing/FA/draft scripts PASS. The unrelated college-flag fixture from the aggregate release is deliberately NOT imported: current-main draft fixtures remain unchanged.
- Offer review: deterministic default seed7 and real equal ability/age/position/role establish the existing fair-offer premise. Existing fair/unfair/cooldown/delivery assertions retained. Original and corrected full script PASS locally; no message.pids expectations from another feature imported.
- Gameplay: wait for actual ResizeObserver canvas-size delivery before the unchanged2px assertion. No relaxation or skipped actions. Prior aggregate script passed remote; current-main original and repaired full browser probes are still RUNNING at this checkpoint and are not claimed passed. Logs must be checked before ready/merge.

Node24 current-main unit suite154/154 PASS, skips0. Source and generated index exactly match9c911. Literal QUICK/full check.sh not run locally. This commit is shared by independent PR branches; feature code remains separate. No branch is ready/merged/deployed on the strength of this checkpoint. Current-head GitHub CI remains required; additional failures are not waived.

Logs: /workspace/work/ci-fixture-baseline-1123/. Historical causal receipts: /workspace/work/posting-return-deadline-independent-1123/ and /workspace/work/original-pr-audit-1122/.
