// Contact sheet for ideas 6-11 (images inlined). Scratch only.
const fs=require('fs'),path=require('path');
const D=path.join(__dirname,'shots'),img=f=>{const p=path.join(D,f+'.png');return fs.existsSync(p)?'data:image/png;base64,'+fs.readFileSync(p).toString('base64'):'';};
const fit=JSON.parse(fs.readFileSync(path.join(D,'fit2.json'),'utf8'));
const css=fs.readFileSync(path.join(__dirname,'mock.css'),'utf8')+fs.readFileSync(path.join(__dirname,'mock2.css'),'utf8').replace(/main.content[^}]*}/,'');
const fitTxt=k=>{const f=fit[k];if(!f)return '';return `<span class="fit ${(k.startsWith('pc')&&f.vScroll)||f.hOverflow?'bad':'ok'}">${k.startsWith('pc')?(f.vScroll?'페이지 스크롤 생김':'페이지 스크롤 없음'):(f.hOverflow?'가로 넘침 있음':'가로 넘침 없음')}</span>`;};
const pair=(k,extra)=>['pc','m'].map(s=>`<div class="pair ${s}"><figure><figcaption>지금 ${s==='pc'?'PC 1440×900':'390px'} ${fitTxt(s+'-before-'+k)}</figcaption><img src="${img(s+'-before-'+k)}"></figure><figure><figcaption>목업 ${s==='pc'?'PC 1440×900':'390px'} ${fitTxt(s+'-after-'+k)}</figcaption><img src="${img(s+'-after-'+k)}"></figure>${extra&&img(s+'-after-'+extra)?`<figure><figcaption>목업 · 투수 ${s==='pc'?'PC':'390px'}</figcaption><img src="${img(s+'-after-'+extra)}"></figure>`:''}</div>`).join('');
const IDEAS=[
 ['6','경기 전 브리핑','6-pregame',
  '지금은 경기 전 화면이 "어떻게 볼까요?" 선택만 있습니다. 목업은 두 구단 머리(순위 · 전적 · 연승/연패 · 최근 5경기), 양 팀 예상 라인업(포지션 칩, 타율·홈런·타점·도루, 불펜 평균자책·승패·홀드·세이브), 가운데 선발 맞대결 카드, 우리 작전 요약, 큰 <b>경기 시작</b> / <b>빠른 결과</b> 버튼입니다.',
  '경기 전 화면(27_match_entry.js) 하나. 예상 라인업은 지금 감독 라인업 계산, 선발은 로테이션 예상(projStarters)을 그대로 씁니다. 작전 요약 값은 목업에서 예시이고 실제로는 경기 운영 설정을 읽습니다.'],
 ['7','경기 결과','7-result',
  '지금 결과 화면도 이미 큰 점수, 이닝별 점수(R/H/E/B), 승·패·세이브·홀드 칩, 결승타·홈런, 타자 표가 있어 좋습니다. 빠진 것은 <b>오늘의 MVP 카드</b>, <b>짧은 경기 요약 문장</b>, 양 팀 타자·투수 기록을 나란히 보는 배치, 아래 <b>계속하기 / 중계 로그 다시 보기</b> 버튼입니다. MVP는 실제 박스스코어 숫자로 고릅니다.',
  '결과 화면(26_results.js / 28_postgame_board.js) 위쪽 배치. 기존 표·칩은 그대로 두고 MVP 카드와 요약 줄을 더합니다.'],
 ['8','선수 명단 · 능력치 한눈에','8-squad',
  '지금 명단은 현재 종합(숫자), 잠재 별, 컨디션·사기·피로, 시즌 기록, 연봉·계약까지 이미 있습니다. 빠진 것은 <b>세부 능력치를 한 줄에 색 숫자로</b> 보는 보기입니다. 목업은 "보기"에 <b>능력치</b>를 하나 더하는 안입니다. 야수 컨택·파워·선구·주력·수비·체력 6개, 투수 구위·제구·체력 3개로 우리 게임에 있는 값만 씁니다. 참고 게임의 클러치·도루·변화구 같은 칸은 우리 능력 모델에 따로 없어 넣지 않았습니다. 390px에서는 표 안에서 가로로 밀어 봅니다.',
  '선수 명단 보기 목록(36_roster_tab.js)에 "능력치" 보기 하나 추가. 포지션 칩·능력 색은 1차 목업 2·3번과 같은 함수입니다.'],
 ['9','경기 운영 · 라인업 판','9-board',
  '지금 경기 운영 화면은 이미 야구장 위 선수 카드, 포지션 띠, 별, 오른쪽 선수 표가 있습니다. 목업에서 더한 것은 카드에 <b>수비 능력 숫자와 컨디션 화살표</b>, 타순을 <b>테이블세터 / 클린업 / 하위 타선</b>으로 묶은 목록, <b>선발 로테이션·불펜의 남은 체력 칸</b>입니다. 지금 화면의 끌어 놓기와 지시 메뉴는 그대로 둡니다.',
  '경기 운영(46_game_plan.js)의 공격·투수 탭 표시 방식. 수비 탭의 야구장 판은 카드 내용만 조금 바뀝니다.'],
 ['10','저장 화면 단순화','10-save',
  '슬롯마다 할 일 하나(진행 중 / 여기에 저장), 다른 기기로 옮기기는 <b>파일로 내보내기 · 파일 불러오기</b> 두 버튼만 크게, 코드 옮기기와 자동 복원 지점은 접어 둡니다. 긴 설명은 작은 ? 안으로 넣었습니다. 빈 슬롯은 2개만 보이고 나머지는 "더 보기"로 엽니다.',
  '설정 › 저장·기기 화면 하나(저장 UI). 기능은 그대로이고 배치와 문구만 바뀝니다.'],
 ['11','포스트시즌 허브','11-ps',
  '지금 포스트시즌 화면은 이미 계단식 대진표, 시리즈 점수, 우승 카드, 진출 구단 순위 칸이 있어 참고 게임과 거의 같습니다. 빠진 것은 <b>포스트시즌 MVP 카드</b>, <b>가을야구 기록 순위(타율·홈런 / 평균자책·승)</b>, <b>골든글러브 줄</b>입니다. 목업의 진출 구단·대진 점수는 실제 데이터이고, MVP와 기록 순위는 <b>예시 값</b>입니다. 지금 저장에는 포스트시즌 기록이 선수별로 따로 남지 않아(정규시즌·퓨처스만), 실제로 보여 주려면 엔진에 포스트시즌 기록을 따로 쌓는 작업이 먼저 필요합니다. 골든글러브는 겨울 시상식 뒤 기존 수상 기록에서 채웁니다.',
  '리그 › 순위 › 포스트시즌(16_league.js) 아래쪽에 카드 3개 추가. 포스트시즌 기록 분리는 엔진·저장 형식 변경이라 별도 작업(규칙: 기록은 실제 경기에서만).'],
];
const html=`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UI 참고 목업 2차 (12-10)</title><style>
:root{--f-ui:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;--bg:#0d1217;--panel:#141b22;--panel2:#1a232c;--line:#26313c;--line2:#334250;--ink:#e2e8ed;--muted:#a8b4c0;--acc:#3d8bfd}
body{margin:0;background:#0b0f13;color:var(--ink);font:14px/1.6 var(--f-ui)}.wrap{max-width:1500px;margin:0 auto;padding:24px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 6px;padding-top:16px;border-top:1px solid var(--line)}
.lead{color:var(--muted);margin:0 0 8px}.lead b{color:var(--ink)}.touch{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 12px;color:var(--muted);font-size:13px}.touch b{color:var(--ink)}
.pair{display:grid;gap:12px;margin-top:12px}.pair.pc{grid-template-columns:1fr 1fr}.pair.pc:has(figure:nth-child(3)){grid-template-columns:1fr 1fr 1fr}.pair.m{grid-template-columns:repeat(3,300px);justify-content:start}
figure{margin:0}figcaption{font-size:12px;color:var(--muted);margin-bottom:4px}img{width:100%;border:1px solid var(--line);border-radius:6px;display:block}
.fit{margin-left:6px;padding:0 6px;border-radius:8px;font-size:11px}.fit.ok{background:rgba(47,174,110,.18);color:#4cc38a}.fit.bad{background:rgba(217,83,79,.2);color:#ef6b67}
.qa{background:var(--panel);border:1px solid var(--acc);border-radius:10px;padding:14px 18px;margin-top:16px}.qa h3{margin:0 0 6px;font-size:16px}.qa ul{margin:6px 0 0;padding-left:18px}
.hb{display:inline-block;width:60px;height:8px;border-radius:3px;background:#2b3644;position:relative;vertical-align:middle;margin-right:4px;overflow:hidden}.hb i{position:absolute;left:0;top:0;bottom:0;border-radius:3px}
${css}
@media(max-width:700px){.pair.pc,.pair.pc:has(figure:nth-child(3)){grid-template-columns:1fr}.pair.m{grid-template-columns:1fr 1fr}}
</style></head><body><div class="wrap">
<h1>UI 참고 아이디어 목업 2차 (6~11번, 적용 전 확인용)</h1>
<p class="lead">1차(1~5번)와 같은 방식으로 실제 게임 저장 위에 그렸습니다. 실제 화면 코드는 바꾸지 않았습니다. 숫자는 그 저장의 실제 값이고, 그렇지 않은 곳은 노란 <b>예시</b> 표시를 붙였습니다. 6~10번은 4월 말 시즌 중, 11번은 시즌을 끝까지 치른 저장입니다(저장마다 새 게임이라 구단 성적이 그림마다 다릅니다).</p>
<div class="qa"><h3>질문: 경기 운영 라인업 줄(우투 상대 / 좌투 상대)의 초록 막대 · 파란 막대 · 별은 무엇인가요?</h3>
<ul><li><span class="hb"><i style="width:80%;background:#4cc38a"></i></span><b>초록 막대 = 체력</b> (100 − 피로). 꽉 차면 피로 0입니다.</li>
<li><span class="hb"><i style="width:50%;background:#3d8bfd"></i></span><b>파란 막대 = 컨디션</b> (−5~+5를 0~100%로). 절반이면 보통(0), 더 길면 좋음입니다.</li>
<li><span class="m2-st" style="color:#f2c14e">★★★☆☆</span> <b>별 = 현재 종합 능력</b> (종합 20 = 0개, 60 이상 = 5개, 반 개 단위).</li></ul>
<p class="lead" style="margin-top:6px">지금은 마우스를 올려야 보이는 설명(title)과 화면 위 안내 문장 한 줄뿐이라 휴대폰에서는 알 수 없습니다. 적용하면 라인업 줄 위에 작은 범례 한 줄(초록 체력 · 파랑 컨디션 · 별 종합)을 두는 것을 권합니다. 9번 목업 아래에 같은 방식의 범례를 넣었습니다.</p></div>
${IDEAS.map(([n,t,k,desc,touch])=>`<h2>${n}. ${t}</h2><p class="lead">${desc}</p><div class="touch"><b>적용하면 바뀌는 곳:</b> ${touch}</div>${pair(k,k==='8-squad'?'8-squad-p':null)}`).join('')}
</div></body></html>`;
fs.writeFileSync(path.join(__dirname,'ui-ref-mockups-1210-b.html'),html);console.log('sheet2',(html.length/1e6).toFixed(1)+'MB');
