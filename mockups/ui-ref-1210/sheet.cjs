// Build one self-contained HTML contact sheet (images inlined). Scratch only.
const fs=require('fs'),path=require('path');
const D=path.join(__dirname,'shots'),img=f=>{const p=path.join(D,f+'.png');return fs.existsSync(p)?'data:image/png;base64,'+fs.readFileSync(p).toString('base64'):'';};
const fit=JSON.parse(fs.readFileSync(path.join(D,'fit.json'),'utf8')).fit;
const css=fs.readFileSync(path.join(__dirname,'mock.css'),'utf8');
const fitTxt=k=>{const f=fit[k];if(!f)return '';return `<span class="fit ${f.vScroll||f.hOverflow?'bad':'ok'}">${k.startsWith('pc')?(f.vScroll?'페이지 스크롤 생김':'페이지 스크롤 없음'):(f.hOverflow?'가로 넘침 있음':'가로 넘침 없음')}</span>`;};
const pair=(before,after)=>['pc','m'].map(s=>`<div class="pair ${s}"><figure><figcaption>지금 ${s==='pc'?'PC 1440×900':'390px'} ${fitTxt(s+'-before-'+before)}</figcaption><img src="${img(s+'-before-'+before)}"></figure><figure><figcaption>목업 ${s==='pc'?'PC 1440×900':'390px'} ${fitTxt(s+'-after-'+after)}</figcaption><img src="${img(s+'-after-'+after)}"></figure></div>`).join('');
const IDEAS=[
 ['1','상단 요약 줄','roster','1-strip',`구단 배지 옆에 <b>순위 · 승무패 · 득실차 · 연승/연패</b>를 한 줄로 항상 보여 줍니다. 390px에서는 득실차를 빼고 상단 바 아래 얇은 줄로 내려갑니다. <br><small>지금 세이브가 시즌 전이라 숫자는 예시 값(3위 18승 1무 12패 +23 3연승)입니다.</small>`,
  '상단 바(src/ui/shell/01b_fm_shell.js의 fmtop 부분)와 상단 CSS. 모바일 상단 바는 지금 ui-mobile-1210 세션이 고치는 중이라 그 작업이 들어간 뒤에 붙여야 충돌이 없습니다.'],
 ['2','포지션 색 칩','roster','2-chips',`주 포지션을 색 칩으로 표시합니다. <b>포수 금색 · 내야 파랑 · 외야 초록 · 선발 빨강 · 불펜 보라 · 지명 회색</b>. 글자는 그대로 한국어(1루, 유격, 중견…)이고, 보조 포지션은 옆에 흐리게 남깁니다.`,
  '공용 칩 함수 1개 + CSS 1개. 선수단 명단, 엔트리, 경기 운영 라인업, 기록/통계 표, 트레이드·FA 목록의 포지션 칸이 이 함수를 쓰게 바꿉니다(화면마다 한 줄 수정).'],
 ['3','능력치 막대','detail','3-bars',`세부 능력 숫자 옆에 막대를 붙이고, 수준별 색을 씁니다: <b>35 미만 빨강 · 35~49 주황 · 50~64 초록 · 65 이상 파랑</b>. 지금도 숫자 색은 있지만, 막대 길이로 한눈에 강약이 보입니다. 기준값은 조정 가능합니다.`,
  '선수 상세(능력 탭)의 세부 능력 칸, 선수 비교 화면(39g_player_compare.js), 스카우트 보고서의 능력 칸. 같은 함수 하나로 묶습니다.'],
 ['4a','소식함 카드형','inbox','4a-cards',`소식 한 건을 여백 있는 카드로 나눕니다. 안 읽은 소식은 파란 왼쪽 선, 결정이 필요한 소식은 금색 선. 목록 높이가 늘어나는 만큼 한 화면에 보이는 개수는 줄어듭니다(목록 안에서만 스크롤).`,
  '소식함 목록 CSS(src/css/inbox/13_inbox.css)만. 리그 뉴스/구단 뉴스 목록도 같은 카드 클래스를 쓰면 함께 바뀝니다.'],
 ['4b','선수 프로필 머리 카드','detail','4b-header',`선수 화면 맨 위에 <b>얼굴 · 등번호·이름·포지션 칩 · 나이/투타 · 연봉/FA</b>와 핵심 숫자 4개(현재·잠재·OPS·WAR)를 넓은 카드로 묶습니다. 팀 색이 살짝 깔립니다.`,
  '선수 상세 머리 부분(35_full_player_profile.js 등). PC는 높이가 늘어 왼쪽 큰 프로필 카드를 줄이거나 합쳐야 페이지 스크롤 없이 맞습니다(실제 적용 때 정리).'],
 ['5','왼쪽 메뉴 10개 묶음','roster','5-menu',`지금 18개 항목을 <b>10개 큰 묶음</b>으로 줄이고, 고른 묶음만 아래에 하위 화면을 펼칩니다. 390px에서는 같은 목록이 왼쪽 서랍으로 열립니다(모바일 개편은 보류 중이라 참고용).`,
  '메뉴 정의(01b_fm_shell.js FM_SIDE, 03_menu.js SUBS)와 메뉴 CSS. 화면 자체는 그대로 두고 들어가는 길만 바뀝니다.'],
];
const MAP=[
 ['홈','홈'],['소식함','소식함'],['선수단','선수단(선수 명단·엔트리 관리·포지션 진단·전력 구성·출전 시간·선수단 계획·만족도·병역)'],['경기 운영','경기 운영(수비·공격·투수)'],
 ['선수 영입','트레이드(4개 탭) · 영입·계약(FA 시장·무적 선수·트라이아웃·외국인·신인 드래프트·계약·에이전트·웨이버·2차·이적 현황) · 스카우트'],
 ['스태프·육성','스태프(감독·코치진·분석원 관리·스태프 시장) · 훈련·육성 · 의료(부상 관리) · 데이터 분석'],
 ['일정','일정'],['리그','리그(순위·일정·결과·기록·통계·리그 뉴스·협회·국가대표·올스타·역사)'],['아마·해외','고교·대학 · 해외 리그 · 해외 뉴스'],
 ['구단','구단주·목표 · 재정(스폰서) · 구단 정보(기록·차트·연대기·팀 카드) · 시설 · 팬·언론 · 프런트컵']];
