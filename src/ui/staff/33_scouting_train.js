/* ---------- 스카우팅 ---------- */
function draftYears(){ const S=new Set(Object.keys(G.dlog||{}).map(Number)); for(const p of Object.values(G.players))if(p.draft&&p.draft.y)S.add(p.draft.y); const cur=G.draft&&!G.draft.done?G.draft.y:null; return [...S].filter(y=>y!==cur&&y<=G.year).sort((a,b)=>b-a).slice(0,12); }
function draftHist(ys){ const y=UI.dhy&&ys.includes(UI.dhy)?UI.dhy:ys[0]; const L=draftClass(y,true); const yrs=G.year-y;
  const chips=`<div class="chips">${ys.map(v=>`<button data-a="dhy" data-v="${v}" class="${v===y?'on':''}">${v}</button>`).join('')}</div>`;
  /* cafe 12-18 (냐옹지마): highlight the club the GM ran at that draft (draftMine: the same predicate as 내 드래프트 통산, QC 12-18 #3), toggle to the current club when they differ */
  const cur=G.unemp?null:(G.user??null), mt=draftMine(y), two=mt!==cur&&cur!=null, md=two&&UI.dhMode==='club'?'club':'me', ft=md==='club'?cur:mt;
  const tog=two?`<div class="chips" role="group" aria-label="강조할 구단"><button data-a="dhMode" data-v="me" class="${md==='me'?'on':''}">내 지명</button><button data-a="dhMode" data-v="club" class="${md==='club'?'on':''}">지금 구단</button></div>`:'';
  const lab=md==='club'?'지금 구단 지명':mt==null?'내 지명':mt!==cur?`내 지명 · ${esc(tshort(mt))}(당시)`:'우리 지명';
  const g=draftGrades(y,true); const rk=ft==null?0:g.findIndex(x=>x.t===ft)+1; const mine=ft==null?[]:L.filter(x=>x.t===ft).sort((a,b)=>a.n-b.n); const mw=mine.reduce((a,x)=>a+x.war,0);
  const best=[...L].sort((a,b)=>b.war-a.war).slice(0,10);
  const row=x=>`<tr class="${ft!=null&&x.t===ft?'me':''}"><td class="num">${dpkS(x)}</td><td>${x.t!=null?badge(x.t,14):''}</td><td style="text-align:left">${x.p?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.nm)}</button>`:draftGone(x)}<br><span class="small muted">${esc(x.pos||'')}${x.p&&x.now!=null&&x.now!==x.t?` · 현 ${esc(tshort(x.now))}`:''}</span></td><td class="num">${x.p?rchipRep(scoutReport(x.p)):'-'}</td><td class="num">${x.war.toFixed(1)}</td></tr>`;
  const tbl=rows=>`<table><thead><tr><th>순번</th><th></th><th style="text-align:left">선수</th><th>능력</th><th>통산 WAR</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table>`;
  const grade=rk?(rk<=2?'A':rk<=4?'B':rk<=7?'C':'D'):'-';
  const none=ft==null?'<p class="small muted">이 드래프트 때는 맡은 구단이 없었습니다.</p>':'<p class="small muted">기록이 없습니다.</p>';
  return csec(`${y} 드래프트 성적표`,`${draftMeSum()}${chips}${tog}<p class="small sdesc">${yrs<=0?'올해 지명한 선수들입니다. 평가는 몇 년 뒤에 의미가 있습니다.':`${yrs}년이 지났습니다. 통산 WAR는 1군 기록 기준입니다.`}</p>
    <dl class="tsum"><div><dt>${lab}</dt><dd class="num">${ft==null?'-':mine.length+'명'}</dd></div><div><dt>WAR 합</dt><dd class="num">${ft==null?'-':mw.toFixed(1)}</dd></div><div><dt>리그 순위</dt><dd class="num">${rk?rk+'위 · '+grade:'-'}</dd></div></dl>
    <div class="eyebrow">${md==='club'?'지금 구단 지명자':mt==null||mt!==cur?'내 지명자':'우리 지명자'}</div>${mine.length?tbl(mine):none}
    <div class="eyebrow">이 해 최고 선수 10명</div>${tbl(best)}`); }
/* a pick no longer in the league: abroad -> 해외(리그 · 구단), opens the overseas card; retired -> 은퇴, opens the archived sheet when kept (QC 12-18 #5) */
function draftGone(x){ const w=careerAway(x.id); if(w.k==='abroad'){ const at=[w.lg,w.club].filter(Boolean).join(' · '); return `<button class="lnk" data-a="ovlPlayer" data-v="${esc(String(x.id))}">${esc(x.nm)}</button> <span class="small muted">해외${at?`(${esc(at)})`:''}</span>`; }
  return `${G.arch&&G.arch[x.id]?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.nm)}</button>`:esc(x.nm)} <span class="small muted">은퇴</span>`; }
