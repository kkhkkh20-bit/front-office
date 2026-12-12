# Rule runner performance, 2026-12-12

Baseline `origin/main` at `2c87fde4a`. Measurements use Node 24.22.3 and the same locally built engine for both versions. The checkout registers 4,604 scenarios. The `계약` filter selects 601 in this snapshot.

## Where the time goes

The baseline reads `dist/engine.js` once, compiles it together with the scenario source once, and registers all scenarios once per invocation. A listing-only instrumented run recorded one read (56 ms), one compilation (521 ms), and 29 ms of registration. Each selected scenario runs in the same engine scope and reseeds the main RNG with the FNV-1a hash of its full title.

The baseline rebuilds the world on each default `fresh()` call. It simulates the previous regular season, then completes the founding draft, installs the manager, and signs eligible foreign players. Some scenarios call their own world builders or reuse their own fixtures. A timed `fresh()` in the non-FA extension scenario took 9.09 seconds and consumed 1,527,744 main RNG calls in this environment.

| Filter | Scenarios | Begin with the default fixture |
| --- | ---: | ---: |
| 계약 | 601 | 381 |
| FA | 291 | 177 |
| 12-11 | 130 | 99 |
| 11-09b | 34 | 26 |

The final column counts scenarios whose first statement is `fresh()`. Fixture reuse also requires the stock engine hooks and settings. Tests with their own setup still execute it. Different test titles normally have different seeds, so the cache is primarily useful for repeat invocations on the same engine and fixture source.

## Runner

- A cache entry stores the starting world, the fixture's engine state, and the main RNG state and draw count. Each hit deserializes a private copy. Every run executes the selected scenarios and assertions.
- Entries are keyed by engine and scenario source, Node version, and starting seed. The first run populates `dist/rule-world-cache/` with one compressed entry per seed (about 1.2 MB for the measured fixture). Write errors or missing/corrupt entries fall back to normal initialization. Set `RULE_CACHE=0` for an uncached run.
- `JOBS=2` runs the caller and one local worker. The parent reads the engine once and supplies V8's compilation cache to the worker. The two isolates keep separate engine state and run their weighted assignments in registration order. The runner merges the output in that same original order. Default `JOBS=1` keeps serial execution and live output.
- `ONLY`, explicit `RULE_SHARD`, `RULE_SHARD_LIST`, assertion bodies, and per-title seeds retain their semantics.

## Before and after

Elapsed wall clock compares the old serial runner against the new runner with `JOBS=2`. The first invocation can reuse worlds already prepared by overlapping filters. The `FA` filter shares 130 scenario titles with `계약` and can reuse eligible worlds from that run. A repeat invocation measures the warm cache. The ordered result comparison includes every selected scenario and any failures already present in the baseline.

| Filter | Before | After, first run | After, repeat | Ordered results |
| --- | ---: | ---: | ---: | --- |
| 계약 | 155m 46.9s | 83m 31.5s | — | Identical, 589 pass / 12 fail |
| FA | 113m 49.6s | 60m 12.4s | — | Identical, 285 pass / 6 fail |
| 12-11 | 16m 03.0s | 9m 04.0s | 1m 52.4s | Identical, 128 pass / 2 fail |
| 11-09b | 7m 14.5s | 3m 44.8s | 2m 34.5s | Identical, 34/34 pass |

Both versions used `ONLY="<filter>" node tools/check-logic.js`. The new runs additionally set `JOBS=2`. Each rerun used the same engine build. The elapsed time for a baseline excludes any interval when it was paused to run another check.

The baseline failures in `12-11` were the defense pickoff/steal RNG check and the scout visibility check that calls `playStylesVisible`. Both parallel runs returned the same failures in the same places. The `계약` and `FA` runs also reproduced their 12 and 6 baseline failure messages verbatim.

The full build, static check, shard command tests, and direct start-world and 40-day same-output comparisons passed. The rebuilt engine matched the baseline build byte for byte.

## Historical slowest 20

`tools/data/rule-test-seconds.json` estimates duration from gaps between old check log entries. The table resolves the lookup hashes to exact titles in this checkout. It covers the historical timing data across all groups, including scenarios outside the four benchmarks.

