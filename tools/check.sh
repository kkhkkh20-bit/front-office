#!/usr/bin/env bash
# 프런트타임 전체 점검: 고친 뒤 커밋·배포 전에 한 번 돌린다.
#   1) 빌드  2) 문법  3) 정적 점검(이름 충돌·초기화 전 사용)  3-2) 규칙 점검(버그 재현 시나리오)  3-3) 능력치 반영(능력치마다 맡은 기록이 움직이는지)  4) 장기 시뮬(시드 2개 + 바쁜 단장 1개, 불변식 검사 포함)  5) 화면 점검(넓은 화면·휴대폰)
# 사용: bash tools/check.sh        빠르게(시뮬 1시즌·화면은 시즌 준비만): QUICK=1 bash tools/check.sh
set -uo pipefail
cd "$(dirname "$0")/.."
# CI partitions only the existing Node invocations. Unset keeps the local command unchanged.
if [ "${CHECK_BROWSER_SHARD+x}" = x ]; then
  command node tools/lib/check-command-shard.cjs --validate || exit 1
  node(){ command node tools/lib/check-command-shard.cjs "$@"; }
fi
fail=0
step(){ echo; echo "== $1"; }
step "빌드"; bash build.sh || exit 1
step "모듈·빌드 계약"; node --test tools/test/*.test.cjs || fail=1
step "문법"; node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const s=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');new Function(s);console.log('문법 OK')" || fail=1
step "정적 점검"; node tools/check-static.js || fail=1
step "관리 화면: 닫기·철회·미확인 경기·실전 회복"
node tools/check-medical-recovery-visible-1121.cjs || fail=1
node tools/check-management-ui-reference-1121.cjs || fail=1
if [ "${SKIP_RULE_CHECK:-0}" != "1" ]; then
  step "규칙 점검(결과가 맞는지)"; node tools/check-logic.js || fail=1
fi
step "개인 활동·시설·해외연수·저장 규칙"; node tools/check-feature-rules.cjs || fail=1
step "개인 인맥·단장 교체·상황별 면담 규칙"; node tools/check-career-rules.cjs || fail=1
step "커뮤니티·시즌 행사·FA 만료·자동 지명 규칙"; node tools/check-community-rules.cjs || fail=1
step "독립 감사: 레거시·훈련·결번/상품·미디어·약속/위임"
for audit in legacy training family media-day promises; do
 node "tools/check-audit-${audit}.cjs" || fail=1
done
END=2029; [ "${QUICK:-0}" = "1" ] && END=2027
step "상대 트레이드 제안·투구폼 저장"; node tools/check-offer-review.cjs || fail=1
step "첫 접속·초기 파일 분리"; node tools/check-startup.cjs || fail=1
step "새 게임 구단 고르기: Worker로 리그 만들기·구단/순번 순서·같은 세계(11-21)"; node tools/check-fd-setup-1121.cjs || fail=1
step "계속·날짜 표시·스카우트 위임"; node tools/check-continue.cjs || fail=1
step "동기·분할 진행 결과 일치"; node tools/check-advance-steps.cjs || fail=1
step "캘린더 기간·실제 진행·중도 중단"; node tools/check-calendar-progress.cjs || fail=1
step "시즌 말 국내 선수 보충"; node tools/check-roster-recovery.cjs || fail=1
step "인원 부족 안내·국내 선수 계약·경기 재개"; node tools/check-roster-recovery-ui.cjs || fail=1
step "AI 구단 자동 영구결번"; node tools/check-ai-retired-numbers.cjs || fail=1
step "전 구단 영구 연대기·인사·이적·시설·개인 기록"
for audit in archive executives staff-history player-history facilities-history records; do
 node "tools/check-club-${audit}.cjs" || fail=1
done
step "구단 소유권·인물 승계·발생 간격"
for audit in ownership ownership-people ownership-frequency ownership-ui; do
 node "tools/check-${audit}.cjs" || fail=1
done
step "전력분석원 정원·보강 요청"; node tools/check-analyst-capacity.cjs || fail=1
step "감독 요청·약속의 실제 이행 조건"
for audit in dialogue event promises; do
 node "tools/check-manager-${audit}-conditions.cjs" || fail=1
done
step "커뮤니티 제보: 일괄면담·성장·척도·급매·목록·읽기"
node tools/check-bulk-talk.cjs || fail=1
node tools/check-bulk-relations-ui.cjs || fail=1
node tools/check-young-development-feedback.cjs || fail=1
node tools/check-coach-display-scale.cjs || fail=1
node tools/check-trade-listing-feedback.cjs || fail=1
node tools/check-free-agent-workspace.cjs || fail=1
node tools/check-inbox-reading-feedback.cjs || fail=1
node tools/check-feedback-trade-tap-20261115.cjs || fail=1
step "검수 126~157: 결산·시상 성과의 주인·업적 조건·통산·구장 재정·개인 활동"; node tools/check-feedback-126157.cjs || fail=1
step "PR #4 이식: 단장 재임 구간·사장 제안·구단별 훈련 방침·위임 메일"; node tools/check-pr4-port.cjs || fail=1
step "기사 본문·댓글·발행 당시 맥락 일치"
node tools/check-news-comment-context.cjs || fail=1
node tools/check-news-comment-boundaries.cjs || fail=1
node tools/check-news-comment-context-ui.cjs || fail=1
step "개인 인맥·선수 은퇴·지도자 경력 관계 계승"
for audit in personal-network personal-network-boundaries personal-network-ui; do
 node "tools/check-${audit}.cjs" || fail=1
done
step "코치 구단 지원 연수·성장·잔류 선호"
for audit in training training-loyalty training-boundaries training-ui; do
 node "tools/check-coach-${audit}.cjs" || fail=1
done
step "주간 훈련 계획·코치 특별 훈련 요청(카드·메일 승인·390px/PC)"; node tools/check-training-plan-1127.cjs || fail=1
step "투타겸업·이도류(능력 토글·타격 기록·진로 메일·390px/PC)"; node tools/check-two-way-1127.cjs || fail=1
step "후속 50건·연수/계약 경계 검증"
for audit in sister camp records operations boundaries; do
 node "tools/check-feedback-${audit}-20261110.cjs" || fail=1
done
step "추가 검수 63–95: 저장·관찰·학교·시장·기록·동행"
for audit in draft-data scouting schools staff-market records ownership ui coach-layout; do
 node "tools/check-feedback-${audit}-6395.cjs" || fail=1
done
step "추가 검수 96–125: 저장·중계·연기·퓨처스·병역·기록 보존"
for audit in save broadcast spoiler match futures military archive links; do
 node "tools/check-feedback-${audit}-96125.cjs" || fail=1
done
step "캠프 예약 표시·경기 수 선택"; node tools/check-feedback-camp-ui-20261110.cjs || fail=1
step "검색표 잠재력 반별·글리프 높이"; node tools/check-rating-stars-tables.cjs || fail=1
step "타 구단 공개 프로필·통산 기록·연대기·재정 장부"; CLUB_PROFILE_HTML="$PWD/index.html" node tests/tools/check-club-profile-ui.cjs || fail=1
step "3경기 진행·중계 선택"; node tools/check-match-entry.cjs || fail=1
step "홈 카드·반응형·페이지"; node tools/check-home-fit.cjs || fail=1
step "터치 기기·날짜 효과·실제 조작"; node tools/check-touch.cjs || fail=1
step "선수 카드·모바일 읽기·검색 공간·파일 불러오기"; node tools/check-experience.cjs || fail=1
step "저장 실패 뒤 다시 저장·보조 저장소 위치 표시"; node tools/check-save-failure.cjs || fail=1
step "본문 없는 슬롯 삭제·덮어쓰기·되살리기, 큰 저장 여러 개(카페 11-21)"; node tools/check-save-orphan-1121.cjs || fail=1
step "백업 가져오기·슬롯 전환·itch 이전"; node tools/check-save-import.cjs || fail=1
step "다년계약 협상 연도별 지출 줄"; node tools/check-contract-cash-ui.cjs || fail=1
step "기기 옮기기(코드로 저장 옮기기) 화면 왕복"; node tools/check-save-transfer-ui.cjs || fail=1
step "기기 옮기기 A→B→A 왕복(같은 게임 슬롯 비교·바꾸기)"; node tools/check-xfer-roundtrip.cjs || fail=1
step "개인 활동 상대·검색·빠른 설정 변경"; node tools/check-career-review.cjs || fail=1
step "개인 생활 묶음·사비 기부·소식통·지원 시설(11-27)"; node tools/check-gm-spend-facilities-1127.cjs || fail=1
step "인물 이전·다음·연속 면담"; node tools/check-people-navigation.cjs || fail=1
step "사진·소식함·코치 표시·시즌 행사·영구결번"; node tools/check-community-ui.cjs || fail=1
step "전체 구단 영구결번·이직·모바일 이동"; node tools/check-retired-navigation.cjs || fail=1
step "동명이인 기록·이름 링크·통산 순위 구분(카페 11-27)"; node tools/check-homonym-records-1127.cjs || fail=1
step "현재·잠재력 별과 드래프트 별 배치"; node tools/check-player-stars.cjs || fail=1
step "신인 드래프트 지명 간격·남을 확률 계산(카페 11-19)"; node tools/check-draft-pace-1119.cjs || fail=1
step "선수단 정리 모드 실행·종료"; node tools/check-roster-cleanup.cjs || fail=1
step "등번호 정리 창과 정리 모드·뒤로·이동(카페 11-25)"; node tools/check-jersey-modal-1125.cjs || fail=1
step "선수 화면 연봉·연장 협상 입구와 시즌 통계 가로 밀기(카페 11-25)"; node tools/check-player-profile-1125.cjs || fail=1
step "선수 화면 보고서·역사·일대기·계약 업무·선수단 만족도(구단주 11-27)"; node tools/check-player-tabs-1127.cjs || fail=1
step "다른 구단·해외 구단 개요·선수단 탭(구단주 11-27)"; node tools/check-club-views-1127.cjs || fail=1
step "선수 능력 차트 크기·전력 구성 불펜 전원·부상 탭(카페 11-27)"; node tools/check-profile-depth-injury-1127.cjs || fail=1
step "카페 11-28 제안(최근 경기별 기록·코치 보직·유니폼 판매·팬 게시판 여론)"; node tools/check-cafe-1128.cjs || fail=1
step "병역 관리 표의 현재 능력·잠재력 열과 정렬(카페 11-26)"; node tools/check-military-page-1126.cjs || fail=1
step "3군(잔류군) 태그: 선수 명단·선수 창·직원 화면 담당 표시(구단주 11-25)"; node tools/check-third-squad-1125.cjs || fail=1
step "타구 분석·2차 수비: 선수 창 탭·기록 수비 표·리그 순위표(구단주 11-26)"; node tools/check-def-stats-1126.cjs || fail=1
step "긴 대화·관전 보고·읽기 위치"; node tools/check-reading-navigation.cjs || fail=1
step "트레이드 제안 카드 레이아웃"; node tools/check-trade-layout.cjs || fail=1
step "트레이드 선수별 반응 힌트(카페 11-23)"; node tools/check-trade-hint-1123.cjs || fail=1
step "공통 글꼴·패널 정렬"; node tools/check-design-system.cjs || fail=1
step "표·목록 내부 스크롤"; node tools/check-workspace.cjs || fail=1
step "전체 업무 화면·하위 모드·필터 공간"; node tools/check-workspace-space.cjs || fail=1
step "PC 전체 화면 높이"; node tools/check-desktop-fit.cjs || fail=1
step "화면 비율(휴대폰 세로·가로·태블릿·PC·대형 화면)"; node tools/check-viewport.cjs || fail=1
step "능력치 반영"; node tools/check-sens.js || fail=1
step "장기 시뮬"; export STRICT=1; SEED=7 node tools/check-sim.js $END || fail=1
[ "${QUICK:-0}" = "1" ] || { SEED=21 TEAM=2 node tools/check-sim.js $END || fail=1; SEED=3 ACT=1 node tools/check-sim.js $END || fail=1; }
step "화면 점검(넓은 화면)"; node tools/check-ui.js || fail=1
step "화면 점검(휴대폰)"; W=390 QUICK=1 node tools/check-ui.js || fail=1
step "노트북 배치·상세 이동"; node tools/check-layout.cjs || fail=1
step "경기 대시보드·재생 기록"; node tools/check-match.cjs || fail=1
step "중계 정보(카드·점수판·해설)"; node tools/check-cast-info.cjs || fail=1
step "창단구단 실사 사진·인물/소속·PC/휴대폰"
node tools/check-face21-photo-recolor-1124.cjs || fail=1
node tools/check-face21-photo-resolver-1124.cjs || fail=1
node tools/check-face21-photo-ui-1124.cjs || fail=1
node tools/check-staff-photo-hd-1124.cjs || fail=1
node tools/check-coach-photo-pool-1126.cjs || fail=1
node tools/check-staff-photo-controls-1126.cjs || fail=1
node tools/check-scout-photo-1127.cjs || fail=1
node tools/check-portraits27-1127.cjs || fail=1
node tools/check-roster-photo-controls-1127.cjs || fail=1
node tools/check-foreign-photo-1124.cjs || fail=1
node tools/check-foreign-photo-pool-1126.cjs || fail=1
step "중계 얼굴(시트 늦게 도착)"; node tools/check-cast-face-redraw-1119.cjs || fail=1
step "중계 수비 연출(타구 자리·처리 야수)"; node tools/check-cast-fielding.cjs || fail=1
step "사이트 배포·파일 크기·3D 재시도"; node tools/check-site.cjs || fail=1
step "인게임 동작·이름·수비·전광판"; node tools/check-gameplay.cjs || fail=1
step "래더 감독 모드(직접 운영·작전·재실행·결과 제출, PC/휴대폰)"; node tools/check-ladder-manager-1125.cjs || fail=1
step "3D 경기장·동작·오프라인"; node tools/check-match3d.cjs || fail=1
step "계약 금액 직접 입력"; node tools/check-contract-input.cjs || fail=1
step "계약 조항 화면(포스팅 허용·트레이드 승계)"; node tools/check-contract-clauses-1121.cjs || fail=1
step "3D 상태·공 연결·메모리"; node tools/check-match3d-state.cjs || fail=1
step "3D 플레이 리뷰·시선·릴리스"; node tools/check-match3d-review.cjs || fail=1
step "공별 중계·투구판"; node tools/check-pitches.cjs || fail=1
step "모바일 메뉴·트레이드·코치 보직 버튼"; node tools/check-mobile-workspace.cjs || fail=1
step "카페 11-19: 홈 화면 추가·전체 화면, 플레잉코치 항목, 잠재력 고르기, 일정 일괄 취소"; node tools/check-ui-cafe-1119.cjs || fail=1
step "카페 11-20: 선수단 정원 칸(지금·다음 개막·내역)과 FA 화면 한 줄 요약"; node tools/check-roster-count-ui-1120.cjs || fail=1
step "사용자 11-21: 교체할 수 없는 기간 외국인 방출 경고·취소"; node tools/check-critical-warn-1121.cjs || fail=1
step "카페 11-19 표시: 트라이아웃·엔트리 꼬리표·별, 90점대 색 구간, 능력 칸 정렬, 병역 현황, 이적 시즌 합계"; node tools/check-ui-display-1119.cjs || fail=1
step "카페 11-19: 소식함 보낸이·읽지 않음 필터, 아마추어 전 학년 목록·쪽 나누기·자동 관심"; node tools/check-inbox-amateur-1119.cjs || fail=1
step "카페 11-19: 단장 일정 줄마다 취소·시즌 끝까지·매주 자동 잡기·관심 선수 학교"; node tools/check-calendar-plans-1119.cjs || fail=1
step "카페 11-19: 신인 드래프트 화면(건너뛰기 확인 창·안내 글·머리글 배경·집중 모드)"; node tools/check-draft-screen-1119.cjs || fail=1
step "카페 11-21: 맡긴 일 되돌리기(소식함·스태프 카드·위임 알림)"; node tools/check-deleg-undo-1121.cjs || fail=1
step "카페 11-21: 아시아쿼터 후보 외국인 슬롯 영입 선택(390·1366)"; node tools/check-asia-slot-1121-ui.cjs || fail=1
step "카페 11-21: 신인 드래프트 후보 표 현재 능력 추정"; node tools/check-draft-cur-1121.cjs || fail=1
step "직원 카드·관계·희망 보직"; node tools/check-staff.cjs || fail=1
step "결재 키 입력·상세 복귀 리뷰"; node tools/check-review.cjs || fail=1
step "모든 상세 화면 상단바"; node tools/check-topbar.cjs || fail=1
step "면담 본문·셸 유지"; node tools/check-meeting.cjs || fail=1
step "소식함 완료·기한·지난 업무"; node tools/check-inbox.cjs || fail=1
if [ "${LONG_PLAY:-0}" = "1" ]; then
 step "실제 조작으로 휴대폰·태블릿·PC 한 시즌"; node tools/check-season-playthrough.cjs || fail=1
fi
step "연수·의료 에셋 실제 연결"; node tools/check-operations-art.cjs || fail=1
step "해외 리그 허브·리그별 기록·역대 화면"; node tools/check-ovs-hub-1121.cjs || fail=1
step "해외 선수·구단 카드·공개 정보·장식 사진 설정"; node tools/check-overseas-cards-ui.cjs || fail=1
step "해외 리그 전체 선수단·스카우트 경계·선수 카드"; node tools/check-overseas-league-rosters-1123.cjs || fail=1
step "해외 선수단 카드·한국행 의향·관찰·문의"; node tools/check-foreign-scouting-1125.cjs || fail=1
step "구단주 11-26: 해외 리그 선수 전체 선수 정보 화면(탭·스카우트 범위·Esc 복귀)"; node tools/check-overseas-profile-1126.cjs || fail=1
step "구단주 11-26: 선수단 하위 탭 중립색 선택 표시·업데이트 소식 창 지난 패치노트"; node tools/check-ui-owner-1126.cjs || fail=1
step "구단주 11-26: 스쿼드 지위·불만 단계·면담 약속 선택지(1366·390)"; node tools/check-squad-status-1126.cjs || fail=1
step "구단주 11-27: 위상(동의·실제·목표·미래)·출전 시간 표·선수 상황판(1366·390)"; node tools/check-squad-status-1127.cjs || fail=1
step "카페 464: 포스트시즌 엔트리 시리즈마다 변경 가능·시리즈 중 잠금 표시(1366·390)"; node tools/check-ps-entry-464.cjs || fail=1
step "구단주 11-26: 재정 보고서·대출·약정 지출 화면(1366·1024·390)"; node tools/check-finance-1126.cjs || fail=1
step "카페 449: 휴대폰 뒤로 가기는 게임 안에서 뒤로(창 닫기·이전 화면), 갈 곳이 없으면 한 번 더 눌러 종료"; node tools/check-back-button-1126.cjs || fail=1
step "구단주 11-26: FA 레이즈 시장(관심 구단·최고 공개 조건·남은 기간·관심 등록·제시·레이즈·포기, 1366·390)"; node tools/check-fa-raise-1126.cjs || fail=1
step "카페 건의·구단주 11-27: 꼴찌팀으로 시작(단장 취임 선택·예상 꼴찌·구단 설정 표시, 1366·390)"; node tools/check-weak-start-1127.cjs || fail=1
echo
if [ $fail = 0 ]; then echo "전체 점검: 통과"; else echo "전체 점검: 실패 — 위 내용을 확인하세요"; fi
exit $fail
