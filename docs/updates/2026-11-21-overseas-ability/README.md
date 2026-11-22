# 해외 리그 · 선수 능력 카드 비교

[전후 화면 열기](preview.html)

해외 선수 카드에 실제 저장된 개별 능력의 스카우트 추정 범위를 추가했습니다. 야수는 컨택·파워·선구안·주루·수비, 투수는 구위·제구·스태미나입니다. 종합점수에서 개별 수치를 만들어내지 않습니다. 관찰 지식이나 저장된 능력이 부족한 칸은 `미확인`으로 표시합니다.

왼쪽 메뉴와 모바일 전체 메뉴에 `해외 리그`를 따로 두고, 기본 화면은 MLB·트리플A·NPB·CPBL·멕시코리그의 `리그별` 화면으로 변경했습니다. KBO 출신 선수는 보조 탭에 남깁니다. 기존 `league:ovs` 진입과 선수·구단·과거 기록·뒤로 이동·관찰·영입 문의를 유지합니다.

## 수정 범위

- `src/ui/league/16e_overseas_cards.js`, `src/css/league/55_overseas_cards.css`: 저장된 능력과 기존 해외 스카우트 오차를 사용한 능력 카드. 일부 필드가 없는 옛 카드의 표시 보정.
- `src/ui/league/16b_ovs_league.js`: 리그별 화면을 기본 탭으로 배치.
- `src/ui/shell/03_menu.js`, `src/ui/shell/01b_fm_shell.js`, `src/ui/shell/01_layout.js`, `src/ui/runtime/00_core.js`, `src/ui/actions/40_actions.js`: 독립 메뉴·제목·경로·구형 진입 호환. 야인 상태에서도 열람 가능.
- `.github/workflows/overseas-ui.yml`: 관련 경로에 한정한 추가 GitHub UI 점검. 기존 전체 검사·보호 설정은 변경하지 않음. YAML 파싱·8단계·read-only 권한 로컬 확인 통과.
- `tools/check-overseas-abilities-ui.cjs`: 실제 브라우저에서 능력 카드·지식 제한·옛 저장·독립 메뉴·메인 난수/상태 불변 점검.
- `index.html`: 재빌드 결과.

기존 해외 카드의 심층 보고서는 `wpsExpand()`로 임시 전체 선수를 만들어 투타·구종을 표시했습니다. 이 카드의 임시 선수 생성 호출을 제거했습니다. 저장된 개별 능력만 추정하며, 세계 선수 목록의 기존 보고서 함수는 변경하지 않았습니다.

## 검증

기준 main: `e011fbf971952aa7b844e9f29c3ef4f92ba6b0ce`.

- 변경 전: 새 회귀가 `Overseas player card must contain individual abilities`로 실패. 기존 카드 회귀 1440·1024·390px 통과, 정적 검사 통과.
- 최종 집중 회귀 1440·390px 통과: 야수·투수·후보·정보 제한·누락 필드·실제 메뉴 클릭·옛 경로·야인 열람·상태/캐시/메인 난수 불변·툴별 독립성·넘침/PC 페이지 스크롤 검사.
- 기존 카드·구단·과거 시즌·뒤로 이동·관찰·정보 제한·장식 사진 회귀 1440·1024·390px 통과.
- 기존 해외 허브 1280·390px 통과: 5개 리그 × 순위·주요 선수·기록·역대, 구형 탭·구단 링크·카드, PC 페이지 스크롤·모바일 가로 넘침.
- 빌드 2종 통과. 엔진은 기준 main과 바이트 동일, SHA256 `bb8d1f2a07bde9aecf754f3ba947701b9973a7a7c5396b9a3b7d0908174c354c`.
- 전후 캡처는 동일 시드의 실제 1440×900·390×900 렌더링입니다.

로그: `/workspace/work/overseas-ability-1121/`의 `repro-ability-before.log`, `abilities-verified.log`, `cards-final.log`, `hub-final.log`, `build-final.log`, `static-final.log`, `engine-parity.log`.

QUICK/전체 규칙 검사, 별도 장기 시즌 시뮬레이션, GitHub Actions, 운영 배포는 미실행입니다. 엔진·규칙·저장 형식은 수정하지 않았으며 이번 검증은 관련 UI와 빌드에 한정합니다. 푸시·병합·배포하지 않은 비교용 브랜치입니다.
