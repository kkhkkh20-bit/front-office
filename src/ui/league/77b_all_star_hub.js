/* ===== 올스타 화면(cafe 12-02 "올스타전을 좀 더 재미있게 관전"): 리그 > 올스타 =====
   명단(자리·구단·시즌 기록·팬 투표 순위, 다른 구단 선수도 선수 화면으로) · 홈런 더비 대진(93c v2, 옛 4명 결과도) · 올스타전(점수·이닝·MVP·박스·중계) · 역대.
   Read-only: no state writes except the lent broadcast record (non-enumerable keys, removed on close like the ladder broadcast 07_uladder_cast). */
function asgHubYears(){ const now=G.cal?.y===G.year&&Number.isFinite(G.cal?.asg)?[G.year]:[]; return [...new Set([...now,...Object.keys(G.allStars||{}),...Object.keys(G.asVote||{})].map(Number).filter(Number.isFinite))].sort((a,b)=>b-a); }
const asgHubLine=(p,y,x)=>{ if(y===G.year&&p){ const h=seasonTotal(p,y,'1군'); if(h)return statLine(h,p); } return x.line||''; };
/* the stored record is watchable while every player in it is still in the world (old seasons lose retirees) */
function asgCanWatch(A){ const r=A&&A.game&&A.game.rec; if(!r||!Array.isArray(r.pbp)||!r.pbp.length)return false; for(const sd of ['h','a'])for(const k of ['bat','pit'])for(const q of (r.box&&r.box[sd]&&r.box[sd][k])||[])if(!G.players[q.id])return false; return true; }
function asgHubRoster(A,y){ const side=s=>{ const L=asgSortRoster(A.teams[s]||[]);
    return `<section class="card asgh-side"><div class="row between"><h2 class="sec">${esc(asgSideName(s,y))} 올스타</h2><span class="small muted">${L.length}명</span></div><div class="tw"><table class="sqt asgh-t"><thead><tr><th>자리</th><th>선수</th><th>시즌 기록</th><th>팬 투표</th></tr></thead><tbody>${L.map(x=>{ const p=G.players[x.id];
      return `<tr class="${x.starter?'b12':''}${asgMine(x.t,y)?' me':''}"><td>${asgSlotName(x.slot)}${x.starter?'<i class="asgh-st" title="베스트12">★</i>':''}</td><td>${asgWho(x.id,x.name,x.t,y)}</td><td class="asgh-ln">${esc(asgHubLine(p,y,x))}</td><td class="num">${x.fr!=null?`${esc(asgSlotName(x.fk||x.slot))} ${x.fr}위`:'-'}</td></tr>`; }).join('')}</tbody></table></div></section>`; };
  return `<div class="asgh-sq">${ASG_SIDES.map(side).join('')}</div>`; }
function asgHubDuel(D,H,y){ const nm=id=>H.L.find(x=>x[0]===id)||[id,'',null], row=(id,n,m,so)=>{ const x=nm(id); return `<div class="hrd-r${D[6]===id?' win':''}${asgMine(x[2],y)?' me':''}">${asgWho(id,x[1],x[2],y)}<b class="num">${n}</b><em class="num">${m?m+'m':'-'}</em>${D[7]?`<i class="num" title="스윙오프">${so}</i>`:''}</div>`; };
  return `<div class="hrd-m">${row(D[0],D[1],D[2],D[8])}${row(D[3],D[4],D[5],D[9])}</div>`; }
