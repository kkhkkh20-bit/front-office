# 공통 UI 규칙 적용 · 12월 13일

기준은 `origin/main`의 `75ad16263`입니다. 홈, 리그 통계, 야구 갤러리, 뉴스 허브, 의료, 스태프 시장의 기존 문구와 동작을 유지합니다. 왼쪽 메뉴와 내비게이션, 패치 노트, 게임 엔진, 저장 형식은 변경하지 않았습니다.

## 조사와 조치

|화면|찾은 코드와 문제|규칙|공통 처리|
|---|---|---|---|
|표 전체, 이번 적용 패널|23_trade_compare의 markHints가 표 안 p.small, .muted와 설명이 섞인 행을 접고 자동 아이콘을 붙임|1·2·3|표·그리드와 적용 패널은 변환 대상에서 제외합니다. 작성자가 넣은 열 설명과 도움말은 유지합니다.|
|홈 순위|12_ux_fixes, 30_design_system, 25_home_workspace에서 17·18·20·24px 행, 100% 표 높이, 배지 크기를 중복 지정. homeStandFit이 하위 구단을 숨김|1·3·7·8·9|행 높이를 내용에 맡깁니다. 모든 순위를 남기고 첫 배치에서 우리 구단이 가려진 경우에만 표 내부를 이동합니다.|
|홈 카드|.hw-panel 헤더, .hw-pager, .hw-start 등에서 21~32px 버튼을 각각 적용|4·6|개별 크기를 삭제해 기존 공통 버튼 설정을 따릅니다.|
|리그 통계|.seg.stx-tabs와 표 전용 고정 열, .stx-scroll에서 화면 높이 −240/−340px|5·8·9·10|panelTabs와 ui-scroll을 사용하고 선수 이름은 ui-pin으로 고정합니다. 필터·열 설정 아래 남은 공간만 표가 사용합니다.|
|야구 갤러리|.gal-tabs 전용 테두리와 채움, 24px 말머리, 26px 페이지, 28px 게시판 버튼. 목록과 바깥 패널이 함께 스크롤될 수 있음|4·5·8·9·10|화면 탭, 필터, 페이지 조작을 분리했습니다. 목록과 본문 각 한 곳에서만 스크롤합니다.|
|뉴스 허브|휴대폰 .chips.hub-tabs와 PC .hub-l의 개별 스크롤|5·9·10|휴대폰은 같은 밑줄 탭을 사용합니다. PC는 기존 세 칸을 유지하고 각 목록에 공통 스크롤을 적용합니다.|
|의료|.seg.md-tabs, .md의 화면 높이 −120px, .imt-w의 300px 상한과 탭별 flex 강제 지정|5·8·9·13|위험·부상 표에 공통 머리글과 스크롤을 적용합니다. 짧은 내용이 불필요하게 늘어나지 않게 하고 휴대폰의 부상 카드는 유지합니다.|
|스태프 시장|.subtabs.staff-station-tabs, .smk-b 및 설명 28/40px, .cmk-cur의 화면 높이 −200px, 바깥 카드와 후보 목록의 중복 스크롤|2·4·5·9·10|시장 탭과 필터를 구분합니다. PC에서 도구는 상단에 두고 단일 목록 또는 비교 패널 안에서만 스크롤합니다.|
|통계 열 설정|넓은 표에서 공통 시트 열기와 초점 확인|11·12|기존 시트를 사용하고 열린 상태도 두 해상도에서 검사합니다.|

기존 .seg, .chips, .subtabs, .gal-tabs의 화면 전환을 `panelTabs`로 모았습니다. 현재 탭은 `aria-current="page"`와 밑줄로 표시합니다. 탭과 필터는 별도로 렌더링합니다. 공통 버튼은 기본·밀집·인라인 간격을 사용하며 새 탭과 조작 버튼의 터치 영역은 최소 44px입니다. 다른 화면의 전용 스타일이나 표 밖의 기존 도움말 전체를 일괄 삭제하지 않았습니다.

## 집계 방법

`rg -n '!important|((min|max)-)?height:|overflow(-[xy])?:|tabs|\.btn' src/css`와 `rg -n 'markHints|style="[^"]*height:|class="[^"]*(tabs|btn)' src/ui`로 조사했습니다. 홈 순위의 좌측 정렬과 같은 크기 외 인라인 속성은 그대로 둡니다.

