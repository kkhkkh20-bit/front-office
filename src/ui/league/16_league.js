/* ---------- 리그: 순위 ---------- */
function standView(){ return spoilStand(standView0); } /* 중계 중인 우리 경기는 빼고(검수 11-09l) */
/* Preseason shows the combined order from the last completed year. A pair
   of newcomers or new divisions can change the current format overnight. */
function standPast(live,y){
  if(live)return null;
  const h=G.history?.[G.history.length-1];
  if(h?.y!==y||!h?.order?.length)return null;
  const ps=h.ps||{}, dual=!!(ps.lg2||ps.seedsL), clubs=h.order.length;
  const groups=dual&&Array.isArray(ps.seedsL)?ps.seedsL.filter(Array.isArray):[];
  const seeds=new Set(groups.flat().filter(t=>t!=null));
  const size=h.order.map(o=>o.w+o.l+(o.t||0)), games=size[0]>0&&size.every(n=>n===size[0])?' · 팀당 '+size[0]+'경기':'';
  const info=dual?(ps.dv?'각 리그에서 지구 1위 두 팀과 와일드카드 두 팀이 진출했습니다.':'각 리그 1~3위가 가을야구에 진출했습니다.'):'정규시즌 1~5위가 가을야구에 진출했습니다.';
  const label=dual?'통합 순위':'순위';
  const rules=`${clubs}개 구단${games} · ${y}년 정규시즌 ${label}입니다. ${info}`+(seeds.size?' ●는 가을야구 진출 구단입니다.':'');
  return {h,dual,groups,seeds,rules,stats:G.tsArch?.[y]};
}
function standPastZone(past,tid,i){
  if(!past?.dual)return stZone(i);
  return past.seeds.has(tid)?{c:' stz4',l:'●',t:'가을야구 진출'}:{c:'',l:'',t:''};
}
function standPastPost(past,links){
  const {h,groups}=past, y=h.y;
  const list=groups.map((seeds,i)=>{
    const label=h.ps.lgN?.[i]||lg2Name(i);
    const rows=seeds.map((t,j)=>t==null?'':`<div class="fx-li${t===G.user?' me':''}" data-seed-team="${t}"><b>${j+1}${h.ps.dv?'번 시드':'위'}</b><span>${badge(t,16)} ${esc(bkName(h,t))}</span></div>`).join('');
    return `<h4>${esc(label)}</h4>${rows}`;
  }).join('');
  const title=h.champ!=null?`<h4>한국시리즈 우승</h4><div class="fx-li"><span>${badge(h.champ,16)} ${esc(bkName(h,h.champ))}</span></div>`:'';
  return fxBox('fx-ps',fxHead(`${y} 포스트시즌 ${hiI(past.rules)}`,'',compMark('ps',30)),
    title+(list||'<p class="fx-none">이 시즌의 리그별 진출 명단이 없습니다.</p>'),
    fxBtn('homeChamp',y,'대진표')+links);
}

function standView0(){
  const {order,live,y}=standOrder(); const top=order[0], past=standPast(live,y); const hasTl=live&&G.teams.some(t=>tlOf(t.id).length);
  const cols=hasTl?'<th>최근10</th><th>연속</th><th>홈</th><th>원정</th><th>득점</th><th>실점</th><th>득실</th>':''; /* screens-1213: phone table keeps 순위·구단·승·패·승률·차·최근 5 in view; the rest scrolls sideways with the team column pinned */
  const L2=live&&typeof lg2Split==='function'&&lg2Split(); /* 12-10 two leagues: one table per league, top 3 to the climax series */
  const mkRows=(order,cut)=>{ const top=order[0]; return order.map((o,i)=>{ const sp=splitOf(o.tid); const l=l10Of(o.tid); const g=o.w+o.l+(o.t||0);
    const rank=live?stRank(order,o.tid):priorStandRank(o.tid);
    const z=cut===4?standPastZone(past,o.tid,i):{c:i===cut?' cut':'',l:'',t:''}; /* zones only for the single-league five-team format */ return `<tr class="${o.tid===G.user?'me':''}${z.c}"><td class="stk"><button class="lnk tname" data-a="lteamGo" data-v="${o.tid}"><i class="stz-l" title="${z.t}">${z.l}</i><span class="ticker">${rank??'-'}</span>${badge(o.tid,16)}${esc(tshort(o.tid))}</button>${rivMarkH(o.tid)}</td><td>${o.w}</td><td>${o.l}</td><td class="key">${pctStr(o,order)}</td><td>${i&&rank!=null?gbStr(gbOf(top,o)):'-'}</td><td class="st-f5">${hasTl?formWL(tlOf(o.tid).slice(-5)):'-'}</td><td>${g}</td><td>${o.t||0}</td>${hasTl?`<td>${l.n?wlStr(l):'-'}</td><td>${strkPill(o.tid)}</td><td>${sp.home}</td><td>${sp.away}</td><td>${sp.rs}</td><td>${sp.ra}</td><td class="${sp.rs-sp.ra>0?'pos':sp.rs-sp.ra<0?'neg':''}">${sp.rs-sp.ra>0?'+':''}${sp.rs-sp.ra}</td>`:''}</tr>`; }).join(''); }; const rows=mkRows(order,4);
  const fifth=order[4]; const mi=order.findIndex(o=>o.tid===G.user); const me=order[mi];
  const msg=live&&period()==='season'?(mi<=4?`가을야구권 ${stRank(order,G.user)}위 · 6위와 ${Math.max(0,gbOf(me,order[5])).toFixed(1)}경기 차`:`5위 ${tshort(fifth.tid)}와(과) ${gbOf(fifth,me).toFixed(1)}경기 차`):'';
  // 상대 전적
  const h2h=hasTl?`<div class="tw"><table class="h2h"><thead><tr><th>상대</th>${G.teams.filter(t=>t.id!==G.user).map(t=>`<th>${badge(t.id,16)}</th>`).join('')}</tr></thead><tbody><tr class="me"><td>${tshort(G.user)}</td>${G.teams.filter(t=>t.id!==G.user).map(t=>{ const r=h2hOf(G.user,t.id); return `<td class="${r.w>r.l?'pos':r.w<r.l?'neg':''}">${r.w+r.l+r.t?`${r.w}-${r.l}${r.t?'-'+r.t:''}`:'-'}</td>`; }).join('')}</tr></tbody></table></div>`:'';
  const FS0=finalStandSrc(), FS=FS0&&(FS0.cur||!live)?FS0:null; /* 끝난 시즌의 KBO 최종 순위(카페 11-21) */
  const tt=inTabs('stand',[['tbl','순위표'],...(hasTl||past?.stats?[['full','상세 순위']]:[]),...(live&&rankChart(false)?[['chart','순위 변동']]:[]),...(h2h?[['h2h','상대 전적']]:[]),...((G.pwr&&G.pwr.y===G.year)||(G.proj&&G.proj.length&&period()!=='post')?[['pwr','파워랭킹']]:[]),...(FS?[['final','최종 순위']]:[]),...(live&&!FS&&(G.history||[]).some(h=>h.order&&h.order.length)?[['last','지난 시즌 순위']]:[]),['map','구단 전력'],...(G.fl&&G.fl.games.length?[['fut','퓨처스리그']]:[]),['ps','포스트시즌']],G.ps&&!G.ps.done?'ps':FS?'final':undefined); /* 가을야구 중에는 대진표를 먼저(사용자 11-08). 한국시리즈가 끝나면 최종 순위를 먼저(카페 11-21) */
  if(tt.cur==='full')return tt.bar+standFull(order,live,y,past);
  if(tt.cur==='teams')return tt.bar+teamsView();
  if(tt.cur==='pwr')return tt.bar+pwrView();
  if(tt.cur==='last')return tt.bar+lastStandCard();
  if(tt.cur==='final'&&FS)return tt.bar+finalStandCard(FS);
  if(tt.cur==='tbl'&&L2)return tt.bar+standLg2(order,cols,mkRows);
  if(tt.cur==='tbl'&&fmOn())return tt.bar+standFm(order,live,y,past);
  if(tt.cur==='tbl')return tt.bar+`<section class="card"><div class="row between"><h2 class="sec">${live?G.year:y} 정규시즌 ${past?.dual?'통합 ':''}순위 ${hiI(past?.rules||standRules(order.length))}</h2>${msg?`<span class="small">${msg}</span>`:''}</div>
    ${standTieGuide()}<div class="tw st-scroll" data-tw-scroll><table class="stt"><thead><tr><th class="stk">순위 · 구단</th><th>승</th><th>패</th><th>승률</th><th>차</th><th class="st-f5">최근 5</th><th>경기</th><th>무</th>${cols}</tr></thead><tbody>${rows}</tbody></table></div>
    </section>`;
  if(tt.cur==='chart')return tt.bar+`${live&&rankChart(false)?`<section class="card"><div class="row between"><h2 class="sec">순위 변동</h2><span class="small muted">굵은 선이 우리 팀 · 점선 위가 가을야구권</span></div>${rankChart(false)}</section>`:''}`;
  if(tt.cur==='h2h')return tt.bar+`${h2h?`<section class="card"><h2 class="sec">우리 팀 상대 전적</h2>${h2h}</section>`:''}`;
  if(tt.cur==='map')return tt.bar+powerMap();
  if(tt.cur==='fut')return tt.bar+futStandView();
  if(tt.cur==='ps')return tt.bar+psBracket();
  const myC=histList().filter(h=>h.champ===G.user&&finCurrentSeason(G.user,h.y)).length;
  return tt.bar+`<section class="card"><div class="row between"><h2 class="sec">역대 우승</h2><span class="trow">${myC?`${tname(G.user)} 우승 ${myC}회 ${[...Array(Math.min(myC,8))].map(()=>trophyImg(22)).join('')}`:''}</span></div><div class="list">${histList().filter(h=>h.champ!=null).reverse().map(h=>`<div class="item champ${h.champ===G.user&&finCurrentSeason(G.user,h.y)?' me':''}" style="cursor:default">${ART.trophy(28)}<span class="nm">${h.y} ${finCurrentSeason(h.champ,h.y)?badge(h.champ,18):''} ${tshort(h.champ,h.y)}</span><span class="sub">준우승 ${tshort(h.runner,h.y)}</span></div>`).join('')}</div></section>`;
}
/* 지난 시즌 최종 순위(커뮤니티 제안 11-11): 시즌 중에도 지난해 순위를 본다. KBO 최종 순위(한국시리즈 우승 1위·준우승 2위, 나머지는 정규시즌 순서, 카페 11-21)와 정규시즌 순위를 함께 */
function lastStandCard(){ const H=[...(G.history||[])].reverse().find(h=>h.order&&h.order.length); return H?finalStandCard(H):''; /* 가장 최근에 끝난 시즌 */ }
function finalStandCard(H){ const rows=finalStandRows(H).map(r=>{ const w=r.o.w, l=r.o.l, t=r.o.t||0; return `<tr class="${r.tid===G.user?'me':''}"><td class="num">${r.rank}</td><td style="text-align:left">${badge(r.tid,16)} ${esc(tshort(r.tid,H.y))}${rivMarkH(r.tid)}</td><td class="num">${w!=null?`${w}승 ${l}패${t?` ${t}무`:''}`:'-'}</td><td class="num">${w!=null&&w+l?fmt3(w/(w+l)):'-'}</td><td class="num">${r.reg}위</td><td>${esc(r.res.replace('한국시리즈 ','KS ').replace(/^(와일드카드|준플레이오프|플레이오프) 진출$/,(m,k)=>k))||'-'}</td></tr>`; }).join('');
  return `<section class="card fin-stand"><div class="row between"><h2 class="sec">${H.y} 최종 순위</h2><span class="small muted">리그 기준 · 한국시리즈 우승 1위, 준우승 2위, 나머지는 정규시즌 순서</span></div><div class="tw"><table class="tbl"><thead><tr><th>순위</th><th style="text-align:left">구단</th><th>성적</th><th>승률</th><th>정규시즌</th><th>가을야구</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small muted">신인 드래프트 지명 순서는 이 최종 순위의 역순입니다(우승팀이 마지막).</p></section>`; }
function teamRecCard(){
  const per=period(); const y=per==='season'||per==='post'||(G.sea&&G.sea.y===G.year&&G.cal&&G.day>G.cal.open)?G.year:G.year-1; const T=teamStats(y);
  const cols=[{k:'tm',l:'구단',v:r=>tshort(r.tid),f:r=>`${badge(r.tid,16)} ${tshort(r.tid)}`,cls:'stk'},
    {k:'avg',l:'타율',v:r=>r.avg,f:r=>fmt3(r.avg)},{k:'obp',l:'출루율',v:r=>r.obp,f:r=>fmt3(r.obp)},{k:'slg',l:'장타율',v:r=>r.slg,f:r=>fmt3(r.slg)},{k:'ops',l:'OPS',v:r=>r.ops,f:r=>fmt3(r.ops)},
    {k:'hr',l:'홈런',v:r=>r.hr},{k:'sb',l:'도루',v:r=>r.sb},{k:'rs',l:'득점',v:r=>r.rs},
    {k:'era',l:'ERA',v:r=>r.era,f:r=>r.era.toFixed(2),asc:1},{k:'whip',l:'WHIP',v:r=>r.whip,f:r=>r.whip.toFixed(2),asc:1},{k:'ra',l:'실점',v:r=>r.ra,f:r=>r.ra==null?'-':r.ra,asc:1},{k:'so',l:'탈삼진',v:r=>r.so},{k:'hra',l:'피홈런',v:r=>r.hra,asc:1}];
  return `<section class="card"><div class="row between"><h2 class="sec">${y} 팀 기록</h2><span class="small muted">머리글을 누르면 정렬</span></div>${stbl('team',cols,T,{def:{k:'ops',dir:-1},me:r=>r.tid===G.user,rank:true})}
    <p class="small muted">각 칸의 순위 색: 상위 3위까지(공동 포함)는 초록, 하위 3위까지(공동 포함)는 빨강입니다.</p></section>`;
}

