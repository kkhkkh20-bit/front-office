# Front Office rule audits

See the [QC history and releases](qc-1213.md) for each fix and the [handoff](HANDOFF.md) for integration notes. Counts refer to a specific revision. Use the snapshot link and registry fingerprint when comparing two runs. A later passing replay does not change the first result.

The audit uses the repository’s rule entry point and exact registered titles. Each frozen run uses a separate worktree. The registry, engine, rule source, test runner, shard list and per-group results are checked for consistency. Replays use a separate revision. The table links to the code used for each replay. Save files, browser data and raw simulation logs stay outside the repository.

## Rule audit at `dc7529b0f`

- Snapshot [dc7529b0f](https://github.com/kkhkkh20-bit/front-office/commit/dc7529b0f4473e312ea17eebdba015b661ba44ea). The ordered registry contains 4,822 unique titles. SHA-256 of the original newline-terminated list is `a7c7b69a2e4bb797de8d9870da78cf9fcd20b2910049f8c1fbb69367e118fe02`.
- Covered 4,822 unique titles. 4,798 passed on the snapshot and 24 failed. Each row below identifies a passing replay of the same title on a later revision. The original result remains recorded even if the setup or the underlying game changed.
- Row numbers start at 1 in the output of `RULE_SHARD=1/1 RULE_SHARD_LIST=1 node tools/check-logic.js`. Shard numbers refer to that snapshot’s 32-way partition. Focused filters can overlap. Each title counts once.
- To repeat one case, build the linked revision in a separate worktree, then run `RULE_CACHE=0 JOBS=1 ONLY="<filter>" node tools/check-logic.js`. Some filters select several tests. Match the original title. A replay identifies a tested revision, which may include multiple earlier fixes.

| Row | Shard | Check | Filter | Passed at |
|---:|---:|---|---|---|
| 941 | 17 | Emergency return and roster RNG | `임시복귀검수` | [9d79d256c](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1) |
| 1016 | 32 | Futures game box and RNG | `퓨처스 정상 RNG` | [9543d0360](https://github.com/kkhkkh20-bit/front-office/commit/9543d03606c5c6af12f6d26e0a60989172d2d6a0) |
| 1029 | 13 | Rest instruction RNG | `감독회의검수` | [dd6fa506b](https://github.com/kkhkkh20-bit/front-office/commit/dd6fa506b99c2093292fa434c11e5159a233ceff) |
| 1091 | 29 | Championship box score recovery | `PS원자` | [9d79d256c](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1) |
| 1092 | 30 | Walk-off championship and date after recovery | `PS원자` | [9d79d256c](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1) |
| 1094 | 13 | Normal postseason box and draws | `PS원자` | [9d79d256c](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1) |
| 1200 | 25 | Healthy ladder game and full box score | `#980 정상경기RNG` | [ed2e96bd2](https://github.com/kkhkkh20-bit/front-office/commit/ed2e96bd29c16e3d28fd658d7dd6bc19891199c1) |
| 1441 | 22 | Player returning after trade | `트레이드로 떠났다 돌아온 선수의 끝난 계약 조건` | [ed2e96bd2](https://github.com/kkhkkh20-bit/front-office/commit/ed2e96bd29c16e3d28fd658d7dd6bc19891199c1) |
| 1897 | 18 | Strikeout avoidance and measured rate | `데이터 연결] 트래킹` | [9543d0360](https://github.com/kkhkkh20-bit/front-office/commit/9543d03606c5c6af12f6d26e0a60989172d2d6a0) |
| 1912 | 29 | Winter FA offers and tryout holds | `FA 미계약 선수: 12월` | [bb79df386](https://github.com/kkhkkh20-bit/front-office/commit/bb79df38697a38f032175299f9ac19639d959e8b) |
| 2085 | 24 | Reopening stalled FA talks | `결렬된 미계약 FA` | [097bbaa00](https://github.com/kkhkkh20-bit/front-office/commit/097bbaa001788796012fcde659f87cd83081823b) |
| 2143 | 31 | Listing while a club is on cooldown | `거래 간격 중인 구단은 매물 제안` | [9d79d256c](https://github.com/kkhkkh20-bit/front-office/commit/9d79d256c8757e917d7d2fe6f16236f88378e0a1) |
| 2220 | 22 | Archived game totals | `선수 보관 전후 끝난 경기 팀 통계` | [319c86af6](https://github.com/kkhkkh20-bit/front-office/commit/319c86af62d336af7f0949b0f07c1b4b8a6b2c3e) |
| 2240 | 24 | Relisting and delegated proposals | `매물: 다시 올리면` | [097bbaa00](https://github.com/kkhkkh20-bit/front-office/commit/097bbaa001788796012fcde659f87cd83081823b) |
| 2417 | 13 | Military recovery and home facilities | `11-09zy] 상무 복무` | [436fb8036](https://github.com/kkhkkh20-bit/front-office/commit/436fb80369955cfdb1b9ec18c99affd1cc86c677) |
| 2597 | 9 | September rookie trial | `12-05 확대 엔트리` | [a8c86b425](https://github.com/kkhkkh20-bit/front-office/commit/a8c86b4256eea3d764ef171d4fd4bde06a80f53d) |
| 2705 | 25 | Overseas candidate vacancies | `상주 외국인 후보군` | [71bdd5986](https://github.com/kkhkkh20-bit/front-office/commit/71bdd598697c20ed5bc2db6e8b05e769f88f9639) |
| 3207 | 30 | Overseas league season trace | `대조 해외1063 시즌골든` | [71bdd5986](https://github.com/kkhkkh20-bit/front-office/commit/71bdd598697c20ed5bc2db6e8b05e769f88f9639) |
| 3251 | 29 | Exhibition camp schedule and RNG | `1071` | [dd6fa506b](https://github.com/kkhkkh20-bit/front-office/commit/dd6fa506b99c2093292fa434c11e5159a233ceff) |
| 3348 | 15 | Asian quota to regular contract | `아시아 선수 외국인 슬롯 재계약` | [cd5c95b82](https://github.com/kkhkkh20-bit/front-office/commit/cd5c95b82eaa079316b2d74e4fc81d5861777281) |
| 3366 | 32 | Founding preview and direct world | `창단 드래프트 준비 속도` | [dd6fa506b](https://github.com/kkhkkh20-bit/front-office/commit/dd6fa506b99c2093292fa434c11e5159a233ceff) |
| 3775 | 6 | Cash-only trade listing | `매물 조건 현금` | [6c3ea696d](https://github.com/kkhkkh20-bit/front-office/commit/6c3ea696d8305bab349ae9d123437564a35fd1b6) |
| 4443 | 2 | Traits during world generation | `12-12 선수 특성3` | [c47347850](https://github.com/kkhkkh20-bit/front-office/commit/c47347850b6a1d78122d6054fe13dbc6fc50be96) |
| 4541 | 4 | Asian quota profile on re-entry | `아시아쿼터 유형 12-12` | [88e69ae62](https://github.com/kkhkkh20-bit/front-office/commit/88e69ae62c79589b1faa4ffc538874a4d84a50bc) |

Completed Dec 14 at 11:27 UTC. All 32 official shard lists were covered. The 45 sequential groups included focused checks and the remaining titles from those shards. Five titles appeared in two focused groups. The 4,827 individual results therefore represent 4,822 distinct tests. All 24 original exceptions have at least one passing replay. The table gives one such revision per title.
