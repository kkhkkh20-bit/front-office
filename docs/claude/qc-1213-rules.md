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

## Rule audit at `c2fa5fa42`

- Snapshot [c2fa5fa42](https://github.com/kkhkkh20-bit/front-office/commit/c2fa5fa42ccbe120e7322341870c0e7b77b968a7). The ordered registry contains 4,927 unique titles. SHA-256 of the original newline-terminated list is `b077355007d8d8209556c6afa62a89a05458696afa7b8e0f0961be49e1719351`.
- Covered 4,927 unique titles. 4,905 passed on the snapshot and 22 failed. Each row below identifies a passing replay of the same title on a later revision. The original result remains recorded even if the setup or the underlying game changed.
- Row numbers start at 1 in the output of `RULE_SHARD=1/1 RULE_SHARD_LIST=1 node tools/check-logic.js`. Shard numbers refer to that snapshot’s 32-way partition. Focused filters can overlap. Each title counts once.
- To repeat one case, build the linked revision in a separate worktree, then run `RULE_CACHE=0 JOBS=1 ONLY="<filter>" node tools/check-logic.js`. Some filters select several tests. Match the original title. A replay identifies a tested revision, which may include multiple earlier fixes.

| Row | Shard | Check | Filter | Passed at |
|---:|---:|---|---|---|
| 385 | 13 | [검수 11-18 #547 달력] 가을야구 취소일은 원래 날짜 상세에 취소와 이동일을 표시한다 [시리즈달력검수] | `#547 달력` | [4a2323b6a](https://github.com/kkhkkh20-bit/front-office/commit/4a2323b6a76011f50a3ed4052780df1e32b14015) |
| 575 | 17 | [검수 11-18 #664] 실제 관찰 화면 상세 선택은 분류와0회필터에 포함된 선수만 쓴다 [관심명단검수] | `실제 관찰 화면 상세 선택` | [03acd0fc5](https://github.com/kkhkkh20-bit/front-office/commit/03acd0fc5b2b4b8693079a6537f6d356cb06ec9b) |
| 1114 | 23 | [검수 11-18 #952 정규·PS] 실제시리즈기록뒤은퇴보관하면보관선수카드의포스트시즌1경기가유지된다 [우승보관948검수] | `검수 11-18 #952` | [a979285fb](https://github.com/kkhkkh20-bit/front-office/commit/a979285fb9811f71eb81e99023aa3833f7e830a8) |
| 1120 | 29 | [검수 11-18 #952 독립복사] PS보관은현역후속변경과분리되고PS전용선수의카드조회·보관보호는순수하다 [우승보관948검수] | `검수 11-18 #952` | [a979285fb](https://github.com/kkhkkh20-bit/front-office/commit/a979285fb9811f71eb81e99023aa3833f7e830a8) |
| 1639 | 7 | [밸런스] 규정 타석 wRC+ 분포가 실제 KBO 비율에 가깝다(2026 KBO 1위 175·5위 149·10위 140·20위 125·30위 110, 사용자 2026-11-01 22:37·22:58) | `규정 타석 wRC+ 분포` | [d918bca73](https://github.com/kkhkkh20-bit/front-office/commit/d918bca735c771d2dec7fe04bbf73ecf9f99f436) |
| 2114 | 2 | [검수 11-08g] 경기일: 한 경기 오류는 다음 경기일에 치르고, 입대·전역 당일 인원과 로스터 상한을 미리 검사 | `경기일: 한 경기 오류` | [89d57db26](https://github.com/kkhkkh20-bit/front-office/commit/89d57db264ce83ce68d9061bb96812123dd9a66b) |
| 2219 | 25 | [검수 11-09k] 연기 경기: 최종일에 미룬 경기를 치르기 전에는 순위·시드를 확정하지 않고, 휴식일 우리 연기 경기도 경기 전 검사 | `연기 경기: 최종일` | [89d57db26](https://github.com/kkhkkh20-bit/front-office/commit/89d57db264ce83ce68d9061bb96812123dd9a66b) |
| 2352 | 4 | [검수 11-09zn] AI 구단은 단기 부상 야수가 1군 자리를 차지해도 2군에서 올려 건강한 야수 9명을 맞추고, 못 맞추면 경기를 미룬다 | `AI 구단은 단기 부상 야수` | [1717e219b](https://github.com/kkhkkh20-bit/front-office/commit/1717e219b894886e48cb29f6926d1d1b2ad0965a) |
| 3031 | 29 | [카페 11-18 지명권 트레이드] 미래 지명권: 그다음 드래프트 지명권도 오가고, 순번·시간 불확실성만큼 싸며, 구단당 2장까지만 내준다(우리·AI 같은 함수) | `카페 11-18 지명권 트레이드` | [a979285fb](https://github.com/kkhkkh20-bit/front-office/commit/a979285fb9811f71eb81e99023aa3833f7e830a8) |
| 3067 | 29 | [검수 #1033] 자동추천보드의선수창관심추가뒤화면없이도추천1순위를실제지명한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3068 | 2 | [검수 #1034] 이직구단은기본수동순서와자동꺼짐을사용하고원구단자동설정을복원한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3069 | 6 | [검수 #1035] 정렬되돌리기는구단을바꾸어도전구단의공유후보순서를적용하지않는다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3070 | 7 | [검수 #1040] 지난연도되돌리기는새해자동정렬설정과보드순서를바꾸지않는다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3071 | 3 | [검수 #1033 순수조회] 추천순·자동보드순서·지명1순위조회는저장과본게임난수를바꾸지않는다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3072 | 4 | [검수 #1034 저장정리] 옛자동설정은현재구단에유지하고불명되돌리기를버리며구단별상태정리는멱등이다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3073 | 7 | [검수 #1034 전체불러오기] 실제migrateDraft를반복해도구단·시즌스코프와전체저장이같다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3074 | 8 | [검수 #1033 고정칸] 추천정렬과수동이동은관심현역선수칸을유지하며자동해제는보이는순서를보존한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3075 | 30 | [검수 #1034 실제사임] 사임뒤B부임과A복귀는각구단보드·자동설정·되돌리기를격리한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3076 | 5 | [검수 #1034 실제이직] 실제A에서B로옮겼다가돌아와도두구단보드와유효되돌리기를각각복원한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3077 | 9 | [검수 #1033 AI대조] 사용자보드의자동추천순서는AI실제지명과난수순서를바꾸지않는다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3078 | 31 | [검수 #1033 수동3일] 수동보드순서는필터·관찰변경·실제3일진행·저장복원뒤에도유지한다 [드래프트보드후속검수] | `드래프트보드후속검수` | [7a6870eea](https://github.com/kkhkkh20-bit/front-office/commit/7a6870eea1141dfe528730aadb1ced256e0a0fa7) |
| 3149 | 20 | [멘토위임 UI #1052] 완료 소식은 실제 은퇴 행사 비용을 표시한다 | `멘토위임 UI #1052` | [209bd6a0f](https://github.com/kkhkkh20-bit/front-office/commit/209bd6a0f8a53c788e88c20e6e74b11f2121198c) |

Completed Dec 15 at 04:24 UTC. The run checked all 32 official lists, using the ordered registry from this revision. The 22 replays preserve the original test titles. The following release `c2642affd` has its own 5,080-title registry and separate results.

## Rule audit at `c2642affd`

- Snapshot [c2642affd](https://github.com/kkhkkh20-bit/front-office/commit/c2642affdbdc15f3aac821133ba7dd3b976357ec). The ordered registry contains 5,080 unique titles. SHA-256 of the original newline-terminated list is `c9e48f370d475bd601f73693319c1d56a3305435f86b495c8cc30c9b1d6e82be`.
- Covered 5,080 unique titles. 5,067 passed on the snapshot and 13 failed. Each row below identifies a passing replay of the same title on a later revision. The original result remains recorded even if the setup or the underlying game changed.
- Row numbers start at 1 in the output of `RULE_SHARD=1/1 RULE_SHARD_LIST=1 node tools/check-logic.js`. Shard numbers refer to that snapshot’s 32-way partition. Focused filters can overlap. Each title counts once.
- To repeat one case, build the linked revision in a separate worktree, then run `RULE_CACHE=0 JOBS=1 ONLY="<filter>" node tools/check-logic.js`. Some filters select several tests. Match the original title. A replay identifies a tested revision, which may include multiple earlier fixes.

| Row | Shard | Check | Filter | Passed at |
|---:|---:|---|---|---|
| 751 | 19 | [검수 11-18 자책 난수 호환] 실책 없는 정상 경기의 기존 결과·박스·로그와 주 난수 흐름을 유지한다 | `검수 11-18 자책` | [7c0fc41d3](https://github.com/kkhkkh20-bit/front-office/commit/7c0fc41d354b5ba3e787c802bc36568f4096a37b) |
| 752 | 20 | [검수 11-18 자책 오류 난수] 자책 재판정만 달라지는 실책 경기에서도 실제 경기 진행과 주 난수 소비는 같다 | `검수 11-18 자책` | [7c0fc41d3](https://github.com/kkhkkh20-bit/front-office/commit/7c0fc41d354b5ba3e787c802bc36568f4096a37b) |
| 941 | 24 | [검수 11-18 #864 정상RNG] 정상 임시 등록·원 선수 복귀·정식 전환의 기존 주난수 흐름을 지킨다 [임시복귀검수] | `임시복귀검수` | [04483336a](https://github.com/kkhkkh20-bit/front-office/commit/04483336afda1a14c35f956efe9a7aa10a168c00) |
| 1200 | 32 | [검수 #980 정상경기RNG] 공통편성추출뒤 건강한정상덱 실제경기의전체박스와주난수는기준그대로다 [래더덱검수] | `#980 정상경기RNG` | [bfcf5b509](https://github.com/kkhkkh20-bit/front-office/commit/bfcf5b5094deac4497c368985126e2180e21fa3f) |
| 2323 | 9 | [검수 11-09zi] 2군 리포트 콜업 후보는 실제 콜업 조건(재등록 대기·선발 수업)을 지킨다 | `2군 리포트 콜업 후보` | [0de6be590](https://github.com/kkhkkh20-bit/front-office/commit/0de6be5906594dd0adcedcf411b30d6fcdd947b3) |
| 2327 | 21 | [검수 11-09zi] 유망주 기회 월간 보고: 성적이 좋으면 부진이라 하지 않고, 거절한 합의는 약속대로라 하지 않는다 | `유망주 기회 월간 보고` | [0de6be590](https://github.com/kkhkkh20-bit/front-office/commit/0de6be5906594dd0adcedcf411b30d6fcdd947b3) |
| 3152 | 16 | [멘토위임 UI #1052] 완료 소식은 실제 은퇴 행사 비용을 표시한다 | `멘토위임 UI` | [9df21b7e9](https://github.com/kkhkkh20-bit/front-office/commit/9df21b7e9ef9b2ac1a096f11d367796d82963e61) |
| 3766 | 26 | [겨울 리뷰 12-02 FA 결정 기한] 에이전트 결정 기한이 다음 시장 보고보다 먼저면 보고·FA 방·달력이 다음 보고 대신 결정 기한을 알린다(보고 일정은 그대로) | `겨울 리뷰 12-02 FA 결정 기한` | [57b8cb03e](https://github.com/kkhkkh20-bit/front-office/commit/57b8cb03e0a1e7fd794926b08e0f4de56fd046b4) |
| 4109 | 17 | [12-06s 저장] r68 이전 로스터 보충은 주 난수와 무관하고 한 번에 끝난다 | `r68 이전 로스터 보충은 주 난수` | [7cce94a0d](https://github.com/kkhkkh20-bit/front-office/commit/7cce94a0da8d5e4796a64d9187f9dbe660ba72ba) |
| 4171 | 15 | [12-07 패전조·롱릴리프] (cafe 12-07) 선발이 5회 안에 내려가도 3점 차 이상 지거나 6점 차 이상 이길 때만 패전조가 먼저 나오고, 접전·리드에서는 패전조가 아닌 투수가 나온다. AI는 감독이 고른 패전조(같은 규칙), 사용자는 계획의 패전조. 기본 불펜 역할에 패전조가 있다 | `선발이 5회 안에 내려가도` | [2406f187f](https://github.com/kkhkkh20-bit/front-office/commit/2406f187f09cc6143530c694fa98380d3b133555) |
| 4213 | 25 | [12-08 구단 비교] (owner 12-08) 구단 고르기 비교값은 엔진 값(관중 예상·좌석·인기·채널 구독자·운영비)이고 주 난수를 쓰지 않는다. 모든 구단이 같은 항목은 표에서 빠지고 1위 칸이 표시된다 | `12-08 구단 비교` | [ec825b454](https://github.com/kkhkkh20-bit/front-office/commit/ec825b45421cd9cd31706a5eff03eaf6e76f9b5e) |
| 4477 | 1 | [12-12p 잠재력 추정] 빈 잠재력은 나이·능력치·최근 성적으로 추정(선수마다 다름), 넣은 값은 그대로, 같은 파일은 같은 값, 주 난수 그대로(구단주 12-12) | `빈 잠재력은 나이` | [b9741785a](https://github.com/kkhkkh20-bit/front-office/commit/b9741785a86e9dd27c6bcfda28d4abcfa33153e4) |
| 4924 | 32 | [빠른 진행 12-14] Slices preserve scores, stops, full state, weekly market and the next draw | `Slices preserve scores` | [bfcf5b509](https://github.com/kkhkkh20-bit/front-office/commit/bfcf5b5094deac4497c368985126e2180e21fa3f) |

Completed Dec 15 at 13:01 UTC. The registry, 32 lists and title order were checked against the snapshot. All 13 failed titles have a verified passing replay on a descendant. The 144-title follow-up at `be92dd57a` used the additions, changed bodies, dynamic cases and prior failures known when that list was created. The two later failures in groups 25 and 16 are accounted for by their own replays above.
