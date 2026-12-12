# help-q 12-13 — inline help text -> "?" (owner priority)

Owner: "계약금 연봉이 뭔지 다 알텐데 부가 설명이 너무 길어. 설명들 좀 빼고 물음표로 놔야해. 전체 페이지 검수해서 적용".

## Mechanism (one component everywhere)
- Existing help tip `.hi-i` + `#tipb` bubble (23_trade_compare.js `tipShow`) is the shared component. It now shows `?` (CSS `76_help_q_1213.css`, glyph via ::before so every producer — `hiI()`, `markHints`, hand-written buttons — changes at once), opens on hover on PC (`(hover:hover) and (pointer:fine)`) and on tap on phones.
- `hq(text,label)` returns a `?` button; `hqLab(label,sub)` renders a row label with its `?` (sub string = tooltip only, `{v,t}` = v stays visible).
- `markHints` (render-time, every screen and popup) already folds long `p.small.muted` paragraphs into the card title's `?`. `.tipme` on any element now forces that (was `p.tipme` only).
- `hqSweep` (render-time): an explanatory sentence (ends in 니다/세요, >= 20 chars) directly under a label (`b,strong,label,.lbl,...`) moves into that label's own `?`. Skips tables, lists, warnings (`.warn,.bad`, role=alert/status), anything with controls/values, and text with deadline / over-cap / blocked / demand words (`hqKeep`).
- Kept visible on purpose: values, demands (요구 N년), deadlines, over-cap/blocked reasons, empty states, legal notice, onboarding/guide pages, manager/AI speech, news.

## Inventory (PC tour of 49 screens + contract windows). moved = into "?", kept = stays visible
| screen | text (start) | result |
|---|---|---|
| contract window (FA/ext/sal/ret) | 계약 기간: FA 기간은 길수록 선수가 좋아합니다 | moved |
| contract window | 계약 기간 (FA 보류 해) 계약이 끝나도 N년까지는 … 보류 선수 | kept (consequence) |
| contract window | 계약 기간 (복귀): N세라 최대 N년 · 짧을수록 … | "최대 N년" kept, rest moved |
| contract window | 계약금: 계약할 때 한 번에 지급 · 상한에는 연평균으로 반영 | moved |
| contract window | 계약금 (비FA 다년): 계약금이 없습니다 … | "없음" kept, rest moved |
| contract window | 연봉: 매 시즌 지급 / N년 기준 요구 · 애착 … | moved |
| contract window | 연봉 (연봉 협상): 지금 X · 구단 산정안 Y | kept (values) |
| contract window | 옵션 (연간 최대): … 달성 때만 지급 · 보통 연봉의 10~20% · 보장액의 N% 가치 | moved (label now 옵션) |
| contract window | 구단 연장 옵션 / 선수 옵트아웃 / 트레이드 거부권 sub-lines | moved |
| contract window | 선수 옵트아웃: FA 자격 전에는 … 넣을 수 없습니다 | kept (blocked reason) |
| contract window | 역할 / 출전량 / 다음 시즌 보강 / 포스팅 허용 조항 / 시작 시점 / 선호 포지션 sub-lines | moved |
| contract window | 병역: 복무(1년 6개월) 중에도 계약 연수는 줄어듭니다 … | moved; 입대 기한 warning kept |
| contract window | 0.01억 = 100만원 under every money input | hidden visually (kept for screen readers); foreign $ line kept |
| 순위 | 동률 정렬은 상대 전적 → … | moved |
| 구단주 | 육성은 팀에서 N타석 또는 N이닝 이상 … | moved |
| 구단주 | 전용 승인 0/2회 사용 · 신뢰 35 이상 · 건당 N억 이내 | kept (values/limits) |
| 출전 시간 | 약속한 위상만큼 실제로 뛰고 있는지 보는 화면입니다 … | moved |
| 출전 시간 | 동의한 위상만큼 뛰지 못하는 일이 몇 주 이어지면 … | moved |
| 선수 만족도 | 선수들이 구단 생활 전반에 얼마나 … | moved |
| 훈련·육성 | 훈련 방침 설명 (몸이 받쳐 주는 젊은 선수만 …) | moved; 지금 배분 values kept |
| 훈련·육성 | 이번 주 계획 효과 (피로가 더 빨리 풀리고 …) | moved; 코치진 안 kept |
| 설정 | 받지 않기로 두면 … 단장직 제의 | moved |
| 설정 | 인터뷰 후속 질문: 홍보팀은 … | moved |
| 설정 | 생일 알림 설명 | moved |
| 시설 | 담장 공사는 10월~2월에만 / 최대 N석 기준을 이미 채워 … | kept (blocked reason) |
| 시설 | 담장 효과 분석 (홈구장 우타 홈런 N개 …) | kept (data) |
| 홈 | 트레이드 마감·체크리스트 이유 | kept (deadline/action) |
| 엔트리 | 콜업 건의 비활성 이유 | kept (blocked reason) |
| 외국인 | 재계약 마감 지남 · 빈자리 … | kept (warning) |
| 일정 / 영구결번 / 내 선수 기록 | 빈 상태 문장 | kept (empty state) |
| 새 게임 / 패치 파일 안내 / 타이틀 | 안내 페이지, 법적 고지 | kept |
| 데이터 분석 | 요약 문장 (N승 N패, 기대 승수 …) | kept (data) |
| 감독·코치 | 감독 소개·운영 성향, 코치 등급 계산 기준(이미 접힌 details) | kept |
| 이미 markHints로 접혀 있던 p.small.muted 설명 (전 화면) | | glyph i -> ? only |
