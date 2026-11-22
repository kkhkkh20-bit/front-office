# 최신 main 정상 병합

사용자가 승인한 원본 #349 브랜치 갱신을 위해 기존 검증 head `752af4deed4ecaca0f2a59d1816e942b4f7c1438`에 main `b16440b127b08d33060cf41791d1e929e1287f39`을 정상 병합했습니다. 기존 head의 전용 CI `45052733289`는 통과했습니다. 이번 갱신의 원격 CI는 별도 확인해야 합니다.

충돌은 생성 `index.html`과 맨 앞 패치 노트뿐입니다. main 패치 노트를 모두 보존하고 Google이 준비 중임을 명시한 기존 #349 항목도 보존한 뒤 HTML을 재빌드했습니다. #350 슬롯 전환 시 편집 초안 초기화와 #353 가을야구, #351 설정/프로필/PNG 소스는 최신 main 그대로입니다. #349 계정/net/save/runtime/Worker/migration 소스는 기존 검증 head와 같습니다. `src/engine`도 main과 같습니다. 외부 설정, 운영 DB, 실제 Google 로그인은 실행하지 않았습니다.

로컬 결과(`/workspace/work/google349-main-sync-b164/`):

- standalone/engine 빌드, static 9,139개 선언 통과.
- account-bound/account-save-guard/google-login/server-v1/server-harden/cloud-save/ladder-client/save-transfer/modules 105/105 통과, 건너뜀 0. 별도 modules도 6/6 통과.
- 저장 실패 31개, 기존 슬롯, 저장소 16/16 통과.
- 실제 Chromium 1366/390: Google 비활성 상태에서 게스트 저장→새로고침→이어하기, 같은 게스트 대기 결과 복구 통과. GIS 요청·로그인 안내·인증 쓰기 없음. 모든 API는 로컬 모의 응답.
- `check-cosmetic-protection-1121.cjs`는 최종 실행 결과를 후속 기록합니다.
- 동일 빌드에서 `STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029` 실행 중입니다. 결과가 나오기 전 통과로 간주하지 않습니다.

엔진 bundle은 4,438,306 bytes, SHA-256 `e97ab96cc9177f6877c7b043984e7eae22804a377e70906117a3a3cf22218eb0`으로 기존 #349 검증 head와 동일합니다. `src/engine`이 main과 같아도 계정 core가 포함된 bundle은 main과 다르므로 실제 현재 빌드 장기 검사를 별도로 실행합니다.

**Google 공개 Client ID 미설정으로 실제 Google 로그인 기능은 차단 상태입니다.** 비활성 경로의 게스트 검증을 실제 Google 계정 E2E로 표현하지 않습니다. 공개 ID/Google Console/Worker 설정 안내는 상위 README를 따릅니다. 운영 DB 활성화·배포는 root 판단 대상입니다.
