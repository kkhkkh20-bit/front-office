# 양대 리그 일관화 구현 계획 (기준 f3d9610da, 코드 읽기만 함)

## 1. 진단

- 일정·결정전·시드·클라이맥스·지구제 엔진은 리그별로 맞게 돈다. 문제는 그 결과를 읽는 쪽이다. `standingsNow()`와 `rankOf()`는 전 구단 합산 순위이고, 호출부마다 `st[4]`, `rk<=5`, `slice(0,5)`를 따로 쓴다.
- 그래서 세 가지가 함께 틀린다.
  - **화면**: 합친 표, 없는 5위 선
  - **판단**: 구단주 목표, 단장 상여, AI 구단의 마감일 판매
  - **기록**: 가을야구 횟수, 정규시즌 1위
- 합산이 맞는 것은 그대로 둔다: 드래프트 역순, `kboFinalOrder`, 2차 드래프트, 웨이버, FA 등급, 연봉 상한, 시장 규모, 리그 전체 기록.

**고치지 않는 것(검증에서 기각)**
- `mgrMidSeason`, `titleBoard`·`seasonTitles`: 현재 규칙이 의도대로다.
- `raceCard`·`standingsTable`: 도달할 수 없는 코드다(순위 탭 목록에 `race`가 없다). 나중에 삭제만 한다.
- 정정(1단계 구현 중 확인): `dashTiles`·`stBand`·`nextCard`·`miniStand`는 `homeView`가 `G.live`(중계 중인 경기)일 때 옛 홈 배치로 그리므로 도달한다. 1단계에서 리그 기준으로 고쳤다.

**검증 상태**: 감사 지적에는 모두 판정이 있다. 감사가 "확인 못 함"으로 남긴 항목은 **미검증**이며 8단계에 모았다.

## 2. 0단계: 공용 도우미

새 파일 `src/engine/league/89c_league_race.js`를 만들고 `src/modules.json`에서 `89b_two_leagues.js` 바로 뒤에 넣는다. 모두 순수 읽기이며 난수와 저장이 없다. 아래 이름은 현재 `src`에 없다.

기존 `lg2Split`, `lg2Of`, `lg2DivOn`, `lg2Div`, `psDvSeeds`, `tieRank`를 그대로 쓴다.

**`raceInfo(tid, order?)`**
- `order`를 생략하면 정규시즌 뒤에는 `G.ps.order`(결정전 반영), 시즌 중에는 `standingsNow()`를 쓴다.
- `G.proj` 같은 구단 번호 배열도 받는다. 이때 경기 차는 `null`이다.

| 필드 | 뜻 |
|---|---|
| `split, dv` | 양대 리그 / 지구제 여부 |
| `lg, lgN, div, divN` | 리그·지구 번호와 이름(단일이면 null, '') |
| `rank, idx, n` | 리그 안 공동 순위, 엄격 순위, 리그 구단 수 |
| `divRank` | 지구 순위(없으면 null) |
| `ovr, ovrN` | 합산 순위, 전체 구단 수 |
| `cut, in, seed` | 진출 자리 수(5·3·4), 현재 진출권 여부, 시드 |
| `gbTop, gbDiv` | 리그·지구 선두와의 경기 차 |
| `gbCut` | 밖이면 마지막 진출 자리까지의 차, 안이면 첫 탈락 구단에 앞선 차(항상 0 이상, 방향은 `in`) |
| `cutTid, above, below` | 경계 상대, 리그 안 바로 위·아래 구단 |
| `r10` | 10구단 기준 환산 순위 |
| `label` | `북부 리그 3위`, `북부 리그 동부 지구 2위` |

**나머지 함수**

- `raceEq(tid, old, order?)`
  - 단일 리그면 `old`를 그대로 돌려주고, 분리 뒤에만 `r10`을 준다.
  - `r10`은 진출권을 1~5, 탈락권을 6~10에 펼친다(8구단 리그: 1→1, 2→3, 3→5, 4→6, 6→8, 8→10). 지구제는 시드 4팀이 1~5다.
  - 기존 `rk<=5`, `rk>=8` 문턱을 그대로 쓸 수 있어 단일 리그 결과가 바뀌지 않는다.
- `raceGroups(order, y?)`: `[{lg, div, name, rows, cut, seeds}]`. 표를 그리는 화면용.
- `raceLock(tid)`: `'in'|'out'|null`. 수학적 확정·탈락.
- `psQualified(h, tid)`: `h.ps.seedsL`이 있으면 그것으로, 없으면 기존 5위 안.
- `seasonPlace(h, tid)`: `{split, dv, lg, lgN, rank, ovr, n, in, title}`.
- `pennantsOf(h)`: `[{tid, lg, lgN}]`. 단일 리그는 한 개.
- `psRoundKeys(P)`: 형식별 시리즈 순서(`wc,spo,po,ks` / `cs1,cs1b,cs2,cs2b,ks` / `dw1~4,lc0,lc1,ks`).

**지구제 확정 계산 주의**: 감사 제안인 "같은 리그 3구단 이하면 확정"은 틀릴 수 있다. 한 지구에 상위 4팀이 몰리면 4위는 탈락한다.
- **확정**: 같은 지구에서 추격 가능한 구단이 없거나, 리그 추격 구단이 2 이하이거나, 3이면서 다른 지구 구단이 섞인 경우.
- **탈락**: 지구 1위가 불가능하고, 확실히 앞선 비(非)지구 1위 구단이 2 이상인 경우.

**`rankOf` 버그 수정**(`07_daily.js:104`)
- `P.regularTieOrder||P.lg2`면 `i+1`을 돌려준다. 결정전 두 구단만 리그 순위로 바뀌는 문제가 없어지고, 진행 중인 옛 저장도 변환 없이 맞는다.
- `rankOf`는 계속 **합산 순위**로 두고 필요한 호출부만 옮긴다.

**캐시**: 선수마다 부르는 곳이 있으므로 날짜와 누적 경기 수를 키로 잡는다. `G.ps.order`일 때는 캐시하지 않는다.

**테스트(`[양대리그]` 묶음)**
- 8+8, 9+9, 10+10 지구제에서 필드 값과 합산 1위가 아닌 리그 1위
- 단일 10·11·14·15구단에서 `raceEq`가 원래 값 그대로
- 결정전 뒤 `rankOf` 척도 통일
- `raceLock`을 남은 경기 전수 계산과 대조

