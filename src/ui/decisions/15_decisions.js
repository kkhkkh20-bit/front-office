/* ---------- 단장 결정 카드 ---------- */
/* cafe 12-16: show what a choice commits to before the click. '내부에서 해결하겠다' names the player the manager would take (same pure rule as the pick, 25_gm_events reinfInner) */
function evReinfC(e){ if(e.k!=='reinf'||!e.data||G.unemp)return undefined; try{ return reinfInner(e.data.area,G.mgr&&G.mgr[G.user]); }catch(x){ return undefined; } }
function evLblLive(e,i){ const o=e.opts[i]; if(i!==2)return o.l; const c=evReinfC(e); if(!c)return o.l; const area=e.data.area;
  return c.isP&&area==='불펜'&&rpPlanOf(G.user,c)!=='rp'&&isSPr(c)?`${c.name} 불펜 전환`:c.isP&&area==='선발진'&&!isSPr(c)?`${c.name} 선발 전환`:`내부 해결: ${c.name}`; }
function evFxLive(e,i){ const o=e.opts[i]; if(i!==2)return o.fx; const c=evReinfC(e); if(c===undefined)return o.fx; const area=e.data.area;
  if(!c)return '지금 고르면: 감독이 맡길 만한 선수가 우리 선수단에 없다고 보고 거절로 받아들입니다. 감독 관계가 내려갑니다.';
  const rot=c.isP&&area==='불펜'&&isSPr(c)?' 선발 로테이션에서 빠집니다.':'';
  return `지금 고르면: ${c.name}(현재 ${posLabel(c)})을(를) ${area==='타선'?'주전 타선':area}에서 쓰도록 바로 보직을 바꿉니다.${rot} 30일 안에 그 자리를 맡으면 감독 관계가 오르고, 아니면 크게 내려갑니다.`; }
function decisionCard(){ const open=(G.evs||[]).filter(e=>!e.done&&!evExpired(e)); /* 기한이 지난 결정은 소식함과 같이 실행하지 않는다(검수 11-09zzc #26) */ const last=(G.evlog||[]).filter(x=>x.d>=G.day-2&&x.y===G.year).slice(0,2);
  if(!open.length&&!last.length)return '';
  const one=e=>{ const p=e.ref!=null?G.players[e.ref]:null; const pz=p?null:personaOf(e.from);
    return `<div class="dec"><div class="dec-t">${p?avImg(p):pz?avImg(pz):'<span class="tdi">!</span>'}<div><span class="eyebrow dec-k">${evIcon(e.k)} ${EV_KEY.has(e.k)||evOwn(e)?'단장 결정':'일상 결정'} · ${dmd(e.exp)}까지${e.exp-G.day<=1?' <b class="bad">내일 자동 처리</b>':''}</span><b>${esc(e.title)}</b>${(()=>{ const L=e.sit.split('\n').filter(Boolean); return L.length>2?`<p>${lk(L[0])}</p><details class="mfold"><summary>자세히</summary><p>${L.slice(1).map(lk).join('<br>')}</p></details>`:`<p>${lk(e.sit).replace(/\n/g,'<br>')}</p>`; })()}</div></div>
      <div class="dec-o">${e.opts.map((o,i)=>{ const no=evOptWhy(e,i); return `<button class="dec-b" ${no?'disabled aria-disabled="true"':`data-a="evPick" data-v="${e.id}:${i}"`}><b>${esc(evLblLive(e,i))}</b><span>${esc(evFxLive(e,i))}</span>${no?`<span style="color:var(--bad)">${esc(no)}</span>`:''}${i===e.def?'<i>기한이 지나면 이것으로 처리</i>':''}</button>`; }).join('')}</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${e.k==='ovsback'&&e.data&&G.players[e.data.pid]?`<button class="tc-i" data-a="ngtOpen" data-v="ret:${e.data.pid}">협상 테이블에서 조건 제안</button>`:''}<button class="tc-i" data-a="evHand" data-v="${e.id}">이번 건 비서에게 넘기기</button>${!EV_KEY.has(e.k)&&!evOwn(e)&&EV_NAME[e.k]?`<button class="tc-i" data-a="evDeleg" data-v="${e.id}">${esc(EV_NAME[e.k])}은(는) 앞으로도 비서에게</button>`:(e.k==='mreq'||e.k==='mpick')?`<button class="tc-i" data-a="handOff" data-v="mgr">감독 요청은 앞으로도 비서에게</button>`:''}</div></div>`; };
  const done=last.map(x=>`<div class="dec-r"><b>${lk(x.t)}</b><span>결정: ${esc(x.c)}${x.auto?' (자동)':''}</span>${x.r?`<em>${lk(x.r)}</em>`:''}${x.f?`<em class="f">${lk(x.f)}</em>`:''}</div>`).join('');
  const dl=Object.keys(G.deleg||{}).filter(k=>G.deleg[k]&&EV_NAME[k]); const dlx=dl.length?`<p class="small muted" style="margin:6px 0 0">비서에게 맡긴 일: ${dl.map(k=>EV_NAME[k]).join(', ')} <button class="tc-i" data-a="evDelegOff">모두 직접 하기</button></p>`:'';
  return `<section class="card deccard">${open.map(one).join('')}${done?`<div class="dec-rs">${done}</div>`:''}${dlx}</section>`; }
