/* ---------- 그래픽 중계: 중계 기록을 필드 위 카드로 재생 ---------- */
const CFP={C:[50,97],'1B':[74,66],'2B':[62,50],SS:[38,50],'3B':[26,66],LF:[18,31],CF:[50,17],RF:[82,31],P:[50,72]};
const CBS=[[68,73],[50,56],[32,73]], CHM=[50,89], CBAT=[40,89], CBATL=[60,89], CDUG={h:[97,80],a:[3,80]};
/* 타석 위치: 우타자는 홈 왼쪽(3루 쪽), 좌타자는 오른쪽(1루 쪽). 양타는 투수 반대 손 */
function bSide(b,p){ if(!b)return 'R'; if(b.bt==='좌')return 'L'; if(b.bt==='양')return p&&p.th==='좌'?'R':'L'; return 'R'; }
const CPATH=[CHM,CBS[0],CBS[1],CBS[2],CHM];
let CT={tok:0,run:false};
const cSpd=()=>((UI.cast&&UI.cast.spd)||1)*1.3; /* 기본 재생을 1.3배 빠르게(사용자 요청 11-07) */
addEventListener('unhandledrejection',e=>{ if(e.reason==='stop')e.preventDefault(); }); /* 중계를 닫거나 건너뛸 때 멈춘 연출 대기는 오류가 아니다 */
function cSleep(ms){ const t=CT.tok; return new Promise((res,rej)=>setTimeout(()=>t===CT.tok?res():rej('stop'),ms/cSpd())); }
function castLater(fn,ms){
  const token=CT.tok, cast=UI.cast, k=cast?.k;
  setTimeout(()=>{if(token===CT.tok&&UI.cast===cast&&cast?.k===k)fn();},ms);
}
function cHalfTxt(h){ return `${Math.floor(h/2)+1}회${h%2?'말':'초'}`; }
function cPit(g,k){ const L=g.pbp,x=L[Math.min(k,L.length-1)]; if(!x)return null;
  if(k<L.length&&typeof x[1]==='number')return x[2];
  const par=x[0]%2;
  for(let i=Math.min(k,L.length)-1;i>=0;i--){ const y=L[i]; if(y[0]%2!==par)continue; if(y[1]==='PC'||typeof y[1]==='number')return y[2]; }
  return g.box?.[par?'a':'h']?.pit?.[0]?.id??null; }
function cBefore(g,k){ const L=g.pbp; if(k<=0)return {sa:0,sh:0,outs:0,bases:[0,0,0],half:L[0][0]};
  const s=pbpState(g,Math.min(k,L.length)-1); if(k<L.length&&L[k][0]!==s.half)return {sa:s.sa,sh:s.sh,outs:0,bases:[0,0,0],half:L[k][0]}; if(k<L.length)s.bases=pbpRunnerChanges(g,k,s.half,s.bases); return s; }
function cFielders(g,half,k){ return castLineup(g,half%2===0?'h':'a',k??0).filter(x=>CFP[x.pos]&&x.pos!=='P'); }

function cCrowd(g){
  const {cap,att}=castVenue(g),A=G.sea?.att?.[g.home];
  const count=att??(A?.n?A.sum/A.n:null);
  const occ=count==null||!(cap>0)?null:Math.min(1,Math.max(0,count/cap));
  return {home:castClub(g.home).primary,away:castClub(g.away).primary,occ};
} /* 3D 관중: 팀 색·좌석 점유율(이 경기 기록이 없으면 올해 홈 평균) */
/* 타구 도착점을 파울선 안쪽으로 당긴다(사용자 11-13: 1·3루수 앞 땅볼·번트·실책 타구가 파울 지역에 떨어지는데 인플레이로 처리돼, 파울 타구를 놓쳤는데 세이프가 되는 것처럼 보였다).
   3D 좌표 변환(scene.mjs point)의 파울선: 내야(y>56)는 |x-50|=(89-y)*1.09, 외야는 *0.907 */
function cFair(pt,margin=1.6){ const lim=Math.max(0,(89-pt[1])*(pt[1]>56?1.09:.907)-margin), dx=pt[0]-50; return Math.abs(dx)>lim?[50+Math.sign(dx)*lim,pt[1]]:pt; }
function cTeamCol(tid){ const t=G.teams[tid]; return t?tpal(t)[3]:'#888'; }
/* 새 기록의 송구 아웃 목적지를 우선하고, 옛 기록은 베이스·득점 변화로 복원한다. */
function cRunnerMoves(g,k){
 const x=g.pbp[k];
 if(!x||typeof x[1]!=='number')return [];
 const before=cBefore(g,k),after=x[5],hr=x[3]==='HR';
 const recorded=Array.isArray(x[14])?x[14]:[],moves=[];
 const fact=gamePA(x),batterOut=['OUT','K','SAC','DP'].includes(x[3])&&!after.includes(x[1])&&!fact.fc&&!fact.error;
 const contactOut=batterOut&&x[3]!=='K';
 const leadOut=recorded.filter(m=>m.result==='out'&&before.bases.includes(m.id)).length;
 let scores=x[6]-(hr?1:0),outsLeft=Math.max(0,(x[4]??0)-before.outs-Number(batterOut)-leadOut);
 for(let i=2;i>=0;i--){
   const id=before.bases[i];
   if(!id)continue;
   const m=recorded.find(m=>m.id===id),j=after.indexOf(id),from=i+1;
   if(m?.result==='out'){moves.push({id,from,to:m.to,out:1});continue;}
   if(j>=0&&j!==i){moves.push({id,from,to:j+1});continue;}
   if(j<0&&scores>0){moves.push({id,from,to:4,score:1});scores--;continue;}
   if(j<0&&outsLeft>0){moves.push({id,from,to:from+1,out:1});outsLeft--;continue;}
   // Some engines leave runners on their old bags in a third-out record.
   // They still break with two outs or when forced on an inning-ending
   // grounder. Nobody scores on the last force, even if he touches home.
   const running=contactOut&&x[4]===3&&(before.outs===2||
     (fact.bipType==='GB'||x[3]==='DP')&&before.bases.slice(0,i).every(Boolean));
   if(running||j<0)moves.push({id,from,to:from+1,noRun:true});
 }
 return moves;
}
/* 카드 배치: 키가 같은 카드는 이동, 없어진 카드는 사라지고 새 카드는 나타남 */
function cPlace(el,pt,ms){ if(ms>=250&&el.classList){ el.classList.add('mv'); clearTimeout(el._mvT); el._mvT=setTimeout(()=>el.classList.remove('mv'),ms/cSpd()); } el.style.transition=ms?`left ${ms/cSpd()}ms linear, top ${ms/cSpd()}ms linear, opacity .25s`:'none'; el.style.left=pt[0]+'%'; el.style.top=pt[1]+'%'; if(typeof Match3D!=='undefined'&&el.dataset?.k)Match3D.move(el.dataset.k,pt,ms/cSpd()); }
function cSync(T,ms){ const st=document.getElementById('cs-diamond'); if(!st)return; st.querySelectorAll('.cc.gone').forEach(el=>el.remove()); const have={}; st.querySelectorAll('.cc').forEach(el=>have[el.dataset.k]=el);
  const keep={}; for(const t of T){ keep[t.k]=1; let el=have[t.k]; if(!el){ el=cCard(t.k,t.id,t.cls,t.lab,t.col,t); cPlace(el,t.from||t.pt,0); st.appendChild(el); if(t.from){ el.getBoundingClientRect(); cPlace(el,t.pt,ms||400); } }
    else { el.className='cc '+t.cls; cPlace(el,t.pt,ms); const kr=el.querySelector('.kr'); el.dataset.slot=t.slot||''; if(kr&&t.u)castMapPlayer(kr,t.u,t.cls,t.no,t.id); const em=el.querySelector('em.cc-h'); if(em){ if(/[좌우][타투]/.test(t.lab||'')){ em.textContent=t.lab; em.className='cc-h '+(/좌/.test(t.lab)?'l':'r'); } else em.remove(); } } }
  for(const k in have)if(!keep[k])have[k].classList.add('gone'); }
function castSheet(){ const c=UI.cast; const g=G.games[c.g]; if(!g)return '';
  const {day,venue}=castMountOptions(g);
  const fieldBg=`<canvas id="cs-map" class="cs-bg" aria-hidden="true"></canvas><div class="cs-diamond" id="cs-diamond">
    ${CBS.map(([x,y],i)=>`<i id="cs-b${i}" class="map-base" style="left:${x}%;top:${y}%"></i>`).join('')}`;
  const md=castPace(c.mode);
  return `<div class="cast match-dashboard" data-view="${c.view||'field'}" data-lineups="${castLineupsOpen()?'open':'closed'}" data-dugout="${castPref('dugout')?'open':'closed'}" data-faces="${castPref('faces')?'open':'closed'}" data-mgr="${castPref('mgr')?'open':'closed'}" data-g="${c.g}"${c.ul?' data-ul="1"':''} role="region" aria-label="경기 대시보드">
  <header class="cs-top"><div class="cs-board" id="md-live-score"><span class="cs-tm" style="${castClubStyle(g.away)};--score-team:var(--club);--score-ink:var(--club-ink)">${castBadge(g.away,26)}<i title="${esc(tfull(g.away))}">${esc(tnick(g.away))}</i><b id="cs-sa">0</b></span><span class="cs-mid"><b id="cs-inn">1회초</b></span><span class="cs-tm r" style="${castClubStyle(g.home)};--score-team:var(--club);--score-ink:var(--club-ink)"><b id="cs-sh">0</b><i title="${esc(tfull(g.home))}">${esc(tnick(g.home))}</i>${castBadge(g.home,26)}</span>${mdLiveCount()}<button type="button" class="md-hud-open" data-a="castBox" title="현재 경기 기록 열기" aria-label="현재 경기 기록 열기"></button><span id="md-score-change" class="md-score-change" role="status" hidden></span></div>
    <div class="md-match-meta">
      <svg class="md-park-icon" viewBox="0 0 40 36" width="40" height="36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 20 3 5m31 15 3-15M2 3l10-1 .5 5-10 1zm36 0L28 2l-.5 5 10 1z"/>
        <path stroke="#b3c8df" fill="#233c4b" d="M2 20c1-9 35-9 36 0l-3 10q-15 8-30 0z"/>
        <ellipse cx="20" cy="20" rx="18" ry="6" fill="#142336" stroke="#b4c7de"/>
        <path d="M8 24q12-9 24 0M10 29l1 3m7-2v3m5-3v3m7-4-1 3"/>
        ${day?'<circle cx="20" cy="8" r="4" fill="#ffcb66" stroke="none"/>':'<path d="M20 2a5 5 0 0 0 6 7 5.8 5.8 0 1 1-6-7Z" fill="#f8ecd7" stroke="none"/>'}
      </svg><strong>${esc(venue.name)}<small>${venue.dome?'돔 · ':''}${day?'주간 경기':'야간 경기'}</small></strong><b id="md-status">경기 중계</b><span>${dstr(g.day)} <span class="md-header-kind">· ${g.kind&&g.kind!=='노히트 도전'?esc(g.kind):'정규시즌'}</span></span></div>
    ${castModeButtons(md)}<button class="md-control md-play" data-a="castPlay" id="cs-play">${c.play&&!c.pre?'일시정지':'재생'}</button><button class="md-control" data-a="castSpd" id="cs-spd" title="재생 속도">${c.spd||1}배속</button><button class="md-control" data-a="castSnd" id="cs-snd" aria-pressed="${sndPref()}">${sndPref()?'소리 켬':'소리 끔'}</button><button class="md-control md-back-field" data-a="castView" data-v="field" aria-label="기록 닫고 중계 화면으로">← 중계 화면</button><button class="md-control md-more-btn" data-a="castMore" aria-expanded="false">더보기</button><button class="md-control" data-a="castBox">박스스코어</button><button class="md-control" data-a="castExit">나가기</button><nav class="md-mobile-nav" aria-label="중계 화면">${[['field','경기'],['data','기록'],['teams','선수단']].map(([k,l])=>`<button data-a="castView" data-v="${k}" class="${(c.view||'field')===k?'on':''}">${l}</button>`).join('')}</nav><div class="md-live-strip"><div class="md-live-matchup" id="cs-vs" role="group" aria-label="현재 타자와 투수"></div></div></header>
  <div class="md-layout" style="${mdPlotStyle(g)}"><div class="cs-faces" id="cs-faces" aria-live="off"></div>${mdClubTabs(g)}${mdTeamPanel(g,'a')}<main class="md-center"><div class="md-top-grid"><section class="md-panel"><header><b>경기 기록</b>${mdPlotKey(g)}</header><div id="md-stats"></div></section><section class="md-panel"><header><b>주요 장면</b><span>다시 보기</span></header><div id="md-events"></div></section><section class="md-panel"><header><b>안타 흐름</b>${mdPlotKey(g)}</header><div id="md-hits"></div></section></div>
    <div class="md-play-grid"><section class="md-field-panel md-panel"><header><b>${esc(tshort(g.away))} vs ${esc(tshort(g.home))}</b><span>구장 중계</span></header><div class="md-field-body"><div class="md-field-hud" aria-label="경기 상황" role="region" hidden><div class="md-hud-kind">${esc(g.kind||'정규시즌')}</div></div>${mdFieldTrack()}<div class="cs-stage" id="cs-stage" data-renderer="pending"><div class="cs-mgr" id="cs-mgr" aria-live="off"></div><details class="cs-view-options"><summary>화면 설정</summary><div class="cs-view-list">${castLensControls()}<button data-a="castTrace" id="cs-trace" aria-pressed="${castPref('trace')}">${castPref('trace')?'공 궤적 켬':'공 궤적 끔'}</button><button class="cs-cam-view" data-a="castCam" id="cs-cam" title="타구 장면에서 카메라가 공을 따라 움직일지, 구장 전체를 고정해 보여 줄지 고릅니다" aria-pressed="${camPref()==='fixed'}">${camPref()==='fixed'?'화면 고정':'화면 움직임'}</button><button class="cs-faces-view" data-a="castFaces" aria-pressed="${castPref('faces')}">${castPref('faces')?'선수 카드 접기':'선수 카드 보기'}</button><button class="cs-lineup-view" data-a="castLineups" aria-pressed="${castLineupsOpen()}">${castLineupsOpen()?'라인업 접기':'라인업 보기'}</button>${castStandInfo(venue)}</div></details><div id="cs-3d" class="cs-3d" data-state="pending"${c.pre?' data-pre="1"':''} aria-label="3D 야구 중계"><span class="cs-3d-status" role="status">선수들이 준비하고 있습니다 · 경기장 불러오는 중…</span>${matchPrepLineups(g)}<span class="cs-3d-acts"><button class="cs-3d-retry" data-a="castRetry3d">3D 다시 시도</button><button class="cs-3d-reload" data-a="castReload3d" title="게임을 저장하고 페이지를 새로 엽니다">새로고침</button></span></div>${fieldBg}<svg class="cs-trail" id="cs-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><div class="cs-shd" id="cs-shd"></div><div class="cs-ball" id="cs-ball"></div></div><div class="cs-sit" id="cs-sit"></div><div class="cs-fx" id="cs-fx"></div><div class="cs-flash" id="cs-flash" aria-hidden="true"></div><div class="cs-endcard" id="cs-endcard" hidden></div><div class="cs-bn" id="cs-bn"></div>${c.ul?'<div class="ulc" id="ulc" hidden></div>':''}</div></div><div class="cs-cap" id="cs-cap" role="status" aria-live="polite" aria-atomic="true"><span class="cs-cap-club"></span><span class="cs-voice"><b></b></span><span id="cs-swing" class="cs-swing" hidden></span></div><ol class="cs-log" id="cs-log" aria-label="문자 중계" tabindex="0"></ol></section>
    ${mdPitchDock()}<div class="md-charts"><section class="md-panel"><header><b>득점 흐름</b>${mdPlotKey(g)}</header><div id="md-flow"></div></section><section class="md-panel"><header><b>홈 승리 확률</b><span>상황 기반 추정</span></header><div id="md-prob"></div><div class="cs-wpw"><div class="cs-wp"><span class="wa" style="background:var(--plot-a)"></span><i id="cs-wpa" style="background:var(--plot-h)"></i><span class="cs-wpt" id="cs-wpt"></span></div></div></section></div></div></main>${mdTeamPanel(g,'h')}</div>
  <div class="md-ticker" id="md-ticker" aria-label="타구장 소식"></div><div class="md-comment" id="md-comment" aria-live="polite"></div><div class="md-linescore" id="md-linescore"></div>
  <section class="md-dugout"><div class="md-roster-label"><button class="md-dugout-toggle" data-a="castDugout" aria-expanded="${castPref('dugout')}">${castPref('dugout')?'선수단 ▾':'선수단 ▴'}</button><b>출전 선수</b><div>${[['a',g.away],['h',g.home]].map(([k,tid])=>`<button data-a="castTeam" data-v="${k}">${esc(tshort(tid))}</button>`).join('')}</div></div><div class="md-roster" id="md-roster"></div></section>
  <nav class="md-replay" aria-label="중계 재생"><button class="md-control" data-a="castStep" data-v="-1">이전 타석</button><button class="md-control" data-a="castStep" data-v="1">다음 타석</button><button class="md-control" data-a="castInning">다음 이닝</button><span id="md-progress"></span><input id="md-seek" data-a="castSeek" type="range" min="0" max="${g.pbp.length}" value="${c.k}" aria-label="재생 시점"><button class="md-control" data-a="castWin" title="지금 장면 다음에 나오는 득점 장면으로 건너뜁니다(결과는 미리 알려 주지 않습니다)">다음 득점</button><button type="button" class="md-control" data-a="castReturn">결과로</button></nav></div>`;
}
/* 필드 카드: 얼굴 + 이름 + 능력치 하나 */
function cCard(key,id,cls,lab,col,t){ const p=G.players[id]; const el=document.createElement('button'); el.className='cc '+cls; el.dataset.k=key; el.dataset.a='castPlayer'; el.dataset.v=id; el.style.setProperty('--tc',col);
  const ov=p&&/bat|pit/.test(cls)?scoutReport(p).cur:null; const u=(t&&t.u)||{S:col,D:'#0008'};
  el.dataset.slot=t?.slot||'';
  el.title=[t?.name||p?.name,lab].filter(Boolean).join(' · ');
  el.innerHTML=`<span class="cc-f"><svg class="kp" viewBox="-25 -27 50 50" aria-hidden="true"><g class="kr"></g></svg>${ov!=null?`<b class="cc-o" style="--c:${rcol(ov)}">${dv(ov)}</b>`:''}</span><span class="cc-n">${esc(p?fname(p):t?.name||'?')}</span>${/bat|pit/.test(cls)&&/[좌우][타투]/.test(lab||'')?`<em class="cc-h ${/좌/.test(lab)?'l':'r'}">${esc(lab)}</em>`:''}`;
  castMapPlayer(el.querySelector('.kr'),u,cls,t?.no,id);
  return el;
}
/* 오늘 기록 */
function cToday(g,k,id,isP){ const L=g.pbp; let pa=0,ab=0,h=0,hr=0,rbi=0,bb=0,so=0,outs=0,r=0,bf=0,half=-1,o0=0,cp=null;
  for(let i=0;i<k&&i<L.length;i++){ const x=L[i]; if(x[0]!==half){ half=x[0]; o0=0; }
    if(x[1]==='PC'){ cp=x[2]; continue; } if(x[1]==='SB'||x[1]==='CS'){ if(isP&&x[1]==='CS'&&cp===id)outs+=Math.max(0,x[3]-o0); o0=x[3]; continue; } if(typeof x[1]!=='number')continue; cp=x[2];
    if(isP&&Array.isArray(x[10]))r+=x[10].filter(z=>z===id).length;
    if(isP&&x[2]===id){ bf=(bf||0)+1; outs+=Math.max(0,x[4]-o0); if(!Array.isArray(x[10]))r+=x[6]; if(x[3]==='K')so++; if(x[3]==='BB')bb++; if(['1B','2B','3B','HR'].includes(x[3]))h++; }
    if(!isP&&x[1]===id){ pa++; if(x[3]!=='BB'&&x[3]!=='HBP'&&x[3]!=='SAC'&&!x[13])ab++; if(['1B','2B','3B','HR'].includes(x[3]))h++; if(x[3]==='HR')hr++; rbi+=x[12]!=null?x[12]:x[6]; }
    o0=x[4]; }
  if(isP)return outs||r||h||bf?`${Math.floor(outs/3)}${outs%3?'.'+outs%3:''}이닝 ${r}실점 ${so}K${bb?` ${bb}볼넷`:''}`:'첫 등판'; /* 상대한 타자가 있으면(볼넷만 줬어도) 첫 등판이 아니다 */
  return pa?`${ab}타수 ${h}안타${hr?` ${hr}홈런`:''}${rbi?` ${rbi}타점`:''}`:'오늘 첫 타석'; }
