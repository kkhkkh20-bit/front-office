# #349 독립 통합: 선택형 계정과 게스트 저장 보호

최초 기준 main `9c911a07d0e5ca46c8cf756afbbd37924a2e7a3d`, 최종 동기화 main `b16440b127b08d33060cf41791d1e929e1287f39`(#350·#353·#351 포함), 원본 #349 `24f71ba0a8e381ed212b4dcbe720e095e5409ec5`, 브랜치 `codex/google-account-independent-1122`입니다. 원본 이력을 보존하는 정상 병합이며, 이전 18개 묶음의 제품 소스나 병합 이력을 가져오지 않습니다. 공유 검사 준비 수정은 root가 검토한 `4319290ec23370492745434b532d27526127aba1`을 별도로 정상 병합했습니다. 최신 main 동기화가 상속한 #378의 엔진 두 파일은 이미 main인 변경이며 #349 추가 범위가 아닙니다. #349 core/화면/Worker/migration 소스는 동기화 전과 동일합니다.

**Google 로그인은 공개 Client ID가 없어 준비 중입니다. 실제 Google 로그인·운영 계정 두 브라우저 검증은 미실행입니다.** 이 보고서는 로컬 게스트 보호, 모의 Google UI, 실제 Worker를 임시 D1/R2에 연결한 검사 결과를 구분합니다. 운영 설정·D1 마이그레이션·외부 계정 쓰기·ready·원격 병합·배포는 하지 않았습니다. 마지막 main 동기화와 원본 PR 브랜치 정상 push는 사용자가 별도로 승인했습니다.

## 범위와 호환성

- main 대비 제품 변경은 원본 #349의 core/화면/모듈 7개, Worker 4개, `0007_google_login.sql`입니다. 추가 제품 경로는 root가 요청한 게임 내 패치 노트 한 항목뿐입니다. `src/engine`, CSS, assets, `wrangler.jsonc`, Worker 진입 파일의 차이는 없습니다.
- 시작 화면과 저장 설정의 선택형 계정 진입, 계정별 응답·대기 결과·클라우드 목록/판번호 격리, 명시적인 로컬 올리기/클라우드 받기 선택을 유지합니다. Google 스크립트는 클릭 후 유효한 서버 설정이 있을 때만 로드합니다. 구형 서버의 메타데이터 404도 준비 중으로 처리합니다.
- main의 본문 없는 슬롯 복원/삭제/덮어쓰기와 `options.lost` 검사를 보존하고, `options.valid`를 확정 쓰기와 IDB 본문/확정 기록/최종 목록 공개 경계에서 확인합니다. `importText`의 실제 완료를 기다린 뒤에만 클라우드 판번호와 동의를 기록합니다. 옵션 없는 기존 로컬 가져오기 호출도 유지합니다.
- v4 게임 저장 형식은 바꾸지 않습니다. 새 게스트 결과는 같은 익명 기기의 암호학적 영수증으로 재로드 뒤에도 계승합니다. 계정 직접 선택/명시적인 로그아웃은 이를 무효화합니다. 다른 기기로 큐만 복사하거나 다른 계정으로 바뀌면 결과를 자동 계승하지 않습니다. 소유자를 입증할 수 없는 이전 큐는 보관하지만 자동 전송하지 않는 제한이 있습니다.
- Google 준비/취소 중에도 결과 소유권을 보존합니다. 익명 플레이어 생성 전 취소는 늦은 생성을 무효화하면서 기존 게스트 영수증을 유지합니다. 생성 후 대기 중이거나 이미 확인된 결과가 있으면 그 익명 기기를 유지합니다. 결과가 없던 임시 기기는 기존처럼 폐기합니다. 취소 뒤 늦게 온 다른 Google 소유자 응답은 채택하지 않습니다. 이는 Google 로그인 성공 표시나 클라우드 자동 업로드 동의가 아닙니다.
- 로그아웃은 이 브라우저의 토큰/클라우드 동의를 지우고 로컬 게임을 유지합니다. 서버 기기 토큰 폐기는 별도 기기 연결 해제이며, Google 계정 자체를 전역 로그아웃시키지 않습니다.
- 패치 노트 `2026-11-23-guest-account-save` 한 개만 추가했습니다. main의 모든 기존 항목/순서를 보존하며, Google은 서버 설정 전 준비 중이라고 명시했습니다.

## 실행 증거

영수증: `/workspace/work/google-account-independent-1122/`. Node 24.22.1, 실제 로컬 Chromium을 사용했습니다. 브라우저 외부 요청은 로컬 라우트로 처리하고, Worker/D1/R2 검사는 합성 게임과 임시 메모리 저장소만 사용했습니다.

| 검사 | 결과 |
| --- | --- |
| 최종 standalone/engine 빌드 2종 | 통과 (`main-sync-build-standalone.log`, `main-sync-build-engine.log`) |
| 계정·Google·Worker·클라우드·래더·기기전송 unit | 99/99, 0 건너뜀 (`main-sync-unit.log`) |
| 모듈·공용 계산·결정적 빌드/로드 계약 | 최신 main 동기화 후 6/6 통과 (`main-sync-modules.log`) |
| 정적 선언 | 9131개 통과 (`main-sync-static.log`) |
| 저장 실패 / 슬롯 / 확장 저장소 | 31개 / 슬롯 항목과 추가 회귀 / 16/16 통과 (`save-failure.log`, `save-slots.log`, `save-store-final.log`) |
| 실제 브라우저 GIS 모의 UI | 10모드 × 1366/390px 모두 통과 (`gis-final-*.log`) |
| Google 미설정 게스트 저장·재로드·이어하기·결과 귀속 | 최신 main 동기화 후 1366/390px 재통과 (`main-sync-disabled-guest.log`) |
| 실제 Worker + 임시 D1/R2 두 기기 저장 | 23요청, 미설정/올리기/받기/409 선택/복구/기기목록 통과 (`cloud-local-worker-e2e.log`) |
| IDB 본문/확정 기록 중 계정 변경 | 최종 2/2 통과 (`idb-races-final.log`) |
| 기존 가져오기 / 일반 IDB | 통과 (`save-import.log`, `save-idb.log`) |
| 본문 없는 슬롯 | 실제 실패 반환/본문 보존/완료 오류를 포함해 최종 29개 통과 (`orphan-final.log`) |
| 기기 옮기기 화면 | HTTP 8요청 통과. 마지막 file:// 이동은 아래 제한으로 미검증 |

### 재현 후 수정한 경계

원본 #349의 `net.mjs`를 정확히 분리해 같은 계정 검사를 실행하면 25개 중 4개가 실패했습니다(`original-guest-before.log`). 재로드 영수증, 다른 익명 실행의 로그아웃, 영수증 반복 읽기, 저장 실패 뒤 복구 경계를 고친 뒤 기존 다른 계정/같은 key/오래된 큐 음성대조군도 유지합니다.

취소 회귀는 별도로 먼저 재현했습니다. 새 익명 기기에 귀속된 결과가 있는데 취소하면 토큰을 버리는 실패(`cancel-queue-before.log`), 생성 전 취소 후 재로드 결과 고립 및 이미 확인한 결과의 소유권을 잃는 실패(`cancel-boundaries-before.log`)를 보존했습니다. 수정 후 결과 없는 임시 기기 폐기를 포함한 계정 경계 29개가 통과했습니다(`cancel-boundaries-after.log`, 최종 99개 unit에도 포함).

저장소 standalone 검사의 두 오래된 참조는 현재 main도 14/16으로 실패했습니다(`main-save-store-before.log`). 현재 `revNext`는 crypto/performance를 쓰므로 경기 난수 0회를 요구하고, 같은 판번호/다른 쓰기 소유자 경합은 시험 경계에 같은 판번호를 주입해 검증합니다. 제품 판번호·RNG·계약 규칙은 바꾸지 않았습니다.

본문 없는 슬롯 검사는 9c911 원본 HTML을 메모리로만 제공해도 27/28이 재현됐습니다. 실패 toast와 이전 본문은 보존됐지만, 뒤의 다른 슬롯 offload 성공이 전역 `SAVE_ERR`를 비워 200ms 뒤 샘플이 빈 값이었습니다(`main-orphan-diagnostic.log`). 별도 실행에서는 완료 직후 오류가 있고 다른 offload가 없을 때 28/28입니다(`main-orphan-completion-before.log`). 제품 코드를 바꾸지 않고 이 쓰기의 `sbSettle(false)` 완료 오류를 즉시 보관하고 실제 실패 반환도 추가 검증합니다. 본문 보존/오류 문구 검증은 유지합니다.

### 실행하지 않았거나 완료로 세지 않는 것

- 첫 GIS 연속 실행은 4경로 통과 뒤 새 페이지 `load`의 기존 30초 제한에 걸렸습니다(`gis-ui.log`). 기능 assertion 실패로 설명하거나 전체 통과로 세지 않습니다. 최종 검사는 기존 `GOOGLE_UI_CASE` 옵션으로 브라우저를 모드마다 새로 열어 모든 20경로를 실행했습니다. 같은 assertion과 30초 제한을 유지했습니다.
- `check-save-transfer-ui.cjs`는 HTTP 흐름 뒤 `file://`에서 `ERR_BLOCKED_BY_ADMINISTRATOR`로 차단됐습니다(`save-transfer-ui.log`). 정책을 우회하지 않았고 전체 검사를 통과했다고 하지 않습니다.
- `site.test.cjs`와 `check-startup.cjs`는 전체 배포 assets를 복사합니다. 이 작업의 디스크 여유가 약 600MB에서 시작하고 다른 독립 작업과 공유되므로 실행하지 않았습니다. 검사 코드를 삭제/완화하지 않았고 asset 복사/새 clone도 만들지 않았습니다. 변경하지 않은 게임 엔진의 중복 장기 시뮬레이션, 전체 공통 CI, 운영 Google E2E는 주장하지 않습니다.

## 바이트와 배포 계약

게임플레이 `src/engine` 차이는 없지만, 공용 네트워크 core를 포함하는 생성 engine은 동일 바이트가 아닙니다.

| | 바이트 | SHA-256 |
| --- | ---: | --- |
| main bba12772 | 4,433,576 | `d6bd45441fdedd27a4c0b2989c9c399b0fcb8be76eaf41a2fcd69325aef85006` |
| 독립 후보 | 4,438,306 | `e97ab96cc9177f6877c7b043984e7eae22804a377e70906117a3a3cf22218eb0` |

기존 배포는 `wrangler@4 deploy`로 `worker/index.js`를 묶고, 그 파일이 v1 라우터를 통해 Google 모듈도 포함합니다. 배포 workflow 자체에 D1 migration apply 단계는 없습니다. 0007은 새 nonce 표/인덱스만 추가하며, 설정된 Google 요청이나 기존 관리자 migrate가 멱등 생성합니다. ID가 없으면 Google nonce/login은 이 초기화 전에 비활성 응답을 주므로 OFF 코드 통합에 별도 운영 migration이 필수는 아닙니다. 관리자 플레이어 삭제는 nonce 정리 표를 멱등 초기화합니다.

## 실제 Google 활성화에 남은 설정

1. Google Auth Platform에서 Branding/지원 연락처/실제 공개 개인정보처리방침 주소와 External Audience를 준비합니다. 테스트 상태에서는 사용할 계정을 테스트 사용자에 추가합니다.
2. Web application Client를 만들고 Authorized JavaScript origins에 `https://fronttime.kkhkkh-20.workers.dev`를 넣습니다. 경로와 끝 슬래시는 넣지 않습니다. GIS callback이므로 redirect URI와 Google client secret은 필요 없습니다.
3. 공개 Client ID(`…apps.googleusercontent.com`)만 전달받아 Worker Secret `GOOGLE_CLIENT_ID`에 저장합니다. `npx --yes wrangler@4 secret put GOOGLE_CLIENT_ID`는 이후 배포에도 보존하는 경로입니다. 공개 ID를 그 방식으로 보관할 뿐 Google client secret이 아니며, 메타데이터에서 프런트에 공개됩니다. 이 명령은 실행하지 않았습니다.
4. 기존 D1 `DB`와 비공개 R2 `SAVES` 연결을 확인하고, 필요하면 0007만 미리 적용합니다. 운영 D1/계정 변경은 이 작업에서 하지 않았습니다.
5. 이후 실제 두 브라우저에서 최초 연결/재로그인/취소/로컬 보존/클라우드 선택/409/로그아웃/기기 해제·복구를 검증해야 합니다. 이 영수증 전에는 실제 Google 기능 준비 완료가 아닙니다.
