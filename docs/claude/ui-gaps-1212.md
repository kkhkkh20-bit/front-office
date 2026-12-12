# 상세 화면 빈 공간 개선 — 2026-12-12

브랜치: `ui-gaps-1212-ready` · 시작점: `origin/main b05a85ce3`

PC 267개 메뉴·펼침 메뉴·상세 탭 경로에서 29개 경로·55개 열이 기준을 넘었습니다. 개선 후 PC 269개(기본 267 + 긴 이름·열린 메뉴 2), 390px 248개 경로 모두 공백 30% 이하입니다. PC 최댓값은 29.6%이며, 상황판은 두 열을 유지하면서 최댓값 58.9% → 3.5%로 줄었습니다.

## 측정 기준

1366×768에서 보이는 패널 컨테이너 안의 각 열을 대상으로, 내용 끝부터 다음 패널 또는 컨테이너 끝까지의 최대 연속 빈 높이를 768로 나눕니다. 고정 높이로 확보된 빈 공간은 포함합니다. 컨테이너 밖의 자연스러운 페이지 여백과 스크롤 밖 내용은 포함하지 않습니다. 표의 스크롤 내부는 표 전용 영역으로 봅니다. 능력 보드도 별도 확인했으며 전후 최대 4.2%로 동일합니다.

후 비율은 재배치된 해당 컨테이너의 열 중 최댓값입니다. 열 수가 달라지므로 기존 열 번호와 일대일로 대응하지 않습니다. 0%는 비대칭 열 공백이 없는 단일 열 배치입니다. 일반 패널 간격 12px은 유지합니다.

## 30% 초과 목록과 전후 캡처