**위험**: 낮음. `check-same-output`이 `PASS same output`이어야 한다.

## 3. 배포 단계

0단계는 1단계와 함께 나간다. 각 단계는 따로 배포할 수 있다. 화면 단계는 1366x768과 390px 캡처를 확인한다.

### 1단계: 매일 보는 순위와 진출 확률 (완료 12-15, `two-league-s1-1215-ready`)
홈 순위표(`homeStandingPanel`)와 포스트시즌 대진표 화면은 다른 작업자 몫이므로 건드리지 않는다.

- `23_notes_odds.js` `playoffOdds`
  - 모의 순위를 리그별로 나눠 상위 3팀(지구제는 `psDvSeeds`)을 센다.
  - 결정전은 리그별 1·3위에 적용하고 지구제는 생략한다. `first`는 리그 1위다.
  - 난수는 자체 `mulberry`라 본 난수와 무관하다. 리그·지구 소속을 캐시 키에 넣는다.
  - 분석팀 보고, `powerMap`, `dataFM`, 구단주 동반 관전의 확률이 함께 맞아진다.
- 상대·우리 순위를 `raceInfo().label`로: `sumStrip`, `ibdRank`, `meBrief`, `homeSchedPanel`, `wkResSheet`, `digestMail`, `calFM`, `teamCard`, `tradeView`, `broadcastTeamFacts`(리그 정보 함께 저장).
- 표와 선을 `raceGroups`로: `standFull`, `scoreFm`, `apStandHtml`, `ibdStand`, `miniStand`, `lrView`, `rankChart`, `teamStatusBox`, `dataFM` 추이.
- `rk0`을 저장하는 곳(`UI.wkres`, `G.dig.rk`)도 같은 척도로 바꾼다.

**테스트**: 약한 리그 3위의 확률이 강한 리그 4위보다 높게 나오는 배치, 리그별 진출 확률 합계 3(지구제 4), 주요 화면에 "5위" 문구 없음.
**위험**: 중간. 화면이 많아 두 작업자 브랜치를 먼저 합친 뒤 시작한다.

### 2단계: 구단주 평가와 돈 (완료 12-16, `two-league-s2-1216-ready`)
사용자와 AI 구단에 같은 함수를 쓴다.

- `goalRankOf`, `setGoals`, `goalTalk`, `goalStatus`, `ownerPlanFor`, `ownerSeasonStatus`, `ownerSeasonSettle`
  - 분리 뒤 새 목표는 리그 순위로 세우고 `G.goals`와 `ownerPlan`에 `lg:1`을 남긴다.
  - **`lg`가 없는 기존 목표는 그 시즌 끝까지 합산 순위로 채점한다.** 진행 중인 저장의 약속이 바뀌지 않는다.
  - `projected`, `previous`, `n`, 창단 유예 순위(`expGraceRank`)도 같은 척도로 바꾼다.
- `ownerDash`의 "8위" 고정값을 엔진 한도로 바꾼다.
- `ownerTitleSeason`: 리그 1위도 인정한다.
- 실제 진출 여부로 판정: `myCBonus`, `gmPersonalBonus`, `repSeason`, `opPromSettle`의 가을야구 약속. 옛 약속은 저장된 `tgt`가 5면 가을야구 약속으로 읽는다.
- `psClinched`는 `raceLock`을 쓴다. `sponTerms`는 문구만 고친다.
- `raceEq`로 환산: `aiOwnerYear`, `gmExpRank` 사용처, `gmFireCheck`, `despOf`, `mgrFireWant`, `ownOddsT`, `ownWhy`, `cwRaceOn`, `cwFireOdds`, `facLastRank`, `sponVal`, `sponPrefFit`, `clubPrestigeParts`, `gmConRenew`, `mgrExtTerms`, `ownerTrustOutlook`. 지난 시즌 순위는 `seasonPlace`로 읽는다.

**테스트**: 합산 8위·리그 3위 구단의 상여, 평판 +3, 약속 이행. 합산 5위·리그 4위는 반대. 사용자와 AI 결과 동일. `lg` 없는 저장의 채점 유지. `11-09b` 통과.
**위험**: 높음. 신뢰와 해고로 이어진다. 16·20구단 여러 시즌에서 해고 빈도를 단일 리그와 비교한다.

**구현 메모(12-16)**
- 도우미는 `89c_league_race.js` 끝에 있다: `raceTxt`, `seasonEq`, `seasonTxt`, `lastEq`, `goalLg`, `goalN`, `goalList`, `goalPlace`, `goalPre`, `goalTxt`, `psMade`. `seasonPlace`는 `r10`도 돌려준다.
- 순위 목표는 호출부가 지금처럼 합산 순위를 넘기고, `ownerSeasonStatus`·`goalStatus`·`goalYearEnd`·`ownerMonth`가 목표의 `lg`를 보고 `goalPlace`로 바꾼다. 지구제도 목표는 리그 순위(지구 순위 아님)다.
- `ownerTitleSeason`은 `goals.rank.lgTop`(리그 1위)을 본다. 합산 순위로 채점 중인 옛 목표도 리그 1위면 인정한다.
- 구단주 약속(`opPromiseOf`): 분리 뒤에는 리그 1위 구단이 "리그 1위"(`tgt:1,lg:1`), 그 밖은 "가을야구 진출"(`tgt:5,lg:1`)을 약속한다. `opPromSettle(tid,y,rk,h)`는 분리 시즌의 `tgt 5`를 실제 진출로, `lg` 없는 `tgt 3`은 합산 순위로 읽는다.
- 배당: 결산 `ps.firsts`(리그 1위 둘)가 있으면 `finPsPayment`가 20%를 똑같이 나눈다. `G.last.ps`에만 남고 `G.history`에는 넣지 않는다(`pennantsOf`로 다시 구할 수 있다).
- 낮춰 요청 한도는 `goalDownMax(g)`(목표 척도의 구단 수 - 1) 하나로 통일했다. 단일 10구단에서는 구단주 화면 단추가 8위에서 9위로 넓어져 엔진·메일과 같아졌다.
- `lg` 없는 옛 목표는 분리 중에 "통합 N위"로 적는다.