/* 내 드래프트 통산: every draft the GM ran, at any club (draftMeCareer) */
function draftMeSum(){ const D=draftMeCareer(); if(!D.rows.length)return '';
  const yr=D.rows.length>1?`${D.rows[0].y}~${D.rows[D.rows.length-1].y}`:`${D.rows[0].y}`, b=D.best;
  return `<div class="eyebrow">내 드래프트 통산 ${hiI('내가 단장으로 있던 해의 드래프트만 셉니다. 구단을 옮겼으면 그때 맡은 구단의 지명을 모두 더합니다. 야인이던 해는 빠집니다. 1군 데뷔는 1군 경기에 한 번이라도 나온 선수, WAR는 1군 통산 기준입니다.')} <span class="small muted">${yr} · ${D.rows.length}번 · ${D.clubs.map(t=>esc(tshort(t))).join('·')}</span></div>
    <dl class="tsum"><div><dt>지명</dt><dd class="num">${D.n}명</dd></div><div><dt>1군 데뷔</dt><dd class="num">${D.up}명</dd></div><div><dt>WAR 합</dt><dd class="num">${D.war.toFixed(1)}</dd></div><div><dt>최고 지명</dt><dd>${b?`${b.p?`<button class="lnk" data-a="player" data-v="${b.id}">${esc(b.nm)}</button>`:draftGone(b)} <span class="small muted">${b.y} ${esc(tshort(b.t))} · ${b.war.toFixed(1)}</span>`:'-'}</dd></div></dl>`; }
/* 드래프트 보드 한 화면(UI 3단계 3-9): 올해/지난 성적표/창단 평가 탭과 후보·요약·현황·관심 탭, 목록/상세 전환을 '보기 ▾' 하나로 묶는다 */
function draftViews(){ const ys=draftYears(), fdT=!!(G.fd&&G.fd.done&&G.fd.picks&&G.fd.picks.some(x=>x.tid===G.user&&x.pid)), nS=(G.shortlist||[]).filter(id=>G.players[id]&&G.players[id].prospect).length;
  const L=[['board','후보 목록'],['card','후보 상세'],['mine',`관심 목록 ${nS}`],['res','지명 현황'],['sum','스카우트 요약']]; { const live=G.draft&&!G.draft.done&&G.draft.y===G.year; if(live)L.unshift(['room','드래프트 룸']); if(typeof dmOf==='function'&&(dmOf()||live||G.day>=KD(7,1)&&G.day<=G.cal.draft))L.push(['mock','모의 드래프트·소문']); if(typeof scwOf==='function'&&scwOf())L.push(['show','쇼케이스']); } /* owner 12-02 (34_draft_room) */ L.push(['combine','드래프트 컴바인']); if(ys.length)L.push(['hist','지난 드래프트 성적표']); if(rsHasPicks())L.push(['rsPicks','지명·입단 이력']); if(fdT)L.push(['fd','창단 지명 평가']); return L; }
function draftViewCur(){ const L=draftViews(), f=UI.df||{}; let v=UI.drv==='hist'||UI.drv==='fd'||UI.drv==='rsPicks'?UI.drv:(f.seg||'board'); if(v==='board'&&UI.dview==='card')v='card'; return L.find(x=>x[0]===v)||L[0]; }
function draftViewMenu(){ const L=draftViews(), c=draftViewCur(); const op=!!(UI.open&&UI.open.dviewMenu);
  return `<details class="ws-tab-select dview-menu" data-k="dviewMenu"${op?' open':''}><summary><span class="small muted">보기</span> <b>${esc(c[1])}</b> <span aria-hidden="true">▾</span></summary><div class="dview-list" role="menu">${L.map(([k,l])=>`<button type="button" role="menuitemradio" aria-checked="${k===c[0]}" data-a="dpick" data-v="${k}" class="${k===c[0]?'on':''}">${esc(l)}</button>`).join('')}</div></details>`; }