| 화면 | 기존 열 | 전 빈 비율 | 후 빈 비율 | 캡처 |
|---|---:|---:|---:|---|
| 소식함 | 2 | 33.5% | 0.0% | [전](ui-gaps-1212/before/inbox.png) · [후](ui-gaps-1212/after/inbox.png) |
| 훈련·육성 · 코치 배정 | 1 | 52.5% | 1.6% | [전](ui-gaps-1212/before/staff_train.png) · [후](ui-gaps-1212/after/staff_train.png) |
| 훈련·육성 · 코치 배정 | 2 | 41.7% | 1.6% | [전](ui-gaps-1212/before/staff_train.png) · [후](ui-gaps-1212/after/staff_train.png) |
| 훈련·육성 · 코치 배정 | 3 | 35.2% | 1.6% | [전](ui-gaps-1212/before/staff_train.png) · [후](ui-gaps-1212/after/staff_train.png) |
| 유저 래더 · 메뉴 진입 | 2 | 37.6% | 0.0% | [전](ui-gaps-1212/before/uld.png) · [후](ui-gaps-1212/after/uld.png) |
| 유저 래더 · 로비 | 2 | 37.6% | 27.5% | [전](ui-gaps-1212/before/uld_lobby.png) · [후](ui-gaps-1212/after/uld_lobby.png) |
| 유저 래더 · 리그 | 1 | 50.3% | 0.0% | [전](ui-gaps-1212/before/uld_league.png) · [후](ui-gaps-1212/after/uld_league.png) |
| 유저 래더 · 리그 | 2 | 50.1% | 0.0% | [전](ui-gaps-1212/before/uld_league.png) · [후](ui-gaps-1212/after/uld_league.png) |
| 유저 래더 · 리그 | 3 | 50.1% | 0.0% | [전](ui-gaps-1212/before/uld_league.png) · [후](ui-gaps-1212/after/uld_league.png) |
| 유저 래더 · 덱 | 1 | 50.9% | 25.9% | [전](ui-gaps-1212/before/uld_deck.png) · [후](ui-gaps-1212/after/uld_deck.png) |
| 유저 래더 · 덱 | 2 | 75.1% | 25.9% | [전](ui-gaps-1212/before/uld_deck.png) · [후](ui-gaps-1212/after/uld_deck.png) |
| 유저 래더 · 덱 | 3 | 67.8% | 25.9% | [전](ui-gaps-1212/before/uld_deck.png) · [후](ui-gaps-1212/after/uld_deck.png) |
| 유저 래더 · 기록·데이터 | 1 | 70.2% | 13.4% | [전](ui-gaps-1212/before/uld_data.png) · [후](ui-gaps-1212/after/uld_data.png) |
| 유저 래더 · 기록·데이터 | 2 | 53.5% | 13.4% | [전](ui-gaps-1212/before/uld_data.png) · [후](ui-gaps-1212/after/uld_data.png) |
| 유저 래더 · 순위 | 1 | 72.5% | 2.2% | [전](ui-gaps-1212/before/uld_rank.png) · [후](ui-gaps-1212/after/uld_rank.png) |
| 유저 래더 · 순위 | 2 | 75.1% | 2.2% | [전](ui-gaps-1212/before/uld_rank.png) · [후](ui-gaps-1212/after/uld_rank.png) |
| 유저 래더 · 순위 | 3 | 72.4% | 2.2% | [전](ui-gaps-1212/before/uld_rank.png) · [후](ui-gaps-1212/after/uld_rank.png) |
| 유저 래더 · 기록실 | 1 | 67.8% | 0.0% | [전](ui-gaps-1212/before/uld_rec.png) · [후](ui-gaps-1212/after/uld_rec.png) |
| 유저 래더 · 기록실 | 2 | 67.7% | 0.0% | [전](ui-gaps-1212/before/uld_rec.png) · [후](ui-gaps-1212/after/uld_rec.png) |
| 유저 래더 · 기록실 | 3 | 67.7% | 0.0% | [전](ui-gaps-1212/before/uld_rec.png) · [후](ui-gaps-1212/after/uld_rec.png) |
| 프런트컵 | 1 | 47.3% | 0.0% | [전](ui-gaps-1212/before/club_cup.png) · [후](ui-gaps-1212/after/club_cup.png) |
| 프런트컵 | 2 | 68.9% | 0.0% | [전](ui-gaps-1212/before/club_cup.png) · [후](ui-gaps-1212/after/club_cup.png) |
| 프런트컵 | 3 | 72.8% | 0.0% | [전](ui-gaps-1212/before/club_cup.png) · [후](ui-gaps-1212/after/club_cup.png) |
| 소식함 · 메뉴 진입 | 2 | 33.5% | 0.0% | [전](ui-gaps-1212/before/screen--tab--inbox.png) · [후](ui-gaps-1212/after/screen--tab--inbox.png) |
| 스카우트 · 관찰 명단 | 2 | 56.1% | 0.0% | [전](ui-gaps-1212/before/screen--secgo--staff_scouts_itab_scoutpg_watch.png) · [후](ui-gaps-1212/after/screen--secgo--staff_scouts_itab_scoutpg_watch.png) |
| 코치 배정 · 펼침 메뉴 | 1 | 52.5% | 1.6% | [전](ui-gaps-1212/before/screen--secgo--staff_train_itab_mg_staff_train_tc.png) · [후](ui-gaps-1212/after/screen--secgo--staff_train_itab_mg_staff_train_tc.png) |
| 코치 배정 · 펼침 메뉴 | 2 | 41.7% | 1.6% | [전](ui-gaps-1212/before/screen--secgo--staff_train_itab_mg_staff_train_tc.png) · [후](ui-gaps-1212/after/screen--secgo--staff_train_itab_mg_staff_train_tc.png) |
| 코치 배정 · 펼침 메뉴 | 3 | 35.2% | 1.6% | [전](ui-gaps-1212/before/screen--secgo--staff_train_itab_mg_staff_train_tc.png) · [후](ui-gaps-1212/after/screen--secgo--staff_train_itab_mg_staff_train_tc.png) |
| 훈련·육성 · 훈련장 | 2 | 54.8% | 0.0% | [전](ui-gaps-1212/before/screen--secgo--staff_train_itab_mg_staff_train_camp.png) · [후](ui-gaps-1212/after/screen--secgo--staff_train_itab_mg_staff_train_camp.png) |
| 프런트컵 · 펼침 메뉴 | 1 | 47.3% | 11.3% | [전](ui-gaps-1212/before/screen--secgo--club_cup__.png) · [후](ui-gaps-1212/after/screen--secgo--club_cup__.png) |
| 프런트컵 · 펼침 메뉴 | 2 | 68.9% | 11.3% | [전](ui-gaps-1212/before/screen--secgo--club_cup__.png) · [후](ui-gaps-1212/after/screen--secgo--club_cup__.png) |
| 프런트컵 · 펼침 메뉴 | 3 | 72.8% | 11.3% | [전](ui-gaps-1212/before/screen--secgo--club_cup__.png) · [후](ui-gaps-1212/after/screen--secgo--club_cup__.png) |
| 재정 · 전망 | 3 | 37.9% | 16.1% | [전](ui-gaps-1212/before/screen--secgo--club_fin_itab_fin_out.png) · [후](ui-gaps-1212/after/screen--secgo--club_fin_itab_fin_out.png) |
| 유저 래더 · 메뉴 복귀 | 1 | 67.8% | 0.0% | [전](ui-gaps-1212/before/screen--tab--uld.png) · [후](ui-gaps-1212/after/screen--tab--uld.png) |
| 유저 래더 · 메뉴 복귀 | 2 | 67.7% | 0.0% | [전](ui-gaps-1212/before/screen--tab--uld.png) · [후](ui-gaps-1212/after/screen--tab--uld.png) |
| 유저 래더 · 메뉴 복귀 | 3 | 67.7% | 0.0% | [전](ui-gaps-1212/before/screen--tab--uld.png) · [후](ui-gaps-1212/after/screen--tab--uld.png) |
| 설정 · 업무 권한 | 2 | 75.1% | 0.0% | [전](ui-gaps-1212/before/screen--secgo--cfg_auth__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_auth__.png) |
| 설정 · 저장·기기 | 1 | 38.3% | 23.8% | [전](ui-gaps-1212/before/screen--secgo--cfg_save__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_save__.png) |
| 설정 · 저장·기기 | 2 | 60.5% | 23.8% | [전](ui-gaps-1212/before/screen--secgo--cfg_save__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_save__.png) |
| 설정 · 저장·기기 | 3 | 57.4% | 23.8% | [전](ui-gaps-1212/before/screen--secgo--cfg_save__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_save__.png) |
| 설정 · 래더 | 1 | 65.8% | 12.1% | [전](ui-gaps-1212/before/screen--secgo--cfg_uld__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_uld__.png) |
| 설정 · 래더 | 2 | 58.7% | 12.1% | [전](ui-gaps-1212/before/screen--secgo--cfg_uld__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_uld__.png) |
| 설정 · 래더 | 3 | 69.1% | 12.1% | [전](ui-gaps-1212/before/screen--secgo--cfg_uld__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_uld__.png) |
| 설정 · 정보 | 1 | 54.2% | 23.4% | [전](ui-gaps-1212/before/screen--secgo--cfg_info__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_info__.png) |
| 설정 · 정보 | 3 | 53.5% | 23.4% | [전](ui-gaps-1212/before/screen--secgo--cfg_info__.png) · [후](ui-gaps-1212/after/screen--secgo--cfg_info__.png) |
| 선수 상세 · 상황판 | 1 | 38.0% | 3.5% | [전](ui-gaps-1212/before/player--sit.png) · [후](ui-gaps-1212/after/player--sit.png) |
| 선수 상세 · 상황판 | 3 | 58.9% | 3.5% | [전](ui-gaps-1212/before/player--sit.png) · [후](ui-gaps-1212/after/player--sit.png) |
| 선수 상세 · 보고서 | 1 | 34.8% | 29.6% | [전](ui-gaps-1212/before/player--report.png) · [후](ui-gaps-1212/after/player--report.png) |
| 선수 상세 · 분석 | 2 | 43.7% | 8.0% | [전](ui-gaps-1212/before/player--analysis.png) · [후](ui-gaps-1212/after/player--analysis.png) |
| 선수 상세 · 역사 | 1 | 32.7% | 0.0% | [전](ui-gaps-1212/before/player--story.png) · [후](ui-gaps-1212/after/player--story.png) |
| 투수 상세 · 상황판 | 1 | 38.0% | 3.5% | [전](ui-gaps-1212/before/player-pitcher--sit.png) · [후](ui-gaps-1212/after/player-pitcher--sit.png) |
| 투수 상세 · 상황판 | 3 | 58.9% | 3.5% | [전](ui-gaps-1212/before/player-pitcher--sit.png) · [후](ui-gaps-1212/after/player-pitcher--sit.png) |
| 구단 상세 · 라인업 | 1 | 34.3% | 2.8% | [전](ui-gaps-1212/before/club-detail--lineup.png) · [후](ui-gaps-1212/after/club-detail--lineup.png) |
| 구단 상세 · 운영진·스태프 | 1 | 54.0% | 1.7% | [전](ui-gaps-1212/before/club-detail--staff.png) · [후](ui-gaps-1212/after/club-detail--staff.png) |
| 구단 상세 · 일정·결과 | 1 | 71.5% | 0.0% | [전](ui-gaps-1212/before/club-detail--sched.png) · [후](ui-gaps-1212/after/club-detail--sched.png) |