**정정**
- 작업 지시에 적힌 "0+1단계는 main에 배포됐다"는 틀렸다. 12-16 작업 시작 때 `origin/main`에 `89c_league_race.js`가 없어 `two-league-s1-1215-ready`를 이 브랜치에 병합했다. 이 브랜치를 배포하면 0+1단계도 함께 나간다.
- `psClinched`: 단일 리그는 기존 계산을 그대로 두고 분리 때만 `raceLock`을 쓴다(단일 리그 결과 불변). `sponPSIn`도 양대 리그 포스트시즌에서는 `raceLock`으로 읽는다(결과는 예전 `P.seeds` 판정과 같고, 리그 결정전이 남은 동안만 `raceLock` 계산을 쓴다).
- `gmExpRank` 사용처는 `gmBadRun`, `mgrFireOff`(→`mgrFireWant`)였다. `gmExpRank` 자체는 10구단 척도 그대로다.
- `sponVal`은 `sponRankValue`, `ownerDash`의 "8위"는 목표 상의 단추였다.
- 연봉 상한 우대(6절, `capRaceRank`)는 4단계 목록에 있어 이번에 손대지 않았다. 4단계에서 한다.
- 남긴 것: `scnSettle`(시나리오)와 편집기 목표 순위는 8단계 미검증 항목이라 그대로다. `myCRecord`의 순위·진출 기록은 6단계.
- 미실시: "16·20구단 여러 시즌 해고 빈도 비교"는 돌리지 않았다. 규칙 시험(합산 8위·리그 3위, 합산 5위·리그 4위)과 분리 시즌 결산 한 번으로만 확인했다.


### 3단계: 홀수 창단으로 양대 리그가 풀리는 문제 (완료 12-16, `two-league-s3-1216-ready`)
단일 구단 창단이 진행 중일 때 분리가 가결되면 15구단이 되어 `lg2Split()`이 거짓이 되고, 한 표로 돌아간다.

- `89_league_expansion.js` `expVote`, `expManGo`, `expDirGo`, `expFound`, `expDraft` 직전과 `lg2Council` 가결 직후에 공용 검사 `expPairFix()`를 둔다.
- 짝 도시가 있으면 `E.pair`를 붙이고, 없으면 창단을 미루고 이유를 소식과 `expStatus`에 적는다. 이미 부임한 창단 단장이나 들어온 구단이 있으면 되돌리지 않는다.
- 이미 15구단인 옛 저장은 그대로 둔다. 다음 한 구단이 작은 리그로 들어오면 복구된다.

**테스트**: 수동, 직접 제안, 한 표 차 재표결, 짝 없음, 취임일 전후.
**위험**: 중간. `expand-region-1215`가 같은 파일을 수정 중이라 그 배포 뒤에 시작한다. `expVote`의 구단별 `R()`은 그대로 둔다.

**구현 메모(12-16)**
- `expPairFix(at)`(`89_league_expansion.js`, 반환 `''|'pair'|'hold'`)는 `lg2Council` 가결 직후, `expDaily`의 표결 직전, `expFound`(취임일 날짜 검사 뒤), `expDraft` 시작, `expManGo`·`expDirGo` 끝에서 부른다. 뒤의 둘은 이미 짝을 고르므로 항상 아무 일도 하지 않는 안전 호출이다.
- 대상(`expPairNeed`): 창단이 `talk`/`approved`이고 짝이 없고 아직 들어오지 않았으며(`E.pre==null`) `lg2PairExp()`(분리 가결 + 짝수 구단). 홀수 구단(옛 15구단 저장)은 한 구단이 들어와야 맞으므로 대상이 아니다. `WORLD_BUILD` 중에는 작동하지 않는다.
- 짝 선정(`expPairCand`): 수동 창단은 `expManGo` 규칙(후보 점수 `EXP_MIN` 이상) 먼저, 그다음은 모두 `expDirPair` 규칙(협회 기준 이상 1위, 없으면 직접 제안 점수 `EXP_DIR_MIN` 이상 1위, 광역 후보와 같은 권역 제외). 이미 정해진 창단을 살리는 쪽이라 자동 창단도 직접 제안 하한까지 내려간다.
- 짝 기록은 `expPropose`에서 떼어 낸 `expPairMk`(같은 `rngHash('expPairProp',...)` 흐름)로 만든다. 직접 제안 표결 전이면 `E.score`를 두 도시 중 낮은 점수로 낮춘다(`expDirGo`와 같음).
- 짝이 없으면 `E.hold={y,why}`를 남기고 해마다 한 번 소식을 낸다. 표결은 그대로 열린다(구단별 본 `R()` 유지, 승인 소식에 조건 한 줄). 취임일이나 특별지명일에 아직 짝이 없으면 `E.ay`를 1년 미루고 올해 보호 명단 요청을 닫는다. 사용자가 창단 단장을 수락했다면 부임도 미뤄지고(메일), 부임 전이라 수락 취소가 된다. `expStatus().hold`와 협회 화면 창단 줄(짝 도시 대기 + ? 설명)에 이유가 나온다.
- 무기한 대기는 짝 도시 후보(직접 제안 2점 이상)가 하나도 없을 때만 생긴다. 이때 창단 검토도 멈추지만, 짝 없이 들어와 리그가 풀리는 것보다 낫다고 보고 취소 규칙은 넣지 않았다.
- 기존 시험 두 개(`[12-10 확장] 상한 20`, `[12-10 확장 12-12 취임일]`)는 분리된 16구단 세계에 한 구단을 넣어 본 난수를 비교하는데, 이제 그 배치에서는 짝이 자동으로 붙는다. 한 구단 쪽 실행에서만 `expPairFix`를 비워 예전 비교를 그대로 유지했다.
- 테스트: `[12-16 양대리그 3단계]` 다섯(수동, 직접 제안, 한 표 차 재표결, 짝 없음(취임일 전 1년 연기·사용자 단장), 취임일 뒤·옛 15구단 복구). 수동 시험은 변경 전 엔진에서 "가결 직후 짝 도시"로 실패한다.