function cMan(g,k,id,isP){ const p=G.players[id]; if(!p)return ''; const ov=scoutReport(p).cur;
  const sea=isP?`ERA ${eraAt(g,k,id)}`:(()=>{ const r=batAt(g,k,id); if(!r)return '시즌 기록 없음'; return `${fmt3(r.avg)} · ${r.hr}홈런 · OPS ${fmt3(r.ops)}`; })();
  return `<button class="cs-p" data-a="castPlayer" data-v="${id}">${avImg(p)}<span class="cs-pm"><span class="cs-pr"><i>${isP?'투수':'타자'}</i><b>${esc(p.name)}</b>${rchip(ov)}</span><span class="cs-ps">${sea}</span><span class="cs-pd">오늘 ${cToday(g,k,id,isP)}</span></span></button>`; }
function cSide(g,k){ if(document.querySelector('.match-dashboard')){castDashboardUpdate(g,k);return;} const L=g.pbp; const v=document.getElementById('cs-vs'), lg=document.getElementById('cs-log'); if(!v)return; { const bd=document.querySelector('.cs-body'); if(bd)bd.classList.toggle('fin',k>=L.length); }
  const x=L[Math.min(k,L.length-1)]; const bid=k<L.length&&typeof x[1]==='number'?x[1]:null; const pid=cPit(g,Math.min(k,L.length-1));
  v.innerHTML=k>=L.length?(()=>{ const m=gameMvp(g); return `<div class="cs-fin"><div><b>경기 종료 · ${tshort(g.away)} ${g.as} : ${g.hs} ${tshort(g.home)}</b>${m?`<button class="mvp" data-a="castPlayer" data-v="${m.p.id}">${G.players[m.p.id]?avImg(m.p):''}<span><em>오늘의 선수</em><b>${esc(m.p.name)}</b><i>${m.p.isP?cToday(g,L.length,m.p.id,true):cToday(g,L.length,m.p.id,false)} · 승리 기여 +${Math.round(m.v*100)}%</i></span></button>`:''}</div><button class="btn small" data-a="castBox">박스스코어</button></div>${gmMemo(g)}`; })():ourStrip(g,k)+(bid?abPanel(g,k):(pid?cMan(g,k,pid,true):''));
  lg.innerHTML=L.slice(Math.max(0,k-8),k).reverse().map((y,i)=>{ const cl=pbpCall(g,k-1-i); return `<p class="${i===0?'cur':''}${y[6]?' run':''}"><span>${cHalfTxt(y[0])}</span>${esc(cl.c)}</p>`; }).join('')||'<p class="muted">플레이볼</p>'; }
function cSit(st,x){ const el=document.getElementById('cs-sit'); if(!el)return; const risp=!!(st.bases[1]||st.bases[2]); const late=st.half>=16&&Math.abs(st.sa-st.sh)<=2;
  const t=risp&&st.bases[0]&&st.bases[1]&&st.bases[2]?'만루 찬스':risp?'득점권 찬스':late?'승부처':''; el.textContent=t; el.className='cs-sit'+(t&&x&&typeof x[1]==='number'?' on':''); }
/* 중계 카메라(사용자 11-14): '화면 고정'은 타구 때 구장 전체를 잡은 한 화면으로만 바꾸고 따라 돌거나 당겨 잡지 않는다. 기본은 지금처럼 움직임. 소리처럼 이 브라우저에 기억 */
function camPref(){ try{ return localStorage.getItem('fo_cam')==='fixed'?'fixed':'move'; }catch(e){ return 'move'; } }
/* cafe 12-19 viewer zoom: ＋/－ buttons and a two-finger pinch on the 3D stage; kept per browser like the other view settings */
const CAST_ZOOM=[.55,.65,.75,.87,1,1.15,1.3];
/* cafe 1160: the 3D zoom pair sits in the pitch row next to 투구판 (mdPitchDock), outside the field; shown only while the 3D view runs (CSS :has ready) */
function castZoomCtl(){ return `<span class="cs-zoom" role="group" aria-label="화면 확대"><button type="button" data-a="castZoom" data-v="-1" aria-label="넓게 보기" title="넓게 보기">－</button><button type="button" data-a="castZoom" data-v="1" aria-label="가깝게 보기" title="가깝게 보기">＋</button></span>`; }
function castZoomPref(){ try{ const z=+localStorage.getItem('fo_cam_zoom'); return z>=.5&&z<=1.6?z:1; }catch(e){ return 1; } }
function castZoomSet(z,keep){ z=Math.max(.5,Math.min(1.6,+z||1)); try{ if(keep!==false)localStorage.setItem('fo_cam_zoom',String(Math.round(z*100)/100)); }catch(e){} if(c3DActive())Match3D.viewZoom?.(z); return z; }
function castPinchBind(host){ if(!host||host.dataset.pinch)return; host.dataset.pinch='1'; let d0=0,z0=1; const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  host.addEventListener('touchstart',e=>{ if(e.touches.length===2){ d0=dist(e.touches); z0=castZoomPref(); } },{passive:true});
  host.addEventListener('touchmove',e=>{ if(e.touches.length!==2||!d0)return; e.preventDefault(); castZoomSet(z0*dist(e.touches)/d0,false); },{passive:false});
  host.addEventListener('touchend',e=>{ if(d0&&e.touches.length<2){ d0=0; castZoomSet(c3DActive()&&Match3D.viewZoom?Match3D.viewZoom():z0); } },{passive:true}); }
function cCamApply(){ try{ if(!c3DActive())return; Match3D.viewZoom?.(castZoomPref()); castPinchBind(document.getElementById('cs-3d')); Match3D.pitchView?.(castPitchView()); Match3D.ballTrace?.(castPref("trace")); Match3D.cameraStyle?.(camPref()); }catch(e){} }
function cDraw(k,ms){ document.getElementById('cs-record')?.remove();castVictoryClear();mdShowContact(null);cScoreClear();castClearTurn();cCamApply(); {const st=document.getElementById('cs-stage');if(st)st.dataset.board='';} const banner=document.getElementById('cs-bn');if(banner)banner.className='cs-bn'; CT.pitch=null; const c=UI.cast;c.completed=null;castRecapBar(c); const g=G.games[c.g]; const L=g.pbp; const st=k>=L.length?replayFinalState(g,pbpState(g,L.length-1)):cBefore(g,k);
  const targets=k>=L.length?[]:cTargets(g,k,st); cSync(targets,ms); cSync3D(g,k,st,targets); cBoard(g,st); cSide(g,k); cSit(st,L[k]); c.wp=k>=L.length?(g.hs===g.as?.5:g.hs>g.as?1:0):wpHome(st,wpMax(g)); try{ if(k>=L.length){ const bar=document.getElementById('cs-wpa'); if(bar)bar.style.width=(c.wp*100)+'%'; const tx=document.getElementById('cs-wpt'); if(tx)tx.textContent=g.hs===g.as?'무승부':`${tshort(g.hs>g.as?g.home:g.away)} 승리`; } else cWp(g,st,null); }catch(e){}
  cCap(castReady(g,k),'','ready'); cPitchReset(g,k); cFx(''); cEndCard(g,k>=L.length); /* 경기가 끝나면 결과 카드 하나(점수·승리 팀·오늘의 선수·박스스코어·나가기)만 남긴다 */ const pb=document.getElementById('cs-play'); if(pb){pb.textContent=c.play&&!c.pre&&k<L.length?'일시정지':'재생';pb.dataset.playing=String(pb.textContent==='일시정지');} }