const sw=cls=>`<div class="sw ${cls}"><div class="row">${[['c','포수'],['if','1루'],['if','유격'],['of','중견'],['of','우익'],['sp','선발'],['rp','마무리'],['dh','지명']].map(([g,l])=>`<span class="mk-pos ${g}">${l}</span>`).join('')}</div>
<div class="row bars">${[28,42,57,71].map(v=>`<span class="mk-ab ${v>=65?'top':v>=50?'hi':v>=35?'mid':'lo'}" style="--w:${v}%;grid-template-columns:1fr 26px;width:140px"><i></i><b>${v}</b></span>`).join('')}</div></div>`;
const html=`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UI 참고 목업 (12-10)</title><style>
:root{--f-ui:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;--bg:#0d1217;--panel:#141b22;--panel2:#1a232c;--line:#26313c;--line2:#334250;--ink:#e2e8ed;--muted:#a8b4c0;--acc:#3d8bfd}
body{margin:0;background:#0b0f13;color:var(--ink);font:14px/1.6 var(--f-ui)}
.wrap{max-width:1500px;margin:0 auto;padding:24px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 6px;padding-top:16px;border-top:1px solid var(--line)}
.lead{color:var(--muted);margin:0 0 8px}.touch{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 12px;color:var(--muted);font-size:13px}.touch b{color:var(--ink)}
.pair{display:grid;gap:12px;margin-top:12px}.pair.pc{grid-template-columns:1fr 1fr}.pair.m{grid-template-columns:repeat(2,300px);justify-content:start}
figure{margin:0}figcaption{font-size:12px;color:var(--muted);margin-bottom:4px}img{width:100%;border:1px solid var(--line);border-radius:6px;display:block}
.fit{margin-left:6px;padding:0 6px;border-radius:8px;font-size:11px}.fit.ok{background:rgba(47,174,110,.18);color:#4cc38a}.fit.bad{background:rgba(217,83,79,.2);color:#ef6b67}
table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}th{color:var(--muted);font-weight:600}
.sw{padding:14px;border-radius:8px;border:1px solid var(--line);margin-top:8px}.sw .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sw .bars{margin-top:12px;gap:18px}
.sw.dark{background:#141b22}.sw.mk-light{background:#f6f7f9;border-color:#dde2e7}
${css}
@media(max-width:700px){.pair.pc{grid-template-columns:1fr}.pair.m{grid-template-columns:1fr 1fr}}
</style></head><body><div class="wrap">
<h1>UI 참고 아이디어 목업 (적용 전 확인용)</h1>
<p class="lead">다른 게임 화면을 베끼지 않고, 좋은 점 5가지만 지금 프런트야구 화면 위에 덧씌워 본 것입니다. 실제 화면 코드는 바꾸지 않았고(배포·머지 없음), 실제 게임 화면 위에 임시 스타일을 얹어 찍었습니다. 각 그림 위 초록 표시는 PC 페이지 스크롤 없음 / 390px 가로 넘침 없음 점검 결과입니다.</p>
<h2>색 기준 (어두운 바탕 / 밝은 바탕)</h2><p class="lead">게임은 지금 어두운 테마뿐이지만, 밝은 카드나 나중 테마에서도 읽히는지 같이 봤습니다.</p>${sw('dark')}${sw('mk-light')}
${IDEAS.map(([n,t,b,a,desc,touch])=>`<h2>${n}. ${t}</h2><p class="lead">${desc}</p><div class="touch"><b>적용하면 바뀌는 곳:</b> ${touch}</div>${pair(b,a)}`).join('')}
<h3>메뉴 묶음 대응표 (지금 메뉴 → 새 묶음)</h3><table><tr><th>새 묶음</th><th>들어가는 지금 메뉴</th></tr>${MAP.map(([a,b])=>`<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table>
<p class="lead">설정·래더·검색·달력 아이콘은 지금처럼 위 오른쪽 아이콘 줄에 둡니다. 고교 감독 모드의 '우리 학교'는 맨 위 고정 항목으로 유지합니다.</p>
<h2>참고: 세 가지를 함께 켠 모습 (요약 줄 + 포지션 칩 + 메뉴)</h2>${pair('roster','6-all')}
</div></body></html>`;
fs.writeFileSync(path.join(__dirname,'ui-ref-mockups-1210.html'),html);console.log('sheet',(html.length/1e6).toFixed(1)+'MB');
