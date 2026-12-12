# 공용 UI 규칙 정리

기준은 `origin/main`의 `75ad16263`입니다. 수정 단위는 화면 전환 탭, 도움말, 버튼, 행 높이, 표의 스크롤입니다.

## 조사 및 적용

| 부품 | 화면과 기존 코드 | 해당 규칙 | 적용 |
| --- | --- | --- | --- |
| 도움말 | 선수단과 영입 화면에서 `23_trade_compare.js`의 `markHints`가 일반 설명을 아이콘으로 바꿨습니다. | 1, 2, 3 | 정리한 패널은 본문에 문구를 표시합니다. 선수단의 정렬 설명만 제목 옆 명시적 도움말을 사용합니다. 선수 상세의 표 내부도 자동 변환 대상에서 뺐습니다. |
| 화면 전환 | 선수단의 야수·투수, 선수 상세의 `.ptabs`와 PC `.pf-subtabs`, 외국인 영입의 `.tf-q`·`.fr-ty`와 후보·스카우트 센터 전환이 다른 모양을 사용했습니다. | 5, 7, 10 | 모두 `.ui-switch` 밑줄 탭을 사용합니다. 기존 버튼의 순서·문구·동작과 상단 및 사이드 메뉴 배열을 유지했습니다. |
| 버튼 | 외국인 후보의 `.fr-act`·`.smk-vw`와 단장 일정의 `.gpl-eb`가 26·28·40px 크기를 다시 지정했습니다. 선수단 일부 버튼은 32px로 높이를 고정했습니다. | 4, 7 | 공용 버튼과 필터 크기를 적용하고 화면별 높이 제한을 제거했습니다. |
| 선수 목록 행 | `04_squad.css`의 선수단 표 셀은 34·40px, 구분행은 22px 높이를 강제했습니다. 무적 선수의 빈 상태는 140px였습니다. | 6, 7, 10 | 글자와 사진의 높이, 셀 여백으로 높이가 정해집니다. |
| 표 스크롤 | 무적 선수는 `.free-list`에 별도 높이와 스크롤을 두고, 좁은 화면은 상위 컨테이너를 스크롤하며 나이·상태 열을 숨겼습니다. | 3, 8, 9, 10 | `.ws-scroll`로 세로·가로 스크롤을 한 영역에 모았습니다. 표 머리글과 첫 열이 고정되며, 휴대폰에서도 모든 열을 가로 스크롤로 볼 수 있습니다. |

조사 명령

```sh
rg -n '!important' src/css
rg -n '(min-|max-)?height:[[:space:]]*[0-9]+px' src/css
rg -n 'markHints|tf-qb|fr-ty|scg-sw|ptabs|rseg|ws-tab-row|fr-act|gpl-eb|free-list' src/ui src/css
```

원래 작업 공간의 추가 조사 항목

| 화면 | 위반 후보 | 후속 적용 지점 |
| --- | --- | --- |
| 리그·재정 등 여러 섹션 | `19_fm_shell.css`의 두 번째 `.seg.itabs`에 28px 및 알약 모양 지정 | 메뉴와 목록 필터의 역할을 확인한 뒤 화면 전환에만 공용 밑줄 적용 |
| 선수 상세의 기존 시즌 표 | `22_full_player_profile.css`의 `.pf-season-table .tw`와 반복 높이 지정 | 상세 시트에서 몸통·표의 스크롤 중복 확인 후 공용 스크롤 사용 |
| 드래프트 후보 목록 | `31_draft_board.js`의 `.tw`에 화면별 머리 높이 및 열 이동 규칙 결합 | 정렬과 열 이동을 유지하며 공용 표에 나눠 적용 |
| 래더·사진 편집 | `01_ladder.css`의 28px 버튼, `86_photo_edit.css`의 40px 버튼 | 표 안 동작과 대화상자의 주 동작에 해당하는 공용 크기 적용 |
| 이관하지 않은 기존 카드 | `markHints`가 문단 스타일을 근거로 계속 변환 | 필수 문구와 보조 설명을 구분하고 해당 카드에서 명시적으로 전환 |