/* PC 3D 중계: 좌우 라인업 칸(각 약 200px)은 기본으로 접어 3D 화면을 넓힌다. 펼침 여부는 이 브라우저에만 기억 */
/* 3D 중계 접고 펼치는 상자(사용자 11-16, FM 참고): 하단 선수단 줄, 좌우 타자·투수 카드. 처음에는 펼친 상태, 이 브라우저에 기억 */
function castPref(k){ try{ if(k==='mgr')return localStorage.getItem('fo-cast-mgr')==='1'; if(k==='dugout')return localStorage.getItem('fo-cast-dugout2')==='1'; return localStorage.getItem('fo-cast-'+k)!=='0'; }catch(e){ return k!=='dugout'&&k!=='mgr'; } } /* 하단 선수단 바는 기본 접힘(owner 12-01: 좌우 패널과 겹침). 새 키라 예전 '펼침' 설정도 한 번 접힌다 */
function castLineupsOpen(){ try{ return localStorage.getItem('fo-cast-lineups')!=='0'; }catch(e){ return true; } } /* 기본은 좌우 라인업을 편 화면(사용자 11-17). 접으면 기억 */
/* 경기 종료 카드: 예전에는 빈 구장 위에 '경기 종료' 큰 글씨·자막·빈 투구판·나가기 버튼이 따로 떠 있었다 */
/* 경기 결과 화면(사용자 11-13): 경기 전 선발 라인업 소개와 같은 틀. 머리글 + 구단색 패널 두 개(원정·홈) + 아래 해설·버튼 */
/* 경기 후 숫자(사용자 11-16, 평점 대신 승리 확률 기여): 기여 순위, 팀별 투수 운용, 감독 운영 합계 */
function cEndNums(g){ try{ const W=typeof wpaUpTo==='function'?wpaUpTo(g,g.pbp.length):{}, side=id=>g.box.a.bat.some(x=>x.id===id)||g.box.a.pit.some(x=>x.id===id)?'a':'h', nm=id=>esc(G.players[id]?.name||mdPlayer(g,id).name), col=sd=>cTeamCol(sd==='h'?g.home:g.away);
  const all=Object.entries(W).map(([id,v])=>[+id,v]).filter(r=>Math.abs(r[1])>=.005).sort((a,b)=>b[1]-a[1]), top=all.slice(0,5), low=all.filter(r=>r[1]<0).slice(-2).reverse();
  const row=([id,v])=>`<li style="--tc:${col(side(id))}"><button data-a="castPlayer" data-v="${id}">${nm(id)}</button><small>${esc(tshort(side(id)==='h'?g.home:g.away))}</small>${mdWpa(v)}</li>`;
  const pen=sd=>`<div class="cs-npen" style="--tc:${col(sd)}"><h4>${esc(tshort(sd==='h'?g.home:g.away))} 투수 운용</h4><ol>${g.box[sd].pit.map((q,i)=>`<li><i>${i?'구원':'선발'}</i><b>${nm(q.id)}${q.d?`<small>${q.d}</small>`:''}</b><span>${ipStr(q.outs)}이닝 · ${q.pc||0}구 · ${q.r??q.er}실점</span>${mdWpa(W[q.id]||0)}</li>`).join('')}</ol></div>`;
  const E=typeof mdMgrEvents==='function'?mdMgrEvents(g,g.pbp.length):[], mg=sd=>{ const L=E.filter(e=>e.side===sd); return `<span style="--tc:${col(sd)}">${esc(tshort(sd==='h'?g.home:g.away))} 감독 <em>${L.length}건</em> ${mdWpa(L.reduce((a,e)=>a+e.w,0))}</span>`; };
  return `<div class="cs-nrank"><h4>승리 확률 기여</h4><ol>${top.map(row).join('')}</ol>${low.length?`<h4 class="neg">가장 많이 깎은 선수</h4><ol>${low.map(row).join('')}</ol>`:''}</div>${pen('a')}${pen('h')}<div class="cs-nmgr"><h4>감독 운영</h4>${mg('a')}${mg('h')}</div>`; }catch(e){ return ''; } }
function cEndCard(g,on){ const el=document.getElementById('cs-endcard'); if(!el)return; const dash=el.closest('.match-dashboard'); if(dash)dash.classList.toggle('md-ended',!!on); el.hidden=!on; if(!on){ el.innerHTML=''; el._result=null; return; }
  // A late 3D mount redraws the same position. Keep result tabs, focus
  // and the ladder's next-game/commit button attached during that redraw.
  if(el._result===g&&el.querySelector('.cs-result'))return;
  el._result=g;
  const victory=castTitleSeries(g);
  const m=gameMvp(g), tie=g.hs===g.as, win=tie?null:g.hs>g.as?g.home:g.away, key=typeof gmKey==='function'?gmKey(g):{};
  const panel=side=>{ const tid=side==='a'?g.away:g.home, B=g.box[side], col=cTeamCol(tid), sc=side==='a'?g.as:g.hs, res=tie?'무승부':win===tid?'승리':'패배';
    const pos=new Map(castLineup(g,side,g.pbp.length).map(r=>[r.id,r.pos])), bats=B.bat.filter(x=>(x.ab||0)+(x.bb||0)+(x.hbp||0)+(x.sh||0)+(x.sf||0)>0).slice(0,10);
    const H=B.bat.reduce((n,x)=>n+(x.h||0),0), E=boxTeamE(B);
    const dec=B.pit.find(q=>q.d==='승')||B.pit.find(q=>q.d==='패')||B.pit[0], sv=B.pit.find(q=>q.d==='세');
    const pl=q=>`${ipStr(q.outs)}이닝 ${q.r??q.er}실점 · 삼진 ${q.so}`;
    return `<div class="cs-pl" style="--tc:${col}"><header>${castBadge(tid,40)}<div><b>${esc(tname(tid))}</b><small>${side==='a'?'원정':'홈'} · ${res} · 안타 ${H} · 실책 ${E}</small></div><strong class="cs-rs">${sc}</strong></header><div class="cs-pl-h"><span>#</span><span>선수</span><span>포지션</span><span>타수</span><span>안타</span><span>타점</span></div><ol>${bats.map((x,i)=>`<li><i>${i+1}</i><b>${esc(G.players[x.id]?.name||x.n||'')}${x.hr?`<small>홈런${x.hr>1?' '+x.hr:''}</small>`:''}</b><span>${esc(POSK[pos.get(x.id)]||pos.get(x.id)||'')}</span><em>${x.ab||0}</em><em>${x.h||0}</em><em>${x.rbi||0}</em></li>`).join('')}</ol>${dec?`<div class="cs-pl-sp"><span>${dec.d==='승'?'승리투수':dec.d==='패'?'패전투수':'선발투수'}</span><b>${esc(G.players[dec.id]?.name||dec.n||'')}</b><em>${pl(dec)}${sv?` · 세이브 ${esc(sv.n)}`:''}</em></div>`:''}</div>`; };
  const talk=[tie?`${tshort(g.away)} ${g.as} : ${g.hs} ${tshort(g.home)}, 무승부로 끝났습니다.`:`${Math.max(g.as,g.hs)} 대 ${Math.min(g.as,g.hs)}, ${tshort(win)}의 승리입니다.`, key.gw?`결승 장면 · ${key.gw}`:'', key.dec||''].filter(Boolean);
  el.innerHTML=`<div class="cs-prep cs-result" role="dialog" aria-label="경기 결과" data-tab="board"><div class="cs-prep-heading"><b>${victory?esc(tname(victory.winner))+' 우승':'경기 결과'}</b><span>${esc(castVenue(g).name)} · ${dstr(g.day)}</span><span class="cs-rtabs"><button data-a="castEndTab" data-v="board" class="on">전광판</button><button data-a="castEndTab" data-v="box">결과</button><button data-a="castEndTab" data-v="num">숫자</button></span></div><div class="cs-prep-teams"><section class="cs-bcard">${typeof pgBoard==='function'?pgBoard(g,{cls:'cs-pgb'}):''}</section><section class="cs-pcard cs-rcard">${panel('a')}${panel('h')}</section><section class="cs-ncard">${cEndNums(g)}</section></div><div class="cs-prep-foot"><div class="cs-prep-talk"><span>해설</span>${talk.map(t=>`<p>${esc(t)}</p>`).join('')}${m?`<button class="cs-rmvp" data-a="castPlayer" data-v="${m.p.id}">${G.players[m.p.id]?avImg(m.p):''}<span><em>오늘의 선수</em><b>${esc(m.p.name)}</b><i>${cToday(g,g.pbp.length,m.p.id,!!m.p.isP)}</i></span></button>`:''}</div><div class="cs-prep-go">${!UI.cast?.ul?'<button class="btn cs-recap-button" data-a="castReplay">하이라이트 보기</button>':''}${victory?'<button class="btn cs-title-replay" data-a="castFinal">우승 순간 다시 보기</button>':'<button class="btn" data-a="castBox">박스스코어</button>'}<button class="btn primary cs-prep-start cs-endbtn" id="cs-endbtn" data-a="castClose">나가기</button></div></div></div>`;
  if(UI.cast?.ul?.end)ulcEnd(UI.cast);
}
/* 연출 */
function cFx(t){
  if(t==='삼진')umpCall('스트라이크 아웃');
  else if(/아웃$|병살$|삼중살$/.test(t||''))umpCall('아웃');
  // Captions carry the play. Leave the former center overlay empty.
  const el=document.getElementById('cs-fx');
  if(el){el.className='cs-fx';el.textContent='';}
}
/* 홈런 축포: 구장 위 하늘에 폭죽 몇 발(사용자 피드백 11-06). 2.6초 뒤 스스로 지운다. 움직임 줄이기 설정이면 생략 */
function cFireworks(){ const st=document.getElementById('cs-stage'); if(!st||matchMedia('(prefers-reduced-motion: reduce)').matches)return; const cv=document.createElement('canvas'); cv.className='cs-fw'; const r=st.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio||1); cv.width=Math.round(r.width*dpr); cv.height=Math.round(r.height*dpr); st.appendChild(cv); const x=cv.getContext('2d'); if(!x){ cv.remove(); return; } x.scale(dpr,dpr);
  const W=r.width, H=r.height, P=[], cols=['#ffd54a','#ff6b6b','#6be3ff','#ffffff','#9cff7a','#ff9df2']; const burst=(t)=>{ const cx=W*(.18+matchFxRandom()*.64), cy=H*(.1+matchFxRandom()*.25), c=cols[Math.floor(matchFxRandom()*cols.length)]; for(let i=0;i<46;i++){ const a=Math.PI*2*i/46, v=1.6+matchFxRandom()*2.2; P.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c,t0:t,life:1100+matchFxRandom()*500}); } };
  const t0=performance.now(); const shots=[0,280,620,900,1250]; let n=0; const step=now=>{ if(!cv.isConnected)return;const t=now-t0; while(n<shots.length&&t>=shots[n]){ burst(t); n++; } x.clearRect(0,0,W,H); for(const p of P){ const a=t-p.t0; if(a<0||a>p.life)continue; p.x+=p.vx; p.y+=p.vy; p.vy+=.035; p.vx*=.985; p.vy*=.985; x.globalAlpha=1-a/p.life; x.fillStyle=p.c; x.beginPath(); x.arc(p.x,p.y,1.8,0,7); x.fill(); } if(t<2600&&cv.isConnected)requestAnimationFrame(step); else cv.remove(); }; requestAnimationFrame(step); }
function cBurst(pt,col,n){ const st=document.getElementById('cs-diamond'); if(!st)return; for(let i=0;i<(n||22);i++){ const d=document.createElement('i'); d.className='cs-pt'; const a=matchFxRandom()*Math.PI*2, r=8+matchFxRandom()*18;
  d.style.left=pt[0]+'%'; d.style.top=pt[1]+'%'; d.style.setProperty('--dx',(Math.cos(a)*r)+'cqw'); d.style.setProperty('--dy',(Math.sin(a)*r)+'cqw'); d.style.background=i%3?col:'#ffd24d'; d.style.animationDuration=(0.9+matchFxRandom()*.5)/cSpd()+'s'; st.appendChild(d); setTimeout(()=>d.remove(),1600/cSpd()); } }
function cScoreClear(){
 const change=document.getElementById('md-score-change');
 if(change){change.hidden=true;change.textContent='';change.removeAttribute('title');}
 for(const id of ['cs-sa','cs-sh'])document.getElementById(id)?.classList.remove('pop');
}
function cScorePop(g,side,runs,homer,st){
 cScoreClear();
 const score=document.getElementById(side==='h'?'cs-sh':'cs-sa'),change=document.getElementById('md-score-change');
 if(!score||!change)return;
 void score.offsetWidth;
 score.classList.add('pop');
 const tid=side==='h'?g.home:g.away;
 cScoreNotice(change,tid,homer?'hr':'run',castScoreKind(g,UI.cast.k,st,side==='h')+' '+(homer?'홈런':'득점')+' +'+runs+'점');
}
function cFieldNotice(g,k){
 const finish=castFieldFinish(g.pbp[k]),change=document.getElementById('md-score-change');
 if(!finish||!change||!change.hidden)return;
 const tid=castCallSide(g,k,g.pbp[k][24].error==='rundown'?'attack':'defense');
 change.title=finish.path.map(pos=>{
   const f=c3DFielder(g,k,pos);
   return (PC_POS[pos]||pos)+(f?' '+pNmAny(f.id,g):'');
 }).join(' → ')+(g.pbp[k][24].error==='rundown'?' 송구 실책':'');
 cScoreNotice(change,tid,'field',finish.code+'  '+finish.title);
}
function cScoreNotice(change,tid,kind,text){
 change.style.cssText=castClubStyle(tid);
 change.dataset.kind=kind;
 change.textContent=text;
 change.hidden=false;
 // Give the notice a full visible interval even on a slow first frame
 // of the landing shot. A seek or a new play still clears it immediately.
 const token=CT.tok,cast=UI.cast,k=cast?.k,notice=change._notice={};
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(token===CT.tok&&UI.cast===cast&&cast?.k===k&&!change.hidden)
   castLater(()=>{if(change._notice===notice)cScoreClear();},1900);
 }));
}
function cTrail(from,to,arc,ms,cls){ const sv=document.getElementById('cs-trail'); if(!sv)return; const cx=(from[0]+to[0])/2, cy=(from[1]+to[1])/2-(arc?cDist(from,to)*.28:0);
  const p=document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',`M${from[0]} ${from[1]} Q${cx} ${cy} ${to[0]} ${to[1]}`); p.setAttribute('class','tr '+(cls||'')); sv.appendChild(p);
  const len=p.getTotalLength?p.getTotalLength():60; p.style.strokeDasharray=len; p.style.strokeDashoffset=len;
  p.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:ms/cSpd(),fill:'forwards'}); setTimeout(()=>{ p.style.transition='opacity .6s'; p.style.opacity=0; setTimeout(()=>p.remove(),700); },(ms+700)/cSpd()); }