function todoCard(limit,compact=false){
  const it=[]; const b=blockNow();
  if(b&&!G.live)it.push({t:b,s:'',btn:blkLink(b).replace('<button ','<button class="btn small" ')});
  for(const [tab,arr] of Object.entries(SUBS)) for(const [k,l] of arr){ const key=tab+':'+k; if(key==='trade:offers'||key==='train:dev'||key==='staff:dev')continue; if(TODO[key]&&subAlert(tab,k)&&!(b&&key==='staff:mgr'&&/감독/.test(b)))it.push({t:(key==='staff:scouts'?scoutTaskText():TODO[key])[0],s:(key==='staff:scouts'?scoutTaskText():TODO[key])[1],tip:TODO[key][2],btn:`<button class="btn small" data-a="go" data-v="${key}">${l}</button>`}); }
  if(subAlert('staff','mil'))it.push({t:TODO['staff:mil'][0],s:TODO['staff:mil'][1],btn:'<button class="btn small" data-a="go" data-v="staff:mil">병역</button>'});
  for(const o of (G.offers||[]).filter(o=>o.exp!=null&&o.exp-G.day<=2&&o.exp>=G.day).slice(0,2)){ const gp=o.get&&G.players[o.get[0]]; it.push({t:`${tshort(o.from)} 트레이드 제안 ${o.exp-G.day<=0?'오늘':o.exp-G.day+'일 뒤'} 만료`,s:gp?`상대가 원하는 선수: ${gp.name}`:'',btn:'<button class="btn small" data-a="go" data-v="trade:offers">제안 보기</button>'}); }
  const imp=G.mail.filter(m=>m.imp&&!m.read&&m.kind!=='결정'&&G.day-m.day<=20&&!(m.kind==='트레이드'&&/원한다/.test(m.subj))).slice(0,4);
  for(const m of imp)it.push({t:m.subj,s:`${m.from} · ${dsh(m.day)}`,btn:`<button class="btn small" data-a="openMail" data-v="${m.id}">읽기</button>`,mail:m});
  const unread=G.mail.filter(mailNeeds).length;
  const per=period();
  const row=x=>`<div class="td">${x.mail?senderAv(x.mail):'<span class="tdi">!</span>'}<div><b>${esc(x.t)}</b>${x.s?`<span>${esc(x.s)}${x.tip?` <button type="button" class="hi-i" data-tip="${esc(x.tip)}">i</button>`:''}</span>`:''}</div>${x.btn||''}</div>`;
  const shown=limit?it.slice(0,limit):it,rest=limit?it.slice(limit):[];
  const body=it.length?`<div class="todo">${shown.map(row).join('')}</div>${rest.length?(compact?`<button class="btn small hw-more-tasks" data-a="homeTasks">나머지 ${rest.length}건 보기 →</button>`:`<details class="todo-rest"><summary>나머지 ${rest.length}건 보기</summary><div class="todo">${rest.map(row).join('')}</div></details>`):''}`
    :`<p class="small muted">급한 일이 없습니다. ${hiI(per==='season'?'오른쪽 위 진행하기는 다음 소식까지(최대 한 주), 중계는 다음 우리 경기를 직접 보거나 결과만 봅니다.':per==='post'?'오른쪽 위 다음 경기는 우리 경기가 내일이면 그 경기를 치르고, 아니면 우리 경기 전날까지 다른 팀 경기를 넘깁니다.':'오른쪽 위 계속을 누르면 다음 일정까지 진행합니다.')}</p>`;
  return `<section class="card" id="todoCard"><div class="row between"><h2 class="sec">처리할 일${it.length?` <span class="cntb">${it.length}</span>`:''}</h2><button class="btn small" data-a="tab" data-v="inbox">소식함${unread?` ${unread}`:''}</button></div>${body}</section>`;
}
function nextGames(n){ const d=G.day+1; return spoilFinalSchedule(d)?[]:teamGames(G.user,d,n); } /* 엔진 일정과 같은 목록(미룬 경기 두 건·포스트시즌 차전 포함, 검수 11-09zo) */
/* 지금 전력 예상 순위(홈 상단 타일과 오른쪽 전력 예상이 같은 값을 쓴다) */
/* 개막일 G.proj(언더독 도전과제 기준)와 같은 식: 전력 + 그 시즌 고정 잡음 */
function projNow(){ if(!UI._trk||UI._trk.k!==G.day+':'+G.user||UI._trk.g!==G){ const y=preSeasonY()||G.year; UI._trk={k:G.day+':'+G.user,g:G,R:G.teams.map(t=>({tid:t.id,r:projRating(t.id)+hn('proj'+y,t.id)*.7})).sort((a,b)=>b.r-a.r)}; } return UI._trk.R; }
/* 승률이 같은 팀: 동률 표시(순서는 상대 전적 등 동률 기준) */
function miniStand(){
  const {order,live,y}=standOrder(); if(!order||!order.length)return '';
  const py=!live&&preSeasonY(); if(py){ /* 결산 뒤·개막 전: 지난 시즌 순위 대신 새 시즌 0승 0패와 전력 예상 순위(사용자 11-09) */
    const R=projNow();
    return `<section class="card"><div class="row between"><h2 class="sec">${py} 시즌 예상 순위${hiI('지금 전력으로 본 예상입니다. 영입과 성장에 따라 바뀝니다.')}</h2></div><div class="tw"><table class="mst"><thead><tr><th></th><th>구단</th><th>승-패-무</th></tr></thead><tbody>${R.map((x,i)=>`<tr class="${x.tid===G.user?'me':''}${i===4?' cut':''}"><td class="rk">${i+1}</td><td>${badge(x.tid,16)} ${esc(tshort(x.tid))}</td><td class="num">0-0-0</td></tr>`).join('')}</tbody></table></div><p class="small muted">개막일 예상 순위가 8위 이하인 해에 우승하면 도전과제 '언더독'을 얻습니다.</p></section>`; }
  const top=order[0]; const hasTl=tlOf(G.user).length>0&&live; const od=live?playoffOdds():null; const nar=!wide()&&!!od;
  const mk=(order,cut)=>{ const top=order[0], rkS=[]; order.forEach((o,i)=>rkS.push(live&&i&&tieOf(order[i-1],o)?rkS[i-1]:i+1)); /* 승패가 같으면 같은 순위(표의 순서는 상대 전적 등 동률 기준) */
  return order.map((o,i)=>{ const l=l10Of(o.tid); return `<tr class="${o.tid===G.user?'me':''}${i===cut-1?' cut':''}"><td class="rk">${rkS[i]}</td><td><button class="lnk tname" data-a="lteamGo" data-v="${o.tid}">${badge(o.tid,18)}${tshort(o.tid)}</button></td><td class="num">${wlStr(o)}</td><td class="num">${i?(tieOf(order[i-1],o)&&gbOf(top,o)===0?'동률':gbStr(gbOf(top,o))):(tieOf(o,order[1])?'동률':'-')}</td>${hasTl?`${nar?'':`<td class="num">${l.n?wlStr(l):'-'}</td>`}<td>${strkPill(o.tid)}</td>`:''}${od?`<td class="num ppc">${pct((od.find(x=>x.tid===o.tid)||{}).ps)}</td>`:''}</tr>`; }).join(''); }, th=`<thead><tr><th></th><th>구단</th><th>승-패-무</th><th>차</th>${hasTl?`${nar?'':'<th>최근10</th>'}<th>연속</th>`:''}${od?'<th>가을야구</th>':''}</tr></thead>`;
  if(live&&typeof lg2Split==='function'&&lg2Split()){ const GR=raceGroups(order), dv=GR.length>2; /* two-league plan stage 1: one table per league (division), its own leader, gap and line */
    return `<section class="card"><div class="row between"><h2 class="sec">현재 순위</h2><button class="btn small" data-a="go" data-v="league:stand">순위</button></div>${GR.map(g=>`<h3 class="small dv-h">${esc(g.name)}</h3><div class="tw"><table class="mst">${th}<tbody>${mk(g.rows,g.cut)}</tbody></table></div>`).join('')}<p class="small muted">${dv?'리그마다 점선 위 지구 1위와 그 밖의 승률 상위 두 팀이 가을야구에 나갑니다.':'리그마다 점선 위 3개 팀이 클라이맥스에 나갑니다.'}${od?' 가을야구는 남은 일정을 모의 진행한 진출 확률입니다.':''}</p></section>`; }
  const nTop=live?order.filter(o=>tieOf(order[0],o)).length:1, rows=mk(order,5);
  return `<section class="card"><div class="row between"><h2 class="sec">${live?'현재 순위':`${y} 정규시즌 순위`}</h2><button class="btn small" data-a="go" data-v="league:stand">순위</button></div>
    <div class="tw"><table class="mst">${th}<tbody>${rows}</tbody></table></div>
    ${nTop>1?`<p class="small"><b>공동 선두</b> ${nTop===2?`${esc(tshort(order[0].tid))}·${esc(tshort(order[1].tid))}`:`${esc(tshort(order[0].tid))} 등 ${nTop}개 구단 공동 선두`} · 승패가 같아 같은 순위입니다(표의 순서는 상대 전적 기준).</p>`:''}<p class="small muted">점선 위 5개 팀이 가을야구에 나갑니다.${od?' 가을야구는 남은 일정을 모의 진행한 진출 확률입니다.':''}</p></section>`;
}
function formCard(){
  const per=period(); if(per!=='season'&&per!=='post')return '';
  const L=tlOf(G.user).slice(-10); if(!L.length)return '';
  const T=teamStats(G.year); const me=T[G.user]; const sp=splitOf(G.user); const rd=sp.rs-sp.ra;
  const sq=L.map(x=>`<span class="fsq ${x[0]>0?'w':x[0]<0?'l':'t'}" title="${dsh(x[5])} ${tshort(x[4])} ${x[1]}:${x[2]}"><b>${x[0]>0?'승':x[0]<0?'패':'무'}</b><i>${x[1]}:${x[2]}</i><em class="fsqb">${badge(x[4],16)}</em></span>`).join('');
  const st=(l,v,r)=>`<div><dt>${l}</dt><dd class="num">${v}</dd>${r?rkPill(r):''}</div>`;
  return `<section class="card"><div class="row between"><h2 class="sec">최근 흐름</h2><span class="small">${strkPill(G.user)}</span></div>
    <div class="fsqs">${sq}</div>${rankChart(true)?`<div class="rmini"><span class="small muted">시즌 순위 흐름</span>${rankChart(true)}</div>`:''}
    <dl class="tstat">${st('팀 타율',fmt3(me.avg),rankIn(T,G.user,'avg'))}${st('팀 OPS',fmt3(me.ops),rankIn(T,G.user,'ops'))}${st('홈런',me.hr,rankIn(T,G.user,'hr'))}${st('팀 ERA',me.era.toFixed(2),rankIn(T,G.user,'era',true))}${st('득실차',(rd>0?'+':'')+rd,rankIn(T.map(t=>Object.assign({},t,{rd:t.rs-t.ra})),G.user,'rd'))}${st('홈 · 원정',`${sp.home} · ${sp.away}`,0)}</dl>
    <div class="row"><button class="btn small" data-a="go" data-v="league:score">일정·결과</button><button class="btn small" data-a="go" data-v="league:rec">리그 기록</button></div></section>`;
}
function myLeaders(){
  const per=period(); const y=per==='season'||per==='post'?G.year:G.year-1;
  const rows=playerRows(y).filter(x=>x.p.team===G.user); if(!rows.length)return '';
  const g=qualOf(G.user)||144;
  const bat=rows.filter(x=>!x.p.isP&&x.h.pa>=Math.max(10,g*2)).sort((a,b)=>b.r.ops-a.r.ops).slice(0,3);
  const pit=rows.filter(x=>x.p.isP).sort((a,b)=>b.w-a.w).slice(0,3);
  const li=x=>`<button class="item wa" data-a="player" data-v="${x.p.id}">${avImg(x.p)}<span class="nm">${esc(x.p.name)} <span class="small muted">${posLabel(x.p)}</span></span><span class="sub">${statLine(x.h,x.p)}</span><span class="rt num">${x.p.isP?`<b>${x.w.toFixed(1)}</b>`:`<b>${fmt3(x.r.ops)}</b>`}</span></button>`;
  return `<section class="card"><div class="row between"><h2 class="sec">${y===G.year?'우리 팀 주요 선수':`${y} 우리 팀 주요 선수`}</h2><button class="btn small" data-a="tab" data-v="roster">선수단</button></div>
    <div class="eyebrow">타자 · OPS</div><div class="list">${bat.map(li).join('')||'<p class="small muted" style="padding:6px 12px">기록이 쌓이면 표시됩니다.</p>'}</div>
    <div class="eyebrow">투수 · WAR</div><div class="list">${pit.map(li).join('')}</div></section>`;
}
function newsSeen(){ return G.newsSeen||0; }
function newsCard(){ const own=(G.news||[]).filter(n=>!n.oth); const ns=own.slice(0,4); if(!ns.length)return '';
  const nn=own.filter(n=>(n.id||0)>newsSeen()).length;
  return `<section class="card"><div class="row between"><h2 class="sec">우리 구단 기사${nn?` <span class="cntb">${nn}</span>`:''}</h2><button class="btn small" data-a="go" data-v="club:news">전체 기사</button></div>${ns.map(n=>newsItem(n,false)).join('')}</section>`; }