function draftPage(){ const ys=draftYears(); const v=draftViewCur()[0];
  if(v==='rsPicks')return draftViewMenu()+rsPickBoard();
  if(v==='combine')return draftViewMenu()+combineView();
  if(v==='hist'||v==='fd'){ const body=v==='hist'?draftHist(ys):fdEvalView(); return `${draftViewMenu()}${body}`; }
  return draftBoard(); }
/* ---------- 구단 훈련장 전경: 시설 단계와 선수 위치를 한 장에 ---------- */
function campData(){ facInit(); const per=period(); const inSea=per==='season'||per==='post'; const camp=G.camp&&!G.camp.done;
  const ps=playersOf(G.user).filter(p=>!p.ys||true); const devIds=new Set((G.devProg||[]).map(x=>x.pid)); const devOf=id=>(G.devProg||[]).find(x=>x.pid===id);
  const out=[]; const used=new Set(); const put=(p,w)=>{ if(used.has(p.id))return; used.add(p.id); const c=condOf(p);
    const d=devOf(p.id);
    out.push({id:p.id,name:fname(p),v:p.id,isP:p.isP,where:w==='main'&&inSea&&(p.fat||0)>=60?'club':w,inj:p.injOut>0,tired:(p.fat||0)>=60,hot:c>=3,dev:d?d.prog:null}); };
  ps.filter(p=>p.injOut>0).forEach(p=>put(p,'rehab'));
  ps.filter(p=>devIds.has(p.id)&&!used.has(p.id)).forEach((p,i)=>put(p,facOf('lab')>0&&(p.isP||i%2)?'lab':'indoor'));
  const pre=per==='pre'&&!!(G.camp&&G.camp.done); /* 캠프가 끝난 뒤 개막 전(시범경기)도 1군·2군으로 나눈다 */
  if(inSea||pre){ let M=ps.filter(p=>p.e1&&!used.has(p.id)); if(!M.length){ try{ const d=depth(G.user); M=[...d.start,...d.sp,...d.pen.slice(0,7)].filter(p=>p&&!used.has(p.id)); }catch(e){ M=[]; } }
    M.forEach(p=>put(p,'main')); const f=ps.filter(p=>!used.has(p.id)&&!isAway(p));
    f.slice(0,12).forEach(p=>put(p,'fut')); f.filter(p=>!used.has(p.id)).forEach((p,i)=>put(p,p.age<=23&&i%3===0?'dorm':i%2?'weight':'indoor')); }
  else { const f=ps.filter(p=>!used.has(p.id)&&!isAway(p)); f.slice(0,9).forEach(p=>put(p,'fut')); f.filter(p=>!used.has(p.id)).forEach((p,i)=>put(p,camp?(i%2?'weight':'indoor'):(p.age<=23&&i%4===0?'dorm':i%2?'weight':'indoor'))); }
  const bmap=cpBuilds(); const B=Object.keys(bmap)[0]||null; /* 진행 중인 공사 전부(동시 2곳) */
  const P=tpal(team(G.user)); CAMP_UNI.a={S:'#f2f4f6',D:P[0],H:P[0]};
  const levels=Object.fromEntries(FACK.map(k=>[k,{max:facMax(k),names:FACI[k].lv}]));
  const bus=busLv(),vehicle=BUS[bus];
  return {view:(UI.it&&UI.it.cmap)||'home',levels,stadMax:STAD_MAX,busMax:BUS.length-1,
    trip:vehicle.l+' · 원정 피로 '+venueTravel(vehicle),crest:venueMark(G.user),stadName:stadName(G.user),stLv:{...stadOf(G.user).lv},teamCol:P[0],acc:cTeamCol(G.user),stad:stadIsoOpts(G.user),board:per==='season'&&G.sea&&G.sea.rec?`${G.sea.rec[G.user].w}승 ${G.sea.rec[G.user].l}패`:'',lv:Object.fromEntries(FACK.map(k=>[k,facOf(k)])),bld:B,bmap,pct:B?bmap[B].pct:0,bus,players:out,
    mainNote:per==='season'?(G.cal.sched[G.day]?'경기 전 훈련':'휴식일 훈련'):per==='post'?'가을야구 준비':camp?'스프링캠프(해외)':pre?'시범경기 준비':'비시즌',futNote:inSea||pre?'2군 경기':'자율 훈련'}; }
