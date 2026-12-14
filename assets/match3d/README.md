# 3D 경기장과 선수

출처: [Taylor Beeston / Claudeball](https://github.com/TaylorBeeston/claudeball), 커밋 `424b1b512fd34a28d5078c9f644988b64e67b4ec`.

원작 README는 자체 코드·모델·애니메이션을 MIT 라이선스로 명시한다. [저작권 및 MIT 전문](LICENSE.txt)을 유지한다. 외부 HDRI와 음원은 가져오지 않았다.

출처 확인(2026-11-09, 같은 커밋의 `assets/CREDITS.md`, `assets/README.md`, `assets/src/*.py`): 애니메이션 클립은 원작자가 Blender 파이썬 스크립트(`assets/src/player_anim.py`, `player_clips.py`)로 직접 키프레임을 만든 것이고 Mixamo 애니메이션이 아니다. 골격 이름 `mixamorig:*`는 이름 규칙만 따른 것이다. 기본 인체 메시·머리카락·눈·피부 텍스처는 MakeHuman/MPFB2 에셋(CC0 1.0), 재질 텍스처는 ambientCG(CC0 1.0)다.

| 로컬 | 원본 |
| --- | --- |
| field.glb | assets/optimized/field.glb |
| stadium.glb | assets/optimized/stadium.glb |
| player.glb | assets/optimized/players_1k/player_base.glb |
| bat.glb, ball.glb | assets/optimized/의 같은 이름 |
| gear_defaults.json | assets/optimized/players/gear_defaults.json |
| animation-events.json | assets/players/player_manifest.json의 clips.events_s를 추출 |
| field-look.ts | src/engine/fieldLook.ts |

The match engine owns the recorded results and pitches. The adapter in
`src/scene3d/scene.mjs` stages those records, including interpolated movements
when an event has no coordinates. `tools/build-match3d.cjs` packages Three.js,
the Meshopt and Basis decoders and the models in the offline HTML build.

The default centre-field camera changes sides with the batter. The two other
pitch views sit behind the plate and above home. `broadcast-camera.mjs` also
frames fly balls. An independent fixed-camera option keeps the entire field
in view after contact. `21d_field_map.js` draws the same play from above on
devices without WebGL.

## Player appearance

The player editor stores an optional `p.race` for the 3D match. The four
palette keys `asian`, `white`, `brown` and `black` select skin, brow and hair
colours on one shared face. Clearing the selection removes the override.
`cAppearance` in `21_cast.js` reads the explicit key or the existing
`raceOf(p)` default and passes `bodyOf(p)` height in cm and weight in kg to
field and bench actors. This path does not read photo pixels, modify a
portrait, call the simulation RNG or require a save conversion.

`portraits.mjs` prepares the shared face mesh and its headwear, and blends
the model's four build targets by relative weight. The jersey, belt, pants
and catcher equipment receive the same weights on each skeleton clone.
Height is applied at the root, with inverse scaling for balls and bats. At
the set position the eyes track the throwing hand, then follow the live ball.
`kinetics.mjs` keeps the cleats planted and directs contact to the recorded
pitch. To test the packaged models, start with a fresh build and run

```sh
export CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
node --test tools/test/broadcast.test.cjs
node tools/check-cosmetic-ui.cjs
node tools/check-match3d-playback.cjs --broadcast
node tools/check-match3d.cjs
```

타격 모델 방향은 원본 에셋의 좌표 규칙을 따른다. 모델의 기본 정면은 +Z이고 타격 자세는 왼쪽 어깨 너머로 투수를 본다. 따라서 +X의 우타자는 Y 회전 -90도, -X의 좌타자는 모델 X 반사와 Y 회전 +90도를 적용해야 둘 다 +Z의 마운드를 바라본다. 모델을 단순히 정면에 세우면 머리와 스윙 방향이 옆으로 틀어진다. 방향·릴리스·카메라 검사는 `node tools/check-match3d-review.cjs`로 실행한다.

중계 어댑터는 `scene.mjs`(장면), `motion.mjs`(애니메이션), `labels.mjs`(이름표), `scoreboard.mjs`(전광판)로 나뉜다. 투수는 좌우 측면 준비 자세에서 포수를 보며 오버핸드·스리쿼터·사이드암·언더핸드를 구분하고, 주자 상황에서는 세트 동작을 사용한다. 포구·송구·스윙은 클립 이벤트 시각에 연결한다. 전광판은 모델 UV에 맞춰 `CanvasTexture.flipY=false`를 사용한다.

사이트 배포는 `tools/build-site.cjs`로 모델을 같은 출처의 내용 해시 파일로 나누며, 단일 HTML 다운로드 빌드는 그대로 유지한다. 첫 진입은 준비 화면을 표시하고, 모델 병렬 해석과 셰이더 준비가 끝난 뒤 3D 화면을 공개한다. `tools/check-gameplay.cjs`에서 실제 경기 기록을 재생하여 수비·착지·전광판·좌우 투구폼을 검사한다.

11월 3일 동작/처리량 보완: `player.glb`는 같은 원본을 glTF-Transform 4.2.1의 `simplify --ratio 0.35 --error 0.003`와 `meshopt`로 경량화했다. 118개 애니메이션과 스킨을 유지하며 원본은 위 고정 커밋에서 받을 수 있다. 모델 파일은 약 9.01 MB에서 7.11 MB로 줄었다. 구장·관중 모델의 배치와 수는 유지하고, 화면 밖 관중·좌석 인스턴스만 넓힌 시야 범위로 생략한다.

원본 `pitcher_set` 자체에 몸을 옆으로 세운 자세와 정면을 보는 머리 방향이 들어 있다. 투구 루트는 홈 방향으로 고정하고 클립의 골반·어깨 회전을 그대로 쓴다. 준비 자세를 만들기 위해 루트를 추가로 90도 돌리면 목과 투구폼이 틀어진다.

## Mixamo 동작(2026-11-30)

`clip-mx-*.json`은 Mixamo(Adobe) 애니메이션 Baseball Pitching·Hit·Idle·Catcher·Umpire·Bunt를 `tools/match3d-fbx-clip.mjs`로 같은 mixamorig 골격에 옮긴 것이다. Mixamo 애니메이션은 게임에 넣어 배포하는 상업적 사용이 허용된다(원본 FBX 파일 자체는 저장소에 넣지 않는다).
`replace:true` 클립은 모델의 같은 이름 클립(오버핸드 와인드업·타격·타격 대기·포수 대기·심판 스트라이크·번트)을 대신하고, 투구·타격은 원본과 같은 리듬 보정(retimeBaseballClips)을 거친다. 원본 클립에 얹던 몸 보정은 Mixamo 클립에는 쓰지 않는다. 점검용으로 `FO3D_NO_MIXAMO=1`이면 원본 클립을 쓴다.
## Grandstand kit

`grandstand.glb` is original geometry generated for this game by
`tools/art/make-grandstand.py`. It does not come from the upstream model
collection listed above. No external textures, fonts, add-ons or linked .blend
files are needed. Rebuild it from the repository root with Blender 4.3.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/art/make-grandstand.py
bash build.sh
```

`Fan0` through `Fan9` share the stadium seat transforms. `FanFar0` through
`FanFar2` and `SeatFar` are the distance models. Vertex colours, tint weights
and the `_HINGE` elbow data drive articulated cheers in `visibility.mjs`.
`CameraBay` places a staffed TV camera behind the backstop. The remaining
objects supply the backstop, covered seats, lighting, club levels and
flagpoles to `ballpark.mjs` and `outfield.mjs`. `DugoutKit` fits the original
18 m concrete shells. `PenKit` and `FairPole` share the foul-line axes.
Team artwork for the two dugouts and signs is supplied at game time. There is no request to an external image service.
