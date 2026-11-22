# 확정 오류 26건 및 포스팅·투구 관리 통합 검증

최종 동기화 main: `371ce701677d3a49ced5e4706c63cd5b5c9e273f` (대졸 의무지명 PR #344 포함). 브랜치 `codex/strength-posting-link-1121`은 최초 `038176f8`에서 만들었으며, 이후 `1dc9920a`, `c5cd0b5c` 이후 `371ce701`까지 합쳐 양쪽 변경과 테스트를 보존했다. 최종 충돌 처리는 아래 기록을 따른다. 기존 13건과 후속 13건, 총 26건에 포스팅 복귀 기한·100구 관리 수정을 통합했다. main 병합·운영 배포는 수행하지 않았다. GitHub 검사 결과는 PR Checks에서 별도로 확인해야 한다.

[PC·휴대폰 전후 비교](preview.html)

## 수정 내용과 영향

| 항목 | 파일 | 수정 및 영향 |
| --- | --- | --- |
| 같은 날 방출 후 전력 지도 | `src/ui/market/23_trade_compare.js` | 기존 이동 일련번호 `G.mvN`을 캐시 키에 포함한다. 명단 이동이 없는 재조회 캐시는 유지한다. |
| 2차 드래프트 포스팅 조항 | `src/engine/contracts/61_contract_terms.js` | 계약 승계 전 유효한 계약 조항을 확인하고 소속과 함께 조항의 구단도 변경한다. 일반 지명과 의무 복귀를 같은 함수로 처리한다. 구두 약속은 종전처럼 종료한다. |
| 우리 구단 기사 바로가기 | `src/ui/league/16_league.js` | PC 리그 소식의 목적지를 `club:news`로 수정한다. |
| 역제안 현금 손실 | `src/ui/actions/40_actions.js` | 받은 제안의 현금 금액과 지급 방향을 초안에 복사한다. 선수 배열과 원래 제안은 변경하지 않는다. |
| 웨이버 계약금 부담 구단 | `src/engine/league/01_rules.js`, `src/engine/market/93_waivers.js` | 이미 낸 계약금의 연간 상한 반영액은 공통 `capDeadBonus`로 납부 구단에 남긴다. 양수 구단의 예상 상한과 실제 상한에서 이 금액을 제외한다. 연봉·기간·총 계약금 이력·옵션은 승계한다. 다음 시즌 발효 예정 계약의 기존 계산은 보존한다. |
| 군 복무 중 계약 안내 | `src/ui/contracts/54_contract_neg.js` | 기존 엔진 동작에 맞춰 복무 중 계약 기간 차감이 멈춘다고 안내한다. |
| FA 원소속팀 유니폼 사진 | `src/ui/assets/77_assets_ui.js` | 미소속 국내 FA는 실제 소속을 변경하지 않고 원소속팀 사진을 사용한다. 구단 ID 0, 기존 얼굴 번호, 사용자 업로드, 재로딩, 새 팀 계약 후 유니폼을 확인했다. 원소속 정보가 없거나 FA 시장에 없는 선수의 기존 표시를 보존한다. |
| 외국인 신규 협상에 남은 재계약 상태 | `src/ui/contracts/66_foreign_neg.js` | 선수 ID와 신규/재계약 종류가 모두 같은 경우에만 조건을 재사용한다. 추천 조건·슬롯 전환·제안이 올바른 처리 경로를 사용한다. 반대 방향 전환과 같은 종류 창 재열기도 검사한다. |
| 신생 구단 외국인 정원 | `src/ui/contracts/32_transfer.js` | PC·휴대폰 정원, 충원 상태와 기본 탭을 `fMaxYB`에 맞춘다. 규정 설명의 기본 총액도 기존 엔진 함수로 조회한다. 4번째 계약과 혜택 만료 후 3명 규칙을 확인했다. |
| 통산 WAR 불일치 | `src/ui/players/36_roster_tab.js` | 목록 합계의 `parts`를 원본 시즌 행으로 연결해 기존 `warOf`가 상세와 같은 시즌별 WAR 합을 사용하도록 한다. 타자·투수·이적 시즌 및 일반 시즌 조회를 검사한다. |
| 압축 후 퓨처스 통산 누락 | 같은 파일 | `y2` 압축 행도 통산 원본에 포함한다. 임시 합계에서 압축 행의 메타데이터를 제거해 압축 WAR가 합계 전체로 오인되지 않게 한다. 실제 압축·재압축·저장 JSON 재로딩과 압축 행이 맨 앞인 구저장 순서를 검사한다. 합계의 기준 연도도 압축 행 순서와 무관하게 최신 기록 연도로 유지한다. |
| 은퇴 선수 비교 누락 | `src/ui/actions/40_actions.js`, `src/ui/players/39_player_sheet.js` | 차트 선택과 비교 표가 공통 조회 함수로 현역·보관 선수를 읽는다. 보관 기록의 실제 성적을 보여 주고 저장되지 않은 현재 능력·연봉·계약은 `-`로 표시한다. 담는 순서, 현역 둘, 투타 필터, 최대 3명, 선택 해제, 보관 필드 없는 구저장을 검사했다. |
| 방출 정산 산식 안내 | `src/ui/components/30_card_common.js`, `src/ui/actions/41_guard_boot.js` | 정리 모드·확인 창을 ‘당해 잔여 연봉 + 향후 확정 보장액의 80%’로 안내한다. 13.75억·잔여 2년의 24.75억 금액과 실제 계산은 변경하지 않는다. |

추가 변경 파일은 생성물 `index.html`, `tools/check-logic.js`, 실제 화면 검사 4개(`check-strength-posting-link-1121.cjs`, `check-foreign-state-face-1122-ui.cjs`, `check-roster-career-1122-ui.cjs`, `check-compare-release-1122-ui.cjs`), 전용 workflow와 이 보고서다. 기존 main의 아시아쿼터 슬롯 기능과 테스트는 그대로 보존했다. 오류 수정은 넣지 않는 기존 패치 노트 원칙에 따라 신규 공지는 추가하지 않았다.

## 호출·저장·난수 조사

`src/modules.json`의 순서는 변경하지 않았다. 엔진의 규칙 → 해외 복귀 → 계약 조항 → 웨이버 순서, UI의 선수단 → 외국인 협상 → 사진 함수 순서를 확인했다. 계약 승계는 전체 번들 초기화 후 호출된다.

주요 호출 경로는 `releasePlayer → toFree → mvLog → allStrength`, `sdTake/sdBackDo → termsCarry → mvLog → postMove`, `toFree → wvStart → capPayAs/wvCapAmt → wvDaily → capDeadBonus`, `negBody → foPanel/foRePanel → foRec/foGo`, `rline → carLine → rstat → warPub/warOf`, `dsCmp/pcmpView → pcmpPlayer → archP`, `trimCard/GUARD.relBatch → relCost`다.

최초 13건 단계에는 새 저장 필드나 로드 마이그레이션을 추가하지 않았다. 후속 계약의 선택 필드 fre[id].ask는 아래 호환 설명을 따른다. 기존 `G.mvN`, `postPromiseT`, `G.capDeadF`, FA 원소속 정보와 일시 UI 상태를 사용한다. 과거에 이미 지워진 포스팅 조항이나 잘못 이동한 계약금 부담은 근거 없이 복원하지 않는다. 사진과 목록 합계는 선수의 소속·원본 시즌 기록을 바꾸지 않는다. 계약금이 없는 구저장은 기존 웨이버 회귀에서도 다룬다.

수정한 14개 production 파일의 직접 `R()` 호출 수는 main과 같다. 전력 지도 조회·계약 조항 승계·역제안의 난수 불변도 독립 검사한다. 난수 호출의 삭제·추가로 순서를 맞추는 처리는 하지 않았다.

## 기존 13건 단계의 검증(c5cd0b5c)

아래 검사는 최신 main 병합 뒤 두 빌드를 완료하고 시작했다. 최종 엔진 SHA256은 `a3a37bebd59fc999edca8bee6c271b7b95c1941d002b7ea310142300c77d62fd`다.

| 검사 | 결과 | 근거 |
| --- | --- | --- |
| 빌드 2종·정적 | 통과, 최상위 선언 9099개 | [빌드](logs/main-c5-build.log), [엔진](logs/main-c5-engine-build.log), [정적](logs/main-c5-static.log) |
| 관련 규칙·신규 10건·main 대졸 의무지명 | 40/40 통과(`11-09b` 4/4 포함) | [로그](logs/main-c5-rules.log) |
| 실제 UI 6종 | 103/103 통과: 전력/지명 8, 외국인/사진 25, 통산 9, 은퇴 비교/방출 23, 기존 계약 6, 아시아 슬롯 32 | [전력](logs/main-c5-ui-final.log), [외국인/사진](logs/main-c5-foreign-face.log), [통산 최종](logs/main-c5-career-final.log), [비교/방출](logs/main-c5-compare-release.log), [계약](logs/main-c5-contract-ui.log), [아시아 슬롯](logs/main-c5-asia-ui.log) |
| `STRICT=1 SEED=7 TEAM=6` 2027년까지 | 통과, 2027-01-01까지 201초 | [시즌](logs/main-c5-season.log) |

압축 합계의 최신 기준 연도까지 검사를 보강한 뒤 통산 규칙 2/2와 실제 화면 9/9를 다시 통과했다([규칙](logs/main-c5-career-final-rules.log), [화면](logs/main-c5-career-final.log)). 처음 보강한 검사에서는 연도 유지가 실패했으며, 합계가 최신 기록 연도를 선택하도록 보완한 결과다. 이 마지막 UI 변경 뒤에도 엔진 SHA256이 같음을 확인했다.

## 재현 및 이전 1dc9920a 기준 검증

| 검사 | 결과 | 증거 |
| --- | --- | --- |
| 수정 전 전력 지도·계약 승계·기사 | 핵심 3건 실패, 정상 대조 1건 통과 | [baseline](logs/baseline.log) |
| 역제안·웨이버 재현 | 금액/방향 손실, 원소속 계약금 상한 누락 및 양수 상한 +2억 확인 | [baseline](logs/new-baseline-corrected.log) |
| 통산 수정 전 | 목록 3.9 vs 상세 10.6, 압축 뒤 185/753/15 → 72/290/7 | [규칙 baseline](logs/roster-career-baseline-valid.log), [실제 화면 baseline](logs/roster-career-ui-baseline.log) |
| 신규 독립 규칙 | 전력·계약·링크 4/4, 현금·웨이버·병역 3/3, 통산 2/2 | [현금·웨이버·병역](logs/new-focused.log), [통산](logs/roster-career-focused.log) |
| 기존 관련 규칙 | 관련 묶음 33/33 통과(위 신규 4건 포함), 신규 현금·웨이버·병역 3건·통산 2건·보관 비교 1건까지 총 39/39. `11-09b` 4/4 포함 | [관련 로그](logs/latest-related.log), [보관 비교](logs/compare-focused-final.log) |
| PC 1366px·휴대폰 390px 실제 화면 | 전력·지명·기사 8/8, 기존 계약 조항 6/6, 아시아 슬롯 32/32, 재협상·정원·FA 사진 25/25, 통산 9/9, 은퇴 비교·방출 안내 23/23 | [전력/지명](logs/latest-ui.log), [계약](logs/latest-contract-ui.log), [아시아 슬롯](logs/latest-asia-ui.log), [외국인/사진](logs/foreign-face-final-controls.log), [통산](logs/roster-career-ui-final.log), [비교·방출](logs/compare-release-final-complete.log) |
| 빌드 2종·정적 | 통과, 최상위 선언 9091개 | [빌드](logs/final-build.log), [엔진 빌드](logs/final-engine-build.log), [정적](logs/final-static.log) |
| 실제 한 시즌 진행 | `STRICT=1 SEED=7 TEAM=6 node tools/check-sim.js 2027` 통과, 2027-01-01까지 275초 | [로그](logs/latest-season-corrected.log) |

이전 1dc9920a 기준 시즌 검사 엔진 SHA256: `eca53ad3906ace01956050a14deceb1f823b5f43758ec7b681469d4bdc5144c2`. 해당 기준에서 통산 UI 및 정원 설명 변경 뒤 다시 빌드한 엔진도 동일했다. 최신 main의 엔진과 구분한다. 시즌 검사 결과를 다른 엔진에 전용하지 않았다. 실제 UI는 합성 저장 상태와 로컬 배포 빌드를 사용했다. 운영 중인 사용자 저장을 수정하거나 카페에 게시하지 않았다.

은퇴 비교·방출 안내의 수정 전 실제 UI 검사는 두 화면 크기에서 14항목 실패·9항목 통과였다([baseline](logs/compare-release-baseline-complete.log)). 수정 후 같은 fixture에서 23/23을 통과했다.

초기 진단에서 웨이버 준비 구단의 상한 부족, 압축 조건을 못 채운 3행 fixture, PC에서 숨겨진 닫기 버튼 선택과 DOM 교체 시점, 독립 비교 순서 사이의 화면 상태 초기화, 결재창 selector 문제가 있었다. 보관 필드 삭제/복원 대조에서는 JSON 속성 순서만 달라져 비교가 실패한 진단도 수정했다. fixture를 수정한 뒤 제품 오류를 재현하고 같은 유효 fixture로 수정 후 검사를 완료했다. 이런 진단 실패는 제품 회귀 통과 근거에 포함하지 않는다. 존재하지 않는 `check-season.js`를 호출한 초기 명령은 실행 실패이며, 위 실제 `check-sim.js`의 완료 결과만 시즌 근거다.

## 미실행과 남은 위험

사용자의 ‘관련 없는 항목은 검사할 필요 없음’ 지시에 따라 로컬 `QUICK=1 bash tools/check.sh`와 전체 `bash tools/check.sh`는 실행하지 않았다. 관련 기존 규칙·독립 재현·실제 화면과 시즌 검사를 별도로 수행했다. GitHub의 기존 전체 workflow와 보호 규칙은 변경하거나 약화하지 않았다.

여러 해를 전부 실제 UI로 플레이하거나 운영 저장에 적용하는 검사는 미실행이다. 역제안 검사는 실제 action 함수의 초안 생성까지며 거래 체결 전체 UI 경로를 완료했다고 주장하지 않는다. 과거 저장에서 이미 사라진 원본 정보는 복구하지 않는다. 한 시즌·선별 회귀가 모든 장기 경력 조합을 보장하지는 않는다.

GitHub 검사와 사용자 최종 승인 전에는 병합·배포하지 않는다. 포스팅 복귀 메일 기한(PR #354), 100구 관리(PR #356), 6선발·연락/식사 자동화 건의는 이 브랜치와 별도다.

## 별도 카페 문의 답변 확인(구현 변경 없음)

27세 포스팅 복귀 선수의 1년 계약 상태를 구성해 실제 `ovsBackSign`으로 복귀시켰다. `faC=false`, 잔여 1년, `canExtend=true`였고, 선수 상세 관리에서 비FA 다년계약 협상 버튼을 눌러 연수·연봉 협상 창이 열리는 것까지 확인했다([로그](logs/posting-extend-reply-verified.log)). 이는 운영 저장의 전체 포스팅 경로를 플레이한 검증이 아니다. 기존 다년계약 대상 조건(34세 이하 등)은 적용된다. 따라서 이 기능이 아직 없다고 안내하지 말고, 1년 복귀 계약 후 이용할 수 있는 기존 경로를 안내한다. 이 문의 확인을 위해 포스팅 협상 기능을 새로 추가하지 않았다.


## 추가 제보 8건 (11월 22일)

| 항목 | 파일 | 수정 내용 |
| --- | --- | --- |
| 대졸 의무 지명의 잔류 확률 | `engine/draft/65_draft_odds.js` | 포기 설정에서도 마지막 의무 순번을 확률 대상으로 삼고, 두 번의 포기 순번 뒤에 있어도 그 순번까지 모의한다. 실제 지명 규칙과 본 난수는 바꾸지 않는다. 대학 후보/의무 이행 상태를 캐시 키에 포함한다. |
| 수업 완료 소식의 이름 링크 | `engine/staff/77_pitch_role.js`, `ui/media/19_inbox.js` | 새 소식은 기존 pidName으로 ID를 표시한다. 옛 완료 소식은 player 행동의 ID와 본문 한 곳만 일치할 때 표시 사본에서 연결한다. 동명이인을 추측하지 않고 저장 원문을 보존한다. |
| 능력 차트 잘림 | `ui/players/09_player_detail.js` | 큰 SVG의 viewBox 여백만 넓힌다. 축·등급·다각형 좌표는 그대로다. |
| 군 복무 선수와 등번호 중복 | `engine/media/22_club_history.js`, `ui/players/36_roster_tab.js` | 같은 구단에 소속된 전체 선수로 일괄 편집·중복 검사를 한다. 번호 맞교환과 영구결번 검사는 유지한다. |
| 육성 전환의 동명이인 선택 | `ui/actions/40_actions.js` | 성공 선수를 ID로 보관하고 그 ID만 선택 해제한다. 표시 이름과 FA 계약은 유지한다. |
| 팀 공유 카드의 성적 연도 | `ui/career/66_team_card.js` | 순위 자료의 연도를 st.y에 담아 카드·PNG 모두 지난 성적임을 표시한다. 선수단과 제목은 현재 시즌, 지난 성적에는 해당 연도를 붙인다. 옛 공유 코드의 st.y 누락도 허용한다. |
| 입단 최근순 | `ui/career/83_personal_life.js` | 기존 mvD/tLog의 실제 합류일 및 같은 날 moves 순번으로 정렬한다. 날짜 없는 옛 선수는 joinY/지명 연도, 동점은 ID를 쓴다. 새 저장 필드가 없다. |
| 시즌 결산 안내 완료 저장 | `ui/components/55_guide_bar.js` | 완료 플래그 변경 직후 기존 save를 요청한다. 실제 저장 슬롯의 새로고침·재로딩으로 확인한다. |

호출·순서: draftOdds → doPicks → draftColState는 기존 로딩 순서를 그대로 쓴다. rpWeek → mail → mailCard → lk/linkify는 기존 ID 표시자를 쓰며 일반 동명이인 차단은 보존한다. setPlayerNos와 개별 playerNoErr는 같은 전체 소속 범위를 사용한다. ysBatch → toYS의 자격 판정은 그대로다. tcData는 standOrder의 자료 연도를 보존하며 기존 공유 코드 v1에 선택 필드만 추가한다. guideGo의 저장은 기존 save 큐로 처리한다.

## GitHub 검사 실패 조사와 검사 준비 수정

첫 실행에서 전용 season job은 esbuild 설치 없이 빌드해 실패했다. 다른 job과 동일한 tools/npm ci를 추가했다. 공통 workflow와 보호 규칙은 그대로다.

공통 browser-and-sim의 트레이드 검사 두 건도 조사했다. 현재 수정 전 main 엔진을 독립 구성해 check-trade-listing-feedback의 같은 실패를 확인했다. evalTrade가 wrapper/실제 evalTrade0로 나뉜 뒤 비교 기준이 wrapper만 복사해 급매 예외를 실제로 끄지 못했다. 구현과 wrapper를 함께 추출하도록 고쳤다. 최신 ‘일반 매물도 반복 할증 면제’ 규칙 뒤에는 ‘옛 급매+앵커 > 일반 매물’이라는 과거 비교가 항상 성립하지 않으므로, 앵커 25% 가산액을 정확히 검증하고 현재 급매 값이 그 앵커 값보다 낮은지도 검증한다. 할인·정산·상한·실제 거래 검사는 유지했다. 생산 트레이드 코드는 수정하지 않았다.

check-offer-review는 tval만 고정한 무작위 두 선수의 실제 전력 차이 때문에 정상적인 현재 전력 보완 판정에서 거절될 수 있었다. 두 선수의 실제 능력·보직·나이도 같게 하고 과거 독주 이력 없는 준비로 만들었다. 난수 시드를 고정해 재현 가능하게 했고 1/7/19/42 네 시드에서 제안 생성·쿨다운·공정성·폼 검사를 통과했다. 판정 함수를 우회하지 않는다.

[문의별 카페 답변 초안](cafe-replies.md). 카페에 게시하지 않았으며, 코드 확인만 한 기능과 별도 PR의 수정·검사 상태를 구분했다.

최종 추가 검사 및 GitHub 결과는 아래 완료 기록에 별도로 기재한다. 진행 중 검사는 통과로 간주하지 않는다.


## 추가 8건까지 포함한 최종 로컬 검증

기준 main c5cd0b5c, 최종 엔진 SHA256 `39ca4d8a347dfb046f0a001c7033ce8d464cbe4bb875b2b7090191278cf10b75`.

- 빌드 2종·정적 검사 통과: 최상위 선언 9102개([빌드](followup/final-build.log), [최종 UI 빌드](followup/final-ui-build.log), [정적](followup/final-static.log)).
- 관련 규칙 50/50 + 새 화면 함수 회귀 4/4 = **54/54**. 필수 11-09b 4/4 포함([규칙](followup/final-rules.log), [화면 함수](followup/ui-unit.log), [올리기 전 필수 검사](followup/prepush-migration.log)). 새 엔진 재현은 수정 전 실패를 확인하고 수정 후 같은 조건으로 통과했다. 군 복무 준비의 until 필드 누락은 바로잡은 뒤 중복 허용을 다시 재현했다.
- 기존 실제 UI 6종 103/103 + 새 UI 29/29 = **132/132**([기존](followup/final-existing-ui.log), [추가](followup/ui-final-export.log), [구조화 결과](followup/ui-results.json)). PC 1366px/휴대폰 390px. 실제 소식함 이름 클릭, 동명이인 보호, 레이더 전 축의 글자 경계, 일괄 전환, 카드·PNG 연도, 같은 날 입단 순서, 실제 슬롯 저장·새로고침을 포함한다. UI 앞선 진단에서 personalLifeView 이름과 data-a=opt/data-k 선택자를 바로잡은 후 수정 전 실패를 확인했다. 완료 가이드는 실제 post 구간(done=false)에서 검사했다.
- 차트의 축 글자·능력 숫자·다각형 좌표는 전후 결과에서 동일하며 viewBox만 다르다. 모바일 차트는 실제 위치로 스크롤해 증거를 남겼다.
- `STRICT=1 SEED=7 TEAM=6` 한 시즌 통과: 2027-01-01까지 **102초**([로그](followup/final-season.log)).
- 독립 `STRICT=1 SEED=19 TEAM=0` **3시즌 통과**: 2029-01-01까지 **413초**([로그](followup/long-season.log)).
- 정상 board/cond 지명 확률은 수정 전 엔진과 JSON 전체가 동일했다([대조](followup/odds-compare.log)). 주 난수 호출 수는 수정된 production 22개 파일 모두 main과 같다([소스 조사](followup/rng-source-audit.json)).
- 트레이드 제안 시드 1/7/19/42 통과([로그](followup/offer-final.log)). 매물 검사 22/22 통과([로그](followup/listing-final.log)).

GitHub의 새 HEAD 검사 결과는 PR Checks 및 최종 PR 설명에 기록한다. 이 로컬 통과만으로 GitHub 검사 통과·운영 배포를 주장하지 않는다. 기존 실패 실행은 남겨 두며 새 실행과 구분한다. 로컬 QUICK/전체 check.sh, 운영 저장 적용, 카페 게시, 수년 전체 UI 플레이는 미실행이다.


## 최종 추가 계약·표시 5건과 통합 범위

| 항목 | 파일 | 원인·수정·영향 |
| --- | --- | --- |
| 감액 재협상 최저 수락액 반복 하락 | `engine/contracts/71_foreign_neg.js` | 합의 때 바뀌는 newSal을 요구 기준으로 재사용했다. 유효 제안 시 계약 시즌의 fre[id].ask에 최초 요구액을 보존하고 foReFloor에서 읽는다. 새 저장의 반복 제안·JSON 재로딩·한도 해소 후 실제 계약 확정을 검사한다. ask 없는 옛 합의는 첫 재협상 당시 금액부터 고정한다. 이미 잘못 낮아진 과거 원요구액을 추정 복원하지 않는다. 슬롯 종류 전환은 기존대로 fre를 초기화하므로 새 요구 조건을 쓴다. 조회에 본 난수·새 해외 제안 추첨을 추가하지 않는다. |
| 대표팀 차출 선수 연봉 누락 | `ui/finance/38_finance_tab.js` | 경기 출전 명단 domestic 대신 소속 보유 명단 ownedOf에서 국내 선수를 읽는다. 군 복무 제외와 미래 합류 제외는 종전 범위를 유지하고 대표팀 차출만으로 급여가 빠지지 않는다. 실제 계약·상한은 바꾸지 않는다. |
| 새해 합의 연봉이 전년도 금액으로 표시 | 같은 파일 | 달력 연도뿐 아니라 진행 중 계약의 소속·대상 시즌·선수 ID를 검사해 같은 시즌의 salNext를 유지한다. 전 구단 계약이나 종료한 계약은 이 예외를 쓰지 않는다. |
| 외국인 훈련 요청 누락 | `ui/staff/69_dev_plan.js` | 국내 선수만 가져오던 목록을 같은 경기 가능 선수 명단 전체로 바꾼다. 개인 화면의 외국인 요청도 통합 목록에서 조회·변경할 수 있다. 실제 성장·훈련 효과는 변경하지 않는다. |
| 단장 카드의 구단명 세로 줄바꿈 | `ui/market/14_trade_center.js`, `css/finance/09_budget_desk_motion.css` | 사진/이름 두 열에 공간을 확보하고 특성과 출신 표시를 아래로 분리한다. 구단명은 한 줄, 긴 별칭은 말줄임+원문 title로 남긴다. PC·휴대폰과 레전드 출신 단장을 검사한다. |

새 계약 재현 5건은 수정 전 모두 실패했다. 통합 훈련 단위 검사에서 새 게임이 기본으로 가지고 있던 단장 요청 2건을 비운 독립 fixture를 사용한다. 외국인 ID의 포함과 요청 1명 표시를 함께 검증한다. 최초 진단의 요청 개수 불일치는 제품 실패로 계산하지 않는다. 실제 브라우저에서도 개인 훈련 action과 통합 목록을 대조한다.

별도 #354(포스팅 복귀 기한)와 #356(100구 관리)는 main을 최신 c5cd0b5c로 동기화한 뒤 이 브랜치에 병합했다. 기존 사용자 승인 범위의 기능이며 main에 병합한 것이 아니다. 결과는 이 통합 PR #357 하나로 검토한다. 중복 PR은 통합 검사 성공 뒤 대체됨으로 정리한다.

100구 관리는 지시의 중복 감산을 제거하고 100구가 지난 뒤 새 타석을 시작하지 않게 한다. 진행 중인 한 타석은 마무리할 수 있고, 실점·부상·자연 투구 한도 등 다른 교체 사유는 유지한다. 사용자 지시에 따라 기존 95구 기대값 2건은 ‘100구 뒤 새 타석 없음’으로 바꾸고 별도 경계 검사를 유지했다. 시나리오를 삭제하거나 규칙을 우회하지 않는다. 상세 변경과 독립 검토는 [투구 관리 보고서](../../reviews/2026-11-21-starter-arm-limit.md), [포스팅 기한 보고서](../2026-11-21-posting-return-deadline/README.md)에 있다.

추가 공통 CI 준비 문제도 수정했다. 원 지명 보고서 보존 검사는 적용 자격(29세 미만)과 달리 무작위 베테랑을 쓸 수 있어 나이를 22세로 고정했다. 명시적 지명 포기 검사는 앞 지명에서 대졸 의무를 이행한 상태로 만들고 그 상태를 확인한다. 중계 캔버스 크기는 ResizeObserver 반영 뒤 기존 2px 오차 검사를 그대로 수행한다. 게임 소스를 바꾸거나 오차 기준을 늘리지 않았다.

아래 GitHub/최종 통합 기록이 이전 단계 결과보다 우선한다. 운영 저장·카페 게시·main 병합·배포는 수행하지 않았다.


## 최종 main 371ce701 동기화 및 GitHub 검증 대상

최종 엔진 SHA256 `5f12bf164cc8cda87b71f3be3879bbf469142e2d9386cab87e0d7d1664d2ead9`. 최신 main의 위임 되돌리기 기능(#338)과 상태 문서(#358)를 포함한다. main의 감독 요청 자동 응답 helper/설명, 소식함 되돌리기 버튼, 패치 노트를 모두 유지했다.

충돌은 네 파일이었다. index.html은 우리 쪽을 고른 뒤 두 빌드를 다시 했다. guideGo의 save 호출과 main의 새 되돌리기 안내를 함께 남겼다. check-logic의 양쪽 새 시나리오를 모두 보존했다. STATUS는 main 문서를 보존하고 이 작업 상태를 별도 절로 남겼다. 공통 함수 중복·닫는 괄호·기존 패치 노트 보존을 확인했다.

이 HEAD로 빌드 2종·정적(9111개 선언), 올리기 직전 11-09b 4/4, main의 감독 요청 위임 기준 1/1과 위임 되돌리기 실제 화면을 통과했다. 위임 화면의 첫 로컬 실행은 Playwright 기본 브라우저 파일이 없어 실패했으며, 설치된 Chromium 경로를 지정해 1366/390 모두 통과했다. 실패를 통과로 계산하지 않는다.

같은 엔진의 실제 UI 147건과 포스팅 기한 UI 2건도 통과했다. 나머지 관련 규칙·3시즌 검사는 실행 중인 상태로 커밋한다. 최종 완료 결과는 이 PR 설명과 같은 HEAD의 GitHub Actions 결과로 기록한다. 진행 중 검사는 통과가 아니다. 이전 단계의 54/132/3시즌 결과를 이 엔진의 결과로 바꿔 쓰지 않는다.

[최종 빌드](followup/main371-build.log) · [정적](followup/main371-static.log) · [필수 4/4](followup/main371-prepush.log) · [겹친 규칙](followup/main371-deleg-rules.log) · [겹친 실제 화면](followup/main371-deleg-ui-final.log)