function cTrailClear(){ const sv=document.getElementById('cs-trail'); if(sv)sv.innerHTML=''; }
/* 이닝 시작 배너(경기장 전체를 어둡게 덮고 '○회초 · ○○ 공격'을 1초 띄우던 화면)는 뺐다(사용자 11-19: 이닝마다 검게 덮이는 화면). 이닝·공격 팀은 점수판에 늘 보인다. 공수 교대 소리만 남긴다 */
function cHalfCue(){ sfx('bong',.55); }
/* 볼 수 있는 장면 고르기 */
// Rank isolated plays and rallies separately. The short reel shares the
// same game, with its own scene indices and decisive pitch selection.
const CHL=new WeakMap();
function cHlBases(b){ const r=[1,2,3].filter((n,i)=>b[i]); return !r.length?'주자 없음':r.length===3?'만루':r.join('·')+'루'; }
function cHlCtx(g,half,b){ const top=half%2===0, bat=top?(b.sa||0):(b.sh||0), fld=top?(b.sh||0):(b.sa||0), d=bat-fld; return d===0?(bat?`${bat}:${fld} 동점`:'0:0 균형'):d<0?`${-d}점 뒤진 상황`:`${d}점 앞선 상황`; }
function cHlSteal(x,b){
 if(!['SB','CS'].includes(x[1])||runTag(x))return false;
 const from=b.bases.indexOf(x[2]);
 return from>=0&&(from===2||x[0]>=12&&Math.abs(b.sa-b.sh)<=2);
}
function cHlSegs(g,mode='hl'){ let R=CHL.get(g); if(R&&R.rows===g.pbp&&R.n===g.pbp.length)return mode==='key'?R.key:R; const L=g.pbp, D=new Map(), win=typeof castWinIdx==='function'?castWinIdx(g):-1;
  try{ for(const [k,,,d] of wpaDeltas(g))D.set(k,(D.get(k)||0)+Math.abs(d)); }catch(e){}
  const halves=[]; let i=0; while(i<L.length){ const h=L[i][0]; let j=i; while(j<L.length&&L[j][0]===h)j++; halves.push([i,j,h]); i=j; }
  const C=[];
  for(const [i,j,h] of halves){ let runs=0, risp=false, first=-1, sw=0, close=false;
    for(let k=i;k<j;k++){ const x=L[k], b=cBefore(g,k); sw+=D.get(k)||0; if(typeof x[1]==='number'&&x[6]>0)runs+=x[6];else if(pbpRunnerScore(x))runs++; if(b.bases[1]||b.bases[2])risp=true; if(first<0&&(b.bases[0]||b.bases[1]||b.bases[2]))first=k; if(h>=12&&Math.abs((b.sa||0)-(b.sh||0))<=2)close=true; }
    if(first>=0&&(runs>0||risp&&close))C.push({kind:'rally',s:Math.max(i,first-1),j,half:h,sc:sw*10+(win>=i&&win<j?3:0)}); }
  const full=[]; const last=halves[halves.length-1];
  if(last&&Math.abs(g.hs-g.as)<=3)full.push({kind:'last',s:last[0],j:last[1],half:last[2]}); /* 접전의 마지막 공격(마무리 투수의 이닝) */
  for(const q of C.sort((a,b)=>b.sc-a.sc)){ if(full.length>=3)break; if(full.some(f=>f.half===q.half))continue; full.push(q); }
  const inFull=k=>full.some(f=>k>=f.s&&k<f.j);
  const P=[];
  for(let k=0;k<L.length;k++){ const x=L[k]; if(inFull(k))continue; const b=cBefore(g,k), d=D.get(k)||0; let why='', sc=d*10;
    if(typeof x[1]!=='number'){
      if(cHlSteal(x,b))P.push({kind:'play',why:'steal',s:k,j:k+1,half:x[0],sc:sc+(b.bases[2]===x[2]?4:2)});
      continue;
    }
    let call=''; try{ call=(pbpCall(g,k)||{}).c||''; }catch(e){}
    const homeAssist=(()=>{ try{ return cRunnerMoves(g,k).some(m=>m.out&&m.to===4); }catch(e){ return false; } })();
    const leap=x[3]==='OUT'&&/직선타/.test(call)&&(()=>{ try{ return pcH(g,k,'leap')<.45; }catch(e){ return false; } })(); const risp=!!(b.bases[1]||b.bases[2]); const fine=['OUT','DP'].includes(x[3])&&(()=>{ try{ const pl=cContactPlan(g,k,b,false), fo=pl&&c3DFielder(g,k,pl.opos); if(!fo||!UI.cast)return false; const gb0=UI.cast.gb; UI.cast.gb=pl.gb; let st=null; try{ st=c3DFieldingStyle(g,k,b,fo,pl.spot,pl.arc,cRunnerMoves(g,k)); } finally { UI.cast.gb=gb0; } return !!(st&&(st.slide||st.wallCatch)); }catch(e){ return false; } })(); /* owner 12-02: diving/sliding/wall catches are highlights, more so with runners in scoring position */
    if(x[3]==='DP'&&x[4]===3&&x[0]>=10&&Math.abs(x[7]-x[8])<=2){ why='doubleplay'; sc+=2.5; }
    else if(homeAssist){ why='gem'; sc+=4; } else if(fine){ why='gem'; sc+=1.2+(risp?2.5:0)+(x[4]>=3&&risp?1.5:0); } else if(leap){ why='gem'; sc+=2.5+(risp?1.5:0); }
    else if(x[3]==='HR'){ why='hr'; sc+=2+(x[6]||1)*.5; }
    else if(x[4]>=3&&(b.bases[1]||b.bases[2])&&d>=.04){ why='escape'; sc+=2; }
    else if(d>=.10){ why='big'; }
    if(k===L.length-1){ why=why||'final'; sc+=6; }
    if(why)P.push({kind:'play',why,s:k,j:k+1,half:x[0],sc}); }
  R=castEditReel(g,full,P,D);CHL.set(g,R);
  return mode==='key'?R.key:R;
}
function cInSeg(g,k){
  const mode=UI.cast?.mode;
  return !!(mode&&mode!=='all'&&cHlSegs(g,mode).inSeg.has(k));
}
/* 장면 하단 자막: 방송 하이라이트의 장면 시작 그래픽. 결과는 말하지 않는다 */
async function cHlCard(g,q,total){
  const el=document.getElementById('cs-bn');if(!el)return;
  const token=CT.tok;
  el.innerHTML=castSegment(g,q,total);el.className='cs-bn on segment';
  sfx('bong',.38);sndRally(g,q.s,cBefore(g,q.s));
  const short=UI.cast?.mode==='key';
  try{await cSleep(Math.max(950*cSpd(),short?1550:2300));}
  finally{if(token===CT.tok)el.className='cs-bn';}
  await cSleep(150);
}
/* 장면 전환: 방송 하이라이트의 짧은 화면 전환(팀 색 사선이 지나간다). 화면만, 기록·시간에는 영향 없음 */
function c3DWipe(){ const el=document.getElementById('cs-bn'), host=el&&el.parentElement; if(!host)return; host.classList.remove('cs-wipe'); void host.offsetWidth; host.classList.add('cs-wipe'); setTimeout(()=>host.classList.remove('cs-wipe'),700); }
/* 오프닝: 경기 이름·구장·선발 */
async function cHlOpen(g,total){
  const el=document.getElementById('cs-bn');if(!el)return;
  const token=CT.tok;
  const club=(side,tid)=>{
    const starter=g.box[side].pit?.[0];
    return `<div class="cs-hlo-team" style="${castClubStyle(tid)}">
      <small>${side==='a'?'원정':'홈'}</small>
      ${castBadge(tid,116)}
      <b>${esc(tshort(tid))}</b>
      <span>선발 <strong>${starter?esc(pNmAny(starter.id,g)):'기록 없음'}</strong></span>
    </div>`;
  };
  const recap=UI.cast?.recap;
  el.innerHTML=`<section class="cs-hlo">
    <header><b>${recap?.tactics?'작전 하이라이트':recap?'경기 하이라이트':castModeLabel(UI.cast?.mode)}</b><span>${recap?(recap.games.length>1?(recap.index+1)+' / '+recap.games.length+'경기 · ':'')+total+'개 장면':total+'개 장면 · '+cHlSegs(g,UI.cast.mode).keep.size+'개 플레이'}</span></header>
    <div class="cs-hlo-pair">${club('a',g.away)}<i>VS</i>${club('h',g.home)}</div>
    <footer>${esc(castVenue(g).name)} · ${dsh(g.day)}${castOpponentLine(g)?' · '+esc(castOpponentLine(g)):''}</footer>
  </section>`;
  el.className='cs-bn on vs';sfx('bong',.55);
  try{await cSleep(2600);}finally{if(token===CT.tok)el.className='cs-bn';}
  await cSleep(200);
}
function cKeep(g,k,mode){ if(mode==='all')return true; if(mode==='key'||mode==='hl')return cHlSegs(g,mode).keep.has(k); if(castNotable(g,k))return true; const L=g.pbp; const x=L[k]; if(typeof x[1]!=='number')return false; const b=cBefore(g,k); const risp=!!(b.bases[1]||b.bases[2]);
  if(mode==='risp')return risp; return x[6]>0||['HR','3B','2B','DP','HBP'].includes(x[3])||(x[3]==='K'&&risp)||k===L.length-1||(x[4]>=3&&b.half>=16&&Math.abs(x[7]-x[8])<=1); }
/* 상황별 수비 위치(사용자 11-17: 실제 야구 수비처럼). 기록은 바꾸지 않는 화면 연출. 반환: 포지션→자리(기본은 CFP) */
/* ladder 3D command shift (owner 12-03): the engine moves the infield toward the pull side (46c bpStart, 12 deg per unit); the broadcast stands them there too */
/* 12-06g2: games simmed with engine alignment keep the key on each PA row (pbp r[21], 06_game tacAlign): the broadcast stands the fielders where the engine did ('' = normal depth). Older games keep the screen-only rule below */
function cAlignK(key){ const A={}, ks=String(key||'').split('+').filter(Boolean);
  if(ks.includes('in')){ A['3B']=[31,71]; A.SS=[40,60]; A['2B']=[60,60]; A['1B']=[69,71]; A._k='in'; }
  else if(ks.includes('dp')){ A.SS=[42,54]; A['2B']=[58,54]; A._k='dp'; }
  if(ks.includes('ln')){ A['3B']=[24,68]; A['1B']=[76,68]; A._k=A._k||'ln'; }
  if(ks.includes('deep')){ A.LF=[15,27]; A.CF=[50,13]; A.RF=[85,27]; A._k=A._k||'deep'; }
  else if(ks.includes('shallow')){ A.LF=[21,37]; A.CF=[50,24]; A.RF=[79,37]; A._k=A._k||'shallow'; }
  return A; }
function cAlign(g,st,oT,k){ const kk=k??(UI.cast&&UI.cast.k), row=g&&g.pbp&&g.pbp[kk], ek=row&&typeof row[1]==='number'&&typeof row[21]==='string'?row[21]:null; const A=ek!=null?cAlignK(ek):cAlign0(g,st,oT), sh=typeof ulcShiftAt==='function'?ulcShiftAt(g,k??(UI.cast&&UI.cast.k)):0; if(sh)A._sh=sh;
  const neutral=g?.broadcast?.neutral,placed=(row?.[23]||neutral&&typeof row?.[1]==='number'&&!sh)&&castRecordedField(row,neutral);if(placed)A._xy=placed.xy;
  return A; }
function cAlign0(g,st,oT){ const A={}, b=st.bases||[0,0,0], outs=st.outs||0, half=st.half||0, top=half%2===0, defLead=top?(st.sh||0)-(st.sa||0):(st.sa||0)-(st.sh||0), late=half>=12, small=typeof mgrOf==='function'?(mgrOf(oT)||{}).small??50:50;
  if(b[2]&&outs<2&&late&&Math.abs(defLead)<=2){ A['3B']=[31,71]; A.SS=[40,60]; A['2B']=[60,60]; A['1B']=[69,71]; A._k='in'; return A; } /* 전진 수비: 3루 주자를 홈에서 막는다 */
  if(outs===0&&(b[0]||b[1])&&!b[2]&&small>=60){ A['3B']=[35.5,74]; A['1B']=[64.5,74]; A._k='bunt'; } /* 11-19: 예전 자리([31,76]·[69,76])는 파울 라인 바깥이었다. 베이스 앞 잔디, 라인 안쪽 2m */ /* 번트 수비: 작전을 즐기는 감독(공격 팀)이면 1·3루수가 앞으로 */
  else if(b[0]&&!b[1]){ A['1B']=[67,71]; A._k='hold'; } /* 1루 주자 견제: 1루수가 베이스에 붙는다 */
  if(b[0]&&outs<2){ A.SS=[42,54]; A['2B']=[58,54]; if(A._k!=='bunt')A._k='dp'; } /* 병살 수비: 키스톤이 2루 쪽으로 */
  if(half>=16&&defLead>=1&&defLead<=3){ A.LF=[15,27]; A.CF=[50,13]; A.RF=[85,27]; A._k=A._k||'deep'; } /* 장타 방지: 9회 이후 근소하게 앞설 때 외야가 물러난다 */
  return A; }
/* 야수가 타구 전에 실제로 서 있는 자리(칸 좌표). 3D에서는 2루수·유격수의 수비 위치 이동(병살 수비 등)을 m로 옮긴다:
   칸 좌표 [58,54]를 그대로 쓰면 3D 좌표 식의 경계(y=56) 뒤라 기본 자리보다 10m 뒤 외야 잔디에 서게 된다(사용자 11-19) */
const CIF=['P','1B','2B','3B','SS'];
function cFieldStart(g,st,pos,scene3d,AL){ AL=AL||cAlign(g,st,(st.half||0)%2===0?g.away:g.home); const recorded=AL._xy?.[pos];
  if(recorded)return (FrontOfficeCore.supportPoint||FrontOfficeCore.fieldCoord)(...recorded);
  const pt=cFieldStart0(g,st,pos,scene3d,AL); return AL._sh&&['1B','2B','3B','SS'].includes(pos)?cShiftPt(pt,AL._sh,scene3d):pt; }
/* turn a spot around home plate by deg (engine angle: + toward 1B). Screen x is mirrored (x>0 = 3B side) */
function cShiftPt(pt,deg,scene3d){ const U=1.15,toM=scene3d?FrontOfficeCore.fieldMetres:p=>[(50-p[0])*U,(89-p[1])*U],toC=scene3d?FrontOfficeCore.fieldCoord:(X,Z)=>[50-X/U,89-Z/U], [x,z]=toM(pt), a=deg*Math.PI/180, c=Math.cos(a), n=Math.sin(a); return toC(x*c-z*n,z*c+x*n); }
function cFieldStart0(g,st,pos,scene3d,AL){ const base=CFP[pos], pt=(pos!=='P'&&pos!=='C'&&AL[pos])||base;
  if(!scene3d||pt===base||pt[1]>56||!['2B','SS'].includes(pos))return pt; const m=FrontOfficeCore.fieldMetres(base), q=FrontOfficeCore.fieldMetres([50+(pt[0]-base[0])*.5,89-(pt[1]-base[1])*.5+.0001]); /* 기본 자리에서 옮긴 칸 수의 절반을 내야 축척의 m로: 칸 그림은 2루수·유격수를 실제보다 깊게 그려 그대로 옮기면 주루선 바로 뒤가 된다. 병살 수비는 2루 쪽으로 2m·앞으로 2m 남짓 */
  return FrontOfficeCore.fieldCoord(m[0]+q[0],m[1]-q[1]); }
