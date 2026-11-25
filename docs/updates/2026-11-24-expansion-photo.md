# 창단구단 FACE21 실사 사진 수정

창단 인수 뒤 지명한 FACE21 신인이 단장 승계 후 옛 대구 유니폼으로 보이는 문제를 수정한다. 기존 `amVar`가 신규 구단의 실제 ID보다 `faceTeamOf`의 빌린 원년구단 ID를 골랐고 FACE21에는 창단 변형이 없었다. 새 구단 사진을 위해 다른 FACE6 인물로 교체하는 방식은 사용하지 않는다.

## 화면 동작

200명의 기존 FACE21 `hs_home` 사진은 로고·가슴 글씨가 없는 실사 원본이다. 창단 A/B에는 이 원본의 같은 c번호를 사용한다. 각 인물의 사진에서 연결된 모자 원단과 남색 의류 파이핑만 공식 초록/보라로 바꾸고, 검토된 모자 전면 좌표에 기존 공식 엠블럼을 원단 명암과 혼합한다. 얼굴, 머리카락, 원래 모자 형태·명암·의류 주름을 보존한다. 일반화된 모자·상의 그림을 씌우거나 새로운 인물 사진을 생성하지 않는다. 원년구단 사진 변형과 같은 인물ID를 사용하지만 무지 원본의 의상 표현을 기반으로 하므로 구단별 흉상 사진과 구도·의상 세부가 완전히 같다고 보장하지 않는다.

데이터는 검토한 200개 `[capBox,crest]` 좌표와 공식 palette만 추가한다. 새 portrait assets 0개, 기존72시트·해시·c번호·원본 manifest는 변경하지 않는다. `gen-faces-v21.py`는 기존72장을 다시 해시하고 작은 좌표 JSON을 읽어 `00m_faces_v21_data.js`를 재생성한다. 배포 자산·buildSite·worker를 수정하지 않는다.

실제 소속 ID와 target kit/version이 캐시 키를 결정한다. `G.fam`, 선수ID, 단장·승계 이력, 세계 난수는 바꾸지 않는다. 유효 FACE21 소유자는 큰 프로필의 preflight에서도 다른 프로 얼굴을 배정하지 않는다. 로딩/실패 때 같은 인물의 대기·오류 경로를 사용한다. 업로드·수동 선택, 원년10구단, 외국인, 아마추어, FA 이전 구단, 은퇴/보관 사진은 기존 우선순위와 경로를 유지한다.

## 검증

- `check-face21-photo-recolor-1124.cjs`: 실제77 painter를 직접 실행하고 기존 Chromium Canvas로 WebP를 decode한다. Pillow 같은 추가 의존성은 없다. 200명×A/B=400개, 피부·배경·검은/갈색 앞머리 RGB 변경0, 독립 확정 얼굴 ROI와 앞머리9점 RGB 변경0, 모자 원단 변경과 엠블럼 범위, 원본 휘도 보존을 검증한다. 모든 인물의 reviewed capBox 밖 변경0과 c152의 독립 배경 모서리6점도 검증한다. 회색 원단은 원본 row 배경보다 어두운 경우에만 고르고 최종 matte를 개인 capBox 안으로 제한해 배경 vignette를 원단으로 오판하지 않는다. 결과에는 실제 source/data/generator/좌표 SHA256을 기록한다.
- `check-face21-photo-resolver-1124.cjs`: 실제 seeded expansion takeover→doPick→2052년 gmSucceed 경로와 query wholeG/RNG 불변, 저장 리로드, user 구단 변경, 10→11→0 이동, 캐시·로딩·오류·retry, 기존 구단·FA·은퇴·arch·foreign·custom·manual을121개 assertion으로 검증한다.
- `check-face21-photo-ui-1124.cjs`: 실제 소스 앱을 메모리에서 빌드해1366/390/320px 명단·큰 프로필을 캡처한다. 업로드 우선, 새 페이지 리로드, 실제12번째 구단 창단 뒤 10→11→0→10 이동과 user 구단 독립성을 검증한다. 14명×두 kit도 실제 Canvas 렌더 후 검수한다. 34검사, page error0, 문서 가로 넘침0.
- 생성기 재실행 byte 동일성과 canonical build/static, 최신 main 3a6fabd0의 engine byte 동일성, engine/core/modules/worker/assets 변경0을 확인한다. 기존 얼굴 cooldown·FA former-uniform 검사를 유지한다.

CI는 main full browser/simulation의 기존 check.sh 및 UI release 관문의 former-uniform 검사 바로 뒤에 생성기 동일성과 위3검사를 추가한다. 새 데이터/생성기/검사/이 문서·요청서만 exact allowlist로 등록한다. full 경로의 새3명령도 6개 shard 전체에서 각각1회만 선택됨을 검증한다. 임의 JSON/다른 생성기/engine/core/worker/assets/package/build 변경이나 삭제·이동, non-PR 이벤트는 기존 full route를 유지한다. 기존 UI 검사를 삭제·우회하지 않는다.

## 실제 제품 화면

최신 main 3a6 통합 후 같은 소스로 캡처한 PC 큰 프로필과320px 선수 명단이다. 문서 증거2장만 추가하며 런타임 portrait assets는0개다.

![PC 선수 프로필](2026-11-24-expansion-photo-pc.png)

![320px 선수 명단](2026-11-24-expansion-photo-320.png)