[전체 캡처 목록](ui-gaps-1212/index.md) · [원본 측정 전](ui-gaps-1212/before.json) · [측정 후](ui-gaps-1212/after.json) · [390px](ui-gaps-1212/after-390.json)

## 공통 배치

`.panel-flow`와 공통 배치 함수가 패널 높이를 측정해 가장 짧은 열에 순서대로 배치합니다. DOM을 옮기지 않으며, 보이는 영역의 공백이 30%를 넘으면 열 수를 줄입니다. PC 상황판은 두 열 이상을 유지하는 회귀 검사도 넣었습니다. 390px에서는 하나의 열로 원래 순서를 유지합니다.

`.panel-flow-column`은 의미가 없는 기존 열 껍데기만 투명하게 처리합니다. 제목이 있는 묶음은 함께 유지합니다. `.panel-flow-group`으로 연결된 패널을 묶을 수 있고, `data-flow-join-next`는 본문이 세 줄 이하일 때 다음 패널과 하나의 배치 단위로 묶는 옵션입니다. 크기 변화는 공통 ResizeObserver로 다시 계산합니다. 기존 반응형 숨김과 지정된 본문 스크롤 소유권을 유지합니다. 화면별 예외 CSS와 새 `!important`는 없습니다.

상황판의 순서는 기존 모바일·중요도 순서인 만족도 → 출전 계획 → 관계 → 세력 구도 → 성격·관계입니다. 엔진·저장 소스는 수정하지 않았고, 엔진 산출물은 main 원본과 바이트 단위로 같습니다. 배치 함수를 반복 호출한 전후 저장 JSON 동일성, 짧은 패널 묶기와 내용 확장 후 DOM 순서도 검사했습니다.