변경한 CSS에서 `!important` 8개와 픽셀 `height`·`min-height`·`max-height` 지정 15개를 줄였습니다. 두 집계는 같은 선언을 각각 셀 수 있습니다.

## 수정 전후 캡처

| 화면 | 1366×768 | 390×844 |
| --- | --- | --- |
| 선수단 | [전](ui-rules-sweep-1213/before-roster-1366.webp) · [후](ui-rules-sweep-1213/after-roster-1366.webp) | [전](ui-rules-sweep-1213/before-roster-390.webp) · [후](ui-rules-sweep-1213/after-roster-390.webp) |
| 선수 상세 | [전](ui-rules-sweep-1213/before-profile-1366.webp) · [후](ui-rules-sweep-1213/after-profile-1366.webp) | [전](ui-rules-sweep-1213/before-profile-390.webp) · [후](ui-rules-sweep-1213/after-profile-390.webp) |
| 외국인 영입 | [전](ui-rules-sweep-1213/before-foreign-1366.webp) · [후](ui-rules-sweep-1213/after-foreign-1366.webp) | [전](ui-rules-sweep-1213/before-foreign-390.webp) · [후](ui-rules-sweep-1213/after-foreign-390.webp) |
| 무적 선수 | [전](ui-rules-sweep-1213/before-free-1366.webp) · [후](ui-rules-sweep-1213/after-free-1366.webp) | [전](ui-rules-sweep-1213/before-free-390.webp) · [후](ui-rules-sweep-1213/after-free-390.webp) |
| 단장 일정 | [전](ui-rules-sweep-1213/before-calendar-1366.webp) · [후](ui-rules-sweep-1213/after-calendar-1366.webp) | [전](ui-rules-sweep-1213/before-calendar-390.webp) · [후](ui-rules-sweep-1213/after-calendar-390.webp) |

## UI 확인

- 다섯 화면에서 메뉴 라벨과 순서를 수정 전후에 대조했습니다. 1366×768에서 문서의 세로 스크롤이 없었고, 390×844에서 문서의 가로 넘침이 없었습니다.
- `check-mobile-cols-1212.cjs`는 열 설정, 터치 조작, 필터 상태, 포커스 복귀를 확인했습니다. `check-player-tabs-1127.cjs`는 선수 상세의 탭 진입과 본문을 확인했습니다.
- `check-calendar-plans-1119.cjs`는 단장 일정 취소·취소 범위·자동 잡기를 확인했습니다. `check-foreign-market-1124-ui.cjs`는 실제 외국인 관찰·문의·협상·계약을 확인했습니다.
- `check-free-agent-workspace.cjs`는 후보 필터·정렬·계약·선수 상세 복귀와 스크롤 위치 복원을 확인했습니다. 새 표 래퍼에는 세로 스크롤, 모바일 가로 스크롤, 머리글·이름 열 고정과 모든 열의 접근성을 검증하는 판정을 적용했습니다.
- 구형 `check-roster-ux-1123.cjs`의 모바일 페이지 넘김 실패는 현재 가로 스크롤 구조를 사용하는 기준 main에서도 재현됐습니다. `check-tab-row-stable-1204.cjs`는 양쪽에서 716개 중 같은 22개가 실패했습니다.

빌드와 정적 검사가 통과했습니다. 규칙 검사 `ONLY="12-11"`은 133개, `ONLY="11-09b"`는 36개가 모두 통과했습니다.

`check-same-output.cjs`에서 main과 시드 3개를 개막 40일째까지 비교했습니다. 각 시드의 5단계 결과와 메인 난수가 모두 일치했습니다. 새 게임 전체 상태도 일치했고 엔진 빌드의 SHA-256도 동일했습니다.