/* 정렬되는 표 공용 */
function stbl(id,cols,rows,o){
  // Keep the initial order for lsort so the first press reverses the arrow already shown.
  UI.ls=UI.ls||{}; const st=UI.ls[id]??={...o.def}; const c=cols.find(x=>x.k===st.k)||cols[0];
  if(!wide()&&o.num&&c.k!=='name'&&c.k!=='tm'){ const i=cols.indexOf(c); const at=cols.findIndex(x=>x.k==='tm')+1; if(i>at){ cols=cols.slice(); cols.splice(i,1); cols.splice(at,0,c); } }
  const sorted=[...rows].sort((a,b)=>{ const va=c.v(a), vb=c.v(b); if(va==null&&vb==null)return 0; if(va==null)return 1; if(vb==null)return -1; const d=typeof va==='string'?va.localeCompare(vb):va-vb; return st.dir*d; }).slice(0,o.limit||999);
  // 열별 상·하위 표시(팀 표 등 소규모일 때)
  const tier={}; if(o.rank){ for(const cc of cols){ if(cc.k==='tm'||cc.k==='name')continue; const s=[...rows].map(r=>cc.v(r)).filter(v=>v!=null).sort((a,b)=>cc.asc?a-b:b-a); tier[cc.k]=s; } }
  const tcls=(cc,r)=>{ const s=tier[cc.k]; if(!s)return ''; const v=cc.v(r); const i=s.indexOf(v); if(i<0)return ''; /* 값이 없는 칸(-)은 순위 색을 붙이지 않는다(검수 11-09zg) */ return i<3?' t-hi':s.lastIndexOf(v)>=s.length-3?' t-lo':''; }; /* 공동 순위도 같이 칠한다(위·아래 같게) */
  const th=cc=>`<th data-a="lsort" data-v="${id}:${cc.k}" class="sortable${cc.cls?' '+cc.cls:''}${cc.k===c.k?' on':''}">${cc.l}${cc.k===c.k?(st.dir<0?' ▼':' ▲'):''}</th>`;
  return `<div class="tw"><table class="sqt rt lst"><thead><tr>${o.num?'<th class="n">#</th>':''}${cols.map(th).join('')}</tr></thead><tbody>${sorted.map((r,i)=>`<tr class="${o.click?'click ':''}${o.me&&o.me(r)?'me':''}"${o.click?o.click(r):''}>${o.num?`<td class="n">${i+1}</td>`:''}${cols.map(cc=>`<td class="${cc.cls||''}${cc.k===c.k?' key':''}${tcls(cc,r)}">${cc.f?cc.f(r):cc.v(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- 리그: 기록 ---------- */
function recView(){ if(spoilG()&&period()==='season')return `<section class="card"><h2 class="sec">기록</h2><p class="small">보던 중계를 마치면 오늘 경기 기록까지 반영해 보여 드립니다. 지금 기록을 보면 중계 중인 경기 결과가 드러납니다.</p>${UI.castRet&&UI.castRet.parked?'<button class="btn small primary" data-a="castResume">중계 이어 보기</button>':''}</section>`; /* 플레이테스트 4 #1 */
  const seg=UI.lrec||'bat';
  if(Object.hasOwn(STX_TABS,seg))return statsTableView(seg);
  const y=statY(), head=statsTableTabs(seg);
  if(seg==='team')return head+teamRecCard();
  const rows=playerRows(y,true);
  if(!rows.length)return head+csec(`${y} 기록`,'<p class="small muted">아직 기록이 없습니다.</p>');
  if(seg==='bbe')return head+bxRecView(y,rows,seg);
  return head+(fmOn()?recFm(rows,y):leaderTiles(rows,y));
}

function leaderTiles(rows,y){
  const T=leaderCats(rows,y);
  const tile=([l,arr,v,f])=>{ const s=[...arr].sort((a,b)=>v(b)-v(a)).slice(0,5); if(!s.length)return ''; const fm=f||v; const a=s[0];
    return `<div class="ltile"><div class="lh">${l}</div><button class="l1${(a.h.t??a.p.team)===G.user?' me':''}" data-a="player" data-v="${a.p.id}">${avImg(a.p,true)}<span><b>${esc(a.p.name)}</b><i>${badge(a.h.t??a.p.team,14)} ${(a.h.t??a.p.team)!=null?esc(tnick(a.h.t??a.p.team)):''}</i></span><em class="num">${fm(a)}</em></button>
      <ol>${s.slice(1).map((x,i)=>`<li class="${(x.h.t??x.p.team)===G.user?'me':''}"><button data-a="player" data-v="${x.p.id}"><i>${s.findIndex(z=>Math.abs(v(z)-v(x))<1e-9)+1}</i>${esc(x.p.name)} <span class="muted">${tshort(x.h.t??x.p.team)}</span><b class="num">${fm(x)}</b></button></li>`).join('')}</ol></div>`; };
  return `<section class="card"><div class="row between"><h2 class="sec">${y} 부문별 순위${typeof lg2Split==='function'&&lg2Split(y)?' <span class="pill">양 리그 통합</span>':''}${hiI('타율·OPS·wRC+·평균자책점·WHIP는 규정 타석·이닝을 채운 선수만 순위에 듭니다.')}</h2></div><div class="ltiles">${T.map(tile).join('')}</div></section>`;
}
/* 부문별 순위 항목: [이름, 대상, 정렬값, 표시] (부문별 1위 타일·PC 대회 화면 공용) */
function leaderCats(rows,y){
  const B=rows.filter(x=>!x.p.isP), P=rows.filter(x=>x.p.isP); const q=x=>isQual(x,y);
  const nz=(L,f)=>L.filter(x=>(f(x)||0)>0); /* 누적 기록이 0이면 1위가 아니다(타이틀 집계와 같게, 검수 11-07) */
  return [['타율',B.filter(q),x=>x.r.avg,x=>fmt3(x.r.avg)],['홈런',nz(B,x=>x.h.hr),x=>x.h.hr],['타점',nz(B,x=>x.h.rbi),x=>x.h.rbi],['안타',nz(B,x=>x.h.h),x=>x.h.h],['도루',nz(B,x=>x.h.sb),x=>x.h.sb],['OPS',B.filter(q),x=>x.r.ops,x=>fmt3(x.r.ops)],['wRC+',B.filter(q),x=>wrcPlus(x.h,y)??0],['타자 WAR',B,x=>x.w,x=>x.w.toFixed(1)],
    ['평균자책점',P.filter(q),x=>-x.r.era,x=>x.r.era.toFixed(2)],['승리',nz(P,x=>x.h.w),x=>x.h.w||0],['탈삼진',nz(P,x=>x.h.so),x=>x.h.so],['세이브',nz(P,x=>x.h.sv),x=>x.h.sv||0],['홀드',nz(P,x=>x.h.hld),x=>x.h.hld||0],['WHIP',P.filter(q),x=>-x.r.whip,x=>x.r.whip.toFixed(2)],['투수 WAR',P,x=>x.w,x=>x.w.toFixed(1)]];
}

/* ---------- PC(FM '대회' 화면 배치): 대회별 세로 칸 ----------
   정규시즌·포스트시즌·경기 일정·부문별 1위. 칸마다 머리·내용(안에서만 스크롤)·아래 이동 버튼. 휴대폰은 위 순위표 그대로 */
const fxBox=(cls,head,body,foot)=>`<section class="fbox ${cls}">${head?`<header class="fx-h">${head}</header>`:''}<div class="fx-b">${body}</div>${foot?`<footer class="fx-f">${foot}</footer>`:''}</section>`;
const fxBtn=(a,v,l)=>`<button class="btn small" data-a="${a}" data-v="${v}">${l} ›</button>`;
const fxHead=(t,s,ic)=>`${ic||''}<div><b>${t}</b>${s?`<span>${s}</span>`:''}</div>`;
const fxFact=(l,v)=>`<div class="fx-fact"><span>${l}</span><b>${v}</b></div>`;
/* 운영진 기대(구단주 목표)와 성과 막대: 한 줄 가로 막대(순위가 높을수록 길게), 막대 위 눈금은 쓰지 않는다 */
const fxExp=(goal,bar,mark,ok,txt)=>`<div class="fx-exp"><div><span>운영진 기대</span><b>${goal}</b></div><div><span>성과${txt?' · '+txt:''}</span><p class="fx-bar">${bar!=null?`<i class="${ok==null?'':ok?'good':'bad'}" style="width:${clamp(bar,2,100)}%"></i>`:''}</p></div></div>`;
/* 우리 순위 추이: 점이 찍힌 선 그래프(재정 화면 fmArea). 위가 1위, 점은 최대 10개 */
function fxRankLine(){ const R=(G.sea&&G.sea.rh)||[], n=G.teams.length; if(R.length<2)return ''; const st=Math.max(1,Math.ceil((R.length-1)/9));
  return fmArea(R.filter((s,i)=>i%st===0||i===R.length-1).map(s=>({v:n+1-s[1][G.user],l:dsh(s[0])})),'var(--team-hi)',v=>Math.round(n+1-v)+'위',null,null,{lo:1,hi:n}); }
/* 최근 경기 막대: 승 초록·패 빨강·무 회색(오래된 경기부터) */
/* screens-1213: recent results as letters on a tinted cell (W/L/D), not colour alone */
const formWL=L=>L.length?`<span class="fm-wl">${L.map(x=>{ const k=x[0]>0?'w':x[0]<0?'l':'t'; return `<i class="${k}" title="${x[1]}:${x[2]}">${k==='w'?'W':k==='l'?'L':'D'}</i>`; }).join('')}</span>`:'-';
const fxForm=L=>`<span class="fx-form">${L.map(x=>{ const r=x[0]>0?'승':x[0]<0?'패':'무'; return `<i class="${x[0]>0?'w':x[0]<0?'l':'t'}" title="${r} ${x[1]}:${x[2]}">${r}</i>`; }).join('')}</span>`; /* owner 12-13 (FM form guide): each game is a small 승/패/무 cell */
/* owner 12-13 (FM standings zones): postseason places get a faint row tint and a tiny letter at the left; i = 0-based place */
const ST_ZONE=[['K','한국시리즈 직행'],['P','플레이오프'],['J','준플레이오프'],['W','와일드카드 결정전'],['W','와일드카드 결정전']];
function stZone(i){ const z=ST_ZONE[i]; return {c:z?' stz'+Math.min(i+1,4):'',l:z?z[0]:'',t:z?z[1]:''}; }
const fxTop=(arr,f)=>arr.length?arr.reduce((a,b)=>f(b)>f(a)?b:a):null;
const fxStar=(l,x,v)=>x?`<button class="fx-pl" data-a="player" data-v="${x.p.id}">${avImg(x.p)}<span><i>${l}</i><b>${esc(x.p.name)}</b><em>${v(x)}</em></span></button>`:`<div class="fx-pl"><span><i>${l}</i><b class="muted">기록 없음</b></span></div>`;
/* 가을야구 대진: 정규시즌 1~5위 계단식(4위는 와일드카드 1승 안고 시작). 끝나기 전에는 지금 순위로 */
function psLadder(order){ { const X=G.ps&&typeof psLg2Pub==='function'?psLg2Pub(psYearOf(G.ps)):null; if(X)return psLadderLg2(X); } /* plan stage 5: two-league series */ const P=G.ps,D=P?bkData(psYearOf(P)):{y:G.year,seeds:(order||[]).slice(0,5).map(o=>o.tid),order,res:{},days:{},proj:true},S=D.seeds;
  const tm=(t,alt)=>t!=null?`<span class="psl-t${t===G.user?' me':''}">${badge(t,20)}<b>${esc(bkNick(D,t))}</b><i>${S.indexOf(t)+1}위</i></span>`:`<span class="psl-t tbd"><b>${alt}</b></span>`;
  return [...BK_R].reverse().map((row,j)=>{const [k,,src,f]=row,s=bkSeries(D,row),r=s.r,c=s.c,alt=typeof src==='number'?'정규시즌 5위':BK_S[src]+' 승자',x=r?[r[0],r[1],`${r[2]}-${r[3]}`]:c?[s.hi,s.lo,`${s.wh??'?'}-${s.wl??'?'}`]:[s.hi,s.lo,'vs'];
    return `<div class="psl${r?' done':c?' live':''}"><div class="psl-h"><b>${ROUNDK[k]}</b><span>${r?`종료${k==='wc'?` · ${esc(bkNick(D,r[0]))} 진출`:''}`:c?'진행 중':f}</span></div><div class="psl-m">${tm(x[0],`정규시즌 ${j+1}위`)}<em>${x[2]}</em>${tm(x[1],alt)}</div>${r&&bkAdvT(D,k,r)?`<div class="small muted">${esc(bkAdvT(D,k,r))}</div>`:''}</div>`; }).join(''); }
/* ---------- 포스트시즌 대진표(리그 → 순위 → 포스트시즌) ----------
   KBO 포스터식 계단: 아래에 5위·4위·3위·2위·1위 구단(왼쪽→오른쪽), 위로 와일드카드 → 준플레이오프 → 플레이오프 → 한국시리즈 칸이 점점 높아진다.
   진행 중인 해는 G.ps, 지난 시즌은 G.history[].ps(저장된 해만), 포스트시즌 전에는 지금 순위로 예상 대진 */
const BK_R=[['wc',3,4,'2선승제 · 4위 1승 안고 시작'],['spo',2,'wc','3선승제(5전)'],['po',1,'spo','3선승제(5전)'],['ks',0,'po','4선승제(7전)']];
const BK_S={wc:'와일드카드',spo:'준플레이오프',po:'플레이오프'};
/* PC 배치(%): 열 왼쪽, 칸 위치·크기. CSS(.bk-wc 등)와 같은 값이어야 선이 맞는다 */
const BK_X=[1,20.8,40.6,60.4,80.2], BK_Y=[51,35,19,3], BK_W=16, BK_H=20, BK_SY=86;
function psYearOf(P){ return Number.isInteger(P.y)?P.y:P===G.ps&&Number.isInteger(G.sea&&G.sea.y)?G.sea.y:G.year; }
/* cafe 12-05: the bracket used the name snapshot taken when the postseason began (P.names), so a club renamed afterwards (구단 이름 설정 = applyTeamNames, which writes no G.tnames history)
   kept its old name. Same rule as tshort(id,y): only a CLOSED G.tnames entry (an in-game rebrand/relocation, 87_club_identity) is a past name; otherwise the club's current name. P.names stays stored but is not shown. */
function bkTeam(D,t){const L=(G.tnames&&G.tnames[t])||[],h=L.filter(x=>x.y0<=D.y&&x.y1!=null&&x.y1>=D.y).slice(-1)[0];return h||team(t);}
const bkName=(D,t)=>t==null?'-':tfull(bkTeam(D,t)),bkNick=(D,t)=>t==null?'-':tnick(bkTeam(D,t)),bkSplit=(D,t)=>tsplit(bkTeam(D,t));
function bkYears(){ const S=new Set(histList().filter(h=>h.ps&&h.ps.ks).map(h=>h.y)); if(G.last&&G.last.ps&&G.last.ps.ks)S.add(G.last.y); if(G.ps)S.add(psYearOf(G.ps)); return [...S].sort((a,b)=>a-b); }
function bkData(y){ const P=G.ps;
  if(P&&psYearOf(P)===y){ const g=typeof spoilG==='function'?spoilG():null, H=(P.tbRes||[]).filter(x=>g&&x.d===g.day&&x.h!=null&&(!x.regular||x===hiddenRegularTie(P,g))); let seeds=psSeedsNow(P), order=P.order, cur=P.done?null:P.cur;
    /* 중계로 아직 안 본 결정전: 결과·바뀐 시드를 숨기고 결정전 전 순위로(검수 11-09zo) */ if(H.length){ seeds=[...seeds]; order=[...order]; for(const x of H){ if(x.regular){ order=regularTieStandOrder(P,false); seeds=seeds.map(t=>t===x.w||t===x.l?null:t); continue; }
      const i=x.pos-1; if(x.h!==x.w)[order[i],order[i+1]]=[order[i+1],order[i]]; seeds[i]=null; if(i<4)seeds[i+1]=null; } if(H.some(x=>x.pos===5))cur=null; }
    const D={y,seeds,order,res:P.res,cur,resD:P.resD||{},days:P.days||{},names:P.names||{},now:true,tbHid:H};D.hiddenK=(BK_R.find(x=>bkHid(D,x[0]))||[])[0];return D; }
  const h=histList().find(x=>x.y===y&&x.ps&&x.ps.ks)||(G.last&&G.last.y===y&&G.last.ps&&G.last.ps.ks?{order:G.last.order,ps:G.last.ps}:null);
  if(h)return {y,seeds:h.order.slice(0,5).map(o=>o.tid),order:h.order,res:h.ps,resD:h.ps.resD||{},days:h.ps.days||{},names:h.ps.names||{}};
  const so=standOrder(); return {y:G.year,seeds:so.order.slice(0,5).map(o=>o.tid),order:so.order,res:{},resD:{},days:{},proj:true,live:so.live}; }
/* 한 라운드의 두 팀·승수·상태·차전 일정(진행 중이면 지금 일정, 끝났으면 치른 날짜) */
function bkHiddenGame(D,k){const g=D.now&&typeof spoilG==='function'?spoilG():null;if(!g||!(g.kind||'').startsWith(ROUNDK[k]+' '))return null;const c=D.cur&&D.cur.round===k?D.cur:null,S=c?{d:c.days}:D.days&&D.days[k];if(S&&S.d&&!S.d.includes(g.day))return null;const y=g.season??(dobj(g.day).m<3?dobj(g.day).y-1:dobj(g.day).y);if(y!==D.y)return null;return g;}
function bkHid(D,k){return !!bkHiddenGame(D,k);}
function bkBlocked(D,k){const i=BK_R.findIndex(x=>x[0]===k);return BK_R.slice(0,i).some(x=>bkHid(D,x[0]));}
function bkSchedule(D,k,c){if(c)return {d:c.days,h:c.homes,gi:c.gi,p:c.pts};const s=D.days&&D.days[k];if(s&&s.d)return {...s,gi:s.d.length};const L=(G.games||[]).filter(g=>(g.kind||'').startsWith(ROUNDK[k]+' ')&&(g.season??(dobj(g.day).m<3?dobj(g.day).y-1:dobj(g.day).y))===D.y).sort((a,b)=>a.day-b.day);return L.length?{d:L.map(g=>g.day),h:L.map(g=>g.home),p:L.map(g=>[g.hs,g.as]),gi:L.length}:null;}
function bkSeries(D,[k,hs,src]){const R=D.res||{},blocked=bkBlocked(D,k),raw=blocked?null:R[k],c0=!blocked&&D.cur&&D.cur.round===k?D.cur:null,hi=D.seeds[hs];let lo=typeof src==='number'?D.seeds[src]:!blocked&&R[src]?R[src][0]:null,wh=null,wl=null;
  if(raw){lo=raw[0]===hi?raw[1]:raw[0];wh=raw[0]===hi?raw[2]:raw[3];wl=raw[0]===hi?raw[3]:raw[2];}else if(c0){lo=c0.lo;wh=c0.wh;wl=c0.wl;}
  let sc=blocked?null:bkSchedule(D,k,c0),r=raw,c=c0;const g=bkHiddenGame(D,k);
  if(g){const ix=sc?sc.d.findIndex((d,i)=>d===g.day&&(sc.h[i]==null||sc.h[i]===g.home)):-1,gi=ix>=0?ix:Math.max(0,(sc&&sc.gi||1)-1),winner=g.hs>g.as?g.home:g.as>g.hs?g.away:null;
    if(wh!=null&&wl!=null&&Number.isFinite(g.hs)&&Number.isFinite(g.as)){wh=Math.max(0,wh-(winner===hi?1:0));wl=Math.max(0,wl-(winner===lo?1:0));}else{wh=0;wl=0;for(let i=0;sc&&i<gi;i++){const p=sc.p&&sc.p[i];if(!p){wh=null;wl=null;break;}const w=p[0]>p[1]?sc.h[i]:p[1]>p[0]?(sc.h[i]===hi?lo:hi):null;if(w===hi)wh++;else if(w===lo)wl++;}}
    if(!sc)sc={d:[g.day],h:[g.home],gi:0};sc={...sc,gi,p:sc.p?sc.p.slice(0,gi):undefined};r=null;c={round:k,hi,lo,wh,wl,gi,days:sc.d,homes:sc.h,pts:sc.p};}
  return {k,hi,lo,wh,wl,r,c,sc,win:r?r[0]:null};}
function bkSlot(D,t,w,win,alt){ if(t==null)return `<span class="bk-s tbd"><b>TBD</b><i>${alt}</i></span>`;
  const P=tpal(t); return `<span class="bk-s${win==null?'':win===t?' win':' out'}${t===G.user?' me':''}" style="--c1:${P[0]};--c2:${P[2]}">${badge(t,40)}<b title="${esc(bkName(D,t))}"><s>${esc(bkSplit(D,t)[0])} </s>${esc(bkSplit(D,t)[1])}<sup>${D.seeds.indexOf(t)+1}</sup></b><em>${w??''}</em></span>`; }
/* 와일드카드를 실제 승수로 넘지 못하고 4위 어드밴티지로 올라간 결과 문구(1패 뒤 무승부 등, 검수 11-09zo). 아니면 빈 문자열 */
function bkAdvT(D,k,r){ if(k!=='wc'||!r||r[2]>r[3])return ''; const p=D.days&&D.days.wc&&D.days.wc.p, t=p?p.filter(x=>x[0]===x[1]).length:0; return `${r[2]||r[3]?`${r[2]}승 ${r[3]}패${t?` ${t}무`:''}`:'무승부'} · 4위 어드밴티지로 진출`; }
function bkCard(D,x,sel){ const s=bkSeries(D,x), [k,,src]=x;
  const st=s.r?'종료':s.c?'진행 중':D.proj?'예상':'';
  return `<button class="bk-c bk-${k}${s.r?' done':s.c?' live':''}${sel===k?' sel':''}" data-a="psSel" data-v="${k}" aria-label="${ROUNDK[k]} 결과 보기"><span class="bk-h"><b>${ROUNDK[k]}</b><i>${st}</i></span>${bkSlot(D,s.hi,s.wh,s.win,'')}${bkSlot(D,s.lo,s.wl,s.win,typeof src==='number'?'정규시즌 5위':BK_S[src]+' 승자')}</button>`; }
/* 차전별 날짜·홈·점수: 엔진이 남긴 차전 점수(G.ps 시리즈 pts → days[k].p), 없으면(옛 저장) 우리 경기 기록(G.sea.ulog)만 */
function bkGames(D,x){ const s=bkSeries(D,x),S=s.sc;if(!S)return null;const k=x[0],L=D.now?(G.sea.ulog||[]).filter(g=>(g.k||'').startsWith(ROUNDK[k]+' ')):[],hidden=bkHiddenGame(D,k);
  return S.d.map((d,i)=>{const h=S.h[i],a=h===s.hi?s.lo:s.hi,kind=ROUNDK[k]+' '+(i+1)+'차전',u=L.find(g=>g.d===d&&g.h===h&&g.a===a&&(g.k===kind||!g.k)),bi=(G.games||[]).findIndex(r=>r.day===d&&r.home===h&&r.away===a&&r.kind===kind&&(r.season==null||r.season===D.y)),b=bi>=0?G.games[bi]:null,hid=!!hidden&&hidden.day===d&&hidden.home===h&&hidden.away===a;
    const p=i<S.gi&&!hid?(S.p&&S.p[i]?{hs:S.p[i][0],as:S.p[i][1]}:u&&Number.isFinite(u.hs)&&Number.isFinite(u.as)?{hs:u.hs,as:u.as}:b&&Number.isFinite(b.hs)&&Number.isFinite(b.as)?{hs:b.hs,as:b.as}:null):null;
    return {i,d,h,a,p,w:p?(p.hs>p.as?h:p.as>p.hs?a:null):null,u:hid?-1:bi,hidden:hid,st:i<S.gi?'past':i===S.gi&&s.c?'now':''};});}
const bkRes=(g,sz,D)=>g.p?g.w!=null?`<u class="bk-rs">${badge(g.w,sz)}<b>${esc(bkNick(D,g.w))}</b><em>${Math.max(g.p.hs,g.p.as)}:${Math.min(g.p.hs,g.p.as)}</em><s>승</s></u>`:`<u class="bk-rs t"><em>${g.p.hs}:${g.p.as}</em><s>무</s></u>`:'';
/* 칸 아래 차전별 날짜·홈 구장·결과(일정이 정해진 시리즈만) */
function bkSched(D,x){ const L=bkGames(D,x);
  return `<div class="bk-sc bk-sc-${x[0]}"><b>${x[3]}</b>${L?L.map(g=>`<span class="${g.st}" title="${g.i+1}차전 ${dmd(g.d)} ${esc(stadNameAt(g.h,g.d))}"><i>${g.i+1}차전</i><time>${dobj(g.d).m}/${dobj(g.d).d}</time><em>${esc(stadNameAt(g.h,g.d))}</em>${bkRes(g,14,D)}${g.u>=0?`<button type="button" class="bk-go" data-a="openGame" data-v="${g.u}" aria-label="${g.i+1}차전 박스스코어 보기"></button>`:''}</span>`).join(''):`<span class="muted">${D.proj?'정규시즌이 끝나면 일정이 정해집니다':'앞 시리즈가 끝나면 일정이 정해집니다'}</span>`}</div>`; }
/* 고른 시리즈 결과: 우리 경기는 경기별 기록(박스스코어)이 남고, 다른 구단 시리즈는 승패 결과만 남는다 */
function bkDet(D,k){ const x=BK_R.find(r=>r[0]===k), s=bkSeries(D,x), nm=t=>`${badge(t,20)} ${esc(bkName(D,t))}`;
  let b='';
  if(D.proj)b=`<p>${s.lo!=null?`${nm(s.hi)} 대 ${nm(s.lo)}`:`${nm(s.hi)}이(가) ${BK_S[x[2]]} 승자를 기다립니다`}</p><p class="muted">${D.live?'지금 순위대로라면 이렇게 붙습니다.':'지난 시즌 정규시즌 순위 기준입니다.'}</p>`;
  else if(s.r)b=`<p class="bk-big">${nm(s.r[0])} ${bkAdvT(D,k,s.r)?`<b>${bkAdvT(D,k,s.r)}</b>`:`<b>${s.r[2]}승 ${s.r[3]}패</b> 승리`}</p><p class="muted">${nm(s.r[1])} 탈락${(D.resD[k]??(D.days&&D.days[k]&&D.days[k].d?D.days[k].d.slice(-1)[0]:null))!=null?` · ${dmd(D.resD[k]??D.days[k].d.slice(-1)[0])} 종료`:''}</p>`;
  else if(s.c)b=`<p class="bk-big">${nm(s.c.hi)} <b>${s.c.wh??'?'} : ${s.c.wl??'?'}</b> ${nm(s.c.lo)}</p><p class="muted">다음 ${s.c.gi+1}차전 ${dmd(s.c.days[s.c.gi])} · ${esc(stadName(s.c.homes[s.c.gi]))}</p>`;
  else b=`<p>${s.hi!=null?nm(s.hi):''}${s.lo!=null?` 대 ${nm(s.lo)}`:` · ${typeof x[2]==='number'?'순위 결정전':BK_S[x[2]]} 승자를 기다리는 중`}</p><p class="muted">아직 시작 전입니다.</p>`;
  const L=D.proj?null:bkGames(D,x), me=G.user;
  const gl=L?`<h4>차전별 결과</h4><div class="bk-gr">${L.map(g=>{ const tg=g.u>=0?'button':'span', o=g.w==null?'t':[g.h,g.a].includes(me)?(g.w===me?'w':'l'):'';
    return `<${tg}${g.u>=0?` data-a="openGame" data-v="${g.u}"`:''} class="bk-g ${g.p?o:'yet'}"${g.p?` title="${esc(bkName(D,g.a))} ${g.p.as} : ${g.p.hs} ${esc(bkName(D,g.h))}(원정 : 홈)"`:''}><i>${g.i+1}차전</i><span>${dmd(g.d)} · ${esc(stadNameAt(g.h,g.d))}</span>${g.p?bkRes(g,16,D):`<b class="muted">${g.hidden?'중계 후 공개':g.st==='now'?'다음 경기':'예정'}</b>`}</${tg}>`; }).join('')}</div>${L.some(g=>g.st==='past'&&!g.p)?'<p class="small muted">이 시리즈는 점수가 남지 않은 차전이 있습니다(우리 구단 경기만 기록된 저장).</p>':''}${L.some(g=>g.u>=0)?'<p class="small muted">우리 경기는 눌러서 박스스코어를 봅니다.</p>':''}`:'';
  return `<section class="bk-box bk-det"><h3>${ROUNDK[k]}</h3>${b}${gl}${k==='wc'?'<p class="small muted">4위는 1승을 안고 시작해 한 번만 이기거나 비겨도 올라갑니다. 칸의 숫자는 실제로 이긴 경기 수입니다.</p>':''}</section>`; }
// The selected year determines the bracket format, not which years the user can select.
function bkYearMenu(){
  const ys=bkYears(),opts=ys.map(v=>[v,String(v)]);
  const projected=!G.ps&&!ys.includes(G.year)&&((typeof lg2Split==='function'&&lg2Split())||standOrder().live);
  if(projected)opts.push([G.year,G.year+' 예상']);
  const def=G.ps?psYearOf(G.ps):projected||!ys.length?G.year:ys[ys.length-1];
  return {y:opts.some(([y])=>y===UI.psY)?UI.psY:def,opts};
}
function psBracket(){
  const {y,opts}=bkYearMenu(), dual=psLg2Data(y);
  if(dual)return psBracketLg2({...dual,opts,sel:y});
  const D=bkData(y), R=D.res||{};
  const visibleKS=bkSeries(D,BK_R[3]).r;
  const sel=BK_R.some(r=>r[0]===UI.psSel)?UI.psSel:D.hiddenK|| (D.cur&&BK_R.some(r=>r[0]===D.cur.round)?D.cur.round:visibleKS?'ks':'wc');
  const st=D.tbHid&&D.tbHid.length?'순위 결정전 진행 중 · 끝나면 시드가 정해집니다':D.proj?(D.live?'지금 순위대로라면 이렇게 붙습니다(예상 대진)':'지난 시즌 정규시즌 순위 기준 예상 대진'):visibleKS?`${bkName(D,visibleKS[0])} 우승 · 준우승 ${bkName(D,visibleKS[1])}`:D.hiddenK?`${ROUNDK[D.hiddenK]} 진행 중`:D.cur?(D.cur.round==='tb'?'순위 결정전 진행 중 · 끝나면 시드가 정해집니다':`${ROUNDK[D.cur.round]} 진행 중`):'포스트시즌';
  const head=`<div class="bk-hd"><span class="eyebrow">가을야구 대진표</span><h2>${D.y} 포스트시즌</h2><p>${esc(st)}</p>${opts.length>1?optRow('psY',y,opts):''}<div class="bk-sum">${BK_R.map(x=>{ const s=bkSeries(D,x), r=s.r; return `<div class="${[s.hi,s.lo].includes(G.user)?'me':''}"><i>${BK_S[x[0]]||'한국시리즈'}</i><span>${r?`${badge(r[0],16)} ${esc(bkName(D,r[0]))} ${bkAdvT(D,x[0],r)?bkAdvT(D,x[0],r):`${r[2]}승 ${r[3]}패로 ${esc(bkName(D,r[1]))} 꺾음`}`:s.c?`${esc(bkName(D,s.c.hi))} ${s.c.wh??'?'} : ${s.c.wl??'?'} ${esc(bkName(D,s.c.lo))} · 진행 중`:`${s.hi!=null?esc(bkName(D,s.hi)):'TBD'} 대 ${s.lo!=null?esc(bkName(D,s.lo)):'TBD'}${D.proj?' (예상)':''}`}</span></div>`; }).join('')}</div></div>`;
  { const TB=(D.y===G.year&&G.ps&&G.ps.tbRes)||(D.res&&D.res.tbRes)||[]; const live=D.y===G.year&&G.ps&&G.ps.cur&&G.ps.cur.round==='tb'?G.ps.cur:null; D.tbHtml=TB.length||live?`<section class="bk-box"><h3>순위 결정전</h3>${TB.map(x=>(D.tbHid||[]).includes(x)?`<p>${x.pos}위 결정전 · ${badge(x.h,16)} ${esc(bkName(D,x.h))} 대 ${badge(x.h===x.w?x.l:x.w,16)} ${esc(bkName(D,x.h===x.w?x.l:x.w))} · ${dmd(x.d)} · 중계 후 공개</p>`:`<p>${x.pos}위 결정전 · ${badge(x.w,16)} ${esc(bkName(D,x.w))} 승리 · ${badge(x.l,16)} ${esc(bkName(D,x.l))}${x.p?` · ${esc(bkName(D,x.w))} ${Math.max(...x.p)}:${Math.min(...x.p)}`:''}${x.d!=null?` · ${dmd(x.d)}`:''}</p>`).join('')}${live?`<p>${live.regularTie?esc(regularTieName(live.regularTie)):`${G.ps.tbPos+1}위 결정전`} 진행 중 · ${badge(live.hi,16)} ${esc(bkName(D,live.hi))} 대 ${badge(live.lo,16)} ${esc(bkName(D,live.lo))} · ${dmd(live.days[live.gi]??live.days[0])}</p>`:''}</section>`:''; }
  /* 아래 줄: 5위 → 1위(왼쪽→오른쪽), 정규시즌 성적 */
  const seeds=`<div class="bk-sd">${[4,3,2,1,0].map(i=>{ const o=D.order[i]; return o?`<div class="bk-q bk-q${i+1}${o.tid===G.user?' me':''}">${badge(o.tid,44)}<span title="${esc(bkName(D,o.tid))}"><i>${i+1}위</i><b><s>${esc(bkSplit(D,o.tid)[0])} </s>${esc(bkSplit(D,o.tid)[1])}</b><em>${o.w}승 ${o.l}패${o.t?` <s>${o.t}무</s>`:''}</em></span></div>`:''; }).join('')}</div>`;
  const ruleT='정규시즌 1~5위가 나갑니다. 아래 단계에서 이긴 팀이 위에서 기다리는 상위 팀과 붙습니다. 칸을 누르면 그 시리즈 결과를 봅니다.';
  /* PC 대진표에서는 칸이 작아 긴 설명은 i 버튼으로, 짧은 안내만 남긴다 */
  const rule=`<section class="bk-box bk-rule"><h3>진행 방식 ${hiI(ruleT)}</h3><p class="bk-rule-s">1~5위 · 아래 단계 승자가 위 칸 상위 팀과 붙습니다.</p></section>`;
  const ks=visibleKS, ch=`<div class="bk-ch${ks?' on':''}${ks&&ks[0]===G.user?' me':''}"><span class="eyebrow">${D.y} 우승</span>${ks?`${champTrophyImg(80)}<span class="bk-cht">${badge(ks[0],48)}<b>${esc(bkName(D,ks[0]))}</b></span><i>한국시리즈 ${ks[2]}승 ${ks[3]}패</i>`:'<b class="muted">TBD</b><i>한국시리즈 승자</i>'}</div>`;
  /* 선: 칸(두 팀 사이) → 다음 칸 아래 팀, 아래 줄 구단 → 그 구단이 들어가는 칸 */
  const my=i=>BK_Y[i]+BK_H*.61, lowY=i=>BK_Y[i]+BK_H*.805, bot=i=>BK_Y[i]+BK_H;
  const ln=BK_R.map(([k],i)=>{ const x0=BK_X[i]+BK_W, x1=BK_X[i+1], y0=my(i), y1=i<3?lowY(i+1):my(i), m=(x0+x1)/2;
    return `<path class="${bkSeries(D,BK_R[i]).r?'on':''}" d="M${x0} ${y0}H${m}V${y1}H${x1}"/>`; }).join('')
    +[[0,BK_W*.25],[0,BK_W*.75],[1,BK_W/2],[2,BK_W/2],[3,BK_W/2]].map(([c,dx])=>`<path d="M${BK_X[c]+dx} ${BK_SY}V${bot(c)}"/>`).join(''); /* 일정 칸이 줄기를 덮는다 */
  return `<div class="bk ws-own"${v3('bracket')?` style="--bk-bg:url(${v3('bracket')})"`:''}>${head}<svg class="bk-ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ln}</svg>${BK_R.map(x=>bkCard(D,x,sel)+bkSched(D,x)).join('')}${ch}${bkDet(D,sel)}${seeds}${D.tbHtml||''}${rule}</div>`; }
/* 12-10 two leagues: standings per league (rank, games behind and the climax-series line within the league) */
function standLg2(order,cols,mkRows){ const i0=G.unemp?null:lg2Of(G.user); if(typeof lg2DivOn==='function'&&lg2DivOn())return standDv(order,cols,mkRows,i0);
  const msg=i=>{ const O=order.filter(o=>lg2Of(o.tid)===i), mi=O.findIndex(o=>o.tid===G.user); if(i!==i0||mi<0||period()!=='season')return ''; const me=O[mi]; return mi<=2?`클라이맥스권 ${stRank(O,G.user)}위 · 4위와 ${Math.max(0,gbOf(me,O[3])).toFixed(1)}경기 차`:`3위 ${tshort(O[2].tid)}와(과) ${gbOf(O[2],me).toFixed(1)}경기 차`; };
  const help=hiI('리그마다 점선 위 1~3위가 클라이맥스에 나가고, 두 리그 우승팀이 한국시리즈에서 만납니다. 드래프트 순번은 두 리그를 합친 승률 역순입니다.'); /* plan stage 7: rule note as help */
  return [0,1].map(i=>{ const O=order.filter(o=>lg2Of(o.tid)===i), m=msg(i); return `<section class="card"><div class="row between"><h2 class="sec">${G.year} ${esc(lg2Name(i))} 순위${i===0?' '+help:''}</h2>${m?`<span class="small">${m}</span>`:''}</div>
    <div class="tw st-scroll" data-tw-scroll><table class="stt"><thead><tr><th class="stk">순위 · 구단</th><th>승</th><th>패</th><th>승률</th><th>차</th><th class="st-f5">최근 5</th><th>경기</th><th>무</th>${cols}</tr></thead><tbody>${mkRows(O,2)}</tbody></table></div></section>`; }).join(''); }
/* stage 3 (10+10): each league in two division tables; the dashed line marks the division winner, the league's wildcard places are named under them */
function standDv(order,cols,mkRows,i0){ const th=`<thead><tr><th class="stk">순위 · 구단</th><th>승</th><th>패</th><th>승률</th><th>차</th><th class="st-f5">최근 5</th><th>경기</th><th>무</th>${cols}</tr></thead>`;
  return [0,1].map(i=>{ const sd=psDvSeeds(order,i), wc=sd.slice(2).filter(t=>t!=null), d0=i===i0?lg2Div(G.user):null, Od=d=>order.filter(o=>lg2Of(o.tid)===i&&lg2Div(o.tid)===d);
    let m=''; if(d0!=null&&period()==='season'){ const O=Od(d0), k=sd.indexOf(G.user), me=order.find(o=>o.tid===G.user), Lw=order.filter(o=>lg2Of(o.tid)===i&&o.tid!==sd[0]&&o.tid!==sd[1]), gb=(a,b)=>a&&b?Math.max(0,gbOf(a,b)).toFixed(1):null; /* plan stage 7: wildcard games behind */
      if(k===0||k===1)m=`${LG2_DIVN[d0]} 지구 1위`; else if(k>=2){ const g=gb(me,Lw[2]); m=`와일드카드 ${k-1}위${g!=null?` · 3위와 ${g}경기 차`:''}`; } else { const g=gb(Lw[1],me); m=`${LG2_DIVN[d0]} 지구 ${stRank(O,G.user)}위${g!=null?` · 와일드카드와 ${g}경기 차`:''}`; } }
    return `<section class="card"><div class="row between"><h2 class="sec">${G.year} ${esc(lg2Name(i))} 순위${i===0?' '+hiI('리그마다 두 지구 1위와 그 밖의 승률 상위 두 팀(와일드카드)이 가을야구에 나갑니다. 드래프트 순번은 두 리그를 합친 승률 역순입니다.'):''}</h2>${m?`<span class="small">${m}</span>`:''}</div>
    ${[0,1].map(d=>`<h3 class="small dv-h">${LG2_DIVN[d]} 지구</h3><div class="tw st-scroll" data-tw-scroll><table class="stt">${th}<tbody>${mkRows(Od(d),0)}</tbody></table></div>`).join('')}
    <p class="small">와일드카드: ${wc.length?wc.map(t=>esc(tshort(t))).join(', '):'-'}</p></section>`; }).join(''); }
/* 12-10 two leagues: postseason view (two climax series and the Korean Series). D = current G.ps, a stored season, or a projection from today's league tables */
function psLg2Data(y){ const P=G.ps; if(P&&psYearOf(P)===y){ if(!P.lg2)return P.lg2Pend?psLg2PendData(P,y):null; const H=typeof hiddenRegularTie==='function'?hiddenRegularTie(P):null; /* an unseen league tiebreak: its two clubs stay off the bracket */
    return {y,res:P.res||{},cur:P.done?null:P.cur,days:P.days||{},seedsL:H?(P.seedsL||[]).map(L=>L.map(t=>t===H.w||t===H.l?null:t)):P.seedsL,seedHid:H?[H.w,H.l]:null,order:P.order,lgN:P.lgN,dv:P.dv,now:true,tb:psLg2TieRows(P,H)}; }
  const h=histList().find(x=>x.y===y&&x.ps&&x.ps.ks)||(G.last&&G.last.y===y&&G.last.ps&&G.last.ps.ks?{order:G.last.order,ps:G.last.ps}:null);
  if(h)return h.ps.lg2?{y,res:h.ps,days:h.ps.days||{},seedsL:h.ps.seedsL,order:h.order,lgN:h.ps.lgN,dv:h.ps.dv,tb:psLg2TieRows(h.ps,null)}:null;
  if(y===G.year&&!P&&typeof lg2Split==='function'&&lg2Split()){ const so=standOrder(), dv=lg2DivOn(); return {y,res:{},days:{},dv:dv?1:0,seedsL:[0,1].map(i=>dv?psDvSeeds(so.order,i):so.order.filter(o=>lg2Of(o.tid)===i).slice(0,3).map(o=>o.tid)),order:so.order,lgN:[lg2Name(0),lg2Name(1)],proj:true,live:so.live}; } return null; }
/* 12-15 tournament view. One series = one card; psl2S gives its two clubs in fixed slots (a = upper seed side / first league), wins, state and the game list.
   Series are played one after another (psl2Order). While a game is being watched (bkHiddenGame) that game's score and winner, the series result it decided and every later series stay hidden.
   wa/wb are real wins; `adv` is the club that starts one win up (shown wins add it). u = G.games index when the box score is still stored, else -1 (never rebuilt). */
function psl2Order(D){ return D.dv?['dw1','dw2','dw3','dw4','lc0','lc1','ks']:['cs1','cs1b','cs2','cs2b','ks']; }
function psl2HidK(D){ return psl2Order(D).find(k=>bkHid(D,k))||null; }
function psl2S(D,k){ const O=psl2Order(D), S=D.seedsL||[[],[]], R=D.res||{}, hk=psl2HidK(D), vis=x=>hk==null||O.indexOf(x)<O.indexOf(hk), W=x=>vis(x)&&R[x]?R[x][0]:null, lg=k==='ks'?null:/b$|^dw[34]$|^lc1$/.test(k)?1:0, sd=(i,n)=>(S[i]||[])[n]??null;
  let a,b; if(k==='ks'){ a=W(D.dv?'lc0':'cs2'); b=W(D.dv?'lc1':'cs2b'); } else if(/^dw/.test(k)){ const lo=k==='dw1'||k==='dw3'; a=sd(lg,lo?0:1); b=sd(lg,lo?3:2); } else if(/^lc/.test(k)){ a=W(lg?'dw3':'dw1'); b=W(lg?'dw4':'dw2'); } else if(/^cs1/.test(k)){ a=sd(lg,1); b=sd(lg,2); } else { a=sd(lg,0); b=W(lg?'cs1b':'cs1'); }
  const own=vis(k)||k===hk, raw=own?R[k]:null, c0=own&&D.cur&&D.cur.round===k?D.cur:null, pair=raw?[raw[0],raw[1]]:c0?[c0.hi,c0.lo]:null;
  if(pair&&!(D.seedHid&&pair.some(t=>D.seedHid.includes(t)))){ if(pair.includes(a))b=pair.find(t=>t!==a); else if(pair.includes(b))a=pair.find(t=>t!==b); else [a,b]=pair; }
  const wOf=t=>t==null?null:raw?(t===raw[0]?raw[2]:t===raw[1]?raw[3]:null):c0?(t===c0.hi?c0.wh:t===c0.lo?c0.wl:null):null; let wa=wOf(a), wb=wOf(b), r=raw, live=!!c0, sc=own&&!D.proj?bkSchedule(D,k,c0):null;
  const g=k===hk?bkHiddenGame(D,k):null;
  if(g){ const ix=sc&&sc.d?sc.d.findIndex((d,i)=>d===g.day&&(!sc.h||sc.h[i]==null||sc.h[i]===g.home)):-1, gi=ix>=0?ix:Math.max(0,(sc&&sc.gi||1)-1), w=g.hs>g.as?g.home:g.as>g.hs?g.away:null;
    if(wa!=null&&wb!=null&&Number.isFinite(g.hs)&&Number.isFinite(g.as)){ if(w===a)wa=Math.max(0,wa-1); if(w===b)wb=Math.max(0,wb-1); } else { wa=null; wb=null; }
    if(!sc||!sc.d)sc={d:[g.day],h:[g.home],gi:0}; sc={...sc,gi,p:sc.p?sc.p.slice(0,gi):undefined}; r=null; live=true; }
  const games=sc&&sc.d?sc.d.map((d,i)=>{ const h=sc.h?sc.h[i]??null:null, o=h==null?null:h===a?b:a, hid=!!g&&g.day===d&&(h==null||g.home===h), done=i<sc.gi&&!hid;
    const bi=h==null||!done?-1:(G.games||[]).findIndex(x=>x.day===d&&x.home===h&&x.away===o&&/차전/.test(x.kind||'')&&(x.season==null||x.season===D.y)), bx=bi>=0?G.games[bi]:null;
    const p=done?(sc.p&&sc.p[i]?sc.p[i]:bx&&Number.isFinite(bx.hs)&&Number.isFinite(bx.as)?[bx.hs,bx.as]:null):null;
    return {i,d,h,p,w:p&&h!=null?(p[0]>p[1]?h:p[1]>p[0]?o:null):undefined,u:bi,st:hid?'hid':done?'past':live&&i===sc.gi?'now':''}; }):null;
  return {k,lg,a,b,wa,wb,win:r?r[0]:null,live,adv:!D.dv&&/^cs2/.test(k)?sd(lg,0):null,games}; }
/* two-league plan stage 5: league tie games (1st / 3rd place) before the climax series. G.ps.lg2Pend: the official order so far, a club still to play a tie game
   (or whose tie result a broadcast still holds) keeps an open slot, so no seed or later pairing shows early. Same flags as psLg2Data (seedHid = open clubs). */
function psLg2PendData(P,y){ const H=typeof hiddenRegularTie==='function'?hiddenRegularTie(P):null, order=H&&typeof regularTieStandOrder==='function'?regularTieStandOrder(P,false):P.order, dv=typeof lg2DivOn==='function'&&lg2DivOn()?1:0;
  const at=i=>P.order[i]&&P.order[i].tid, open=new Set([...(P.cur&&P.cur.regularTie?[P.cur.hi,P.cur.lo]:[]),...(P.tbq||[]).flatMap(q=>[at(q[0]),at(q[3]&&q[3].b)]),...(H?[H.w,H.l]:[])].filter(t=>t!=null));
  const seedsL=[0,1].map(i=>(dv?psDvSeeds(order,i):order.filter(o=>lg2Of(o.tid)===i).slice(0,3).map(o=>o.tid)).map(t=>open.has(t)?null:t));
  return {y,res:{},cur:null,days:{},seedsL,seedHid:[...open],order,lgN:[lg2Name(0),lg2Name(1)],dv,now:true,pend:1,tb:psLg2TieRows(P,H)}; }
/* league tie games of one postseason as short lines: played (winner, or held while it is being watched), being played, still to come */
function psLg2TieRows(P,H){ if(!P)return []; const nm=x=>x&&x.group?`${x.group} ${x.pos}위 결정전`:`${x.pos}위 결정전`, L=(P.tbRes||[]).filter(x=>x.regular).map(x=>x===H?`${nm(x)} ${tshort(x.h)}–${tshort(x.h===x.w?x.l:x.w)} · 중계 후 공개`:`${nm(x)} ${tshort(x.w)} 승리`);
  const c=P.cur&&P.cur.regularTie&&!P.done?P.cur:null; if(c&&typeof regularTieName==='function')L.push(`${regularTieName(c.regularTie)} ${tshort(c.hi)}–${tshort(c.lo)} · ${dmd(c.days[c.gi]??c.days[0])}`);
  if(!P.done&&typeof regularTieName==='function')for(const q of P.tbq||[])if(q[3])L.push(`${regularTieName(q[3])} 예정`); return L; }
/* round names from the bracket's own league names (archived seasons keep theirs). short: narrow columns */
function psl2Name(D,k,lg,short){ lg=lg||(D&&D.lgN)||[lg2Name(0),lg2Name(1)]; if(k==='ks')return short?'KS':'한국시리즈'; const i=/b$|^dw[34]$|^lc1$/.test(k)?1:0, L=short?String(lg[i]||'').replace(/\s*리그$/,'')||lg[i]:lg[i];
  const st=/^dw/.test(k)?`와일드카드 ${k==='dw1'||k==='dw3'?1:2}`:/^lc/.test(k)?'챔피언십':/^cs1/.test(k)?(short?'1단계':'클라이맥스 1단계'):(short?'최종':'클라이맥스 최종'); return `${L} ${st}`; }
/* plan stage 5: one public list of a two-league postseason for the side screens (home, inbox, club, schedule). Rows come from psl2S, so a held broadcast hides exactly what the bracket hides.
   null for a single-league season. Row: {k,name,short,lg,a,b,wa,wb (real wins),adv,win,lose,live,games}; games in bkGames shape ({i,d,h,a,p:{hs,as},w,u,hidden,st}) */
function psLg2Pub(y){ const D=psLg2Data(y); if(!D)return null; const lg=D.lgN||[lg2Name(0),lg2Name(1)];
  const rows=psl2Order(D).map(k=>{ const S=psl2S(D,k), other=h=>h==null?null:h===S.a?S.b:S.a;
    const games=(S.games||[]).map(g=>({i:g.i,d:g.d,h:g.h,a:other(g.h),p:g.p?{hs:g.p[0],as:g.p[1]}:null,w:g.w??null,u:g.u,hidden:g.st==='hid',st:g.st==='hid'?'past':g.st}));
    return {...S,name:psl2Name(D,k,lg),short:psl2Name(D,k,lg,1),lose:S.win==null?null:S.win===S.a?S.b:S.a,games}; });
  return {D,lg,rows,cur:rows.find(r=>r.live)||null}; }
/* seed label inside a league: '2위' (climax) / '2번' (divisions) */
function psl2Seed(D,t){ for(const i of [0,1]){ const n=((D.seedsL||[])[i]||[]).indexOf(t); if(n>=0)return D.dv?`${n+1}번`:`${n+1}위`; } return ''; }
/* schedule-page ladder (psLadder) for two leagues: series under way or finished on top (latest first), then the ones still to come in playing order */
function psLadderLg2(X){ const {D}=X, tm=(t,alt)=>t!=null?`<span class="psl-t${t===G.user?' me':''}">${badge(t,20)}<b>${esc(bkNick(D,t))}</b><i>${psl2Seed(D,t)}</i></span>`:`<span class="psl-t tbd"><b>${esc(alt)}</b></span>`;
  const on=r=>r.win!=null||r.live, L=[...X.rows.filter(on).reverse(),...X.rows.filter(r=>!on(r))];
  return L.map(r=>{ const sc=r.win!=null||r.live?`${r.wa??'?'}-${r.wb??'?'}`:'vs', alt=r.k==='ks'?'리그 우승팀':D.pend?'순위 결정전 뒤 확정':'앞 시리즈 승자';
    return `<div class="psl${r.win!=null?' done':r.live?' live':''}"><div class="psl-h"><b>${esc(r.name)}</b><span>${r.win!=null?`종료 · ${esc(bkNick(D,r.win))} 진출`:r.live?'진행 중':D.proj?'예상':'대기'}</span></div><div class="psl-m">${tm(r.a,alt)}<em>${sc}</em>${tm(r.b,alt)}</div>${r.adv!=null&&(r.win!=null||r.live)?`<div class="small muted">${esc(bkNick(D,r.adv))}: 1위라 1승을 안고 시작(승수는 실제로 이긴 경기)</div>`:''}</div>`; }).join(''); }
const PSL2_RULE={dw1:'1번-4번 시드 · 3전 2선승 · 상위 시드 홈',dw2:'2번-3번 시드 · 3전 2선승 · 상위 시드 홈',lc:'와일드카드 승자끼리 · 5전 3선승',cs1:'2위-3위 · 3전 2선승 · 2위 홈',cs2:'1위-1단계 승자 · 6전 4선승 · 1위 1승 안고 시작',ks:'두 리그 우승팀 · 7전 4선승'};
const PSL2_ADV_T='1위 구단은 1승을 안고 시작합니다. 카드의 승수에는 그 1승이 들어 있어 실제로 이긴 경기 수보다 하나 많습니다. 여섯 경기를 치르고도 승수가 같으면 1위가 올라갑니다.';
function psl2Card(D,k,lg,pos){ const s=psl2S(D,k), i=s.lg, shown=s.win!=null||s.live, base=k.replace(/b$/,''), n12=k==='dw1'||k==='dw3'?1:2;
  const seedN=t=>{ const n=i==null?-1:((D.seedsL||[])[i]||[]).indexOf(t); return n<0?'':D.dv?`${n+1}번`:`${n+1}위`; };
  const alt=j=>k==='ks'?`${lg[j]} 우승`:/^cs2/.test(k)?(j?'1단계 승자':D.pend?'순위 결정전 뒤 확정':'1위'):/^lc/.test(k)?`와일드카드 ${j+1} 승자`:'순위 결정전 뒤 확정';
  const row=(t,w,j)=>t==null?`<div class="psl2-t tbd"><b class="muted">${esc(alt(j))}</b></div>`:`<div class="psl2-t${s.win==null?'':s.win===t?' win':' out'}${t===G.user?' me':''}">${badge(t,22)}<b title="${esc(bkName(D,t))}">${esc(tshort(t,D.y))}</b>${seedN(t)?`<i>${seedN(t)}</i>`:''}<em>${!shown?'':w==null?'?':w+(t===s.adv?1:0)}</em></div>`;
  const ttl=k==='ks'?'한국시리즈':`<span class="pt-lg">${esc(lg[i])} </span>${D.dv?(/^lc/.test(k)?'챔피언십':`와일드카드 ${n12}`):`클라이맥스 ${base==='cs1'?'1단계':'최종'}`}`;
  const rule=/^dw/.test(k)?PSL2_RULE['dw'+n12]:/^lc/.test(k)?PSL2_RULE.lc:PSL2_RULE[base];
  const gm=s.games&&s.games.length?`<div class="pt-gm">${s.games.map(g=>{ const tip=`${g.i+1}차전 ${dmd(g.d)}${g.h!=null?' '+stadNameAt(g.h,g.d):''}`;
    const res=g.p?(g.w===undefined?`<u><em>${g.p[0]}:${g.p[1]}</em></u>`:g.w!=null?`<u>${badge(g.w,14)}<b>${esc(bkNick(D,g.w))}</b><em>${Math.max(g.p[0],g.p[1])}:${Math.min(g.p[0],g.p[1])}</em></u>`:`<u><em>${g.p[0]}:${g.p[1]}</em><b>무</b></u>`):`<u class="muted">${g.st==='hid'?'중계 후 공개':g.st==='past'?'기록 없음':g.st==='now'?'다음 경기':'예정'}</u>`;
    const body=`<i>${g.i+1}차전</i><time>${dobj(g.d).m}/${dobj(g.d).d}</time>${res}`;
    return g.u>=0?`<button type="button" class="pt-g past" data-a="openGame" data-v="${g.u}" title="${esc(tip)} · 박스스코어 보기" aria-label="${esc(tip)} 박스스코어 보기">${body}<span class="pt-go" aria-hidden="true">›</span></button>`:`<span class="pt-g ${g.st}" title="${esc(tip)}">${body}</span>`; }).join('')}</div>`:'';
  return `<section class="bk-box psl2-c pt-c ${pos}${s.live?' live':s.win!=null?' done':''}"><header><h3>${ttl}</h3><i>${s.win!=null?'종료':s.live?'진행 중':D.proj?'예상':'대기'}</i></header><p class="pt-rule">${rule}${s.adv!=null?' '+hiI(PSL2_ADV_T):''}</p>${row(s.a,s.wa,0)}${row(s.b,s.wb,1)}${gm}</section>`; }
/* PC: one row, first league's rounds from the left, the Korean Series in the middle, the second league mirrored on the right. Below 1100px the cards stack in playing order (DOM order). */
function psl2View(D,lg,note){ const dv=!!D.dv, ks=psl2S(D,'ks'), hk=psl2HidK(D), on=k=>psl2S(D,k).win!=null?' on':'', C=(k,pos)=>psl2Card(D,k,lg,pos), j=(k,pos)=>`<i class="pt-j ${pos}${on(k)}" aria-hidden="true"></i>`;
  const st=D.seedHid?'순위 결정전 진행 중 · 끝나면 시드가 정해집니다':D.proj?(!D.live?'지난 시즌 정규시즌 순위 기준 예상 대진':dv?'지금 순위대로라면 이렇게 붙습니다(예상 대진)':'지금 리그 순위대로라면 이렇게 붙습니다(예상 대진)'):ks.win!=null?`${bkName(D,ks.win)} 우승 · 준우승 ${bkName(D,ks.win===ks.a?ks.b:ks.a)}`:hk?`${ROUNDK[hk]} 진행 중`:D.cur?`${ROUNDK[D.cur.round]} 진행 중`:'';
  const heads=`<b class="pt-h pt-h0">${esc(lg[0])}</b><b class="pt-h pt-hk">한국시리즈</b><b class="pt-h pt-h1">${esc(lg[1])}</b>`;
  const pair=(a,b,pos)=>`<div class="pt-pair ${pos}"><div class="pt-pw${on(a)}">${C(a,'')}</div><div class="pt-pw${on(b)}">${C(b,'')}</div><s class="${psl2S(D,a).win!=null&&psl2S(D,b).win!=null?'on':''}" aria-hidden="true"></s></div>`;
  const grid=dv?`<div class="pt-grid pt-g7">${heads}${pair('dw1','dw2','pt-a1')}${pair('dw3','dw4','pt-a7 pt-rev')}${C('lc0','pt-a2')}${C('lc1','pt-a6')}${C('ks','pt-a4 pt-ks')}${j('lc0','pt-a3')}${j('lc1','pt-a5')}</div>`
    :`<div class="pt-grid pt-g5">${heads}${C('cs1','pt-a1')}${C('cs1b','pt-a9')}${C('cs2','pt-a3')}${C('cs2b','pt-a7')}${C('ks','pt-a5 pt-ks')}${j('cs1','pt-a2')}${j('cs1b','pt-a8')}${j('cs2','pt-a4')}${j('cs2b','pt-a6')}</div>`;
  const lose=ks.win===ks.a?ks.b:ks.a, wW=ks.win===ks.a?ks.wa:ks.wb, wL=ks.win===ks.a?ks.wb:ks.wa;
  const ch=ks.win!=null?`<div class="pt-champ${ks.win===G.user?' me':''}"><span class="eyebrow">${D.y} 한국시리즈 우승</span><div class="pt-cht">${champTrophyImg(40)}${badge(ks.win,40)}<b>${esc(bkName(D,ks.win))}</b></div><i>한국시리즈 ${wW}승 ${wL}패 · 준우승 ${esc(bkName(D,lose))}</i></div>`:'';
  const tap=psl2Order(D).some(k=>(psl2S(D,k).games||[]).some(g=>g.u>=0));
  return `<div class="psl2 pt${dv?' psdv':''}"><div class="row between wrapr"><div><span class="eyebrow">가을야구 대진표</span><h2 class="sec">${D.y} 포스트시즌 · ${esc(lg[0])}·${esc(lg[1])} ${hiI(note)}</h2><p class="pt-sub">${esc(st)}${tap?`${st?' · ':''}우리 경기 차전은 눌러서 박스스코어를 봅니다.`:''}</p>${D.tb&&D.tb.length?`<p class="pt-sub pt-tb">리그 순위 결정전 · ${esc(D.tb.join(' · '))}</p>`:''}</div>${D.opts&&D.opts.length>1?optRow('psY',D.sel,D.opts):''}</div>${grid}${ch}</div>`; }
function psBracketLg2(D){ const lg=D.lgN||[lg2Name(0),lg2Name(1)];
  if(D.dv)return psBracketDv(D,lg);
  return psl2View(D,lg,'리그마다 2·3위가 1단계(3전 2선승)를 치르고, 승자가 1위와 최종 단계(6전 4선승, 1위는 1승을 안고 시작·비기면 1위 진출)를 치릅니다. 두 리그 우승팀이 한국시리즈(7전 4선승)에서 만납니다.'); }
/* stage 3: per league two wildcard series then the championship; the Korean Series in the middle */
function psBracketDv(D,lg){ return psl2View(D,lg,'리그마다 두 지구 1위(1·2번 시드)와 와일드카드 두 팀(3·4번 시드)이 와일드카드 시리즈(3전 2선승, 상위 시드 홈·비기면 상위 시드 진출)를 치르고, 승자끼리 챔피언십(5전 3선승)을 치릅니다. 두 리그 우승팀이 한국시리즈(7전 4선승)에서 만납니다.'); }
/* 상세 순위(owner 12-01, 농구 FM류 순위표 참고): 넓은 표 하나에 홈·원정·경기당 득실점·득실·연속·최근 10경기·가을야구 확률 */
function standFull(order,live,y,past=standPast(live,y)){ const top=order[0], od=live&&period()==='season'?playoffOdds():null, om=new Map((od||[]).map(o=>[o.tid,o]));
  const mk=(order,cut,wc)=>{ const top=order[0]; return order.map((o,i)=>{ const rank=live?stRank(order,o.tid):priorStandRank(o.tid); const g=o.w+o.l+(o.t||0);
    const sp=live?splitOf(o.tid):rank!=null?past?.stats?.[o.tid]:null;
    const l=live?l10Of(o.tid):null, st=live?streakOf(o.tid):'', scores=sp?.rs!=null&&sp?.ra!=null;
    const diff=scores?sp.rs-sp.ra:null, pr=om.get(o.tid), p=pr&&pr.ps!=null?pr.ps:null;
    return `<tr class="${o.tid===G.user?'me':''}${i===cut?' cut':''}${p!=null&&p<.01?' out':''}"><td class="num">${rank??'-'}</td><td class="stk"><button class="lnk tname" data-a="lteamGo" data-v="${o.tid}">${badge(o.tid,18)}${tname(o.tid)}</button>${rivMarkH(o.tid)}${wc&&wc.includes(o.tid)?' <span class="pill" title="와일드카드">WC</span>':past?.seeds.has(o.tid)?' <span title="가을야구 진출">●</span>':''}</td><td class="num">${o.w}</td><td class="num">${o.l}</td><td class="num">${o.t||0}</td><td class="num key">${pctStr(o,order)}</td><td class="num">${i&&rank!=null?gbStr(gbOf(top,o)):'-'}</td><td class="num">${live?sp.home:'-'}</td><td class="num">${live?sp.away:'-'}</td><td class="num">${g&&scores?(sp.rs/g).toFixed(1):'-'}</td><td class="num">${g&&scores?(sp.ra/g).toFixed(1):'-'}</td><td class="num ${diff>0?'pos':diff<0?'neg':''}">${diff>0?'+':''}${diff??'-'}</td><td class="num ${/연승/.test(st)?'pos':/연패/.test(st)?'neg':''}">${st||'-'}</td><td class="num">${l?wlStr(l):'-'}</td>${od?`<td class="sf-po"><span class="sf-bar"><i style="width:${p==null?0:Math.round(p*100)}%;background:${p>=.7?'#2fae67':p>=.3?'#d9a521':'#5b6b79'}"></i></span><b>${p==null?'-':p>=.995?'99%+':p<.005?'0%':Math.round(p*100)+'%'}</b></td>`:''}</tr>`; }).join(''); }, th=`<thead><tr><th>#</th><th class="stk">구단</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>차</th><th>홈</th><th>원정</th><th>득점/G</th><th>실점/G</th><th>득실</th><th>연속</th><th>최근10</th>${od?'<th>가을야구</th>':''}</tr></thead>`;
  if(live&&typeof lg2Split==='function'&&lg2Split()){ const GR=raceGroups(order), dv=GR.length>2; /* two-league plan stage 1: rank, games behind and the line inside each league (division) */
    return `<section class="card sf-card"><div class="row between"><h2 class="sec">${G.year} 상세 순위 ${hiI(standRulesLg2(order.length,dv))}</h2><span class="small muted">${dv?'점선 위 지구 1위 · WC 와일드카드':'점선 위 1~3위 클라이맥스'}${od?' · 가을야구 확률은 남은 경기 모의 진행 기준':''}</span></div>${standTieGuide()}${GR.map(g=>`<h3 class="small dv-h">${esc(g.name)}</h3><div class="tw"><table class="stt sf-full">${th}<tbody>${mk(g.rows,g.cut-1,dv?g.seeds.slice(1):null)}</tbody></table></div>`).join('')}</section>`; }
  const rows=mk(order,past?.dual?-1:4);
  return `<section class="card sf-card"><div class="row between"><h2 class="sec">${live?G.year:y} 상세 순위 ${hiI(past?.rules||standRules(order.length))}</h2><span class="small muted">${past?.dual?(past.seeds.size?'통합 순위 · ● 가을야구 진출':'통합 순위'):'점선 위 1~5위 가을야구'}${od?' · 가을야구 확률은 남은 경기 모의 진행 기준':''}</span></div>${standTieGuide()}<div class="tw"><table class="stt sf-full">${th}<tbody>${rows}</tbody></table></div></section>`; }
function standRulesLg2(n,dv){ return `${n}개 구단이 두 리그로 나뉘어 팀당 ${seasonG()}경기를 치릅니다. 순위와 경기 차는 리그${dv?'와 지구':''} 안에서 셉니다. 승률은 무승부를 빼고 승÷(승+패)로 셉니다. 승률이 같으면 그 구단들끼리 상대 전적, 다음은 맞대결 다득점, 다음은 지난 시즌 순위로 가립니다. ${dv?'리그마다 두 지구 1위(1·2번 시드)와 그 밖의 승률 상위 두 팀(와일드카드, 3·4번 시드)이 가을야구에 나갑니다. 1번과 4번, 2번과 3번 시드가 3전 2선승제 와일드카드 시리즈를 치르고, 승자끼리 5전 3선승제 리그 챔피언십을 치릅니다. 지구제에서는 순위 결정전이 없습니다.':'리그마다 점선 위 1~3위가 클라이맥스에 나갑니다. 2위와 3위가 3전 2선승제 1단계를 치르고, 승자가 1승을 안고 시작하는 1위와 최종 단계를 치릅니다. 리그 1위나 3위에 두 팀이 동률이면 단판 결정전으로 가립니다.'} 두 리그 우승팀이 한국시리즈에서 만납니다.`; }
/* 순위·가을야구 규칙(카페 11-14: 규칙을 한곳에서). standingsNow(07_daily)·psLadder와 같은 내용 */
function standTieGuide(){
  const d=G.day+1, q=spoilFinalSchedule(d)?null:psOursAt(d);
  return `    ${q?.label?`<p class="small keep stand-tie-game"><b>${esc(q.label)}</b> · ${dmd(d)} · ${esc(tname(q.home?G.user:q.op))} 홈 · ${esc(tname(q.home?q.op:G.user))} 원정</p>`:''}`;
}
function standRules(n){ return `${n}개 구단이 팀당 ${seasonG()}경기를 치릅니다. 승률은 무승부를 빼고 승÷(승+패)로 셉니다. 승률이 같으면 그 구단들끼리 상대 전적, 다음은 맞대결 다득점, 다음은 지난 시즌 순위로 가립니다. 1위와 마지막 진출 자리(5위)가 같으면 단판 결정전으로 가립니다. 점선 위 1~5위가 가을야구에 나갑니다. 구단 이름을 누르면 그 구단 선수단을 봅니다. 와일드카드는 4위와 5위가 최대 2경기를 치르고 4위가 1승을 안고 시작합니다. 준플레이오프는 3위와, 플레이오프는 2위와 5전 3선승제, 한국시리즈는 1위와 7전 4선승제입니다.`; }
function standFm(order,live,y,past=standPast(live,y)){
  const me=G.user, n=order.length, top=order[0], rk=live?stRank(order,me):priorStandRank(me), gs=G.unemp?null:goalStatus(), od=live?playoffOdds():null, om=new Map((od||[]).map(o=>[o.tid,o]));
  const R=playerRows(y), mine=playerRowsT(y,me), B=mine.filter(x=>!x.p.isP), P=mine.filter(x=>x.p.isP), rc=fxRankLine();
  /* 1. 정규시즌 */
  /* 개막 전에는 지난 시즌 최종 순위를 보여 준다: 득실도 그 시즌 기록에서, 새 시즌 경기 기록(최근 5)은 섞지 않는다(검수 11-07) */
  let TS=null; if(!live)try{ TS=new Map(teamStats(y).map(r=>[r.tid,r])); }catch(e){}
  const rows=order.map((o,i)=>{ const sp=live?splitOf(o.tid):null, ts=TS&&priorStandRank(o.tid)!=null?TS.get(o.tid):null, d=live?sp.rs-sp.ra:ts&&ts.rs!=null&&ts.ra!=null?ts.rs-ts.ra:null, has=live?sp.n:d!=null;
    const rank=live?stRank(order,o.tid):priorStandRank(o.tid);
    const z=standPastZone(past,o.tid,i); return `<tr class="${o.tid===me?'me':''}${z.c}"><td class="stz-l" title="${z.t}">${z.l}</td><td>${rank??'-'}</td><td><button class="lnk tname" data-a="lteamGo" data-v="${o.tid}">${badge(o.tid,16)}${esc(tnick(o.tid))}</button>${rivMarkH(o.tid)}</td><td>${o.w+o.l+(o.t||0)}</td><td>${o.w}</td><td>${o.l}</td><td>${o.t||0}</td><td class="key">${pctStr(o,order)}</td><td>${i&&rank!=null?gbStr(gbOf(top,o)):'-'}</td><td class="${d>0?'pos':d<0?'neg':''}">${has?(d>0?'+':'')+d:'-'}</td><td>${live?strkPill(o.tid):'-'}</td><td>${live?fxForm(tlOf(o.tid).slice(-5)):'<span class="muted">지난 시즌</span>'}</td></tr>`; }).join('');
  const reg=fxBox('fx-reg',fxHead(`${y} 정규시즌${past?.dual?' 통합 순위':''} ${hiI(past?.rules||standRules(n))}`),
    /* UI audit 12-10 #2: table first so all 12 rows show; goal/form block follows inside the card */
    standTieGuide()+`<div class="fx-tw"><table class="fx-t fx-st"><thead><tr><th class="stz-l" title="${past?.dual?'● 가을야구 진출':'K 한국시리즈 직행 · P 플레이오프 · J 준플레이오프 · W 와일드카드 결정전'}"></th><th>순위</th><th>구단</th><th>경기</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>차</th><th>득실</th><th title="연승·연패">연속</th><th>최근 5</th></tr></thead><tbody>${rows}</tbody></table></div>`
    +(live&&rk?fxExp(gs?goalRankTxt(gs.rank.t,gs.rank.pre):'목표 없음',(n+1-rk)/n*100,gs?(n+1-gs.rank.t)/n*100:null,gs?rk<=gs.rank.t:null,`${rk}위`):fxExp(gs?`${G.year} ${goalRankTxt(gs.rank.t,gs.rank.pre)}`:'목표 없음',null,null,null,rk?`${y} 최종 ${(()=>{ const F=finalStandSrc(); return F&&F.y===y?kboFinalRank(F,me)||rk:rk; })()}위 · 개막 전`:'개막 전'))
    +`<div class="fx-two"><div><h4>최근 경기력</h4>${tlOf(me).length?fxForm(tlOf(me).slice(-10)):'<p class="fx-none">경기 전</p>'}</div><div><h4>리그 순위</h4>${rc||'<p class="fx-none">사흘 이상 치르면 그립니다</p>'}</div></div>`
    +`<h4>우리 팀 선수</h4><div class="fx-pls">${fxStar('최다 홈런',fxTop(B,x=>x.h.hr),x=>x.h.hr+'홈런')}${fxStar('최다 승리',fxTop(P,x=>x.h.w||0),x=>(x.h.w||0)+'승')}${fxStar('타자 최고 WAR',fxTop(B,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('투수 최고 WAR',fxTop(P,x=>x.w),x=>'WAR '+x.w.toFixed(1))}${fxStar('최다 타점',fxTop(B,x=>x.h.rbi),x=>x.h.rbi+'타점')}${fxStar('최다 탈삼진',fxTop(P,x=>x.h.so),x=>x.h.so+'탈삼진')}</div>`,
    fxBtn('recGo','team:ops','팀 기록')+fxBtn('recGo','bat:ops','선수 기록')+(rc?fxBtn('itab','stand:chart','순위 변동'):''));
  /* 2. 포스트시즌 */
  const links=fxBtn('itab','stand:map','구단 전력')+(tlOf(me).length?fxBtn('itab','stand:h2h','상대 전적'):'');
  const ps=past?.dual?standPastPost(past,links):singlePost();
  function singlePost(){
    const seeds=G.ps&&G.ps.seeds&&G.ps.seeds.length?G.ps.seeds:null, mo=om.get(me), inPs=seeds?seeds.includes(me):null, fifth=order[4];
    const odds=od?order.map((o,i)=>{ const x=om.get(o.tid); return `<div class="fx-odd${o.tid===me?' me':''}${i===4?' cut':''}"><span>${i+1}</span>${badge(o.tid,16)}<b>${esc(tnick(o.tid))}</b><p class="fx-bar"><i class="${x.ps>=.5?'good':''}" style="width:${Math.max(2,x.ps*100)}%"></i></p><em>${pct(x.ps)}</em></div>`; }).join('')
      :order.filter(o=>live||priorStandRank(o.tid)!=null).map((o,i)=>{ const v=gbOf(fifth,o); return `<div class="fx-odd${o.tid===me?' me':''}${i===4?' cut':''}"><span>${i+1}</span>${badge(o.tid,16)}<b>${esc(tnick(o.tid))}</b><p></p><em class="${v<0?'pos':v>0?'neg':''}">${i===4?'5위':v<0?'+'+(-v).toFixed(1):v>0?'-'+v.toFixed(1):'0.0'}</em></div>`; }).join('');
    return fxBox('fx-ps',fxHead(`${live||seeds?y:G.year} 포스트시즌 ${hiI('정규시즌 1~5위가 나갑니다. 4·5위 와일드카드부터 아래 순위가 위 순위에 차례로 도전하는 계단식입니다. 4위는 와일드카드에서 1승만 하면 올라가고, 한국시리즈는 2-3-2 방식입니다.')}`,'',compMark('ps',30)),
      fxExp(gs?(gs.rank.t<=5?'가을야구 진출':`요구 없음(목표 ${gs.rank.t}위)`):'목표 없음',inPs!=null?(inPs?100:0):mo?mo.ps*100:null,null,inPs!=null?inPs:mo?mo.ps>=.5:null,inPs!=null?(inPs?'진출':'탈락'):mo?'진출 확률 '+pct(mo.ps):'팀당 20경기 뒤 계산')
      +`<h4>${seeds?'대진':live?'대진(지금 순위대로라면)':'대진'}</h4><div class="psl-l">${psLadder(live?order:null)}</div><h4>${od?'가을야구 진출 확률':live?'5위와 승차':y+' 정규시즌 · 5위와 승차'}</h4><div class="fx-odds">${odds}</div>`
      +(tlOf(me).length?`<h4>우리 팀 상대 전적</h4><div class="fx-h2h">${order.filter(o=>o.tid!==me).map(o=>{ const r=h2hOf(me,o.tid); return `<div class="${r.w>r.l?'pos':r.w<r.l?'neg':''}">${badge(o.tid,16)}<span>${esc(tnick(o.tid))}</span><b>${r.w+r.l+r.t?wlStr(r):'-'}</b></div>`; }).join('')}</div>`:''),
      fxBtn('itab','stand:ps','대진표')+links);
  }
  /* 3. 경기 일정: 다음 경기 크게, 다음 경기일 전체 대진, 우리 일정·최근 결과 */
  const nx=nextGames(6), g0=nx[0], tied=g0&&psOursAt(g0.d)?.label;
  const recA=t=>{ const i=order.findIndex(o=>o.tid===t); return `${live&&i>=0?(tied?stRank(order,t):i+1)+'위 · ':''}${ibdRec(t)}`; }, cs=!g0&&G.ps&&!G.ps.done&&G.ps.cur;
  let dd=null; for(let d=G.day+1;d<=G.cal.end&&dd==null;d++)if((G.cal.sched[d]||[]).length)dd=d;
  const vsT=(t,h)=>`<div class="fx-vt">${badge(t,64)}<b>${esc(tnick(t))}</b><span>${h} · ${recA(t)}</span></div>`;
  const sch=fxBox('fx-sch',fxHead('경기 일정',g0?`다음 경기 ${dmd(g0.d)} ${WD[dobj(g0.d).w]}`:'남은 경기 없음'),
    (g0?`<div class="fx-vs">${vsT(g0.home?me:g0.op,'홈')}<em>${g0.ps?esc(g0.ps):'vs'}</em>${vsT(g0.home?g0.op:me,'원정')}</div>`:cs?`<h4>${ROUNDK[cs.round]} 진행 중 · 다음 ${dmd(cs.days[cs.gi])}</h4><div class="fx-vs">${vsT(cs.hi,cs.wh+'승')}<em>${cs.wh} : ${cs.wl}</em>${vsT(cs.lo,cs.wl+'승')}</div>`:'')
    +(dd?`<h4>${dmd(dd)} ${WD[dobj(dd).w]} 전체 대진</h4>${G.cal.sched[dd].map(([h,a])=>`<div class="fx-fx${h===me||a===me?' me':''}"><span>${badge(h,16)}${esc(tnick(h))}</span><em>vs</em><span>${esc(tnick(a))}${badge(a,16)}</span></div>`).join('')}`:'')
    +(nx.length>1?`<h4>우리 다음 경기</h4>${nx.slice(1).map(x=>`<div class="ibd-gm"><span>${dmd(x.d)} ${WD[dobj(x.d).w]}</span><span class="pill">${x.ps?esc(x.ps):x.home?'홈':'원정'}</span><b>${badge(x.op,14)} ${esc(tshort(x.op))}</b><em>${ibdRankT(x.op,1)}</em></div>`).join('')}`:'')
    +(G.games.length?`<h4>최근 결과</h4>${G.games.slice(0,5).map((g,i)=>{ const h=g.home===me, op=h?g.away:g.home; return `<button class="fx-res" data-a="openGame" data-v="${i}"><span class="pill ${g.res==='승'?'good':g.res==='패'?'bad':''}">${g.res}</span><span>${dmd(g.day)}</span><b>${h?'vs':'@'} ${badge(op,14)} ${esc(tnick(op))}</b><em>${h?g.hs:g.as} : ${h?g.as:g.hs}</em></button>`; }).join('')}`:''),
    fxBtn('go','league:score','일정·결과'));
  /* 4. 부문별 1위와 역대 우승 */
  const L=leaderCats(R,y).filter(c=>!/wRC|WHIP|안타/.test(c[0])).map(([l,arr,v,f])=>{ const a=fxTop(arr,v); const tt=a&&(a.h.t??a.p.team); /* 스토브리그에는 FA·은퇴로 소속이 없을 수 있어 그 시즌 소속으로 */
    return a?`<button class="fx-ld${tt===me?' me':''}" data-a="player" data-v="${a.p.id}"><span>${l}</span>${avImg(a.p)}<b>${esc(a.p.name)}<i>${tt!=null?badge(tt,12)+' '+esc(tnick(tt)):'무소속'}</i></b><em>${(f||v)(a)}</em></button>`:''; }).join('');
  const hist=histList().filter(h=>h.champ!=null).reverse().slice(0,6).map(h=>`<div class="fx-li${h.champ===me&&finCurrentSeason(me,h.y)?' me':''}"><b>${h.y}</b><span>${finCurrentSeason(h.champ,h.y)?badge(h.champ,14):''} ${esc(tshort(h.champ,h.y))}</span></div>`).join('');
  const lead=fxBox('fx-lead',fxHead(`${y} 부문별 1위 ${hiI('타율·평균자책점 같은 비율 기록은 규정 타석·이닝을 채운 선수만 봅니다.')}`),(L||'<p class="fx-none">아직 기록이 없습니다.</p>')+(hist?`<h4>역대 한국시리즈 우승</h4>${hist}`:''),fxBtn('go','league:rec','기록')+fxBtn('go','league:hist','역사'));
  return `<div class="fmx fmx-fit fmx-league nolink ws-own">${reg}${ps}${sch}${lead}</div>`;
}

/* ---------- 리그: 경기 결과(스코어보드) ---------- */
function scoreHub(){ return spoilStand(scoreHub0); } /* 중계 중인 우리 경기 결과는 일정표에서도 숨긴다(검수 11-09l) */
function scoreHub0(){ const fm=fmOn(), t=inTabs('sres',[['mine',fm?'시즌 일정':'우리 경기'],['day','날짜별 결과'],['cal','월별 일정']],fm||G.games.length?'mine':'cal'); /* 개막 전에는 일정부터(PC는 첫 칸이 시즌 전체 일정) */ return t.bar+(t.cur==='mine'?(fm?scoreFm():gamesView()):t.cur==='day'?scoreView():schedView()); }
function scoreView(){
  const days=[...new Set(G.teams.flatMap(t=>tlOf(t.id).map(x=>x[5])))].sort((a,b)=>a-b);
  if(!days.length)return csec('날짜별 결과','<p class="small muted">아직 치른 경기가 없습니다.</p>');
  let d=UI.sbd; if(d==null||!days.includes(d))d=days[days.length-1];
  const i=days.indexOf(d); const gs=[]; for(const t of G.teams) for(const x of tlOf(t.id)) if(x[5]===d&&x[3]===1)gs.push({h:t.id,a:x[4],hs:x[1],as:x[2]});
  const card=s=>{ const gi=G.games.findIndex(g=>g.day===d&&g.home===s.h&&g.away===s.a); const me=s.h===G.user||s.a===G.user;
    const tr=(tid,r,o)=>`<div class="sbr ${r>o?'w':''}">${badge(tid,22)}<a class="tl" data-a="lteam" data-v="${tid}">${tshort(tid)}</a><span class="small muted" title="이 날 경기까지 전적">${(()=>{ const r={w:0,l:0,t:0}; for(const x of tlOf(tid))if(x[5]<=d){ if(x[0]>0)r.w++; else if(x[0]<0)r.l++; else r.t++; } return wlStr(r); })()}</span><b class="num">${r}</b></div>`;
    return `<div class="sbc${me?' me':''}"${gi>=0?` data-a="openGame" data-v="${gi}" role="button" tabindex="0"`:''}>${tr(s.a,s.as,s.hs)}${tr(s.h,s.hs,s.as)}<span class="small muted">${gi>=0?'박스스코어 보기':'종료'}</span></div>`; };
  return `<section class="card"><div class="row between"><h2 class="sec">경기 결과</h2><div class="row"><button class="btn small" data-a="sbd" data-v="${days[i-1]??''}" ${i<=0?'disabled':''}>← 이전</button><b class="num">${dmd(d)} ${WD[dobj(d).w]}</b><button class="btn small" data-a="sbd" data-v="${days[i+1]??''}" ${i>=days.length-1?'disabled':''}>다음 →</button></div></div>
    <div class="sbg">${gs.map(card).join('')}</div>
    <p class="small muted">우리 경기는 박스스코어를 볼 수 있습니다(최근 25경기 보관). 다른 구장은 최종 점수만 기록합니다.</p></section>`;
}

/* ---------- 리그: 뉴스 ---------- */
/* 리그 뉴스(리그 소식)·해외 뉴스: 16f_kbo_news.js (wireView·wireFm·worldNewsView) */
/* 우리 구단 기사(구단 > 팬·언론) */
function ourNewsView(){ G.newsSeen=Math.max(newsSeen(),...(G.news||[]).map(n=>n.id||0));
  const own=fanClubArticles(); /* 다른 구단 기사는 빼고 우리 구단 기사만(플레이테스트 4 #18) */ const kinds=[...new Set(own.map(n=>n.k).filter(Boolean))]; const ns=own.filter(n=>!UI.nk||n.k===UI.nk);
  const kc=`<div class="chips"><button data-a="nk" data-v="" class="${!UI.nk?'on':''}">전체</button>${kinds.map(k=>`<button data-a="nk" data-v="${esc(k)}" class="${UI.nk===k?'on':''}">${esc(k)}</button>`).join('')}</div>`;
  return csec('우리 구단 기사',kc+(ns.length?(()=>{ const P=pager('news'+(UI.nk||''),ns.slice(0,120),8); return `<div class="newslist">${P.items.map(n=>newsItem(n,true)).join('')}</div>${P.bar}`; })():'<p class="small muted">기사가 없습니다.</p>')); }


/* ---------- PC(FM '주요 일정' 배치): 일정·결과 ----------
   왼쪽 시즌 전체 일정 한 줄 표(다음 경기 근처로 맞춤), 가운데 날짜별 리그 결과와 다음 경기일 대진, 오른쪽 다음 경기와 시즌 성적 요약.
   값은 일정(G.cal.sched)·우리 정규시즌 기록(G.sea.ulog)·구단별 경기 기록(tlOf)만 쓴다 */
function scoreFm(){ const me=G.user, c=G.cal, U=(G.sea.ulog||[]).filter(x=>!/차전/.test(x.k)), log=new Map(U.map(x=>[x.d,x])), so=standOrder(), rkOf=t=>{ const i=(so.order||[]).findIndex(o=>o.tid===t); return so.live&&i>=0?uiRaceTxt(t,(i+1)+'위',so.order,true,1):null; }, mst=(O,cut)=>O.map((o,i)=>`<tr class="${o.tid===me?'me':''}${i===cut-1?' cut':''}"><td>${i+1}</td><td>${badge(o.tid,14)} ${esc(tnick(o.tid))}</td><td>${o.w}-${o.l}${o.t?'-'+o.t:''}</td><td>${pctStr(o)}</td><td>${i?gbStr(gbOf(O[0],o)):'-'}</td></tr>`).join(''), L2=so.live&&typeof lg2Split==='function'&&lg2Split(); /* two-league plan stage 1: opponent's league place; the small table per league (division) */
  const days=Object.keys(c.sched).map(Number).filter(d=>c.sched[d].some(m=>m.includes(me))).sort((a,b)=>a-b), ni=days.findIndex(d=>!log.has(d)&&d>=G.day);
  let w=0,l=0,t=0,mo=0; const rows=days.map((d,i)=>{ const m=c.sched[d].find(x=>x.includes(me)), h=m[0]===me, op=h?m[1]:m[0], r=log.get(d), o=dobj(d), gi=G.games.findIndex(g=>g.day===d&&!/차전/.test(g.kind||'')); /* 정규시즌 경기는 '노히트 도전' 같은 표시가 붙어도 연결(포스트시즌만 뺀다, 검수 11-06) */
    if(r){ if(r.res==='승')w++; else if(r.res==='패')l++; else t++; }
    const sep=o.m!==mo?`<tr class="fx-mo"><td colspan="7">${G.year}년 ${o.m}월</td></tr>`:''; mo=o.m; const rk=rkOf(op);
    return sep+`<tr class="${i===ni?'now ':''}${r?'':'up'}${gi>=0?' click':''}"${gi>=0?` data-a="openGame" data-v="${gi}"`:''}><td>${o.m}/${o.d} <i>${WD[o.w]}</i></td><td>${r?'':d>G.day?`${d-G.day}일 뒤`:''}</td><td>${h?'홈':'원정'}</td><td>${badge(op,16)} ${esc(tnick(op))}${rk?` <i>${rk}</i>`:''}</td><td>${r?`<span class="pill ${r.res==='승'?'good':r.res==='패'?'bad':''}">${r.res}</span>`:d<G.day?'<span class="muted">-</span>':''}</td><td>${r?`${h?r.hs:r.as} : ${h?r.as:r.hs}`:''}</td><td>${r?`${w}-${l}${t?'-'+t:''}`:''}</td></tr>`; }).join('');
  const all=fxBox('fxs-all',fxHead(`${G.year} 정규시즌 일정`,`${seasonG()}경기 중 ${U.length}경기 치름 · 남은 ${Math.max(0,days.length-U.length)}경기`),
    days.length?`<div class="fx-scr" data-snap><table class="fx-t fx-sch"><thead><tr><th>날짜</th><th>남은 날</th><th>장소</th><th>상대 · 지금 순위</th><th>결과</th><th>점수</th><th>누적</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="fx-none">일정이 아직 나오지 않았습니다.</p>',
    fxBtn('itab','sres:cal','월별 일정')+fxBtn('go','league:stand','순위'));
  /* 날짜별 리그 결과(왼쪽이 홈) */
  const rd=[...new Set(G.teams.flatMap(x=>tlOf(x.id).map(z=>z[5])))].sort((a,b)=>a-b); let d=UI.sbd; if(d==null||!rd.includes(d))d=rd[rd.length-1]; const di=rd.indexOf(d);
  const gs=[]; if(d!=null)for(const x of G.teams)for(const z of tlOf(x.id))if(z[5]===d&&z[3]===1)gs.push({h:x.id,a:z[4],hs:z[1],as:z[2]});
  const res=gs.map(s=>{ const gi=G.games.findIndex(g=>g.day===d&&g.home===s.h&&g.away===s.a), mine=s.h===me||s.a===me;
    return `<${gi>=0?`button data-a="openGame" data-v="${gi}"`:'div'} class="fx-fx fx-sc${mine?' me':''}"><span>${badge(s.h,16)}${esc(tnick(s.h))}</span><em><b class="${s.hs>s.as?'w':''}">${s.hs}</b> : <b class="${s.as>s.hs?'w':''}">${s.as}</b></em><span>${esc(tnick(s.a))}${badge(s.a,16)}</span></${gi>=0?'button':'div'}>`; }).join('');
  let dd=null; for(let x=G.day+1;x<=c.end&&dd==null;x++)if((c.sched[x]||[]).length)dd=x;
  const day=fxBox('fxs-day',fxHead('날짜별 결과',d!=null?`${dmd(d)} ${WD[dobj(d).w]}`:'아직 치른 경기가 없습니다'),
    (res||'<p class="fx-none">치른 경기가 쌓이면 날짜별 점수가 보입니다.</p>')+((so.order||[]).length?`${L2?raceGroups(so.order).map(g=>`<h4>${esc(g.name)} 순위</h4><table class="fx-t fx-mst"><tbody>${mst(g.rows,g.cut)}</tbody></table>`).join(''):`<h4>${so.live?'지금 순위':so.y+' 정규시즌 순위'}</h4><table class="fx-t fx-mst"><tbody>${mst(so.order,5)}</tbody></table>`}`:'')+(dd?`<h4>다음 경기일 ${dmd(dd)} ${WD[dobj(dd).w]} 대진</h4>${c.sched[dd].map(([h,a])=>`<div class="fx-fx${h===me||a===me?' me':''}"><span>${badge(h,16)}${esc(tnick(h))}</span><em>vs</em><span>${esc(tnick(a))}${badge(a,16)}</span></div>`).join('')}`:''),
    (di>0?`<button class="btn small" data-a="sbd" data-v="${rd[di-1]}">‹ 이전 날</button>`:'')+(di>=0&&di<rd.length-1?`<button class="btn small" data-a="sbd" data-v="${rd[di+1]}">다음 날 ›</button>`:'')+fxBtn('itab','sres:day','크게 보기'));
  /* 다음 경기 */
  const nx=nextGames(6), g0=nx[0], vsT=(x,s)=>`<div class="fx-vt">${badge(x,56)}<b>${esc(tnick(x))}</b><span>${s} · ${ibdRec(x)}</span></div>`;
  const nxt=fxBox('fxs-nx',fxHead('다음 경기',g0?`${dmd(g0.d)} ${WD[dobj(g0.d).w]}${g0.d>G.day?` · ${g0.d-G.day}일 뒤`:''}`:'남은 경기 없음'),
    (g0?`<div class="fx-vs">${vsT(g0.home?me:g0.op,'홈')}<em>${g0.ps?esc(g0.ps):'vs'}</em>${vsT(g0.home?g0.op:me,'원정')}</div>`:'')
    +(nx.length>1?`<h4>이어지는 경기</h4>${nx.slice(1).map(x=>`<div class="ibd-gm"><span>${dmd(x.d)} ${WD[dobj(x.d).w]}</span><span class="pill">${x.ps?esc(x.ps):x.home?'홈':'원정'}</span><b>${badge(x.op,14)} ${esc(tshort(x.op))}</b><em>${ibdRankT(x.op,1)}</em></div>`).join('')}`:'')
    +(G.ps?`<h4>포스트시즌</h4><div class="psl-l">${psLadder(null)}</div>`:''),fxBtn('go','league:stand','순위')+(G.ps?fxBtn('itab','stand:ps','포스트시즌'):''));
  /* 시즌 성적 요약: 홈·원정·1점 차·최근 10경기, 월별 */
  const wl=L=>{ const a=L.filter(x=>x.res==='승').length, b=L.filter(x=>x.res==='패').length, e=L.length-a-b; return L.length?`${a}-${b}${e?'-'+e:''}`:'-'; }, run=(x,mine)=>(x.h===me)===mine?x.hs:x.as;
  const M=[...new Set(U.map(x=>dobj(x.d).m))].map(m=>{ const L=U.filter(x=>dobj(x.d).m===m), a=L.filter(x=>x.res==='승').length, b=L.filter(x=>x.res==='패').length; return `<tr><td>${m}월</td><td>${L.length}</td><td>${a}</td><td>${b}</td><td>${L.length-a-b}</td><td>${a+b?fmt3(a/(a+b)):'-'}</td><td>${sum(L.map(x=>run(x,true)))}</td><td>${sum(L.map(x=>run(x,false)))}</td></tr>`; }).join('');
  const sm=fxBox('fxs-sum',fxHead('시즌 성적',U.length?`${wl(U)} · 정규시즌`:'개막 전'),
    `<div class="fx-facts">${fxFact('홈',wl(U.filter(x=>x.h===me)))}${fxFact('원정',wl(U.filter(x=>x.h!==me)))}${fxFact('1점 차',wl(U.filter(x=>Math.abs(x.hs-x.as)===1)))}${fxFact('최근 10경기',wl(U.slice(-10)))}</div>`
    +(tlOf(me).length?`<h4>최근 경기력</h4>${fxForm(tlOf(me).slice(-20))}`:'')
    +(M?`<h4>월별 성적</h4><table class="fx-t fx-mt"><thead><tr><th>월</th><th>경기</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>득점</th><th>실점</th></tr></thead><tbody>${M}</tbody></table>`:'<p class="fx-none">경기를 치르면 월별 성적이 쌓입니다.</p>'),
    fxBtn('go','league:stat','구단 지표'));
  return `<div class="fmx fmx-fit fmx-sch nolink ws-own">${all}${day}${nxt}${sm}</div>`; }

/* ---------- PC(FM '대회' 기록 배치): 부문별 1위 ----------
   네 칸에 부문 네 개씩, 부문마다 1위는 얼굴과 함께 크게, 2~5위는 한 줄. 마지막 자리는 우리 선수의 부문별 최고 순위 */
function recFm(rows,y){ const me=G.user, C=leaderCats(rows,y), by=l=>C.find(c=>c[0]===l), tt=x=>x.h.t??x.p.team, srt=([,arr,v])=>[...arr].sort((a,b)=>v(b)-v(a));
  const cat=c=>{ const [l,,v,f]=c, s=srt(c).slice(0,5), fm=f||v; if(!s.length)return `<div class="fx-cat"><h4>${l}</h4><p class="fx-none">기록 없음</p></div>`; const a=s[0];
    return `<div class="fx-cat"><h4>${l}</h4><button class="fx-l1${tt(a)===me?' me':''}" data-a="player" data-v="${a.p.id}">${avImg(a.p)}<b>${esc(a.p.name)}<i>${tt(a)!=null?badge(tt(a),12)+' '+esc(tnick(tt(a))):'무소속'}</i></b><em>${fm(a)}</em></button>${s.slice(1).map((x,i)=>`<button class="fx-rk${tt(x)===me?' me':''}" data-a="player" data-v="${x.p.id}"><i>${s.findIndex(z=>Math.abs(v(z)-v(x))<1e-9)+1}</i><b>${esc(x.p.name)}</b><span>${tt(x)!=null?esc(tnick(tt(x))):''}</span><em>${fm(x)}</em></button>`).join('')}</div>`; };
  const ours=`<div class="fx-cat"><h4>우리 선수 최고 순위</h4>${C.map(c=>{ const s=srt(c), i=s.findIndex(x=>tt(x)===me); return i<0?'':`<button class="fx-rk${i<3?' me':''}" data-a="player" data-v="${s[i].p.id}"><i>${s.findIndex(z=>Math.abs(c[2](z)-c[2](s[i]))<1e-9)+1}</i><b>${esc(s[i].p.name)}</b><span>${c[0]}</span><em>${(c[3]||c[2])(s[i])}</em></button>`; }).join('')||'<p class="fx-none">기록 없음</p>'}</div>`;
  const col=(cls,t,s,ls,foot,extra)=>fxBox('fxr '+cls,fxHead(t,s),ls.map(by).filter(Boolean).map(cat).join('')+(extra||''),foot);
  return `<div class="fmx fmx-fit fmx-rec nolink ws-own">${col('fxr-b1',`${y} 타격 · 정확성 ${hiI('타율·OPS·wRC+는 규정타석을 채운 타자만 봅니다.')}`,'',['타율','안타','OPS','wRC+'],fxBtn('lrec','bat','타자 기록'))}${col('fxr-b2',`${y} 타격 · 힘과 발`,'',['홈런','타점','도루','타자 WAR'],fxBtn('go','league:stat','리그 통계'))}${col('fxr-p1',`${y} 투수 · 실점 억제 ${hiI('평균자책점·WHIP는 규정이닝을 채운 투수만 봅니다.')}`,'',['평균자책점','승리','탈삼진','WHIP'],fxBtn('lrec','pit','투수 기록'))}${col('fxr-p2',`${y} 투수 · 불펜과 종합`,'',['세이브','홀드','투수 WAR'],fxBtn('lrec','team','팀 기록'),ours)}</div>`; }

/* ===== 퓨처스리그 화면(92_futures_league): 북부·남부 순위, 우리 2군 최근 경기와 박스스코어 ===== */
function flTeamCell(t){ return t==='sm'?`<span class="tname"><b>상무</b></span>`:`<button class="lnk tname" data-a="lteamGo" data-v="${t}">${badge(t,16)}${esc(tshort(t))}</button>`; }
/* plan stage 8: with two top leagues named 북부/남부 리그, the futures divisions say 퓨처스 so the names do not mix */
function flDivName(d){ const two=typeof lg2Split==='function'&&lg2Split(); return d==='N'?(two?'퓨처스 북부':'북부리그'):(two?'퓨처스 남부':'남부리그'); }
function futStandView(){ const F=G.fl; if(!F)return '<p class="small muted">퓨처스리그 기록이 아직 없습니다.</p>';
  const tbl=div=>{ const L=flStand(div); const top=L[0]; return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${flDivName(div)}</th><th>경기</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>승차</th><th>득점</th><th>실점</th></tr></thead><tbody>${L.map((r,i)=>`<tr class="${r.t===G.user?'me':''}"><td>${i+1} ${flTeamCell(r.t)}</td><td>${r.w+r.l+r.d}</td><td>${r.w}</td><td>${r.l}</td><td>${r.d}</td><td class="key">${r.w+r.l?(r.w/(r.w+r.l)).toFixed(3).replace(/^0/,''):'-'}</td><td>${i&&top?(((top.w-r.w)+(r.l-top.l))/2).toFixed(1):'-'}</td><td>${r.rs}</td><td>${r.ra}</td></tr>`).join('')}</tbody></table></div>`; };
  return csec(`${F.y} 퓨처스리그`,tbl('N')+tbl('S')+`<p class="small muted">${flDivName('N')}는 수도권 구단, ${flDivName('S')}는 그 밖의 구단과 상무입니다. 화·수·목·토·일에 열리고 순위는 무승부를 뺀 승률 순입니다.</p>`)+flRecent(12); }
function flRecent(n){ const F=G.fl; if(!F)return ''; const L=F.games.filter(x=>x.h===G.user||x.a===G.user).slice(-n).reverse(); if(!L.length)return '';
  return csec(`우리 2군 최근 경기 ${L.length}경기`,`<div class="fl-g">${L.map(flGameRow).join('')}</div>`); }
function flGameRow(x){ const me=x.h===G.user?'h':'a', ms=me==='h'?x.hs:x.as, os=me==='h'?x.as:x.hs, opp=me==='h'?x.a:x.h; const r=ms>os?'승':ms<os?'패':'무';
  const nm=id=>esc((G.players[id]||{}).name||''); const dec=[x.w!=null?`승 ${nm(x.w)}`:'',x.l!=null?`패 ${nm(x.l)}`:'',x.sv!=null?`세 ${nm(x.sv)}`:''].filter(Boolean).join(' · '); const hr=(x.hr||[]).map(([id,n])=>`${nm(id)}${n>1?' '+n:''}`).join(', ');
  return `<details class="fl-r"><summary><span class="pill ${r==='승'?'good':r==='패'?'bad':''}">${r}</span> <b>${dmd(x.d)}</b> ${me==='h'?'홈':'원정'} vs ${esc(flName(opp))} <b>${ms}:${os}</b>${x.inn>9?` <span class="small muted">(${x.inn}회)</span>`:''} <span class="small muted">${dec}${hr?` · 홈런 ${hr}`:''}</span></summary>${x.box?flBox(x):'<p class="small muted">박스스코어는 최근 경기만 보관합니다.</p>'}</details>`; }
function flBox(x){ const side=k=>{ const B=x.box[k]; const nm=(id,n)=>G.players[id]&&!G.players[id].flTemp?`<button class="lnk" data-a="player" data-v="${id}">${esc(G.players[id].name)}</button>`:esc(n||'육성 선수');
    return `<div class="fl-bx"><h4>${esc(flName(x[k]))} ${k==='h'?x.hs:x.as}점</h4><table class="tbl small"><thead><tr><th>타자</th><th>위치</th><th>타수</th><th>득점</th><th>안타</th><th>타점</th><th>홈런</th><th>볼넷</th><th>삼진</th></tr></thead><tbody>${B.bat.map(r=>`<tr><td>${nm(r[0],r[9])}</td><td>${esc(POSS[r[1]]||r[1]||'-')}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td><td>${r[7]}</td><td>${r[8]}</td></tr>`).join('')}</tbody></table>
    <table class="tbl small"><thead><tr><th>투수</th><th>이닝</th><th>피안타</th><th>실점</th><th>자책</th><th>볼넷</th><th>삼진</th><th>투구 수</th></tr></thead><tbody>${B.pit.map(r=>`<tr><td>${nm(r[0],r[8])}</td><td>${ipStr(r[1])}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td><td>${r[7]}</td></tr>`).join('')}</tbody></table></div>`; };
  const ln=k=>(x.box[k].line||[]).map(v=>v==null?'-':v).join(' '); 
  return `<div class="fl-box"><p class="small mono">${esc(flName(x.a))} ${ln('a')}<br>${esc(flName(x.h))} ${ln('h')}</p>${side('a')}${side('h')}</div>`; }

/* 주간 파워랭킹(OOTP Power Rankings 참고) */
function pwrView(){ const P=G.pwr; if(!P||P.y!==G.year){ let R0=[]; try{ R0=projNow().map(x=>({t:x.tid,r:x.r})); }catch(e){} /* 홈·구단주 목표 예상 순위와 같은 줄(전력 + 그 시즌 고정 잡음, 검수 11-14: 이 화면만 잡음 없이 줄 세워 순위가 달랐다) */ if(!R0.length)return csec('파워랭킹','<p class="small muted">정규시즌 매주 월요일에 발표합니다.</p>'); /* 지금 전력으로 다시 줄 세운다(저장된 개막 예상은 그때 기준이라 지수와 어긋날 수 있다) */
    const J=R0.map(x=>x.t), rt=R0.map(x=>x.r); return csec('개막 전 전력 예상',`<p class="small muted">지금 선수단 전력으로 본 예상 순위입니다. 개막하면 매주 월요일 파워랭킹으로 바뀝니다. ${hiI('외국인 빈자리는 채운다고 보고, 국내 리그 경력이 없는 외국인은 평균과의 차이를 절반만 반영합니다. 구단주 목표의 기준인 예상 순위는 목표를 정할 때의 전력이라 이 순위와 다를 수 있습니다.')}</p><div class="tw"><table class="sqt"><thead><tr><th>예상</th><th class="stk">구단</th><th>전력 지수</th></tr></thead><tbody>${J.map((t,i)=>`<tr class="${t===G.user?'me':''}"><td>${i+1}</td><td class="stk"><button class="lnk tname" data-a="lteamGo" data-v="${t}">${badge(t,16)} ${esc(tshort(t))}</button></td><td class="num">${rt[i].toFixed(1)}</td></tr>`).join('')}</tbody></table></div>`); }
  const arr=r=>r.prev==null?'<span class="small muted">new</span>':r.prev>r.rk?`<span class="pos">▲${r.prev-r.rk}</span>`:r.prev<r.rk?`<span class="neg">▼${r.rk-r.prev}</span>`:'<span class="small muted">-</span>';
  const rows=P.rows.map(r=>`<tr class="${r.tid===G.user?'me':''}"><td>${r.rk}</td><td>${arr(r)}</td><td class="stk"><button class="lnk tname" data-a="lteamGo" data-v="${r.tid}">${badge(r.tid,16)} ${esc(tshort(r.tid))}</button></td><td class="key">${r.s.toFixed(1)}</td><td>${r.w}-${r.l}-${r.t}</td><td>${r.r10}</td><td class="${r.rd>0?'pos':r.rd<0?'neg':''}">${r.rd>0?'+':''}${r.rd}</td><td>${r.py.toFixed(3).replace(/^0/,'')}</td></tr>`).join('');
  return csec('파워랭킹',`<p class="small muted">${dmd(P.d)} 발표 · 화살표는 지난주 대비 변동입니다. ${hiI('시즌 승률, 득실점으로 본 기대 승률(피타고리안), 최근 10경기, 지금 전력을 합친 점수입니다. 시즌 초에는 전력 비중이 큽니다.')}</p><div class="tw"><table class="sqt"><thead><tr><th>#</th><th>변동</th><th class="stk">구단</th><th>점수</th><th>승-패-무</th><th>최근10</th><th>득실</th><th>기대승률</th></tr></thead><tbody>${rows}</tbody></table></div>`); }