## 검증

공백 측정은 별도 브라우저 컨텍스트로 격리했습니다. 기존 검사에서 1920px 점검 후 높이를 860px로 복원하던 부분은 지정한 768px로 복원하도록 고쳤습니다. 앞선 기능 검사의 확인창과 필터 상태도 최종 캡처에 이어받지 않습니다.

- 빌드(HTML·엔진), check-static(최상위 선언 14,498개) 통과했습니다.
- 새 게임 전체 상태·주 난수 동일성 검사를 통과했습니다. `BASE_ENGINE=/tmp/ui-gaps-main-engine.js node tools/check-same-output.cjs`도 시드 11·22·33의 개막 후 40일까지 5단계 저장 해시·주 난수 호출 수·다음 값이 모두 같아 `PASS same output`을 출력했습니다. 제외 필드 추가나 기준 파일 재작성은 없습니다.
- 전체 check-ui 최초 실행의 14건 중 기존 기능 오류 10건은 변경 전 main에서도 같은 검사 항목으로 재현됐습니다. 나머지 공백 4건은 보완 후 전용 재검사로 확인했습니다. 전체 기존 기능 검사는 반복하지 않았습니다.
- `UI_GAPS_ONLY=1 W=1366 H=768 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-ui.js`: 269경로 통과했습니다.
- `UI_GAPS_ONLY=1 W=390 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-ui.js`: 248경로 통과했습니다.
- PC 페이지 스크롤 없음, 모바일 가로 넘침 없음, 긴 이름·여러 탭·넓은 표·열린 메뉴를 확인했습니다.
- `ONLY="12-11"`: 128/129 통과했습니다. 견제 강화의 도루 난수 검사 1건은 main 엔진과 원본 검사 파일로 동일한 오류(`1211/3/421/422/422`)를 재현했습니다. 엔진은 수정하지 않았습니다.
- `ONLY="11-09b"`: 33/34 통과했습니다. 해외 리그 검사 1건은 main의 원본 검사에서도 `ovsPlateFixture is not defined`로 동일하게 실패했습니다. 해당 시나리오는 준비 함수 누락으로 검증되지 않았으며 기존 엔진·저장 코드는 변경하지 않았습니다.

main 재현 오류 항목: 관계도 숫자 의미, 홈 예산 타일, 코치 승격 버튼, 선수 비교, 분석 출처 문구, 다년 계약 도장, 선수 분석 카드 수·범위 설명, OPS 규정 필터, 패치 노트 닫기입니다. 이번 작업 범위인 배치 이외의 기능은 수정하지 않았습니다.

추가 상태 비교: 정상 상태와 위상 정보 누락 상태 모두 main과 전체 저장 JSON 및 다음 주 난수 값이 같았습니다. 읽기 중 주 난수 소비는 0회였습니다. 세 줄 경계의 패널 묶기와 저장 불변성도 통과했습니다. `tools/check-ui-panel-observer.cjs`에서 유휴 시 재배치 중지, 내용 확장 재배치, 숨김·다시 표시, 투명 열의 숨김 보존도 통과했습니다. `tools/check-ui-panel-state.cjs <main HTML>`로 재현할 수 있습니다.

## 재현

```sh
HTML=/tmp/ui-gaps-pristine.html PHASE=before node tools/lib/ui-gap-audit.cjs
UI_GAPS_ONLY=1 W=1366 H=768 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-ui.js
UI_GAPS_ONLY=1 W=390 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-ui.js
```

수정 전 HTML은 같은 빌드의 변경된 UI/CSS 본문만 origin/main 원본으로 치환하고 추가 공통 모듈을 제거해 만들었습니다. 모든 치환 전 본문이 산출물에 정확히 포함되는지 확인했습니다. 신규 엔진 산출물 전체도 이 main HTML에 그대로 포함되는 것을 확인했습니다. 캡처는 지정된 docs 경로에만 커밋하며 index.html·dist는 커밋하지 않습니다.