function campView(){ const ct=inTabs('cmap',[['home','1군 홈구장'],['farm','구단 훈련 단지']],'home'); if(UI._czv!==ct.cur){ UI._czv=ct.cur; UI.cz=null; UI.cpSel=null; UI.cpJump='map'; } const S=campData(); const c=k=>S.players.filter(p=>p.where===k).length; const inj=S.players.filter(p=>p.inj).length, tired=S.players.filter(p=>p.tired).length, hot=S.players.filter(p=>p.hot).length;
  const B=Object.entries(S.bmap).map(([k,b])=>`<span class="chip cp-build">공사 중 <b>${FACI[k].l} ${Math.round(b.pct*100)}%</b> · ${b.left}일 남음</span>`).join('');
  const note=ct.cur==='farm'?'1군과 2군이 함께 쓰는 훈련 단지입니다. 2군 구장과 숙소는 주로 2군과 젊은 선수에게 효과가 있습니다.':'홈구장과 클럽하우스, 원정 버스를 볼 수 있습니다. 성장과 부상에 영향을 주는 시설은 구단 훈련 단지에 있습니다.';
  return ct.bar+`<section class="card campc" data-ws-fixed><div class="row between cp-heading"><h2 class="sec">${ct.cur==='farm'?esc(team(G.user).city)+' 구단 훈련 단지':esc(stadName(G.user))} ${hiI(note)}</h2>
    ${UI.cz?'<button class="btn small" data-a="campZoom" data-v="">전체 보기</button>':''}</div>
    <div class="cpwrap"><div class="cp-stage"><div class="campst" id="campst">${renderCampus(S)}</div><div class="cp-info">${cpPanel(S,ct.cur)}${cpLegend(ct.cur)}</div>
      <div class="cpchips" role="group" aria-label="선수단 및 공사 현황"><span class="chip">1군 <b>${c('main')+c('club')}</b></span><span class="chip">2군 <b>${c('fut')}</b></span><span class="chip">훈련·연수 <b>${c('indoor')+c('weight')+c('lab')}</b></span><span class="chip r">부상 <b>${inj}</b></span><span class="chip y">피로 <b>${tired}</b></span><span class="chip g">상승세 <b>${hot}</b></span>${B}</div></div>
    <p class="small muted">${ct.cur==='farm'?'2군 선수와 재활·연수 선수가 지내는 훈련장입니다. 실제 구단처럼 홈구장과 떨어져 있습니다.':'1군 엔트리 선수는 홈구장에서 훈련합니다.'} 버스는 원정 경기 피로에 영향을 줍니다(${BUS[busLv()].l}).</p></div></section>`; }