function asgHubDerby(A,y){ const H=A.hrd;
  if(!H&&A.hrdNo)return `<section class="card"><div class="row between"><h2 class="sec">홈런 더비</h2><span class="small muted">${A.event!=null?dmd(A.event):''}</span></div><p class="small">올해 홈런 더비는 열리지 않았습니다.</p></section>`; /* QC 12-18 */
  if(!H&&y<G.year)return '<section class="card"><h2 class="sec">홈런 더비</h2><p class="small muted">이 시즌의 홈런 더비 기록은 남아 있지 않습니다.</p></section>';
  if(!H){ const P=hrdPick(A,Math.max(G.day,A.event??G.day)); return `<section class="card"><div class="row between"><h2 class="sec">홈런 더비 참가 예정</h2><span class="small muted">${A.event!=null?dmd(A.event):''}</span></div>${P.length?`<div class="tw"><table class="sqt asgh-t"><thead><tr><th>시드</th><th>선수</th><th>시즌 홈런</th></tr></thead><tbody>${P.map((p,i)=>`<tr class="${asgMine(p.team,y)?'me':''}"><td class="num">${i+1}</td><td>${asgWho(p.id,p.name,p.team,y)}</td><td class="num">${hrdSeasonHr(p,y)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">명단이 확정되면 시즌 홈런 상위 타자가 나옵니다.</p>'}</section>`; }
  const w=H.L.find(x=>x[0]===H.w)||[];
  if(H.v!==2)return `<section class="card"><h2 class="sec">홈런 더비 <span class="pill good">우승 ${esc(w[1]||'')}</span></h2><div class="asg-hrd">${H.L.map(x=>`<div class="asg-hr${x[0]===H.w?' win':''}">${asgWho(x[0],x[1],x[2],y)}<span class="num">예선 ${x[3]}${x[4]!=null?` · 결승 ${x[4]}`:''}</span></div>`).join('')}</div></section>`;
  const R=H.rd.length, lab=['8강','4강','결승'].slice(3-R), far=H.far&&H.L.find(x=>x[0]===H.far[0]);
  return `<section class="card asgh-hrd"><div class="row between wrapr"><h2 class="sec">홈런 더비 ${hiI('시즌 홈런 상위 타자들이 대진표로 겨룹니다. 타자마다 아웃 7개, 같으면 세 번씩 치는 스윙오프. 숫자는 홈런 수와 최장 비거리.')}</h2><span class="asgh-win">${asgWho(H.w,w[1],w[2],y)} <b class="pill good">우승</b>${far?` <span class="small muted">최장 ${H.far[1]}m ${esc(far[1])}</span>`:''}</span></div>
    <div class="hrd-br" style="--hrd-n:${R}">${H.rd.map((row,i)=>`<div class="hrd-col"><div class="eyebrow">${lab[i]}</div><div class="hrd-ms">${row.map(D=>asgHubDuel(D,H,y)).join('')}</div></div>`).join('')}</div></section>`; }
function asgHubBox(bx,k,lab,y){ const s=bx&&bx[k]; if(!s)return ''; const B=s.bat.filter(r=>r.ab||r.bb||r.hbp||r.rbi||r.r||r.sb);
  return `<div class="asgh-bx"><div class="eyebrow">${lab}</div><div class="tw"><table class="sqt asg-bx"><thead><tr><th>타자</th><th>타수</th><th>안타</th><th>홈런</th><th>타점</th></tr></thead><tbody>${B.map(r=>`<tr><td>${asgWho(r.id,r.n,r.t,y)}</td><td class="num">${r.ab||0}</td><td class="num">${r.h||0}</td><td class="num">${r.hr||0}</td><td class="num">${r.rbi||0}</td></tr>`).join('')}</tbody></table><table class="sqt asg-bx"><thead><tr><th>투수</th><th>이닝</th><th>실점</th><th>삼진</th><th></th></tr></thead><tbody>${s.pit.map(r=>`<tr><td>${asgWho(r.id,r.n,r.t,y)}</td><td class="num">${ipStr(r.outs||0)}</td><td class="num">${r.r??r.er??0}</td><td class="num">${r.so||0}</td><td>${esc(r.d||'')}</td></tr>`).join('')}</tbody></table></div></div>`; }
function asgHubLineScore(g){ const L=g.line; if(!L||!Array.isArray(L.h)||!Array.isArray(L.a))return ''; const n=Math.max(9,L.h.length,L.a.length), c=(arr,i)=>arr[i]==null?'':arr[i];
  return `<div class="tw"><table class="sqt asgh-ls"><thead><tr><th></th>${Array.from({length:n},(_,i)=>`<th>${i+1}</th>`).join('')}<th>R</th></tr></thead><tbody><tr><td>${esc(asgGN(g,'드림'))}</td>${Array.from({length:n},(_,i)=>`<td class="num">${c(L.a,i)}</td>`).join('')}<td class="num"><b>${g.as}</b></td></tr><tr><td>${esc(asgGN(g,'나눔'))}</td>${Array.from({length:n},(_,i)=>`<td class="num">${c(L.h,i)}</td>`).join('')}<td class="num"><b>${g.hs}</b></td></tr></tbody></table></div>`; }
function asgHubFields(A,y){
  return `<div class="award-old">${awardSwitcher('asg')}</div><div class="league-event-grid">${ASG_SIDES.map(k=>asgField(k,A.teams[k]||[],y)).join('')}</div>`;
}
function asgHubGame(A,y){ const g=A.game;
  if(!g)return `<p class="small muted">${A.event!=null?dmd(A.event)+' ':''}${esc(asgEventStatus(A))}</p>${asgHubFields(A,y)}`;
  const m=g.mvp;
  return `<section class="card asgh-g"><div class="row between wrapr"><h2 class="sec">올스타전 <span class="asg-sc num">${esc(asgGN(g,'나눔'))} ${g.hs} : ${g.as} ${esc(asgGN(g,'드림'))}</span> <span class="pill">${g.win?esc(asgGN(g,g.win))+' 승리':'무승부'}</span></h2></div>${asgHubLineScore(g)}${m?`<p class="asg-mvp"><b class="gm-mvp">MVP</b> ${asgWho(m.id,m.n,m.t,y)} <span class="muted">${esc(asgGN(g,m.side))} · ${esc(m.line)}</span></p>`:''}${g.box?`<div class="asg-bxs">${asgHubBox(g.box,'a',esc(asgGN(g,'드림')),y)}${asgHubBox(g.box,'h',esc(asgGN(g,'나눔')),y)}</div>`:''}</section>`; }
function asgHubHist(){ const ys=Object.keys(G.allStars||{}).map(Number).filter(Number.isFinite).sort((a,b)=>b-a); if(!ys.length)return '<p class="small muted">첫 올스타 행사가 끝나면 해마다 쌓입니다.</p>';
  const nm=x=>x?`${esc(x[1]||x.n||'')}`:'-';
  return `<section class="card"><div class="tw"><table class="sqt asgh-t asgh-h"><thead><tr><th>연도</th><th>올스타전</th><th>MVP</th><th>홈런 더비</th></tr></thead><tbody>${ys.map(y=>{ const S=G.allStars[y], g=S.game, H=S.hrd, w=H&&H.L.find(x=>x[0]===H.w);
    return `<tr><td><button class="lnk" data-a="asgHubY" data-v="${y}">${y}</button></td><td class="num">${g?`${esc(asgGN(g,'나눔'))} ${g.hs} : ${g.as} ${esc(asgGN(g,'드림'))}`:'-'}</td><td>${g&&g.mvp?asgWho(g.mvp.id,g.mvp.n,g.mvp.t,y):'-'}</td><td>${w?asgWho(w[0],w[1],w[2],y):S.hrdNo?'미개최':'-'}</td></tr>`; }).join('')}</tbody></table></div></section>`; }
function asgHubView(){ const ys=asgHubYears(), y=ys.includes(+UI.asgY)?+UI.asgY:ys[0], A=y!=null&&G.allStars?G.allStars[y]:null;
  const it=inTabs('asgh',[['roster','명단'],['lineup','라인업'],['hrd','홈런 더비'],['game','올스타전'],['hist','역대']],'roster');
  const chips=ys.length>1?`<span class="chips">${ys.slice(0,5).concat(ys.slice(0,5).includes(y)?[]:[y]).map(v=>`<button data-a="asgHubY" data-v="${v}" class="${v===y?'on':''}">${v}</button>`).join('')}</span>`:'';
  const watch=A&&asgCanWatch(A)?`<button class="btn primary small" data-a="asgWatch" data-v="${y}">올스타전 중계</button>`:'';
  const head=`<div class="row between wrapr asgh-top"><div class="row wrapr"><b>${y!=null?y+' ':''}${esc(asgVs(A&&A.lg))} 올스타</b>${A?`<span class="small muted">${A.event!=null?dmd(A.event)+' · ':''}${esc(asgEventStatus(A))}</span>`:''}</div><div class="row wrapr">${chips}${watch}</div></div>`;
  let body;
  if(it.cur==='hist')body=asgHubHist();
  else if(!A)body=`<section class="card"><p class="small muted">${G.cal&&G.cal.asg?dmd(G.cal.asg-14)+'에 ':''}명단을 발표합니다. 팬 투표 중간 발표는 리그 뉴스에서 볼 수 있습니다.</p></section>`;
  else body=it.cur==='lineup'?asgHubFields(A,y):it.cur==='hrd'?asgHubDerby(A,y):it.cur==='game'?asgHubGame(A,y):asgHubRoster(A,y);
  return `<div class="asgh ws-own">${head}<div class="no-hoist asgh-nav">${it.bar}</div><div class="asgh-body">${body}</div></div>`; }
/* ---- 올스타전 중계: 저장된 경기 기록을 보는 동안만 빌려 둔다(저장·목록에 안 보이는 키) ---- */
const ASGC={lent:null};
function asgCastTeam(side,y){ const n=G.teams.length, host=G.teams[((y|0)+(side==='나눔'?0:1))%n]||G.teams[0], t=JSON.parse(JSON.stringify(host));
  const nm=asgSideName(side,y); t.id='asg:'+side; t.disp=nm+' 올스타'; t.abbr=nm===side?side:String(nm).replace(/\s*리그$/,'').slice(0,3); /* stage 7: league names in league-vs-league games */ t.logo=Object.assign({},t.logo||{},{c1:side==='나눔'?'#c8102e':'#0b4ea2',c2:'#ffffff',c3:side==='나눔'?'#5a0a16':'#06244d',code:side}); delete t.logo.img; return t; }
function asgCastBack(){ const X=ASGC.lent; ASGC.lent=null; if(!X||!X.G)return; const W=X.G, own=(o,k)=>{ const d=o&&Object.getOwnPropertyDescriptor(o,k); return d&&!d.enumerable; };
  if(own(W.games,'asg'))delete W.games.asg; for(const s of ASG_SIDES)if(own(W.teams,'asg:'+s))delete W.teams['asg:'+s]; }
function asgCastLend(A){ asgCastBack(); const def=(o,k,v)=>Object.defineProperty(o,k,{value:v,enumerable:false,configurable:true,writable:true}), rec=JSON.parse(JSON.stringify(A.game.rec));
  def(G.games,'asg',rec); for(const s of ASG_SIDES)def(G.teams,'asg:'+s,asgCastTeam(s,A.y)); ASGC.lent={G}; return rec; }
Object.assign(A,{
  asgHub(v){ if(v)UI.asgY=+v; try{ closeSheets(); }catch(e){} UI.mail=null; A.go('league:asg'); },
  asgHubY(v){ const y=+v; if(!asgHubYears().includes(y))return; UI.asgY=y; if(UI.it?.asgh==='hist')UI.it.asgh=G.allStars?.[y]?.game?'game':'roster'; render(); },
  asgWatch(v){ const y=+v||G.year, S=(G.allStars||{})[y]; if(!asgCanWatch(S)){ toast('올스타전 중계 기록이 없습니다.'); return; }
    if(UI.cast)A.castClose(true); try{ closeSheets(); }catch(e){} UI.mail=null; asgCastLend(S);
    UI.sheet=null; UI.posSheet=null; UI.game=null; UI.menu=false; UI.castRet=null; UI.tab='league'; UI.lseg='asg'; UI.asgY=y;
    UI.cast={g:'asg',k:0,play:true,pre:1,spd:UI.castSpd||castDef().spd,mode:castDef().mode,hold:0,asg:y}; render(); }
});