### 4단계: AI 구단의 시즌 운영 (완료 12-16, `two-league-s4-1216-ready`)
- `teamCtx`를 먼저 고친다. `contend`만 환산하고 `rk` 사용처를 확인한다. 영입·판매 기준이 함께 바로잡힌다.
- `aiDeadlinePush`: 리그별로 구매·판매 구단을 뽑는다. `deadlineRumors`, `deadlineDecision`도 같은 기준.
- `raceOut`은 `raceLock`과 `gbCut`을 쓴다. `mgrPush`, `aiVal`, `gmHeat`, `aiFoSwap`, `injTreatAi`, `allInPick`, `capRaceRank`, `aiTitleShot`, `rankNowT`·`uRank` 사용처, `aiPlanCtx`, `aiDevPolicy`, 선수 이적 요청을 옮긴다.
- 리그 안 경쟁으로: `domScores`, `rivSeason`, `specialKind`.

**테스트**: 리그 2·3위가 판매 구단에 없음, 9월에 리그 3위 경쟁 구단이 유망주 운영으로 바뀌지 않음, 사용자 구단도 같은 판정. 기존 트레이드 테스트 통과.
**위험**: 높음. 새 `R()` 호출은 넣지 않는다. 다만 이미 분리된 저장은 판단이 달라지므로 이후 전개가 달라진다. 이적 건수와 상한 초과 구단 수를 전후로 비교한다.

**구현 메모(12-16)**
- 도우미(`89c_league_race.js` 끝): `raceOn`, `raceLgRows(tid,order)`(분리 때 같은 리그 행만), `raceCutRow(tid,order)`(리그 마지막 시드 행, 단일은 `order[4]`), `raceIdx(tid,order)`(리그 안 엄격 순위), `raceEqT`(예외 없는 `raceEq`). 단일 리그에서는 모두 예전 값이다.
- `teamCtx`: `contend`만 `raceEq`로 환산. `v.rk`는 합산 순위로 남겼다(밖에서 읽는 곳 없음).
- 마감 매매는 `dlSide(row,i,S)` 하나로 판정한다(`buy`/`sell`/`in`/`out`, 사용자·AI 같은 판정, `aiDeadlinePush`만 우리 구단을 건너뜀).
  - 분리: 진출권(시드) 구단은 팔지 않는다. 구매 = 시드 안, 리그 최고 승률이 아니고 r10 1~4, 리그 1위와 8경기 안. 판매 = 시드 밖이면서 r10 8 이상이거나 리그 마지막 시드와 8경기 이상.
  - 8구단 리그에서는 리그 2위만 구매(r10 3), 리그 3위는 r10 5라 예전 5위처럼 구매하지 않는다. 구매 구단 수는 10구단 3팀 → 16구단 2팀.
  - `deadlineRumors`: 분리 때 구매 = 시드 안, 판매 = 시드 밖 r10 7 이상. 문구는 `raceTxt`. `deadlineDecision`(사용자 이벤트): 분리 때 리그 순위와 진출선 경기 차 문구.
- `raceOut`: 분리 때 `raceLock`이 있으면 그것, 없으면 후반(남은 경기 20% 미만)이고 시드 밖이며 `gbCut` 8 이상. `youthOn`이 이것을 써서 9월 리그 3위 구단은 유망주 기용으로 바뀌지 않는다.
- `mgrPush`, `woWeek`(선수 이적 요청), `fOutOfRace`: `S[4]` 대신 `raceCutRow`, 순위는 `raceIdx`/`raceEqT`.
- `raceEq` 환산: `aiVal`, `gmHeat`(지금과 `G.proj` 예상 둘 다), `aiFoSwap`, `aiImportRunIn`, `injTreatAi`, `allInPick`(`lastEq`), `aiDevPolicy`, `99_ai_parity` 자금 요청, `uRank` 사용처(`93_mgr_conflict` 셋, `36_relations` 둘, `38_poach_fagrade`, `67_cowatch` 건의 조건). 인터뷰 순위(`52_interviews`, `52b_iv_variety`)는 리그 순위.
- `capRaceRank`: 분리 때 리그 안 엄격 순위. `capRaceTop()`이 1이라 상한 +20%p는 리그 1위 둘, +10%p(2위)는 없다(6절 결정). `aiTitleShot`도 리그 1위만.
- `aiPlanCtx`: 분리 때 전력 순위는 리그 안 순위를 `raceR10`으로, 성적 순위는 `raceInfo().r10`(시즌 중) 또는 `seasonEq(G.last)`(시즌 뒤)로 바로 10구단 척도. 단일 리그는 예전 식 그대로(부동소수 계산 순서도 같음). 7월 계획 변경 기사 문구는 `r.short`.
- 리그 안 경쟁: `domScores`(지난 시즌 정규 1위는 `pennantsOf`, 시즌 중 선두 차·시즌 밖 전력 차는 리그별), `rivSeason`(리그별 1·2위와 진출선 경계), `specialKind`(같은 리그끼리, r10 7 안·한쪽 5 안). `leaderGap`도 리그 선두.
- 손대지 않음: `domLead`는 여전히 한 구단(리그별 독주 구단 둘은 아님). `aiRift`(87_ai_events, 예상 대비 부진)는 목록 밖이라 그대로. `08_switch_team` 일자리 순위, `90_mgr_scenes` 상대 문구는 다른 단계.
- 테스트: `[12-16 양대리그 4단계]` 둘(마감 매매 판정·단일 리그 그대로, 9월 리그 3위의 raceOut·aiDevPolicy·상한 우대·독주).
- 전후 비교(8+8 관전 세계, 시드 1, 분리 3시즌 2026~28, 결산 직후 측정): 리그 내 이적 건수 18/13/18(합 49) → 16/14/16(합 46), 마감 보강 시도 2/1/4 → 2/2/2, 연봉 상한 초과 구단 1/1/2(합 4) → 1/3/3(합 7), 상한 110% 초과 0 → 0. 두 세계는 첫 분리 시즌부터 갈라져 차이에 우연이 섞인다. 시드 2는 시간 관계로 못 돌렸다. 상한 초과 증가는 리그 1위 두 구단의 +20%p 우대(6절 결정) 영향으로 보이며 다음 배포 뒤 장기 관찰 대상이다.
- `check-same-output`: origin/main 엔진과 직접 비교 PASS. 저장된 기준 파일은 origin/main 자체도 newGame 단계부터 FAIL이라 낡았다(이 브랜치는 기준 파일을 다시 쓰지 않았다).
- `ONLY="트레이드"`의 실패 4건(11-08b 둘, 11-19 B2, 12-02 사인 앤 트레이드)은 이 변경 전 기준(08257226d)에서도 같은 실패다.