| Rank | Seconds | Hash | Scenario |
| ---: | ---: | --- | --- |
| 1 | 133 | `8e51b5c9` | [구단주 11-24 실제 리그 명칭] 표시 이름만 가상 명칭(lgName·lgTxt): 키·저장 글은 main과 같고, 한 해 동안 쌓인 소식·메일·선수 이야기는 화면 변환(lgTxt) 뒤 KBO·MLB·NPB·CPBL·메이저리그 없음, 난수 없음 |
| 2 | 131 | `6ed70c33` | [공통 점검] 1월 31일 외국인 자동 결별이 생기면 마감 메일에 선수 이름이 나온다 |
| 3 | 117 | `5ddc719f` | [리뷰 11-02q] 겨울에 다음 시즌 외국인 영입 한도를 볼 때 올해로 끝나는 인센티브는 빼고, 다음 시즌 유효한 인센티브만 더한다 |
| 4 | 116 | `f9ee289a` | [제보 11-19 FA 거절 제안] 다른 구단 제안이 없는 FA는 요구가 내려와 거절했던 우리 제안을 채우면 그 제안을 다시 보고, 마감 때도 걸어 둔 제안보다 나쁜 원소속 헐값 계약으로 가지 않는다 |
| 5 | 114 | `58f38e85` | [엔진] 투수도 능력이 성적에 반영된다: 100이닝 이상 투수의 평균자책점을 능력치(구위·제구·체력)가 30% 이상 설명한다(11-12 투수 폭 조정 뒤 측정 39%: 한 시즌 ERA는 실제로도 능력이 30~40% 설명)(9개 구단 시작 표본) |
| 6 | 114 | `ecdd07c8` | [나이] 전성기는 20대 후반(실제 KBO처럼 20대 중반에도 리그 정상급이 있고, 30대 초반까지 유지, 35세 전후 급락): 시작 세계 상위 선수 나이 분포 |
| 7 | 109 | `950248aa` | [밸런스] 규정 타석 wRC+ 분포가 실제 KBO 비율에 가깝다(2026 KBO 1위 175·5위 149·10위 140·20위 125·30위 110, 사용자 2026-11-01 22:37·22:58) |
| 8 | 107 | `2ecfb86c` | [검수 11-06f] 비시즌에는 출전 약속 기한이 지나도 위반으로 사기가 떨어지지 않는다 |
| 9 | 107 | `8912b5ec` | [타격] 타이틀 극단 느슨한 띠(KBO 2015~2025 기준, 11-15): 세계 2개 한 시즌씩, 타격왕 .320~.400·평균자책점왕 1.6~3.3(두 세계 평균), 리그 타율 .250~.285·평균자책점 3.9~5.1 |
| 10 | 107 | `fa64a538` | [피드백 11-09i] 모기업 구단 한 시즌을 보내고 새해 1월에 정한 예산 여유가 재량 여유분 이상이다 |
| 11 | 107 | `fe2c61a` | [외국인·FA] 외국인 재계약을 그냥 두면 더 좋은 해외 제안이 있는 선수는 떠난다(외국인·FA 플레이 점검) |
| 12 | 106 | `c228dce6` | [나이] 시작 세계에도 20대 초반 주전급이 있다(일찍 크는 선수): 새 세계 24개 평균 23세 이하 1군 평균 이상 선수와 상위 50명 안의 23세 이하 |
| 13 | 102 | `ca0bfe95` | 외국인 재계약 위임: 이미 합의한 선수를 다시 처리해도 "떠남"으로 보고하지 않는다(1b82f85 리뷰) |
| 14 | 101 | `acdcf434` | [검수 11-06c] 우선 제안·라스트 룩: 실제 계약이 안 되면 성공 문구·제안 삭제·관계 보상이 없다 |
| 15 | 101 | `dc92d6f8` | [감사] 이직 전 구단 이름으로 낸 FA 제안은 새 구단 계약이 되지 않는다 |
| 16 | 100 | `215358cf` | [카페 11-17 프로 선수 아마 기록] 여러 시즌: 지명·계약한 선수(사람·AI 구단)는 다음 아마 시즌에 아마 경기를 뛰지 않고 학년별 기록·통산이 그대로다 |
| 17 | 100 | `f445171c` | [에이전트 확장] 리그 에이전트 이용률 25~35%, 한 시즌 뒤 FA 자격 선수 75% 이상 |
| 18 | 99 | `85cea2d0` | [리뷰 11-04] 포스트시즌 대진표 차전 점수: 모든 시리즈의 차전별 점수가 남고 승수·우리 경기 기록과 맞는다 |
| 19 | 99 | `ede7ec8` | [검토 11-19 포스팅 FA 결재 2] 포스팅 제외 합계는 실제로 그 선수가 빠진 합계와 같고(프랜차이즈 예외·41번째 선수), 면제액은 실제 늘어난 합계, 해마다 그해 신청 기록만 쓴다. 상한 결재로 막힌 제안도 사인 관문과 같은 판정으로 막힌다 |
| 20 | 98 | `3791a5c4` | [외국인·FA] 보류권을 풀었어도 시장에 못 나가는 선수는 다른 구단 가능이라고 적지 않는다(외국인·FA 플레이 점검) |