function cSync3D(g,k,st,targets){
  if(typeof Match3D!=='undefined')Match3D.sync({targets,live:!!UI.cast?.play&&!UI.cast.pre,half:st.half,bench:cBench(g,targets),crowd:cCrowd(g),park:castStadiumArt(g),away:tshort(g.away),home:tshort(g.home),sa:st.sa,sh:st.sh,inning:cHalfTxt(st.half),outs:st.outs,board:c3DScore(g,k,st)});
}

/* Explicit player edits are optional. Old saves use the game's own preset;
   neither portraits nor the simulation are touched by the broadcast. */
const CAST_RACES={asian:'아시아계',white:'백인',brown:'갈색 피부',black:'흑인'};
function cRaceKey(key){ return typeof key==='string'&&Object.hasOwn(CAST_RACES,key)?key:''; }
function cBaseRace(p){ return p&&typeof raceOf==='function'&&cRaceKey(raceOf(p))||'asian'; }
function cAppearance(p){
  if(!p)return {};
  const body=typeof bodyOf==='function'?bodyOf(p):p;
  return {race:cRaceKey(p.race)||cBaseRace(p),ht:body.ht,wt:body.wt};
}
function cTargets(g,k,st,pitcher=cPit(g,k)){ const L=g.pbp; const half=st.half; const top=half%2===0; const dT=top?g.home:g.away, oT=top?g.away:g.home;
  const dc=cTeamCol(dT), oc=cTeamCol(oT); const T=[]; const dU=cUni(g,dT), oU=cUni(g,oT);
  const gl=id=>{ const q=mdPlayer(g,id); return q&&q.th==='좌'?'R':'L'; };
  const AL=cAlign(g,st,oT,k);
  for(const f of cFielders(g,half,k))T.push({k:'d'+f.id,id:f.id,pt:cFieldStart(g,st,f.pos,c3DActive(),AL),startM:AL._xy?.[f.pos],cls:'df'+(f.pos==='C'?' ctch':''),slot:f.pos,lab:POSS[f.pos],col:dc,u:{...dU,glove:gl(f.id)},rot:f.pos==='C'?-90:cAng(CFP[f.pos],CHM)});
  const pid=pitcher; const pp=pid&&mdPlayer(g,pid); if(pid)T.push({k:'d'+pid,id:pid,pt:CFP.P,cls:'df pit'+(pp&&pp.th==='좌'?' lhp':''),lab:pp&&pp.th==='좌'?'좌투':'우투',col:dc,u:{...dU,glove:gl(pid),pose:'set'},rot:90});
  st.bases.forEach((id,i)=>{ if(id)T.push({k:'o'+id,id,pt:CBS[i],cls:'of run',slot:'R'+(i+1),lab:['1루','2루','3루'][i],col:oc,u:{...oU,helm:oU.H},rot:cAng(CBS[i],CPATH[i+2])}); });
  const x=L[k];
  if(x&&x[0]===half){
    // The lineup has not advanced during a steal or a pickoff. Read the
    // current slot, never the outcome or the hitter of a future play.
    const active=(x[1]==='SB'||x[1]==='CS')&&!['SBE','OFE'].includes(x[5]);
    const id=typeof x[1]==='number'?x[1]:active?castSnapshot(g,k).batter:null;
    if(id!=null&&!st.bases.includes(id)){
      const side=bSide(mdPlayer(g,id),pp);
      T.push({k:'o'+id,id,pt:side==='L'?CBATL:CBAT,cls:'of bat '+(side==='L'?'lhb':'rhb'),
        lab:side==='L'?'좌타':'우타',col:oc,u:{...oU,helm:oU.H,bat:side},rot:0});
    }
  }
  return T.map(t=>{
    const tid=t.cls.startsWith('df')?dT:oT,p=G.players[t.id],pit=t.cls.includes('pit');
    const delivery=pit&&p?pitchDelivery(p):null;
    return {...t,club:tnick(tid),code:G.teams[tid]?.code,...cAppearance(p||G.arch?.[t.id]),
      no:p&&typeof jno==='function'?jno(p):null,
      back:p?.foreign?String(p.name||'').trim().split(/\s+/).pop():p?.name??null,
      name:pcName(g,t.id)||'기록 선수',delivery,motion:g.broadcast?.players?.[t.id]?.motion,
      position:pit?(mdPlayer(g,t.id).th==='좌'?'좌완':'우완')+(p?' '+DELIVERY_LABEL[delivery]:''):t.cls.includes('bat')?'타자':t.lab};
  });
}
/* 유니폼: 홈 팀은 흰 바탕에 팀 색 테두리, 원정 팀은 팀 색 바탕. 두 팀 색이 비슷해도 구분된다 */
function cLum(h){ const n=parseInt(h.slice(1),16); return (.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255; }
function cUni(g,tid){
  const t=G.teams[tid],P=tpal(t),I=t?.patchIdentity,patches=castSponsors(g,tid);
  if(tid===g.home)return {tid,patches,S:I?.homeColor||'#f2f4f6',D:P[0],H:P[0]};
  const S=I?.awayColor||P[0];
  return {tid,patches,S,D:P[2],H:P[0]};
}
/* 더그아웃 명단(사용자 11-14): 경기장에 나와 있지 않은 그 팀 선수(이 경기에 나온 선수 먼저)와 감독·코치 수. 3D 벤치가 번호·피부 밝기를 맞춘다 */
function cBench(g,targets){ try{ const on=new Set(targets.map(t=>t.id)); const side=(tid,s)=>{ const box=g.box&&g.box[s]||{}, played=[...(box.bat||[]).map(r=>r.id),...(box.pit||[]).map(r=>r.id)], rest=Object.values(G.players||{}).filter(p=>p&&p.team===tid).map(p=>p.id);
    const players=[...new Set([...played,...rest])].filter(id=>G.players[id]&&!on.has(id)).slice(0,9).map(id=>{ const p=G.players[id]; return {id,no:typeof jno==='function'?jno(p):null,...cAppearance(p)}; });
    const staff=(G.mgr&&G.mgr[tid]?1:0)+Object.values(G.coach&&G.coach[tid]||{}).filter(Boolean).length; return {players,staff:Math.min(4,staff)}; };
  return {h:side(g.home,'h'),a:side(g.away,'a')}; }catch(e){ return null; } }
function cAng(a,b){ return Math.round(Math.atan2((b[1]-a[1]),(b[0]-a[0]))*180/Math.PI); }
// A run can cross before the defense tags a different runner. Update the
// score and the out separately, without committing the rest of the play.
function cRundownBoard(g,k,b,tag){
 const x=g.pbp[k],r=x[24].relay;
 if(!tag&&!x[6])return;
 const bases=tag?(x[4]===3?[0,0,0]:x[5]):[x[5][0],r.id,0];
 const st={...b,bases,outs:x[4]-Number(!tag),sa:x[7],sh:x[8]};
 cBoard(g,st,false,true);
 if(tag){
   if(document.getElementById('md-score-change')?.dataset.kind==='run')cScoreClear();
   cFieldNotice(g,k);
 }else cScorePop(g,x[0]%2?'h':'a',x[6],false,st);
}
function cBoard(g,st,completed=false,intermediate=false){
  const c=UI.cast;
  if(completed)c.completed=c.k;
  if(completed||intermediate)cCount(0,0);
  // A cut already sent its scoreboard with cSync3D. Only a live result needs a second snapshot.
  if((completed||intermediate)&&c3DActive())Match3D.scoreboard(c3DScore(g,c.k,st,completed));
  const s=id=>document.getElementById(id); if(!s('cs-sa'))return;
  const awayRuns=st.sa-Number(s('cs-sa').textContent),homeRuns=st.sh-Number(s('cs-sh').textContent);
  s('cs-sa').textContent=st.sa; s('cs-sh').textContent=st.sh; s('cs-inn').textContent=cHalfTxt(st.half); s('cs-inn').dataset.inning=1+Math.floor(st.half/2); s('cs-inn').dataset.arrow=st.half%2?'▼':'▲';
  const dots=(id,n)=>s(id).querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',i<n));
  dots('cs-Ob',st.outs);
  s('md-hud-diamond')?.querySelectorAll('[data-base]').forEach(el=>el.classList.toggle('on',!!st.bases[Number(el.dataset.base)-1]));
  s('cs-bso').dataset.outs=st.outs;
  s('md-live-score').dataset.batting=st.half%2?'home':'away';
  cCountSummary();
  s('md-hud-diamond').setAttribute('aria-label','주자 '+(st.bases.map((id,i)=>id?(i+1)+'루':'').filter(Boolean).join(', ')||'없음'));
  CBS.forEach((b,i)=>{ const el=s('cs-b'+i); if(el)el.classList.toggle('on',!!st.bases[i]); });
  if(completed){
   mdShowContact(g.pbp[c.k],g);
   castDashboardUpdate(g,c.k);
   const scored=awayRuns>0||homeRuns>0,homer=g.pbp[c.k]?.[3]==='HR';
   if(scored)cScorePop(g,homeRuns>0?'h':'a',homeRuns>0?homeRuns:awayRuns,homer,st);
   else cFieldNotice(g,c.k);
   castTurn(g,c.k,st,scored||!!(g.pbp[c.k]?.[24]?.relay?.trap&&g.pbp[c.k][6]),homer);
  }else if(intermediate&&st.outs===3&&g.pbp[c.k]?.[24]?.triple)cFieldNotice(g,c.k);
}
function cBall(from,to,ms,arc,gb){ if(typeof Match3D!=='undefined'&&Match3D.flight(from,to,ms/cSpd(),arc,gb,CT.pitch)){CT.pitch=null;return cSleep(ms);} const b=document.getElementById('cs-ball'); if(!b)return Promise.resolve(); const d=ms/cSpd(),token=CT.tok;
  const P=(f)=>[from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f]; let kf;
  const pitch=CT.pitch;CT.pitch=null;
  if(pitch&&FrontOfficeCore.pitchShape){
    const q=FrontOfficeCore.pitchShape(pitch);
    kf=Array.from({length:17},(_,i)=>{
      const t=i/16,u=t*(1+q.drag*(1-t)),p=P(u),bend=u-u**q.bend;
      return {offset:t,left:p[0]+q.lateral*bend*7+'%',top:p[1]-(q.gravity*u*(1-u)-q.lift*bend)*3+'%',
        transform:'translate(-50%,-50%) scale('+(1+.31*u)+')',opacity:1};
    });
  }
  else if(arc){ const mid=P(.5); kf=[{left:from[0]+'%',top:from[1]+'%',transform:'translate(-50%,-50%) scale(1)',opacity:1},{left:mid[0]+'%',top:(mid[1]-cDist(from,to)*.18)+'%',transform:'translate(-50%,-50%) scale(2.2)',opacity:1,offset:.5},{left:to[0]+'%',top:to[1]+'%',transform:'translate(-50%,-50%) scale(1)',opacity:1}];
    const sh=document.getElementById('cs-shd'); if(sh)sh.animate([{left:from[0]+'%',top:from[1]+'%',opacity:.15,transform:'translate(-50%,-50%) scale(.6)'},{left:P(.5)[0]+'%',top:P(.5)[1]+'%',opacity:.45,transform:'translate(-50%,-50%) scale(1.3)',offset:.5},{left:to[0]+'%',top:to[1]+'%',opacity:.6,transform:'translate(-50%,-50%) scale(.9)'}],{duration:d,easing:'linear',fill:'forwards'}).onfinish=function(){ sh.getAnimations().forEach(a=>a.cancel()); }; }
  else if(gb){ kf=[0,.18,.32,.5,.62,.8,1].map((f,i)=>{ const q=P(f); return {left:q[0]+'%',top:(q[1]-(i%2?1.2*(1-f):0))+'%',transform:`translate(-50%,-50%) scale(${i%2?1.25:1})`,opacity:1,offset:f}; }); }
  else kf=[{left:from[0]+'%',top:from[1]+'%',transform:'translate(-50%,-50%) scale(1)',opacity:1},{left:to[0]+'%',top:to[1]+'%',transform:'translate(-50%,-50%) scale(1)',opacity:1}];
  const easing=gb?'ease-out':'linear',line=castMapTrace(b,kf,d,easing,pitch);
  const an=b.animate(kf,{duration:d,easing,fill:'forwards'}); return new Promise((resolve,reject)=>{const done=()=>{line?.remove();token===CT.tok?resolve():reject('stop');};an.onfinish=done;an.oncancel=done;}); }
function cBallHide(){ if(typeof Match3D!=='undefined')Match3D.hideBall(); const b=document.getElementById('cs-ball'); if(b)b.getAnimations().forEach(a=>a.cancel()); }
const cPolar=(th,d)=>[50+d*Math.sin(th*Math.PI/180),89-d*Math.cos(th*Math.PI/180)];
const cDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/* 전광판 타자 소개(사용자 11-16, OOTP 전광판 참고): 새 타석이 시작되면 4초 남짓 사진·등번호·포지션·시즌 성적·오늘 기록 */
function cIntro(g,k){ try{ const x=g.pbp[k], p=G.players[x[1]]; if(!p)return null; const side=x[0]%2?'h':'a', tid=side==='h'?g.home:g.away, row=(castLineup(g,side,k)||[]).find(r=>r.id===x[1]);
  const h=typeof curLine==='function'?curLine(p):null, r=h&&h.ab?bRate(h):null, season=h?`${h.y}${h.lvl==='퓨처스'?' 2군':''} 타율 ${r?fmt3(r.avg):'-'} · ${h.hr||0}홈런 · ${h.rbi||0}타점`:'시즌 기록 없음';
  const today=cToday(g,k,x[1],false);
  return {name:p.name,no:typeof jno==='function'?jno(p):null,pos:row&&POSK[row.pos]||'',hand:p.bt==='좌'?'좌타':p.bt==='양'?'양타':'우타',season,today:!today?'오늘 첫 타석':/^오늘/.test(today)?today:'오늘 '+today,team:tshort(tid),color:cTeamCol(tid),img:p.img||(typeof faceSVG==='function'?faceSVG(p):null)}; }catch(e){ return null; } }
/* 수비 배치 보기(사용자 11-16, OOTP 참고): 이닝이 바뀔 때 2.6초 동안 위에서 내려다보며 수비수마다 번호·이름·포지션·수비·어깨. 능력치는 선수 상세 화면과 같은 값(스카우트 평가) */
function cDefCards(g,half,k){ const cards={}; const fs=[...cFielders(g,half,k)]; const pid=cPit(g,k); if(pid)fs.push({id:pid,pos:'P'});
  for(const f of fs){ const p=G.players[f.id]; if(!p)continue; let line=f.pos==='P'?(p.th==='좌'?'좌완 투수':'우완 투수'):POSK[f.pos]||f.pos;
    if(f.pos!=='P'){ try{ const D=detailOf(p,scoutReport(p)), grp=(D.groups||[]).find(x=>x[0]==='수비'); if(grp){ const v=n=>{ const it=grp[1].find(r=>n.test(r[0])); return it?it[1]:null; }, d=v(/수비 범위/), a=v(/송구/); const sh=n=>typeof dvG==='function'?dvG(n,D.exact):Math.round(n); line+=(d!=null?` · 수비 ${sh(d)}`:'')+(a!=null?` · 어깨 ${sh(a)}`:''); /* 다른 화면과 같은 표시 척도(20~80을 화면 설정에 맞춰) */ } }catch(e){} }
    const no=typeof jno==='function'?jno(p):null; cards['d'+f.id]={title:(no!=null?'#'+no+' ':'')+p.name,line}; }
  return cards; }
async function cDefense(g,k,half){ if(!c3DActive()||typeof Match3D.defenseView!=='function')return; const x=g.pbp[k]; if(!x||typeof x[1]!=='number')return; if(!Match3D.defenseView(cDefCards(g,half,k),2600/cSpd()))return; try{ await cSleep(2600); }finally{ Match3D.endDefenseView(); } }
/* 견제구: 주자가 리드했다가 몸을 날려 귀루. 기록은 바뀌지 않는다 */
async function c3DPickoff(g,k,rid){ const pid=cPit(g,k), rc=document.querySelector(`#cs-stage .cc[data-k="o${rid}"]`); if(!pid||!rc)return; const lead=[CBS[0][0]+(CBS[1][0]-CBS[0][0])*.12,CBS[0][1]+(CBS[1][1]-CBS[0][1])*.12];
  cPlace(rc,lead,500); await cSleep(600); await c3DThrow(g,k,{id:pid},CFP.P,'1B',CBS[0],'견제'); cSpeak(g,k,'pickoff',{runner:pcName(g,rid)}); /* 송구 해설에 덮이지 않게 송구 뒤에 */ if(typeof Match3D.slide==='function')Match3D.slide('o'+rid,CBS[0],420/cSpd(),true); cPlace(rc,CBS[0],420); await cSleep(450); const fb=c3DFielder(g,k,'1B'); if(fb)Match3D.focus('d'+fb.id,'태그 · 세이프'); await cSleep(900); }
/* 송구의 목적지는 실제 아웃 기록에 묶는다. 목적지가 없는 옛 야수선택은 임의의 1루 아웃으로 그리지 않는다. */
function cOutTarget(g,k){
 const x=g.pbp[k],f=gamePA(x);if(x[3]==='DP'||f.triple)return null;
 const m=(Array.isArray(x[14])?x[14]:[]).find(m=>m.result==='out');
 let id=f.outRunner??m?.id,base=f.outBase??m?.to;
 if(id!=null&&base==null&&f.fc){const i=cBefore(g,k).bases.indexOf(id);if(i>=0)base=i+2;}
 if(!f.fc&&!f.error&&['OUT','SAC'].includes(x[3])&&!x[5].includes(x[1])){id??=x[1];base??=1;}
 if(id==null||!Number.isInteger(base)||base<1||base>4)return null;
 return {id,base,pos:['','1B','2B','3B','C'][base],point:CPATH[base]};
}
/* 물리 타구 기록(pbp r[20], 46c bpLBIP)의 처리 자리(m: x 1루 쪽, y 중견수 쪽)를 화면 칸 좌표로. 기록이 없으면 null */
function cPhSpot(x,s3){ const ph=Array.isArray(x&&x[20])?x[20]:null; if(!ph||ph.length<13)return null; return cEngPt(ph[4],ph[5],s3); }
/* engine metres (46c: x toward 1B, y toward CF, same frame as the r[19] spray angle) -> screen point. The one place the x axis flips (scene metres put +x toward 3B), 12-06 bip-dir */
function cEngPt(xm,ym,s3){ const X=-xm,Z=ym; return s3&&typeof FrontOfficeCore!=='undefined'&&FrontOfficeCore.fieldCoord?(FrontOfficeCore.supportPoint||FrontOfficeCore.fieldCoord)(X,Z):[50-X/1.15,89-Z/1.15]; }
/* 12-06 bip-dir: an infield grounder or liner drawn on the engine's spray line (r[20] x,y) where the screen fielder (start st, screen point) meets it: the projection of his start
   on that line, never deeper than he stood (grounders also no deeper than where the engine fielded it). The screen fielders stand where cAlign draws them, not at the engine's spots, so when the
   line passes farther than he can move sideways (GB 7.5 m, liner 3 m) the line turns toward him just enough (an out, so the fielder in the text is the one who gets there) */
function cIfOnLine(ph,st,s3,gb){ const U=1.15,toM=s3?FrontOfficeCore.fieldMetres:p=>[(50-p[0])*U,(89-p[1])*U],toC=s3?FrontOfficeCore.fieldCoord:(X,Z)=>[50-X/U,89-Z/U],m=toM(st),dm=Math.hypot(m[0],m[1])||1,
  de=Math.hypot(ph[4],ph[5])||1, L=gb?7.5:3, at=u=>{ let d=Math.min(dm,m[0]*u[0]+m[1]*u[1]); if(gb)d=Math.min(d,de); d=Math.max(2,d); return [u[0]*d,u[1]*d]; }, nrm=v=>{ const l=Math.hypot(v[0],v[1])||1; return [v[0]/l,v[1]/l]; };
  const u0=[-ph[4]/de,ph[5]/de], f=[m[0]/dm,m[1]/dm]; let p=at(u0); if(Math.hypot(p[0]-m[0],p[1]-m[1])>L){ let lo=0,hi=1; for(let i=0;i<20;i++){ const t=(lo+hi)/2, q=at(nrm([u0[0]+(f[0]-u0[0])*t,u0[1]+(f[1]-u0[1])*t])); if(Math.hypot(q[0]-m[0],q[1]-m[1])>L)lo=t; else hi=t; } p=at(nrm([u0[0]+(f[0]-u0[0])*hi,u0[1]+(f[1]-u0[1])*hi])); }
  return toC(p[0],p[1]); }
/* the first fielder the engine recorded (r[20][6], 46c BP_IDX), or null for old records */
const CPH_POS=[null,'P','C','1B','2B','3B','SS','LF','CF','RF'];
function cPhPos(x){ const ph=Array.isArray(x&&x[20])?x[20]:null; return ph&&ph.length>=13?CPH_POS[ph[6]]||null:null; }
/* 물리 내야 안타(사용자 카페 11-26 '포수 앞 좌익수 땅볼 안타'): 엔진이 내야에서 잡은 야수·자리를 그대로 그린다. 예전에는 안타라서 가장 가까운 외야수가 내야까지 달려 들어왔다 */
function cPhIfh(x,f){ const ph=Array.isArray(x&&x[20])?x[20]:null; return !!(ph&&ph[12]===1&&x[3]==='1B'&&CFP[f.fielder]&&!['LF','CF','RF'].includes(f.fielder)); }
/* 기록된 타구·번트 정보를 2D와 3D가 함께 사용한다. 시각 효과의 난수는 경기 RNG와 분리한다. */
function cContactPlan(g,k,b,scene3d0=false){
 const x=g.pbp[k],o=x[3],f=gamePA(x),rnd=mulberry((g.day*977+k*131+(g.home*7+g.away))|0);
 let spot=null,arc=false,flight=650,kind='',opos=null,gb=false,errPos=null,infHit=false;
 if(x[24]?.appeal===3&&f.bunt){opos='C';spot=[51.4,87];arc=true;flight=1680;kind='번트 뜬공 병살';}
 else if(f.bunt){opos=CFP[f.fielder]?f.fielder:'P';const v=CFP[opos],d=Math.hypot(v[0]-50,v[1]-89)||1;spot=[50+(v[0]-50)/d*14,89+(v[1]-89)/d*14];gb=true;flight=420;kind=({sac:'희생번트',hit:'번트 안타',out:'번트 실패',fc:'번트 실패 · 포스아웃'})[f.bunt];infHit=f.bunt==='hit';}
 else if(o==='HR'){const sp=f.spray;spot=sp?cPolar(sp.a,Math.min(104,sp.d*.92)):cPolar(-38+rnd()*76,96);arc=true;flight=1100;kind='홈런';}
 else if(['1B','2B','3B'].includes(o)){
  const bp=G.players[x[1]],inf=o==='1B'&&!f.bipType&&!f.fielder&&bp&&bp.r.spd>=64&&pcH(g,k,'if')<.25;
  if(cPhIfh(x,f)){opos=f.fielder;spot=cPhSpot(x,scene3d0);if(CIF.includes(opos)){const s3=scene3d0,U=1.15,toM=s3?FrontOfficeCore.fieldMetres:p=>[(50-p[0])*U,(89-p[1])*U],toC=s3?FrontOfficeCore.fieldCoord:(X,Z)=>[50-X/U,89-Z/U],m=toM(cFieldStart(g,b,opos,s3)),q=toM(spot),dq=Math.hypot(q[0],q[1])||1,lim=Math.hypot(m[0],m[1])+1;if(dq>lim)spot=toC(q[0]*lim/dq,q[1]*lim/dq);} /* 깊은 곳에서 잡은 내야 안타는 야수가 서 있던 깊이까지만(물러나며 잡지 않는다) */gb=f.bipType==='GB';arc=!gb&&f.bipType!=='LD';infHit=true;kind='내야 안타';}
  else if(inf){opos=pcPick(g,k,'ip',['SS','3B','2B']);const v=CFP[opos],j=pcH(g,k,'ifj')*2-1;spot=[v[0]*.62+50*.38+j*2,v[1]*.62+89*.38];gb=true;infHit=true;kind='내야 안타';}
  else{const hs=hitShape(g,k,o);spot=cPolar(hs.th,Math.max(hs.r,o==='1B'?(hs.arc?40:46):56)); /* a hit the outfield handles is fielded on the outfield grass, past the infielders (owner 12-02 "실제 야구처럼": a liner single was being picked up 18-39 m from home by an outfielder running into the infield) */arc=hs.arc;gb=hs.gb;opos=['LF','CF','RF'].includes(f.fielder)?f.fielder:['LF','CF','RF'].reduce((q,a)=>!q||cDist(CFP[a],spot)<cDist(CFP[q],spot)?a:q,null); /* 내야를 빠져나간 안타는 그 자리에 가장 가까운 외야수가 잡는다(사용자 11-19). 기록의 타구 방향이 내야수 쪽(2루수 쪽 땅볼 안타)이어도 2루수가 외야까지 쫓아가지 않는다 */kind=o==='1B'?'안타':o==='2B'?'2루타':'3루타';}flight=o==='3B'?900:o==='2B'?800:650;
 }
 else if(['OUT','DP'].includes(o)){
  opos=x[24]?.appeal?x[24].pos:o==='DP'?pcDpPat(g,k).start:CFP[f.fielder]?f.fielder:f.error?pcErrPos(g,k)||'SS':'SS';
  const typ=x[24]?.appeal?'LD':o==='DP'||f.fc?'GB':f.bipType||(f.sf?'FB':'GB'),v=CFP[opos]||CFP.SS;
  arc=['FB','PU'].includes(typ);gb=typ==='GB';errPos=f.error?opos:null;flight=arc?950:typ==='LD'?380:560;
  /* 내야 타구 자리(사용자 11-19): 야수가 서 있던 자리에서 m로 정한다. 땅볼은 옆으로 움직이거나 앞으로 달려 나와 잡고(물러나지 않는다), 직선타는 제자리에서 한두 걸음,
     물러나며 잡는 공은 높이 뜬 내야 뜬공뿐이다. 예전에는 기본 자리 주변 칸 좌표로 잡아 3D에서 2루수·유격수 뒤 15m 외야 잔디가 되었다 */
  const r1=rnd(),r2=rnd();if(CIF.includes(opos)){const s3=scene3d0,U=1.15,toM=s3?FrontOfficeCore.fieldMetres:p=>[(50-p[0])*U,(89-p[1])*U],toC=s3?FrontOfficeCore.fieldCoord:(X,Z)=>[50-X/U,89-Z/U],m=toM(cFieldStart(g,b,opos,s3)),d=Math.hypot(m[0],m[1])||1,ux=m[0]/d,uz=m[1]/d,side=r1*2-1,
    lat=side*(gb?(opos==='P'?2.4:4.2):arc?4.2:2.3),fwd=gb?(opos==='P'?r2*2:.3+r2*3.2):arc?(1-r2*2)*4.2:(r2-.5)*.8; /* fwd: 홈 쪽으로 나오는 거리(m), 뜬공만 음수(뒤로) */
   spot=toC(m[0]-uz*lat-ux*fwd,m[1]+ux*lat-uz*fwd);
   if(gb&&!errPos&&o==='OUT'){const q=cPhSpot(x,s3),qm=q&&toM(q);if(qm&&Math.hypot(qm[0],qm[1])<d-3)spot=q;} /* 느린 땅볼에 달려 나와 잡은 공(11-26): 엔진이 잡은 자리 */}
  else if(opos==='C'&&gb){const q=cPhSpot(x,scene3d0);spot=q&&q[1]<=89?q:[50+(r1-.5)*4,89-1.5-r2*4];} /* 포수 앞 땅볼(11-26): 홈 앞에서 잡는다(예전에는 포수 자리 둘레, 홈 뒤) */
  else spot=f.spray&&['LF','CF','RF'].includes(opos)?cPolar(f.spray.a,Math.min(90,f.spray.d*.9)):opos==='C'?[50+(r1-.5)*4,89-2-r2*5]:[v[0]+r1*6-3,v[1]+r2*5-2.5]; /* 외야 뜬공 아웃도 엔진 타구 좌표로(사용자 11-23). 포수 뜬공은 페어 지역(홈 앞) */
  { const q=cPhPos(x)===opos?cPhSpot(x,scene3d0):null; /* 12-06 bip-dir: a recorded ball goes along the engine's angle (same as the text and r[19]); the screen no longer picks its own angle around the fielder */
    if(q){ spot=q; if(!x[24]&&CIF.includes(opos)&&!arc)spot=cIfOnLine(x[20],cFieldStart(g,b,opos,scene3d0),scene3d0,gb); } } /* infield grounder / liner: on the engine line where the screen infielder meets it */
  kind=f.triple?'삼중살':f.error?'실책':f.fc?'야수선택 · 포스아웃':o==='DP'?'병살타':f.sf?'희생플라이':typ==='LD'?'직선타 아웃':arc?'뜬공 아웃':f.bipType?'땅볼 아웃':'아웃';
 }
 // Only a recorded catch can be played beyond the foul lines. Preserve
 // the full stadium coordinate in 3D and the same bearing on the 2D board.
 if(o==='OUT'&&f.foulOut&&!f.error&&!f.fc&&arc&&Math.abs(f.spray?.a)>45&&cPhPos(x)===opos&&spot){
   if(!scene3d0){
     const dx=spot[0]-50,dy=spot[1]-89;
     const scale=Math.min(1,47/Math.abs(dx),dy>0?8/dy:1);
     spot=[50+dx*scale,89+dy*scale];
   }
   if(!f.sf)kind='파울 플라이 아웃';
 }else if(spot)spot=cFair(spot);
 return {spot,arc,flight,kind,opos,gb,errPos,infHit};
}
async function cAnim(k){ const c=UI.cast; const g=G.games[c.g]; const L=g.pbp; const x=L[k]; const b=cBefore(g,k); const st=document.getElementById('cs-stage'); if(!st)return;
  if(typeof x[1]==='number'&&c3DActive()&&!(c.pitch?.k===k&&c.pitch.shown)&&typeof Match3D.scoreboard==='function'){ const it=cIntro(g,k); if(it){ Match3D.scoreboard({intro:it}); castLater(()=>Match3D.scoreboard({intro:null}),4200/cSpd()); } }
  const runState=()=>({...b,...pbpRunnerScore(x),outs:x[3],bases:x[3]>=3?[0,0,0]:x[4]});
  const card=key=>st.querySelector(`.cc[data-k="${key}"]`);if(c.incident?.k===k&&c.incident.pending){const pending=(g.incidents||[]).find(e=>e.k===k&&e.pitch===c.incident.index);if(pending)await c3DBenchClear(g,k,pending);}
  if(x[1]==='PC'){ const top=x[0]%2===0; const dug=CDUG[top?'h':'a']; const old=cPit(g,k); const oc=old&&card('d'+old);
    cCap(`투수 교체 · ${pNmAny(x[2],g)}`,'','defense'); if(oc){ cPlace(oc,dug,700); oc.classList.add('gone'); }
    if(c3DActive()){
      await cSleep(700);
      const targets=cTargets(g,k,b,x[2]), arriving=targets.find(t=>t.k==='d'+x[2]);
      if(arriving)arriving.pt=dug;
      cSync(targets,0);cSync3D(g,k,b,targets);
      if(arriving){const incoming=card(arriving.k);if(incoming)cPlace(incoming,CFP.P,900);}
      await cSleep(900);
    }else{
      const ne=cCard('d'+x[2],x[2],'df','투',cTeamCol(top?g.home:g.away)); cPlace(ne,dug,0); document.getElementById('cs-diamond').appendChild(ne); ne.getBoundingClientRect(); cPlace(ne,CFP.P,900); await cSleep(1100); if(oc)oc.remove();
    }
    cBoard(g,b,true);cCap('');return; }
  // Put the out on the bug while the camera still holds on the tag.
  const showTag=()=>{cBoard(g,runState(),false,true);cFieldNotice(g,k);};
  if(runTag(x)){
    cCap(x[5]==='PK'||x[24]?.trap?(b.bases.indexOf(x[2])+1)+'루 견제!':RUNK[x[5]],'','defense');
    await cRecordedRunnerMotion(g,k,b,card,showTag);
    const run=pbpRunnerScore(x);
    cBoard(g,runState(),true);
    if(run){
      cFx('홈인 · +1점','run');
      sfx('cheer_run',x[0]%2?.77:.52,1,x);
    }
    cCap(pbpCall(g,k).c,x[5]==='PK'?'bad':'good',x[5]==='PK'?'defense':'attack');
    await cSleep(1050);
    if(x[5]==='PK'&&c3DActive())Match3D.hide('o'+x[2]);
    const records=pcRecords(g,k);
    if(records.length)await cResultCall({beats:[],records});
    cCap('');
    if(run&&c3DPartyKind(g,k)==='walkoff')await c3DParty(g,k);
    return;
  }
  if((x[1]==='SB'||x[1]==='CS')&&c3DActive()){await c3DSteal(g,k,b,showTag);if(c.completed!==k)cBoard(g,runState(),true);const records=pcRecords(g,k);if(records.length)await cResultCall({beats:[],records});return;}
  if(x[1]==='SB'||x[1]==='CS'){ const i=b.bases.indexOf(x[2]),el=card('o'+x[2]);cCap('도루 시도');
    if(i>=0&&x[24]?.trap)await castMapTrap(g,k,i,el,card);
    else if(i>=0){
      const to=i+2,pos=x[24]?.cover||['SS','3B','C'][i];
      const cover=castMapDefender(g,k,card,pos);
      if(cover)cPlace(cover,CPATH[to],665);
      if(el)cPlace(el,CPATH[to],x[1]==='CS'?896:708);
      await cBall(CFP.P,CHM,300);
      if(to<4)await cBall(CHM,CPATH[to],450);else await cSleep(450);
      await cSleep(95);
    }
    if(x[1]==='CS'){el?.classList.add('gone');cCap(x[24]?.trap?'협살 · 태그 아웃':'도루 실패 · 아웃','bad','defense');} else cCap('도루 성공','good');
    cBoard(g,runState(),true); await cSleep(700);const records=pcRecords(g,k);if(records.length)await cResultCall({beats:[],records}); cCap(''); cBallHide(); return; }
  /* 타석 */
  if(typeof x[1]!=='number')return;await castBeforePitch(g,k,b);
  if(c3DActive()&&c.mode==='all'&&c.pitch?.k!==k&&pcH(g,k,'walk-in')<.5&&!L.slice(0,k).some(row=>row[1]===x[1])&&Match3D.batterWalkIn?.(900/cSpd()))await cSleep(900);
  const o=x[3], rnd=mulberry((g.day*977+k*131+(g.home*7+g.away))|0); const bid=x[1]; const bat=card('o'+bid);
  const homeBat=x[0]%2===1; sndRally(g,k,b);
  if(c.mode&&c.mode!=='all'&&!cInSeg(g,k))await cSleep(250);
  /* 타구 방향은 먼저 정한다(타석 장면과 필드 장면이 같은 타구를 보여주도록) */
  const scene3d0=c3DActive(),plan=cContactPlan(g,k,b,scene3d0);
  let {spot,arc,flight,kind,opos}=plan; c.gb=plan.gb; c.errPos=plan.errPos; c.infHit=plan.infHit;
  const cam=false,scene3d=c3DActive();let fieldReaction;
  await castDefensiveCall(g,k);
  { const seq=cPitchSeq(g,k); const fast=c.mode&&c.mode!=='all'&&!cInSeg(g,k); const start=castPitchStart(g,k,seq,c.mode);
    // Bring the board to the correct count before showing a decisive pitch.
    if(start>0&&(c.pitch?.k!==k||c.pitch.shown<start))cShowPitch(g,k,seq,start-1);
    const throwOne=async(q,i,last)=>{const delivery=pitchDelivery(G.players[x[2]]),pc=st.querySelector('.cc.pit'),sw=last?(o!=='BB'&&o!=='HBP'&&!/루킹/.test(q.res)):/헛스윙|파울/.test(q.res),stretch=true /* 주자가 없어도 모든 투구를 세트 포지션에서(사용자 11-12) */,wind=scene3d?(Math.round(Match3D.pitchReleaseMs(delivery,stretch))):(fast?260:440),travel=scene3d?Math.round(18.44/(Math.max(80,q.v||135)/3.6)*1000):(fast?240:300),lead=scene3d&&sw?Math.min(wind,Math.max(0,Match3D.swingContactMs()*.8-travel)):0; /* 스윙은 빠르게(접촉까지 약 0.75초), 동작 프레임은 클립을 촘촘히 다시 뽑아 부드럽게(사용자 피드백 11-07) */
      const bunt=last&&!!gamePA(x).bunt; /* 희생번트·번트 실패 타석의 마지막 공: 풀스윙 대신 번트 */const hitRun=last&&!!x[18]?.runPlay&&b.bases[0];
      if(bunt)castBuntCall(g,k);
      if(scene3d)Match3D.windup(wind/cSpd(),delivery,stretch);if(scene3d&&bunt)Match3D.swing((wind+travel)/cSpd(),'bunt',0,q);if(hitRun){
        const rc=st.querySelector(`.cc[data-k="o${b.bases[0]}"]`);
        castLater(()=>{
          if(rc&&(x[5]||[])[0]!==b.bases[0])cPlace(rc,[CBS[0][0]+(CBS[1][0]-CBS[0][0])*.3,CBS[0][1]+(CBS[1][1]-CBS[0][1])*.3],wind+travel);
          cCap(x[18].runPlay==='rh'?'주자가 먼저 뜁니다. 런 앤드 히트!':'1루 주자 스타트! 히트 앤드 런입니다.','','attack');
        },wind*.3/cSpd());
      }
      if(pc&&!scene3d){
        pc.style.setProperty('--throw-time',Math.round(wind/cSpd()/.62)+'ms');
        pc.classList.remove('th');void pc.offsetWidth;pc.classList.add('th');
      }
      await cSleep(wind-lead);if(scene3d&&sw&&!bunt)Match3D.swing((lead+travel)/cSpd(),'swing',null,q);if(sw&&!bunt)castLater(()=>sfx('swing',.43,.95+matchFxRandom()*.1),Math.max(0,(lead+travel)/cSpd()-106));if(lead)await cSleep(lead);sfx('pitch',.45,.9+matchFxRandom()*.2);CT.pitch=Object.assign({},q,{delivery,th:(G.players[cPit(g,k)]||{}).th});if(scene3d){const catcher=c3DFielder(g,k,'C');if(catcher)Match3D.receive('d'+catcher.id,q.y<.18?'pitch_high':q.y>.82?'pitch_low':'pitch',travel/cSpd(),CFP.P,q); /* 높은 공·낮은 공 포구 자세 */}
      if(!scene3d&&bat&&sw&&!bunt){
        bat.classList.remove('sw');
        bat.style.setProperty('--swing-time',Math.round(travel/cSpd()/.57)+'ms');
        void bat.offsetWidth;bat.classList.add('sw');
      }
      await cBall(CFP.P,[50+(q.x-.5)*4,88+(q.y-.5)*2],travel,false);cBallHide();if(scene3d&&!/타격|파울|번트|몸에 맞는 공/.test(q.res)){const catcher=c3DFielder(g,k,'C');if(catcher)Match3D.caught('d'+catcher.id,'투구 포구');}
      cShowPitch(g,k,seq,i);const pitchCall=pcPitchCall(g,k,q,i);if(pitchCall)cCap(pitchCall.c,/삼진/.test(q.res)?'bad':'',/스트라이크|헛스윙|삼진/.test(q.res)?'defense':'attack');const incident=(g.incidents||[]).find(e=>e.k===k&&e.pitch===i);if(incident)await c3DBenchClear(g,k,incident);const cue=cPitchSoundCue(q.res),mittRate=1+clamp(((q.v||138)-138)*.003,-.09,.08);if(last&&cue==='whiff'){sfx('whiff',.5);sfx('mitt',.3,mittRate);}if(!last){if(cue==='foul')sfx('foul',.6);else{if(cue==='whiff')sfx('whiff',.5);sfx('mitt',cue==='whiff'?.3:.39,mittRate);} /* foul = wood, whiff = air + soft mitt (cafe 12-17) */if(q.res==='스트라이크'||q.res==='헛스윙')umpCall('스트라이크');else if(q.res==='파울')umpCall('파울'); /* 주심 스트라이크 콜 동작 */
        let beat=0;if(scene3d&&typeof Match3D.pitcherBeat==='function'){const h=typeof pcH==='function'?pcH(g,k,'pb'+i):1,kind=b.bases[0]&&h<.35?'look':h<.1?'shake':h<.6?'nod':'';if(kind){castLater(()=>Match3D.pitcherBeat(kind),1030/cSpd());beat=kind==='nod'?350:550;}} /* 투구 사이: 투수가 사인에 끄덕이거나 고개를 젓고, 1루 주자가 있으면 한 번 본다. 같은 타석은 늘 같은 동작 */
        await cSleep((scene3d?1100:fast?230:420)+beat);
        if(scene3d&&!fast&&b.bases[0]&&!b.bases[1]&&x[23]?.[0]?.includes('sp=hold')&&i===0)await c3DPickoff(g,k,b.bases[0]);}}; /* 견제구(사용자 11-17: 감독 성향 연출): 빠른 1루 주자, 작전을 즐기는 감독일수록 자주 */
    for(let i=0;i<seq.length;i++){ const last=i===seq.length-1; if(i<start||c.pitch?.k===k&&i<c.pitch.shown){continue;} await throwOne(seq[i],i,last); }
    if(!seq.length&&!x[18]?.ibb){ await cSleep(220); await cBall(CFP.P,[50,88],300,false); cBallHide(); } }
  cCap('');
  const after=x[5], runs=x[6], outsA=x[4];
  const fieldCards=[...st.querySelectorAll('.cc.df')].filter(el=>!el.classList.contains('gone'));
  const posOf=el=>[parseFloat(el.style.left),parseFloat(el.style.top)];
  const nearest=pt=>{ let best=null,bd=1e9; for(const el of fieldCards){ const d=cDist(posOf(el),pt); if(d<bd){bd=d;best=el;} } return best; };
  /* 주자 이동 계산 */
  const isHR=o==='HR'; const batSafe=after.includes(bid)||isHR;
  const moves=cRunnerMoves(g,k);
  const bTo=isHR?4:after.indexOf(bid)+1;
  const runAll2=async(per)=>Promise.all(moves.map(async m=>{
    const el=card('o'+m.id);if(!el)return;
    const chase=x[24]?.relay;
    for(let i=m.from+1;i<=Math.min(4,m.to);i++){
      if(chase?.trap&&chase.id===m.id&&i===chase.base){
        cPlace(el,castChasePoint(chase),per*.6);return;
      }
      cPlace(el,CPATH[i],per);await cSleep(per);
    }
    if(m.score&&chase?.trap)cRundownBoard(g,k,b,false);
    if(m.out||m.score)el.classList.add('gone');
  }));
  let cap='', cls='';
  const oc=cTeamCol(x[0]%2?g.home:g.away);
  if(o==='K'){ if(!cam){ cFx('삼진','k'); } /* 삼진 전용 큰 포구음은 뺐다(사용자 11-16) */ else umpCall('스트라이크 아웃'); /* 삼진 때 관중 탄식(sigh)도 뺐다(사용자 11-17: 삼진 때 나는 소리는 모두 빼기) */ if(scene3d)await cSleep(650);if(bat&&!(scene3d&&c3DStrikeoutReaction(g,k,b)?.startsWith('batter_')))bat.classList.add('gone'); await cSleep(cam?200:900); }
  else if(o==='BB'||o==='HBP'){if(o==='HBP'&&scene3d){Match3D.hitByPitch();await cSleep(650);} if(!cam)cFx(o==='HBP'?'몸에 맞는 공':x[18]?.ibb?'고의4구':'볼넷','bb'); const pr=[]; if(bat){ cPlace(bat,CBS[0],700); pr.push(cSleep(700)); } pr.push(runAll2(600)); await Promise.all(pr); }
  else if(scene3d){fieldReaction=await c3DContact(g,k,{x,b,spot,arc,opos,bat,after,moves,bTo});}
  else {
    const recordedFielder=opos&&(opos==='P'?{id:cPit(g,k)}:cFielders(g,x[0],k).find(f=>f.pos===opos));
    const fl=recordedFielder?card('d'+recordedFielder.id)||nearest(spot):nearest(spot); const flFrom=fl?posOf(fl):null; const outPlay=o==='OUT'||o==='DP'||o==='SAC';
    const chaseTo=fl?(outPlay?spot:[flFrom[0]+(spot[0]-flFrom[0])*.8,flFrom[1]+(spot[1]-flFrom[1])*.8]):null;
    if(o==='HR')cSpeak(g,k,'drive');
    else if(fl){
      cSpeak(g,k,'flight',{fielder:pcName(g,Number(fl.dataset.v)),arc,ground:!!c.gb});
      cPlace(fl,chaseTo,flight*.95);
    }
    if(!cam)sfx('crack',1,.97+rnd()*.06,x);
    if(o==='HR'||arc&&spot[1]<35)sfx('ooh',.39,1,x);
    const pr=[cBall([50,88],spot,flight,arc,c.gb)];
    if(bat&&bTo>=1){ pr.push((async()=>{ for(let i=1;i<=Math.min(4,bTo);i++){ cPlace(bat,CPATH[i],o==='HR'?520:560); await cSleep(o==='HR'?520:560); } if(bTo>=4)bat.classList.add('gone'); })()); }
    else if(bat){ pr.push((async()=>{ cPlace(bat,[(CHM[0]+CBS[0][0])/2,(CHM[1]+CBS[0][1])/2],600); await cSleep(600); })()); }
    const tagUp=outPlay&&!c.gb&&moves.length&&!c.errPos&&o!=='DP';
    const lineTriple=x[24]?.triple&&x[24].line;
    if(lineTriple){
      for(const m of moves){
        const el=card('o'+m.id);if(el)cPlace(el,castReturnLead(x[24],m.from),flight);
      }
    }else if(!tagUp)pr.push(runAll2(o==='HR'?520:x[24]?.triple?1080:560));
    await pr[0];if(tagUp&&!lineTriple)pr.push(runAll2(625));
    if(c.errPos){ if(fl){ fl.classList.add('err'); setTimeout(()=>fl.classList.remove('err'),1600/cSpd()); } cFx('실책','bad'); sfx('cheer_hit',homeBat?.64:.39,1,x); } else if(outPlay)sfx('mitt',.55); else if(o!=='HR')sfx(runs?'cheer_run':'cheer_hit',homeBat?.81:.55,1,x);
    if(o==='HR'){ sfx('cheer_big',homeBat?.94:.68,1,x); buzz(90); cBurst(spot,oc,28); cFx(runs===4?'만루 홈런':runs>1?`${runs}점 홈런`:'홈런','hr'); }
    else if(o==='DP')cFx('병살','bad'); else if(['2B','3B'].includes(o))cFx(kind,'xb');
    if(!c.errPos&&x[24]&&await castMapPlay(g,k,card,fl,spot,b)){
      if(outPlay&&!batSafe&&bat)bat.classList.add('gone');
    }
    else if(outPlay&&!c.errPos){ if(o==='DP'){ await cBall(spot,CBS[1],380,false); await cBall(CBS[1],CBS[0],380,false); } else if(!arc){ const target=cOutTarget(g,k); if(target)await cBall(spot,target.point,420,false); } if(!batSafe&&bat)bat.classList.add('gone'); }
    else if(o!=='HR'&&fl){ await cSleep(150); await cBall(spot,CBS[1],480,false); }
    await Promise.all(pr.slice(1));
    if(c.errPos){ const ef=G.players[x[9]]; cCap(`${POSK[c.errPos]||''} ${ef?ef.name:''} 실책 · 타자 출루`,'bad','defense'); }
    else if(!x[24]?.triple&&o!=='HR'&&o!=='DP'&&!['2B','3B'].includes(o))cFx(runs?`${kind} +${runs}`:kind,runs?'run':outPlay?'out':'hit'); else if(runs&&o!=='HR')cCap(`+${runs}점`,'good'); }
  try{ cClutch(g,k); }catch(e){}
  cBallHide();
  const st2={sa:x[7],sh:x[8],outs:outsA,bases:outsA>=3?[0,0,0]:after,half:x[0]};
  if(runs){ cBurst(CHM,oc,12); if(!scene3d&&(o==='OUT'||o==='BB'||o==='HBP'))sfx('cheer_run',homeBat?.77:.52,1,x); }
  const finalCall=pbpCall(g,k,true);cBoard(g,st2,true);{const r=paK(x);cAbRes(r[0],r[1]);}if(scene3d){c3DCrowdResult(g,k,b);c3DPlayReaction(g,k,b,st2,fieldReaction);} { const prev=c.wp; const s3=outsA>=3?{...st2,half:x[0]+1,outs:0,bases:[0,0,0]}:st2; const w=k===L.length-1?(g.hs>g.as?1:0):wpHome(s3,wpMax(g)); c.wp=cWp(g,s3,prev)??w;  }
  await cResultCall(pcFieldWrap(g,k,finalCall,scene3d),o==='HR'?'hr':runs?'good':'');cCap('');
  if(scene3d&&c3DPartyKind(g,k)==='walkoff')await c3DParty(g,k);
  { const S=G.cwS; const z=UI.cwAfter&&S&&S.id===UI.cwAfter&&(S.live||[]).find(q=>q.k===k); if(z){ cCap(`${cwNm(S.who)} "${z.l}"`,'good',{tid:G.user}); await cSleep(1700); cCap(''); } } /* 함께 보는 구단주·사장 반응 */ }
/* Pausing resets the pose; replay the terminal pitch so contact still has a swing. */
function castResumePitch(){const c=UI.cast;if(!c||c.pitch?.k!==c.k)return;const seq=cPitchSeq(G.games[c.g],c.k);if(seq.length&&c.pitch.shown>=seq.length)c.pitch.shown=seq.length-1;}
function castRestart(){sndCut();const c=UI.cast;if(c&&c.completed===c.k)return castJump(c.k+1,true);CT.tok++;CT.run=false;cBallHide();castResumePitch();castLoop();}
async function castLoop(){ const host=document.getElementById('cs-3d');if(CT.run||UI.cast?.pre||host&&['pending','loading'].includes(host.dataset.state))return; CT.run=true; const my=CT.tok;
  if(UI.cast&&UI.cast.play)sndLoop('amb','amb',.33,1.2);
  try{ while(UI.cast&&UI.cast.play&&my===CT.tok){ const c=UI.cast; const g=G.games[c.g]; const L=g.pbp; if(c.k>=L.length){ c.play=false; cDraw(c.k,300); sndStop('amb',1.8); if(c.ul)ulcEnd(c); /* 래더 3D 지휘(07_uladder_cast): 다음 경기·결과 반영 */ /* 경기 종료 효과음(사이렌·함성·오르간)은 뺐다(사용자 11-08) */ break; }
      const k=c.k, x=L[k]; if(c.ul&&ulcGate(c,k))break; /* 래더 3D 지휘: 우리 결정 지점이면 멈추고 작전 줄을 띄운다 */ const md=c.mode||'all'; if(md!=='all'&&c.continueAt!==c.k&&!(c.recap?c.recap.edit.keep.has(k):cKeep(g,c.k,md))){ c.k++; continue; }
      delete c.continueAt;cDraw(c.k,md==='all'?300:0); await cSleep(md==='all'?260:200);
      if(md!=='all'){ const P=c.recap?.edit||cHlSegs(g,md), sg=P.start.get(c.k); if(!c.hlOpen){ c.hlOpen=1; if(c.k<=(P.scenes[0]?.s??0))await cHlOpen(g,P.scenes.length); } if(sg){ c.lastHalf=x[0]; c3DWipe(); await cHlCard(g,sg,P.scenes.length); } else if(c.lastHalf!==x[0]){ c.lastHalf=x[0]; cHalfCue(); } }
      else if(c.lastHalf!==x[0]){ c.lastHalf=x[0]; cHalfCue(); await cDefense(g,c.k,x[0]); }
      await cAnim(k); if(my!==CT.tok||UI.cast!==c)break;
      await cInjScene(g,k); /* 12-12 trainer scene (21c_inj_scene) */ if(my!==CT.tok||UI.cast!==c)break;
      // This also runs for an inning-ending pickoff or caught stealing.
      if(k===L.length-1&&c3DPartyKind(g,k)==='title'){
        await castVictory(g);
        if(my!==CT.tok||UI.cast!==c)break;
      }
      if(c.recap&&k===L.length-1){await castRecapFinish(c,g);break;}
      c.k=k+1; } }
  catch(e){if(e!=='stop')console.error('중계 재생 오류',e);} finally{ if(my===CT.tok)CT.run=false; } }
function castMount(){ const c=UI.cast; if(!c)return; castFit();castMapMount(G.games[c.g]); CT.tok++; CT.run=false; setTimeout(()=>castStart2D(c),12000); requestAnimationFrame(async()=>{if(UI.cast!==c)return; const host=document.getElementById('cs-3d'); if(host&&typeof foLoadEmbedded3D==='function')foLoadEmbedded3D(); cDraw(c.k,0); const ok=host&&typeof Match3D!=='undefined'&&await Match3D.mount(host,castMountOptions(G.games[c.g])); if(UI.cast!==c||!host?.isConnected)return; cPrepDone(ok); cDraw(c.k,0); if(c.play&&!CT.run){castResumePitch();castLoop();} }); }
/* 결승점: 이긴 팀이 마지막으로 앞서기 시작한 타석(그 뒤로 다시 따라잡히지 않음) */
function castWinIdx(g){ const L=g.pbp||[]; if(!L.length||g.hs===g.as)return -1; const W=g.hs>g.as?'h':'a'; let last=-1, prev=0; for(let i=0;i<L.length;i++){ const r=pbpRunnerScore(L[i]),a=r?.sa??L[i][7], h=r?.sh??L[i][8]; if(typeof a!=='number'||typeof h!=='number')continue; /* 도루·투구 수 줄은 점수가 없다: 리드를 끊지 않는다(검수 11-06) */ const lead=h>a?'h':a>h?'a':''; if(lead===W&&prev!==W)last=i; prev=lead||'t'; } return last; }
function castJump(k,play){ sndCut();const c=UI.cast;
  if(c.recap){
    const q=c.recap.edit.scenes.find(p=>p.s>=k);
    if(!q)return castRecapReturn(c);
    k=q.s;
  }
  delete c.continueAt; if(k===0)c.hlOpen=0; if(c.pre)cPrepClose(c); if(c.ul)ulcClear(); /* 래더 지휘: 옮기면 띄운 작전 줄을 닫는다(그 자리에 다시 오면 다시 묻는다) */ const L=G.games[c.g].pbp; c.k=clamp(k,0,L.length); if(c.log)c.log=c.log.filter(e=>e.k<c.k); c.play=c.k<L.length&&(play??c.play); if(c.hold)save(); /* 옮긴 장면을 저장 예약: 일시 정지한 채 닫아도 그 위치로 다시 열린다(검수 11-09) */ c.pitch=null;c.lastHalf=null; CT.tok++; CT.run=false; cBallHide(); cTrailClear(); cDraw(c.k,250); if(c.ul&&c.k>=L.length)ulcEnd(c); if(c.play)castLoop(); else { sndStop('amb'); const pb=document.getElementById('cs-play'); if(pb){pb.textContent='재생';pb.dataset.playing=String(pb.textContent==='일시정지');} } }


/* ---------- 투구 연출: 타석 결과에 맞는 볼카운트 순서를 투수의 실제 구종표로 만든다(해설과 같은 결정을 쓴다) ---------- */
function cPitchSeq(g,k){const row=g?.pbp?.[k];return storedPitchSequence(row)||legacyPitchSequence(g,k);}
/* 볼카운트 신호등: 이 공 결과 뒤 카운트. 볼넷·삼진·타격으로 끝나는 마지막 공 뒤에는 다음 타자 때 0-0으로 돌아간다 */
function cCountAfter(q){ let b=q.b, s=q.s; if(q.res==='볼')b=Math.min(3,b+1); else if(q.res==='파울')s=Math.min(2,s+1); else if(q.res==='스트라이크'||q.res==='헛스윙')s=Math.min(2,s+1); return {b,s}; }
function cCountSummary(){
 const el=document.getElementById('cs-bso'),summary=document.getElementById('cs-count-summary');
 if(!el||!summary)return;
 const balls=el.querySelectorAll('#cs-B i.on').length,strikes=el.querySelectorAll('#cs-S i.on').length;
 const short=document.getElementById('md-count-short');if(short)short.textContent=balls+'–'+strikes;
 summary.textContent=balls+'볼 · '+strikes+'스트라이크 · '+(el.dataset.outs||0)+'아웃';
}
function cCount(b,s){
 for(const [id,n] of [['cs-B',b],['cs-S',s]]){
  document.getElementById(id)?.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('on',i<n));
 }
 cCountSummary();
}
function cPitchTxt(q,i){ return `<span class="md-pitch-main"><b>${i+1}구 · ${esc(q.t)}</b><strong>${Number.isFinite(q.v)?q.v+'<small> km/h</small>':'<small>구속 미기록</small>'}</strong></span><em class="${cPitchClass(q)}">${esc(q.res)}</em><small class="md-pitch-location">${q.legacy?'추정 재현 · ':''}${esc(cPitchLocationText(q))}</small>`; }