function leadCard(){if(G.unemp)return '';const cl=climateOf(G.user),c=cl.cap,m=G.mgr[G.user],ld=c?leadOf(c):null,adj=leadAdjOf(G.user);
  const band={loose:['bad','느슨함','집중력이 떨어지고 기행이 잦아집니다'],ok:['','보통','큰 영향은 없습니다'],good:['good','알맞음','선수들이 집중하고 분위기가 좋습니다'],rigid:['warn','너무 엄격','경직된 플레이가 나오고 젊은 선수 불만이 쌓입니다']}[cl.band];
    return `<section class="card"><div class="row between"><h2 class="sec">선수단 리더십</h2><span class="pill ${band[0]}">기강 ${cl.S} · ${band[1]}</span></div>
    ${c?`<div class="row" style="flex-wrap:nowrap;gap:10px;align-items:center"><button class="pm" data-a="player" data-v="${c.id}">${avImg(c)}<span><b>${captainTitle(G.user,c)} ${esc(c.name)}</b><i>${posLabel(c)} · ${c.age}세 · ${team(G.user).cap===c.id?'선수단 투표로 선출':'정식 주장 부재 중 현장 대행'}</i></span></button></div>
      <dl class="tsum"><div><dt>리더십 성향</dt><dd>${LEADSTY(ld.str)}</dd></div><div><dt>선수단 영향력</dt><dd>${ld.cha>=14?'큼':ld.cha>=9?'보통':'작음'}</dd></div><div><dt>감독 규율</dt><dd>${m&&m.disc!=null?(m.disc>=65?'엄격':m.disc>=40?'보통':'느슨'):'-'}</dd></div></dl>`:'<p class="small muted">주장이 없습니다. 스프링캠프 때 선수단 투표로 뽑습니다.</p>'}
    <div class="clbar"><i style="left:${cl.S}%"></i><span class="z l">느슨</span><span class="z g">알맞음</span><span class="z r">엄격</span></div>
    <p class="small">${band[2]}.${adj?` 최근 구단 징계로 기강이 ${adj.v>0?'잡혀 있습니다':'흐트러져 있습니다'} · ${dmd(adj.until)}까지`:''}</p>
    <p class="small muted">선수단 기강은 주장과 감독이 관리합니다. 단장이 할 수 있는 일은 세 가지입니다: 규율 성향이 맞는 감독을 고르는 것, 시즌 전에 구단 내규(벌금)를 정하는 것, 그리고 사고가 나면 구단 차원의 징계(벌금·출장 정지)를 정하는 것.</p>${(()=>{ const H=clubChron(G.user).filter(c=>c&&(c.k==='cap'||c.k==='mgr')).slice(-6).reverse(); return H.length?`<div class="small" style="margin:8px 0"><b>리더십 변화</b>${H.map(c=>`<div><span class="muted">${c.y} ${c.d==null?'일자 기록 없음':dsh(c.d)}</span> ${esc(c.t)}</div>`).join('')}</div>`:''; })()}<div class="row"><button class="btn small" data-a="go" data-v="staff:mgr">감독 장악력 보기</button></div></section>`; }
// Match the SVG viewport to the selected lot. Letterboxing a narrow
// viewBox in a wide viewport also exposes plots outside the selected area.
function campBox(svg,box){
  svg.setAttribute('viewBox',box.join(' '));
  svg.style.setProperty('--cp-ratio',String(box[2]/box[3]));
}
function campAfter(){
  const svg=document.querySelector('#campst svg.campus');
  const jump=UI.cpJump;UI.cpJump=null;
  if(!svg)return;
  campBox(svg,UI.cz||[0,0,1000,690]);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)svg.pauseAnimations?.();
  cpMark();
  if(jump){
    // On smaller screens the counts precede the map. Anchor zoom to the drawing, keeping the inspector alongside it.
    const scroll=svg.closest('.ws-scroll'),map=svg.closest('.campst');
    if(scroll&&map)wsTarget(scroll,UI.cz?map:null);
    if(jump==='key'){
      const el=UI.cz?document.querySelector('#cppanel .cpx'):document.querySelector('#cppanel [data-a=cpLocate]');
      if(el)el.focus({preventScroll:true});
    }
  }
}
function campZoomTo(to){ const svg=document.querySelector('#campst svg.campus'); const fr=UI.cz||[0,0,1000,690]; UI.cz=to; if(!svg||matchMedia('(prefers-reduced-motion: reduce)').matches){ render(); return; } const t0=performance.now(); const tgt=to||[0,0,1000,690];
  (function step(t){ const k=Math.min(1,(t-t0)/320), e=1-Math.pow(1-k,3); campBox(svg,fr.map((a,i)=>a+(tgt[i]-a)*e)); if(k<1)requestAnimationFrame(step); else render(); })(t0); }