기준과 결과의 CSS를 주석 제거 후 (선택자, 속성, 값) 단위로 대조했습니다. 삭제된 height·min-height·max-height 중 양의 정수 px, 100%, calc 값과 삭제한 !important 선언을 합쳐 **56개**입니다. 한 선언이 두 기준을 만족해도 한 번만 셉니다. 일반 여백, 색, 스크롤, 선택자 교체, 자바스크립트 삭제 줄은 제외했습니다.

|CSS 파일|제거 수|
|---|---:|
|12_ux_fixes / 30_design_system / 25_home_workspace / 65_home_clean_1210|5 + 5 + 24 + 4|
|27b_inj_body_map / 27c_inj_views|4 + 1|
|27_staff_cards / 53_cafe_1202|5 + 1|
|63_gallery_1208 / 73_stats_tables_1212|4 + 3|

## 전후 비교

시드 1212에서 실제 경기 4일을 진행하고 긴 이름과 부상 선수를 넣었습니다. 열 설정을 연 화면도 포함합니다. 의료 세부 탭은 PC에서만 분리되므로 휴대폰에서는 같은 의료 화면으로 확인합니다.

|화면|1366×768|390×844|
|---|---|---|
|홈 순위|[전](ui-rules-sweep-1213/before/home-1366.png) · [후](ui-rules-sweep-1213/after/home-1366.png)|[전](ui-rules-sweep-1213/before/home-390.png) · [후](ui-rules-sweep-1213/after/home-390.png)|
|리그 통계|[전](ui-rules-sweep-1213/before/stats-1366.png) · [후](ui-rules-sweep-1213/after/stats-1366.png)|[전](ui-rules-sweep-1213/before/stats-390.png) · [후](ui-rules-sweep-1213/after/stats-390.png)|
|통계 열 설정|[전](ui-rules-sweep-1213/before/columns-1366.png) · [후](ui-rules-sweep-1213/after/columns-1366.png)|[전](ui-rules-sweep-1213/before/columns-390.png) · [후](ui-rules-sweep-1213/after/columns-390.png)|
|야구 갤러리|[전](ui-rules-sweep-1213/before/gallery-1366.png) · [후](ui-rules-sweep-1213/after/gallery-1366.png)|[전](ui-rules-sweep-1213/before/gallery-390.png) · [후](ui-rules-sweep-1213/after/gallery-390.png)|
|뉴스 허브|[전](ui-rules-sweep-1213/before/hub-1366.png) · [후](ui-rules-sweep-1213/after/hub-1366.png)|[전](ui-rules-sweep-1213/before/hub-390.png) · [후](ui-rules-sweep-1213/after/hub-390.png)|
|부상·신체도|[전](ui-rules-sweep-1213/before/medical-1366.png) · [후](ui-rules-sweep-1213/after/medical-1366.png)|[전](ui-rules-sweep-1213/before/medical-390.png) · [후](ui-rules-sweep-1213/after/medical-390.png)|
|위험 현황|[전](ui-rules-sweep-1213/before/risk-1366.png) · [후](ui-rules-sweep-1213/after/risk-1366.png)|[전](ui-rules-sweep-1213/before/medical-390.png) · [후](ui-rules-sweep-1213/after/medical-390.png)|
|의무실|[전](ui-rules-sweep-1213/before/doctors-1366.png) · [후](ui-rules-sweep-1213/after/doctors-1366.png)|[전](ui-rules-sweep-1213/before/medical-390.png) · [후](ui-rules-sweep-1213/after/medical-390.png)|
|부상 방지·병원|[전](ui-rules-sweep-1213/before/hospital-1366.png) · [후](ui-rules-sweep-1213/after/hospital-1366.png)|[전](ui-rules-sweep-1213/before/medical-390.png) · [후](ui-rules-sweep-1213/after/medical-390.png)|
|감독 시장|[전](ui-rules-sweep-1213/before/market-1366.png) · [후](ui-rules-sweep-1213/after/market-1366.png)|[전](ui-rules-sweep-1213/before/market-390.png) · [후](ui-rules-sweep-1213/after/market-390.png)|
|코치 시장|[전](ui-rules-sweep-1213/before/coach-1366.png) · [후](ui-rules-sweep-1213/after/coach-1366.png)|[전](ui-rules-sweep-1213/before/coach-390.png) · [후](ui-rules-sweep-1213/after/coach-390.png)|
|스카우트 시장|[전](ui-rules-sweep-1213/before/scout-1366.png) · [후](ui-rules-sweep-1213/after/scout-1366.png)|[전](ui-rules-sweep-1213/before/scout-390.png) · [후](ui-rules-sweep-1213/after/scout-390.png)|
|분석원 시장|[전](ui-rules-sweep-1213/before/analyst-1366.png) · [후](ui-rules-sweep-1213/after/analyst-1366.png)|[전](ui-rules-sweep-1213/before/analyst-390.png) · [후](ui-rules-sweep-1213/after/analyst-390.png)|
|의료진 시장|[전](ui-rules-sweep-1213/before/medmarket-1366.png) · [후](ui-rules-sweep-1213/after/medmarket-1366.png)|[전](ui-rules-sweep-1213/before/medmarket-390.png) · [후](ui-rules-sweep-1213/after/medmarket-390.png)|
|연수·경력|[전](ui-rules-sweep-1213/before/career-1366.png) · [후](ui-rules-sweep-1213/after/career-1366.png)|[전](ui-rules-sweep-1213/before/career-390.png) · [후](ui-rules-sweep-1213/after/career-390.png)|