function clubCard(){
  prInit(); const t=team(G.user); const ci=capInfo(G.user); const s=goalStatus();
  const g=(l,v,lo,hi)=>`<div><dt>${l}</dt><dd class="num">${v}</dd>${gauge(v,lo,hi)}</div>`;
  const goal=s?`<div class="gl">${[['순위',s.rank.cur?`${s.rank.cur}위 / 목표 ${esc(s.rank.pre)}${s.rank.t}위`:`목표 ${esc(s.rank.pre)}${s.rank.t}위`,s.rank.cur?s.rank.ok:null],['재정',`${Math.round(s.sup.cur*100)}% / 목표 ${Math.round(s.sup.t*100)}%`,s.sup.ok],['여론',`${s.fan.cur} / 목표 ${s.fan.t}`,s.fan.ok]].concat(s.youth?[['육성',`${s.youth.cur}명 / 목표 1명`,s.youth.ok]]:[]).map(([l,v,ok])=>`<span class="${ok==null?'':ok?'ok':'ng'}"><b>${l}</b> ${v}</span>`).join('')}</div>`:'';
  return `<section class="card"><div class="row between"><h2 class="sec">구단 상태</h2><button class="btn small" data-a="go" data-v="club:owner">구단주</button></div>
    <dl class="tsum">${g('구단주 신뢰',t.trust,25,60)}${g('팬 여론',Math.round(G.pr.fan),40,60)}${g('언론 논조',Math.round(G.pr.press),40,60)}</dl>
    ${goal}
    <p class="small muted keep">자금 <b class="num">${money(t.cash)}</b> · 연봉 캡 <b class="num">${money(ci.pay)}</b> / ${money(ci.cap)}</p></section>`;
}

