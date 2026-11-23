# 관리 화면 정리·상단 통합검색·선수 상태

사용자 제공 OOTP/FM 선수단 화면과 상태 아이콘 시트를 참고한 실제 UI 구현이다. 기존 데이터와 경기에 쓰는 수치를 변경하지 않는다.

- 정원 상세는 접어 두고 현재/다음 개막/한도 한 줄을 유지한다. 중복 정식 인원을 제거한다. 스태프 시장은 위쪽으로 당기고 이동 소식·역할 설명은 펼쳐 본다.
- 공통 목록 조건을 native select로 바꾼다. 선수단의 목록/상세는 한 선택기로 통합하고 열 구성도 드롭다운으로 고른다. 휴대폰은 한 줄을 가로로 넘겨 목록 높이를 확보한다.
- 게임의 개별 이름 검색은 상단 중앙 통합검색으로 모은다. 휴대폰은 검색 아이콘으로 연다. 선수(은퇴·드래프트·저장된 해외 후보 포함), 재직 스태프와 저장된 채용 후보, 구단과 메뉴를 조회한다. 이름 대신 안정된 ID로 이동한다.
- 검색은 현재 저장에 이미 존재하는 대상을 읽는다. 검색을 위해 시장·해외 세계를 생성하거나 서버 조회를 하지 않는다. 타이핑은 결과 DOM만 갱신한다. 다른 슬롯을 읽으면 검색 상태를 초기화한다. 이름 편집·코드 입력·관리자 서버 운영 조회는 검색 제거 대상이 아니다.
- 사기(0~100)는 방향 아이콘, 실제 컨디션(-5~+5)은 열린 링, 피로(0~100)는 분할 막대로 표시한다. 별도 경기력 수치를 만들지 않는다. 비정상 컨디션은 정보 없음으로 표시한다. 상대 구단의 비공개 상태는 숨긴다.
- 표의 사진을 28px로 줄이고 PC 행 약37px·휴대폰42px로 구성한다. 휴대폰은 이름 아래 포지션과 첫 열 묶음의 현재 능력·컨디션·피로를 함께 본다. 기존 사용자 열 구성은 유지하며 ‘상태 중심’ 프리셋을 추가한다. 같은 상태 아이콘을 선수 상세 카드에 사용한다.
- 기존 감독 보직 권한, 선수 집계, 비용, 계약, 세이브 스키마, 메인 난수에는 변경이 없다. 신규 UI 기능은 게임 패치노트에 함께 기록한다.

## 검증

수정 전 새 UI 검사에서 드롭다운·중복 보기·통합검색이 없는 상태를 확인했다. 상태 렌더러 검사도 PC/휴대폰에서 각각 실패한 뒤 구현했다.

실제 브라우저 검사: 범위/시즌/포지션/보기/열 프리셋, 구속 정렬, 정확한 선수·코치 후보 ID 이동, 동명이인 키 구분, 결과 없음, Esc, 슬롯 전환, 조회의 G/RNG 불변. 상태 검사: 실제 수치, 경계값, 비정상 값, 상대 구단 비공개, 정렬, 상세 카드, 행 높이와 넘침.

관련 기존 검사: 이름 검색 제거(아홉 화면·일괄 편집), 정원·내역, 스태프 밀도(1440/1720/390/568), 무적 계약·조건·페이지·복귀·웨이버·2차 드래프트(1366/768/390), 설정 입력16개, 슬롯/CSV/보호명단8개, 모듈6개. 실제 로컬 결과는 /workspace/work/roster-dropdown-global-1123/ 에 보관한다.

전체 UI 탐색 검사는 필터·검색 버전에서 통과했다(ui-all-after.log). 처음에는 구속 옵션을 옛 버튼 data-v로 찾는 assertion만 실패해 native option 존재와 실제 투수 정렬을 검사하도록 바꿨다. 새 native 선택 검사가 실제 변경 동작까지 확인한다. 이후 상태 시각화는 전용 PC/휴대폰 검사로 확인하며 최종 결합·GitHub 상태는 PR에 적는다. 진행 중 검사를 통과로 간주하지 않는다.

빌드2종·정적·main 엔진 byte 동일 비교를 수행한다. QUICK/전체 check.sh 및 별도 신규 장기 시뮬은 미실행(UI만 변경). 새 소스를 병합·배포했다고 먼저 보고하지 않는다.

## 변경 파일

핵심: components/54_list_tools.js, shell/01_layout.js·01b_fm_shell.js, players/36_roster_tab.js·72_cosmetic.js, career/57_play_review.js, components/30_card_common.js, players/39_player_sheet.js·58_pot_tier.js. 스태프 밀도: shell/02_work_tabs.js, staff/33_scouting_train.js·34_staff.js. CSS: components/54_list_tools.css, players/04_squad.css, staff/27_staff_cards.css. 패치노트: media/75_patch_notes.js. 이 파일들은 모두 src/ui 또는 src/css 아래다. 테스트·전용 workflow와 생성 index.html을 포함한다.

비교 화면은 동일 엔진·시드·데이터로 main5a84c9fe와 새 빌드를 실행해 생성한다. render-management-comparison-1123.cjs를 사용하며 화면 준비를 기다린 뒤 크기·넘침을 측정한다.

최종 main379 결합: 엔진은 main5a84c9fe와 byte 동일(SHA256 be07463e37cf5723e75b2f59b917229c67b838d66da0b9da7986e0fd4331e36d). 결합 후 상태16조건·필터/통합검색40조건·개별 이름 검색 제거를 다시 확인했다. 비교 측정: PC 정원57→32px, 표 시작315→250px, 행53→37px. 휴대폰 정원40→32px, 행44→42px이며 필터를 상시 표시해 표 시작은302→359px이다. 전체 페이지 가로 넘침은 없다.

통합검색 입력 추가 회귀: native 타이핑 전 redraw와 실제 input 이벤트 중 redraw를 PC/휴대폰에서 수정 전4실패로 재현했다. 현재 화면·게임·검색 세대가 같을 때만 입력값/초점/선택 범위를 보존한다. 슬롯 전환 후 옛 input 이벤트는 새 검색을 열 수 없다. 검색10조건이 통과했고 기존 단장 입력16개를 다시 확인한다. UI만 수정하며 기존 gpFocus 처리와 분리한다. 전용 workflow는 같은 PR의 낡은 실행만 취소하며 최신 실행의 검사를 줄이지 않는다.
# CI follow-up, 2026-11-23

PR #390 at 892f631c failed its dedicated job on 390px second-draft name typography. Its common browser checks also exposed roster title alignment and 568x320 panel overflow; obsolete tests still targeted removed name inputs and filter buttons. The fixes retain the existing font, overflow, pagination, ordering, touch-guard and RNG assertions: names use the 16px design step, roster cells align at 12px, status text stays at least 12px, and low landscape filters share one swipe row. Native select tests replace only the removed controls. The coach-list test retains its original scenario name/seed and verifies stale name queries cannot hide candidates.

Main c9af4995 was normally merged. Engine sources match main exactly and the compiled engine SHA-256 is 824b8dcf4fdc1891207ade85229653f4afbef357402afa0c8dd6fdeb15ec2847. Main already corrected the #957 fixture; its unchanged assertion now passes. Current local receipts are in /workspace/work/pr390-ci-fixes-1123/. New-head GitHub CI and production deployment must be verified separately; earlier CI failures are not passes.