**4단계 후속 검수(12-16)**

- 20구단에서 진출권 밖의 팀은 자기 지구 1위와 마지막 와일드카드 중 가까운 쪽을 따라간다. 다른 지구에서 우승한 팀은 추격 대상에서 빠진다. 경기차가 없고 예상 순위만 있을 때도 같은 기준을 쓴다. 실제 순위·기록은 유지되며 이후 AI 판단은 달라질 수 있다. `1702cdd34` · `a067a8e21` · [검증 기록](qc-1213.md#division-races-and-the-last-wild-card--dec-15-utc)
- 위에서 실패했던 트레이드 검사 4건은 `b9706132b`에서 영입 예산과 현행 이적자금, 연봉 한도, 구단주 승인 조건을 분리해 재현했다. 실제 자금과 거절 후 선수 소속까지 확인했다. [검증 기록](qc-1213.md#transfer-balances-and-salary-approval--dec-15-utc)

### 5단계: 포스트시즌 주변 화면 (완료 12-16, two-league-s5-1216-ready)
대진표 작업자의 결과(`psLg2Data`, `psLg2Pair`)를 재사용한다.

- `homePsPanel`, `psMainData`, `ibPsLadder`, `psBody`, `resultBody0`, `scoreFm`의 사다리를 `psRoundKeys`로 돌린다.
- 보류 중계 가림(`awardPsPublic`, `psLg2Pair`)과 결정전 기간(`lg2Pend`) 표시. 대진표 브랜치에 들어 있으면 뺀다.
- `regularTieFinish`: `lg2Pend` 동안 `P.seeds`를 비운다.
- `psFinishSeries`, `psOutNews`: 3승 3패로 끝난 이유(1위의 1승 안고 시작, 상위 시드)를 적는다.
- `mdPsRun`과 리그 일정 소식에 새 시리즈를 추가한다.

**테스트**: 전 라운드에서 대진·승수 일치, 보류 경기 결과 미노출, 라운드 이름 빈칸 없음.
**위험**: 중간.

**구현 메모(12-16)**
- `psLg2Pair`는 main에 없었다. 대진표의 `psl2S`(가림 규칙 포함)를 그대로 쓰는 공용 목록 `psLg2Pub(y)`를 `16_league.js`에 두었다: 행 `{k,name,short,a,b,wa,wb(실제 승수),adv,win,lose,live,games(bkGames 모양)}`. 이름은 `psl2Name(D,k,lg,short)`(보관 시즌은 그 시즌 `lgN`), 시드 표시는 `psl2Seed`.
- 화면: `homePsPanel`(결정전 기간 포함, 이름 `psl2Name`), `psMainData`→`psMainDataLg2`(리그 1위 축하 문구 `titleT`, 1위 어드밴티지 `advT`), `ibPsLadder`→`ibPsLadderLg2`(+1 표시), `psBody`→`psBodyLg2`(리그별 시드·결과·규칙), `resultBody0`(분리 시즌은 `psRoundKeys` 행, 순위 `seasonTxt`, 진출 `psQualified`), `psLadder`→`psLadderLg2`(경기 일정 PC 사다리; 진행·종료 시리즈를 최근 것부터 위에, 남은 시리즈는 그 아래 치르는 순서). 단일 리그는 모두 예전 코드 경로 그대로.
- 결정전 기간: `psLg2Data`가 `P.lg2Pend`면 `psLg2PendData`(결정전에 걸린 구단·중계로 보는 결정전 구단 자리는 null, `pend:1`). `psLg2TieRows`가 결정전 줄(승자 / 중계 후 공개 / 진행 / 예정)을 대진표 머리와 구단 화면에 적는다. `regularTieFinish`는 `lg2Pend` 동안 `P.seeds=[]`(예전에는 첫 결정전 뒤 통합 상위 5팀이 들어갔다).
- 가림: `awardPsPublic`은 숨길 라운드 순서를 `psRoundKeys`로. `psRoundOf`가 지구제 경기 종류("… 와일드카드 1 2차전")를 `wc`로 읽던 것을 차전 꼬리를 떼고 읽게 고쳤다(`psRecordMigrate`의 자체 판정은 6단계 몫이라 그대로).
- 종료 이유: `psEndWhy(round,res,ties,hi)`(08_season_events). 클라이맥스 최종에서 1위가 이기면 늘 "1승을 안고 시작한 1위 … (안고 시작한 1승 포함 N승)", 상대가 4승을 못 채운 무승부 종료도 적는다. 3전 2선승(cs1·dw)이 2승 없이 끝나면 "상위 시드". `psFinishSeries` 결과 소식과 `psOutNews`(우리 승수가 상대 이상일 때 "… 어드밴티지에 밀려") 둘 다. 단일 리그 문구는 그대로.
- 미디어데이: `PS_MD_R`(spo·po·ks + cs2·cs2b·lc0·lc1). `mdPsRun`의 "N차전에서 끝내겠다"는 우리 필요 승수(`need[hi?0:1]`)로 센다(단일 리그는 같은 값). 리그 일정 소식(95c)도 같은 목록.
- 테스트 `[12-16 양대리그 5단계]` 넷: 8+8 클라이맥스와 20구단 지구제를 실제 경기로 끝까지 치르며 매일 화면 행과 엔진 기록 대조, 중계 중 경기 가림(사다리·소식함·구단·홈·시리즈 MVP), 결정전 기간·종료 이유·미디어데이. UI: `tools/check-two-league-ps-1216-ui.cjs`(단일·분리·결정전 기간 × 1366/390).
- 남긴 것: `awbPS`(45b)·올스타 역사(45c)의 시리즈 MVP 목록, `psRecView`는 6단계. 대진표 아래 빈 공간(PC)은 대진표 작업 그대로.

### 6단계: 기록과 경력 (완료 12-16, `two-league-s6-1216-ready`)
- `psQualified`, `seasonPlace`, `pennantsOf`로: `clubSeasonResult`, `teamAllTime`, `histView`, `clubFm0`, `trophyOf`, `yearbookView`, `seasonSummary`, `gmRecord`, `titleYears`, `truckFire`, `finalStandRows` 표시, `achCheck`의 통합 우승·첫 선두.
- `myCRecord`에 리그, 리그 순위, 진출 여부를 저장한다. 옛 기록은 `G.history`에서 읽는다.
- `histSnapSeason`이 저장한 감독 가을야구 횟수는 분리 시즌만 다시 세는 변환을 한 번 한다(난수 없음, 두 번 돌려도 같음).
- `psRecView`, `awbPS`에 새 시리즈를 추가한다. `psRoundOf`는 현재 이름 대신 시즌별 `lgN`과 비교해 개명 뒤에도 맞게 한다.
- 옛 시즌 소속은 현재 `G.lg2.L`로 읽는다(분리 뒤 소속을 옮기는 코드는 없다). 앞으로를 위해 보관 기록에 소속을 함께 남긴다.

**테스트**: 단일·클라이맥스·지구제 시즌이 섞인 저장, 개명 뒤 기록, 변환 두 번 실행.
**위험**: 중간.

**구현 메모(12-16)**
- 도우미(`89c_league_race.js` 끝): `seasonOf(y)`, `seasonFirst(h,tid)`(분리 시즌은 리그 1위 둘), `seasonRankTxt(y,tid,ovr)`, `psLgNameSets(y)`·`psLgSide(k,y)`(그 시즌 리그 이름 → 오늘 이름 → 다른 시즌 이름 순), `psRoundName(k,y,short)`, `PS_RD_ALL`(모든 시리즈 키, 치르는 순서), `lgSnap()`.
- 보관 소속: `psArchiveSnapshot`이 분리 시즌에만 `L`(구단→리그), 지구제면 `D`도 남긴다. `seasonPlace`는 `h.ps.L`이 있으면 그것, 없으면 오늘 `G.lg2.L`. 단일 리그 시즌 보관 기록은 그대로.
- `psRoundOf(k,y)`·`psCsOf`·`psDvOf`: 현재 이름 대신 `psLgSide`로 읽어 개명 뒤 옛 경기 종류도 맞다. `psRecordMigrate`는 시즌을 먼저 구한 뒤 같은 `psRoundOf(k,y)`를 쓴다.
- 기록: `clubSeasonResult`(분리 시즌은 `psRoundKeys` 역순, 이름 `psRoundName`), `teamAllTime`·`histSnapSeason`·`histManagerFix`·`titleYears('ps')`·`truckFire`·`clubFm0` 명예의 전당·`finalStandRows`(`regT`,`ps` 추가)는 `psQualified`. 정규 1위는 `seasonFirst`(`trophyOf`, `titleYears('first')`, `clubFm0`, `22e` 감독·코치 연혁의 `pn`). `yearbookView`·`seasonSummary`는 리그 1위 둘을 적는다.
- 순위 문구: 역사 탭 연혁 표(정규 열), 지난 시즌 최종 순위 표, 구단 역대 최고 시즌, 우승팀 정규시즌 순위, 역대 감독 최고 순위는 분리 시즌이면 `seasonTxt`("북부 3위"). 연혁 차트는 합산 순위 그대로 두고 제목을 "정규시즌 통합 순위 추이"로 바꾼다(분리 시즌이 있을 때만).
- `gmRecord`: 분리 시즌 순위는 리그 순위(`goalPlace(tid,1,ovr,h)`), 가을야구는 `psQualified`.
- 단장 경력 `myCRecord`와 시즌 중 이직 기록: 분리 시즌이면 `lg`, `lr`(리그 순위), 결산 뒤에는 `ps`(진출 0/1)를 더한다(`myCLg`). 단일 리그는 아무것도 더하지 않는다. 옛 행은 `myCPs`(`ps` → 보관 시즌 `psQualified` → `rank<=5`)와 `myCLgTxt`로 읽는다. `myCStats().ps`가 이것을 쓴다.
- 감독 가을야구 횟수 변환 `histMgrPsFix()`: `awardHistoryMigrate`(불러오기 변환 묶음) 안에서 `histManagerFix` 뒤에 돈다. 분리 시즌이 하나라도 있고 재임 시즌이 모두 `G.history`에 있는 재임만 처음부터 다시 센다. 깃발 없이 같은 값을 다시 계산하므로 두 번 돌려도 같고 난수가 없다. 최고 순위(`best.rk`)는 저장값(합산) 그대로 두고 표시만 리그 순위로 바꾼다.
- `achCheck`: 통합 우승은 결산 `ps.firsts`(리그 1위 둘)가 있으면 그것, '부임 2년 안 반등'은 직전 시즌 `seasonEq>=8`, '첫 선두'는 분리 때 리그 공동 1위.
- 포스트시즌 기록·MVP: `psRecView`, `awbPS`, 올스타 역사(45c)의 시리즈 MVP 목록이 클라이맥스·지구제 시리즈를 보여 준다(이름은 그 시즌 리그 이름). 시리즈 MVP 소식의 `withRng` 씨앗이 분리 시리즈에서 `NaN`(=0)이던 것을 시리즈별 값으로 고쳤다(분리 시즌만 영향).
- 테스트 도우미 복원: 5단계 테스트가 쓰는 `__ps5Src`가 배포 병합(`6dabbb8f`)에서 빠져 5단계 테스트 4건이 `__ps5Src is not defined`로 실패하고 있었다. `62044331`의 정의를 그대로 되살렸다.
- 손대지 않은 것: 감독 재임 `best`의 비교 기준(합산 순위), 연혁 차트 척도, `kboFinalOrder`·최종 순위(합산 유지 항목), `scnSettle`·편집기 목표(8단계). 사용자 업적 `fLead`·`double`·`turn`은 규칙 시험 없이 코드 확인만 했다.
- 테스트 `[12-16 양대리그 6단계]` 넷: 섞인 저장(진출·1위·결과 문구·단장 기록·보관 소속), 개명 뒤 기록, 감독 횟수 변환 두 번·새 시즌 기록, 단장 경력 필드와 옛 행 읽기. UI: `tools/check-two-league-rec-1216-ui.cjs`(분리 시즌을 실제로 끝까지 치르고 결산한 저장으로 역사 탭·구단 화면 × 1366/390).
- 역사 > 지난 시즌(PC): 16구단 최종 순위 표가 같은 칸을 차지해 연도별 요약이 한 줄 높이(38px)로 눌려 있었다(main에도 있던 배치). 요약과 최종 순위를 한 스크롤 영역에 넣었다.
- 검증(origin/main `d2f5dc05` 병합 뒤): 빌드, `check-static` 문제 없음, `ONLY="양대리그"` 37개, `ONLY="12-11"` 135개, `ONLY="11-09b"` 43개 모두 통과, `check-same-output`(main 엔진 직접 비교) PASS, UI 점검 1366/390 모두 통과.

### 7단계: 문구와 지구제 시상 (완료 12-16, `two-league-s7-1216-ready`)
- 감독·구단주 대사: `mgrSit`, `mgrScnCtx`, `mcfPlan`, `mcfStake`, `own_top`.
- 기사·팬: `prAfterGame`, `prMonth`, `fanThreads`, `fanCtxState`, `newsBankFromText`, `galStandTbl`, `ivImportant`, `mdMgrGoal`, 95c 막판 순위 특집.
- `regularTitleDaily`를 리그별 1위에 적용하고 "한국시리즈 직행" 문구를 뺀다.
- 지구제 시상은 `awSets`로 통일한다: `cerStages`, `awardHistView`, `awPredict`, `awRaceNews`, `awbRace`, `awLabels`, `resultBody0`.
- 올스타 편 이름, 협회 화면의 "10개 구단", `standLg2` 도움말, `standDv` 와일드카드 경기 차.
- `allTeams`·`allMeta`는 조건을 유지하고 "서로 다른 10개 구단"으로 문구만 고친다.

**테스트**: 분리 저장에서 문구 검색("5위", "5강", "나눔"), 두 번째 리그 수상자 표시.
**위험**: 낮음. 새 소식은 `withRng`로 감싼다.

**구현 메모(12-16)**
- 도우미(`89c` 끝): `raceTextEq(r)`, `raceWords(s)`(분리 시즌에만 5강→가을야구, 5위 싸움→진출권 싸움, 5위권→진출권, 5위 안→진출권 안). `22_club_history`: `awLgSet(A,i)`(리그 i 시상을 한 시상 객체로, 2리그는 `A.L1`과 `A.L1.pred`), `awLgName(A,i)`(지구제면 "북부 리그 ", 아니면 빈 문자열). 기존 `awLgTag(A,S)`는 그대로.
- 감독·구단주 대사: `mgrSit`에 `inP`·`lp`·`cutT`·`outT`를 두고 분리 시즌은 리그 순위·리그 선두 차·진출권 차(`raceInfo`). `mvSummary`, `mgrScnCtx`(라이벌은 같은 리그, 'rank'·'next' 선택지 문구, 'seat'는 `raceEqT>=7`), `own_top`(`r10<=3`), `mcfPlan`(`raceEq`). `mcfStake`는 이미 `raceEq`.
- 기사·팬: `prAfterGame`(진출권), 미디어데이 순위(`raceEq`, `mdMgrGoal`에 10구단 척도 전달), `ivImportant`(`raceEq<=7`), `ps_prepare` 인터뷰 문구(분리 시즌은 리그 1위·가을야구), `fanCtxState`(리그 순위·척도), `newsBankFromText`(`raceTextEq`), `fFill` 출력에 `raceWords`, 팬 게시판 순위 글, `galStandTbl`(구단 갤러리는 자기 리그, 리그 갤러리는 두 리그와 리그 열), 95c 막판 순위 특집(리그별 1위 줄). `prMonth`는 2단계 `goalPlace`로 이미 리그 기준.
- `regularTitleDaily`: 분리 시즌은 리그 1위 둘(`seedsL[i][0]`)에 각각 축하(구단주 한마디·팬 반응·인터뷰), 기록은 `P.regularTitleL[tid]`. 문구는 "북부 리그 1위", "1번 시드로 가을야구를 시작합니다"(한국시리즈 직행 없음). 모두 `psPrepareRun`(withRng) 안. 단일 리그 경로는 그대로.
- 지구제 시상: `awLabels`(두 리그), `awPredict`(2리그 예상을 `A.L1.pred`에 저장, 예상 기사 한 건에 두 리그), `awPredLine`(골든글러브 적중은 두 리그 합산, 2리그 MVP 기사에도 적중 줄), `awRaceTop(y,kind,n,lg)`(리그별, 투타 겸업 `awTwLg`), `awRaceNews`(지구제는 리그마다 기사. 1리그는 옛 씨앗, 2리그는 `rngHash('awRace',...)`), `awbRace`(리그별 블록), 갤러리 MVP 레이스 글(우리 리그), `awBoard`(2리그도 예상 표시), `cerStages`(지구제는 두 리그 부문을 차례로, 이름 앞에 리그), `cerSheet` 결과 화면(두 리그 수상자, 골든글러브 둘), `cerStar` 트로피 그림은 이름 끝으로 판단, `awardHistView`, 시즌 결산 카드(`35_club` `resultBody0`). `awardsCompact`가 `A.L1` 후보도 같이 줄인다(전에는 2리그 후보가 그대로 남았다).
- 올스타 편 이름 `asgVs(L)`("북부·남부 리그 대항", 전에는 "북부 리그·남부 리그 리그 대항"), 올스타전 중계 팀 이름·약칭과 경기 전 해설도 리그 이름. 협회 화면 도움말 구단 수는 `G.teams.length`. `standLg2`·`standDv` 아래 설명 문단을 (i) 도움말로 옮기고, `standDv` 우리 구단 줄에 와일드카드 경기 차(안이면 다음 팀과, 밖이면 와일드카드까지). 부문별 순위 제목에 분리 시즌이면 "양 리그 통합"(5번 결정 3). `allMeta` 문구 "서로 다른 10개 구단"(조건 그대로). `allTeams`는 이미 원년 구단 기준이라 그대로.
- 손대지 않은 것: 창단 드래프트·대회처럼 늘 10구단인 화면의 "10개 구단" 문구, 기록 순위(통합 유지), 올스타 진영 키(`나눔`·`드림`, 저장 형식).
- 테스트 `[12-16 양대리그 7단계]` 둘: 분리 시즌 감독 상황·문구 치환·팬 문맥·갤러리 순위표·올스타 이름(단일 리그는 그대로), 지구제 시즌 리그별 레이스·레이스 기사·예상(메인 난수 불변)·수상 목록·오래된 시상 정리. UI: `tools/check-two-league-text-1216-ui.cjs`(20구단 지구제: 순위표, 시상 레이스, 시상식 MVP·골든글러브, 시상 판, 시상 역대 × 1366/390).
- 검증(origin/main `3867a5e9` 병합 뒤): 빌드, `check-static` 문제 없음, `ONLY="양대리그"` 39개, `ONLY="12-11"` 135개, `ONLY="11-09b"` 43개 모두 통과, `check-same-output`(main 엔진 직접 비교) PASS, UI 점검 1366/390 모두 통과.

### 8단계: 미검증 항목 확인과 정리 (완료 12-16, `two-league-s8-1216-ready`)
- **미검증**
  - 자리별 전력 순위 문턱(`slotRanks` 5·6·8)의 16~20구단 영향
  - 편집기의 목표 순위(`22f_editor.js:415`)
  - `28c_scenarios.js` 순위 조건이 분리 뒤에도 쓰이는지
  - `broadcastShare`, 중계 실시간 문구, `84_national`, `92_futures`, 협회 파일
  - 클라이맥스 시리즈 MVP 저장 경로
  - 퓨처스 "북부리그"와 이름 혼동
- 확인된 것만 고치고 도달 불가능한 홈 코드를 삭제한다.

**확인 결과와 구현 메모(12-16)**
- 자리별 순위 문턱: 고침. `slotRanks`의 순위는 전체 구단 중 순위라 20구단에서 `rank>=8`은 위에서 40% 자리도 약점으로 잡았다(AI 트레이드 필요 자리, 감독 보강 요청·외국인 희망·드래프트 방침, 위임 FA, 블록 매물, 트레이드 소문). `slotQ(r)`(분리 리그에서만 10구단 척도 `ceil(r*10/n)`, 아니면 그대로)로 판단 문턱만 비교한다. 화면·기사에 찍히는 "N개 구단 중 X위"와 정렬은 원래 순위 그대로. 이미 `n`으로 나누는 곳(`pkNeedFor`, `92c` 대화)은 그대로.
- 편집기 목표 순위: 고침. 리그 순위 목표(`goals.lg`)일 때 범위를 리그 팀 수까지로, 입력 칸 이름을 "올해 리그 순위 목표"로.
- `28c_scenarios` 순위 조건(재건 5위 안, 위기 7위 안): 시나리오는 10구단으로 시작하고 기한(1~3시즌) 안에 양대 리그 조건(16구단)에 닿지 않는다. 16구단 시나리오는 승률 목표라 순위를 쓰지 않는다. 고치지 않음.
- `broadcastShare`: 지난 시즌 합산 순서를 전체 구단 수로 나눈 가중치라 두 리그에 같은 규칙이다. 합산 유지. `84_national`·`92_futures`·`68_assoc`: 순위 문턱 없음.
- 클라이맥스 시리즈 MVP 저장: `ROUNDK` 게터로 `cs1`~`cs2b`가 저장된다(6단계 UI 점검에서 확인).
- 퓨처스 이름: 고침. 분리 시즌에는 퓨처스 표 이름을 "퓨처스 북부/남부"로(1군 "북부 리그·남부 리그"와 소속이 달라 헷갈렸다). 단일 리그는 "북부리그/남부리그" 그대로.
- 삭제: 순위 탭 목록에 없는 `race` 분기, `raceCard`(23), `standingsTable`(35). 이것을 읽던 옛 점검 `tools/check-expansion-standings-1215.cjs`의 `trade` 항목도 뺐다.
- 테스트 `[12-16 양대리그 8단계]`: 단일 리그 `slotQ` 불변, 16구단 척도, 표시 순위 그대로, `teamNeeds0` 약점 문턱, 편집기 리그 순위 목표 범위.
- 손대지 않은 것: 시나리오 순위 조건, `broadcastShare` 합산 가중치, 중계·대표팀·협회 문구(분리 영향 없음), 화면에 보이는 순위 숫자.
- main 병합 메모: main의 배포 병합에서 빠진 테스트 도우미 `S6HIST`·`__ps5Src`를 되살렸다(없으면 6단계 테스트가 실패).
- 검증(병합본, origin/main a2d2e5f5 포함): 빌드·`check-static` 통과, `ONLY="양대리그"` 40/40, `ONLY="12-11"` 135/135, `ONLY="11-09b"` 43/43, origin/main 엔진 대비 `check-same-output` PASS, `tools/check-two-league-text-1216-ui.cjs`(퓨처스 표 이름 점검 추가) 1366·390 all ok.

## 4. 공통 검증
- 매 단계: 빌드, `check-static`, `ONLY="양대리그"`, `ONLY="11-09b"`, `ONLY="12-11"`, `check-same-output`.
- `check-same-output`은 단일 리그만 본다. 14구단(7+7), 16구단, 20구단 지구제, 이미 분리된 저장(시즌 중·클라이맥스 중·겨울)을 고정 시드로 만들어 1단계부터 쓴다.

## 5. 사용자 결정 사항
1. **정규시즌 1위 배당 20%를 두 리그가 나눌까?** 추천: 10%씩. 지금은 합산 1위만 받는다. 총액이 그대로라 리그 전체 수입은 늘지 않는다.
2. **우승 경쟁 구단의 연봉 상한 초과 허용을 리그별로 줄까?** 추천: 리그 1위 +20%p는 두 팀 모두, 2위 +10%p는 없앤다. 두 1위가 같은 대우를 받고, 전체 초과 폭은 30%p에서 40%p로만 는다. 2위까지 주면 60%p다.
3. **지구제부터 타격왕·홈런왕도 리그별로 뽑을까?** 추천: 통합 유지. 기록 순위는 하나가 이해하기 쉽고 역대 기록과도 이어진다. 화면에는 "양 리그 통합"이라고 적는다.

## 6. 오케스트레이터 결정 (12-15)
- 5번의 세 항목은 추천안으로 진행한다. 배당 10%씩, 상한 +20%p는 리그 1위 두 팀, 타이틀은 통합 유지.
- 순서: 0+1단계 → 2 → 4 → 3(`expand-region-1215b` 배포 뒤) → 5 → 6 → 7 → 8. 단계마다 따로 배포한다.