/* 아이소 지도 클릭 판정: 앞쪽 구역부터, 건물 윤곽(data-hp)을 먼저 보고 바닥(data-poly)을 본다. 다각형이 없으면 data-b 사각형 */
function campInPoly(s,x,y){ const v=s.trim().split(/\s+/).map(t=>t.split(',').map(Number)); let c=false; for(let i=0,j=v.length-1;i<v.length;j=i++){ const [xi,yi]=v[i],[xj,yj]=v[j]; if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c; } return c; }
function campHit(svg,q){ const L=[...svg.querySelectorAll('.plot')].reverse();
  return L.find(x=>x.dataset.hp&&campInPoly(x.dataset.hp,q.x,q.y))||L.find(x=>x.dataset.poly&&campInPoly(x.dataset.poly,q.x,q.y))||L.find(x=>{ if(x.dataset.poly)return false; const [a,b,w,h]=x.dataset.b.split(',').map(Number); return q.x>=a&&q.x<=a+w&&q.y>=b&&q.y<=b+h; }); }
function campClick(e){ const svg=e.target.closest('svg.campus'); if(!svg)return false; const pl=e.target.closest('.cpp')||(UI.cz&&cpNear(svg,e)); if(pl){ cpPick({t:'p',id:+pl.dataset.pid}); return true; }
  const pt=svg.createSVGPoint(); pt.x=e.clientX; pt.y=e.clientY; const q=pt.matrixTransform(svg.getScreenCTM().inverse());
  const g=campHit(svg,q); if(!g)return true;
  if(!UI.cz)campFocusPlot(g,false);
  else cpPick({t:'f',k:g.dataset.k});
  return true;
}
function campFocusPlot(g,keyboard){
  const [a,b,w,h]=g.dataset.b.split(',').map(Number);
  UI.cpSel={t:'f',k:g.dataset.k}; UI.facMsg=null;
  UI.cpJump=keyboard?'key':'map';
  campZoomTo([a-8,b-8,w+16,h+16]);
}
document.addEventListener('click',e=>{ if((UI.tab==='train'||UI.tab==='staff')&&e.target.closest&&e.target.closest('#campst')){ if(campClick(e)){ e.preventDefault(); e.stopPropagation(); } } },true);
function dataPage(){ if(fmOn()&&!UI._smk)return dataFM(); /* PC: FM식 데이터 허브(34b_staff_fm.js) */ const L=anaList(); const E=anaEff(G.user); const M=anaMarket(); const stars=k=>'★'.repeat(k)+'<i class="off">'+'★'.repeat(5-k)+'</i>';
  const pw=r=>anaPow(r)*anaRoleQuality(G.user,r); const last=(G.mail||[]).find(m=>m.from==='전력분석팀');
  const card=(a,mine)=>`<div class="tcard anc" style="cursor:default"><div class="row between" style="flex-wrap:nowrap"><div style="min-width:0">${avImg({persona:'staff',role:'ana',pid:a.id,name:a.name,age:a.age})}<b> ${staffNameLink(a,'analyst')}</b> <span class="small muted" style="white-space:nowrap">${a.age}세</span> <span class="small muted" style="white-space:nowrap">연봉 ${money(a.sal)}</span></div><span class="anstar">${stars(a.skill)}</span></div>
    ${staffBioBox(a,'analyst',mine?G.user:null)}${mine?`<div class="row" style="gap:6px;margin-top:6px">${optRow('anaRole',a.role,Object.entries(AROLE).map(([k,r])=>[k,r.l]),a.id)}${G.day-(a.since??-999)<30?tpill('적응 중',`지금 효과 ${anaNow(a)} / 적응 뒤 ${a.skill} · ${dmd(a.since+30)}까지`,'warn'):''}<span class="small muted">${staffLoyWord(stAttr(a).loy)}</span><button class="btn small" data-a="person" data-v="an:${a.id}">카드</button><button class="btn small danger" data-a="anaFire" data-v="${a.id}" style="margin-left:auto">계약 해지</button></div>`
      :`<p class="small muted" data-hgrp="1" style="margin:6px 0">${AROLE[a.role].l} 전문${a.car?' '+hiI(a.car):''}</p>${stMktInfo(a)}<div class="row" style="gap:6px">${stBidLive(a)?stBidBtns('an',a):`<button class="btn small" data-a="anaHire" data-v="${a.id}:0" >제안 · 연 ${money(a.sal)}</button><button class="btn small" data-a="anaHire" data-v="${a.id}:0.2" >20% 더 · ${money(round5(a.sal*1.2))}</button>`}</div>`}</div>`;
  const it={cur:UI._smk?'mk':'mine',bar:''}; /* 채용 후보는 스태프 시장으로 모았다. 분석 보고는 아래 섹션 */
  const eff=`<dl class="tsum"><div><dt>상대 전력분석</dt><dd>${pw('opp').toFixed(1)} · 실점 억제</dd></div><div><dt>트래킹 데이터</dt><dd>${pw('trk').toFixed(1)} · 평가 오차 ${effWord(1-E.sdm,.2,.1)} 줄임</dd></div><div><dt>영상 분석</dt><dd>${pw('vid').toFixed(1)} · 타격 공략</dd></div></dl>`;
  const minePG=pager('analystOwned',L,innerWidth>=1100?Math.max(cardPageSize(),9):cardPageSize()); /* cafe 12-02: a full analyst team (9) fits one PC page instead of 6 + 3 */
  const body=it.cur==='mk'?`<p class="small muted">${esc(stPrestigeLine())} ${hiI('매달 1일 후보가 일부 바뀝니다. 다른 구단도 같은 후보를 노립니다. '+ST_PRESTIGE_TIP)}</p>${UI._smkFb?'':(()=>{ const f=UI.anF||'all'; return `<div class="chips" style="margin:6px 0">${[['all','전체'],...Object.entries(AROLE).map(([k,v])=>[k,v.l]),['hi','능력 4 이상']].map(([k,l])=>`<button data-a="anF" data-v="${k}" class="${f===k?'on':''}">${l}</button>`).join('')}</div>`; })()}<div class="tgrid">${M.filter(a=>{ const f=UI.anF||'all', q=''; return (!q||a.name.includes(q))&&(f==='all'||(f==='hi'?a.skill>=4:a.role===f)); }).sort((a,b)=>b.skill-a.skill||a.sal-b.sal).map(a=>card(a,false)).join('')}</div>${stOtherView('an')}`
    :it.cur==='rep'?(last?`<div class="eyebrow">${dsh(last.day)} 보고</div><p class="small" style="white-space:pre-line">${esc(last.body)}</p>`:'<p class="small muted">매달 말 보고가 옵니다.</p>')
    :`${eff}<p class="small muted">역할마다 가장 뛰어난 분석원의 능력이 가장 크게, 두 번째는 60%, 세 번째는 30%만 반영됩니다. 새로 오거나 역할을 바꾼 분석원은 30일 동안 절반만 일합니다.</p>${L.length?`<div class="tgrid">${minePG.items.map(a=>card(a,true)).join('')}</div>${minePG.bar}`:'<p class="small muted">분석원이 없습니다.</p>'}
      <details class="analyst-role-help"><summary>역할 설명</summary><div class="list">${Object.entries(AROLE).map(([k,r])=>`<div class="item" style="cursor:default"><span class="nm"><b>${r.l}</b> ${hiI(r.d)}</span></div>`).join('')}</div></details>`;
  if(UI._smk)return body; const rep=last?`<div class="eyebrow">${dsh(last.day)} 보고</div><p class="small" style="white-space:pre-line">${esc(last.body)}</p>`:'<p class="small muted">매달 말 보고가 옵니다.</p>';
  return csec('전력분석·데이터팀',body+smkLink('an','분석원 채용'),`<span class="small muted">연 ${money(anaSal())}</span>`)+csec('분석 보고',rep); }
function scoutTeamPageBody(){ return scoutPage2(()=>fmOn()?scoutFM():csec('스카우트 팀',scoutBody(),`<span class="small muted">${scCount()}/${scoutMax()}</span>`)); } /* PC: FM식 스카우팅 센터(34b_staff_fm.js), 옆 탭은 지역 정보망(33b_scout_map.js) */
/* 예전 '스카우팅' 탭: 드래프트는 영입·계약, 스카우트 팀은 스태프, 해외 스카우트망은 외국인 화면으로 옮겼다 */
function scoutView(){ return transferView(); }

function scoutTeamPage(){return scDraftBar()+scDraftView(scoutTeamPageBody);}