## 검사 기록

- 합친 기준 커밋을 별도 작업 트리에서 빌드했습니다. HTML은 77,418,266 → 77,415,131바이트입니다. 엔진 파일은 바이트 단위로 동일하며 정적 검사에서 최상위 선언 15,058개를 확인했습니다.
- 전후 캡처는 `SW_HTML=/path/to/main/index.html node tools/check-ui-rules-sweep-1213.cjs before`와 `node tools/check-ui-rules-sweep-1213.cjs after`로 만듭니다. 27쌍의 크기와 파일 구성을 확인했습니다. 페이지 넘침, 고정 머리글, 세로 스크롤 중첩, 순위 행, 활성 탭 가시성, 탭 전환, 열 설정 시트 초점, 표의 자동 도움말을 검사했습니다.
- 홈 검사는 1280×600에서 처음에 마지막 행이 표 아래에 있다고 판정했습니다. 예전에는 하위 행 자체를 숨겼습니다. 수정한 검사는 실제 행이 모두 표시 상태이고 마지막까지 스크롤하면 머리글과 마지막 행이 모두 표 안에 있는지 확인합니다. 기존 카드 수와 열 수, 잘림, 페이지 높이 검사는 유지했습니다. 8개 크기 모두 통과했습니다.
- 의료 검사는 사이트 시작 화면에서 대기 시간이 끝나 게임 진입과 공지 닫기를 추가했습니다. 의무실 5자리, 후보, 영입·해임, 코치 시장 검사는 그대로 통과했습니다. 통계 5개 탭과 정렬·필터·고정 열·선수 이동, 갤러리의 게시판·게시글·페이지 전환 검사도 통과했습니다.
- 기본 `node tools/check-same-output.cjs`는 저장소의 예전 기준 파일과 새 게임 해시가 달라 실패했습니다. 시드 11·22·33의 난수 호출 수는 각각 1,518,231회, 1,495,043회, 1,519,135회로 같습니다. 기준 파일은 수정하지 않았습니다. `BASE_ENGINE=/tmp/sw-engine75.js node tools/check-same-output.cjs`로 병합한 main을 직접 비교해 **PASS same output (3 seeds, 5 stages each)**를 확인했습니다. 필드 제외 없이 개막 후 40일까지 비교했습니다.
- 별도 전체 새 게임 비교도 통과했습니다. 주 난수 1,511,372회와 다음 값 0.6247502127662301이 일치합니다. 두 엔진 SHA-256은 `af7989ce5ec4d56ccb14a33f07f3be03ba41ed30e7451d04231eb4428ede353c`입니다.
- 규칙 검사는 필터별로 순차 실행했습니다. 12-08 뉴스 허브, 12-08 커뮤니티, 12-08b 갤러리, 스태프 시장은 각각 1/1, 12-06i는 13/13, 12-09 의무는 8/8, 12-11은 133/133, 11-09b는 36/36 통과했습니다.
