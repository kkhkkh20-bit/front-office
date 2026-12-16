/* Club pick screens (owner 12-11): a patch or roster-mode start shows that world's names and logos; any other start shows the
   built-in clubs, never the logos of a save that happens to be loaded. */
function pickWorld(){ return (UI.patchStart||UI.rsStart)&&UI.world&&UI.world.teams?UI.world:null; }
function pickTeam(tid){ const w=pickWorld(); return (w&&w.teams[tid])||TEAM_DEF[tid]||pickNew(tid); }
/* league16 scenario (12-14): a planned new club exists only in the pick screen's plan (scnPicks().league16 list) until the game starts */
function pickNew(tid){ const P=UI.scn&&UI.world&&UI.world.scnPick&&UI.world.scnPick[UI.scn], c=P&&P.list&&P.list.find(x=>x.tid===tid&&x.nw); return c?c.nw:null; }
/* ===== 구단 고르기 비교표 (owner 12-08) =====
   Every number comes from the built world: last season (preview.prev/w/l), the analysts' projection (proj), money from fdFin (fin: expected
   income I, parent support limit sup, available avail, cap) and the first-year budget room (room), and clubCmpOf (engine 15_newgame: expected
   average attendance, popularity, fan mood, channel subscribers, operating costs). A column whose value is the same for every club is left out
   (e.g. popularity is equal for all clubs in a new league). Rows pick the club like the cards (data-a="start"). */
function cmpEok(v){ return v==null?'-':`${Math.round(v/100).toLocaleString()}억`; }
function cmpMan(v){ return v==null?'-':v>=10000?`${(v/10000).toFixed(1)}만`:v.toLocaleString(); }
/* The file's completed season and the game's preseason estimate are different facts.
   Persist only the presentation. Never sort the world itself or alter its draft order. */
let rsRankPref='';
try{ rsRankPref=localStorage.getItem('fo-roster-rank')||''; }catch(e){}
function rsFileRanks(){ const w=UI.world; return !!(UI.rsStart&&w?.rosterSet&&!w.rosterSet.defaultRanks&&UI.rsStart.fileRanks); }
function rsRankKey(){ return UI.rsStart&&rsFileRanks()&&rsRankPref!=='proj'?'prev':'proj'; }
function rsPickOrder(a,b){ const k=rsRankKey(); return a[k]-b[k]||a.tid-b.tid; }
function rsRankLabel(k){
  if(!UI.rsStart||!UI.world?.year)return k==='prev'?'지난 시즌':'예상';
  return k==='prev'?(UI.world.year-1)+(rsFileRanks()?' 정규':' 기본'):UI.world.year+' 예상';
}
function rsDraftRank(x){
  if(UI.rsStart&&x.rsPick1)return x.rsPick1;
  const i=UI.rsStart&&UI.world?.rosterSet?.order?.indexOf(x.tid);
  return Number.isInteger(i)&&i>=0?i+1:dr1Of(x.prev);
}
function rsDraftHint(x){
  if(!UI.rsStart)return `지난 시즌 ${x.prev}위의 역순`;
  return UI.world?.rosterSet?.order?'로스터에 지정한 순서':'지난 시즌 최종 순위의 역순';
}
function rsExplainRanks(w){
  const rows=(w.previewTake||[]).filter(x=>x.rsPower).sort(rsPickOrder);
  if(!rows.length)return '';
  return `<details class="rs-power small"><summary>예상 순위가 다른 이유 · 구단별 전력 보기</summary>
    <p>주전 타격 40%, 수비 15%, 투수 45%로 종합 순위를 정합니다. 투수 점수는 선발 65%, 불펜 35%입니다.</p>
    <p>예상 순위에서는 외국인 빈자리를 평균으로 채웁니다. 국내 1군에서 타자 100타석, 투수 30이닝 미만이면 평균 외국인과의 전력 차이를 절반만 반영합니다.</p>
    <div class="tw" tabindex="0" aria-label="구단별 순위와 보정한 선수"><table class="tbl"><thead><tr><th>구단</th><th>타격</th><th>수비</th><th>선발</th><th>불펜</th><th>종합</th><th>예상</th><th>실적 부족으로 보정한 선수</th></tr></thead>
    <tbody>${rows.map(x=>`<tr><td>${esc(tnick(w.teams[x.tid]))}</td>${x.rsPower.ranks.map(n=>`<td>${n}위</td>`).join('')}<td><b>${x.proj}위</b></td><td>${esc(x.rsPower.newcomers.join(' · ')||'없음')}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function rsPickIntro(){
  const w=UI.world, last=w.year-1, source=rsFileRanks(), k=rsRankKey();
  const title=UI.rs?.preview?.title||UI.rs?.file||w.rosterSet?.title||'로스터';
  const origin=source?last+'년 정규 순위는 로스터에 기록된 성적입니다.':last+'년 순위가 파일에 없어 게임 기본 순위를 표시합니다.';
  const sort=source?`<div class="seg itabs" role="group" aria-label="구단 정렬">${['prev','proj'].map(v=>`<button data-a="rsRankSort" data-v="${v}" class="${v===k?'on':''}" aria-pressed="${v===k}">${v==='prev'?last+' 순위순':w.year+' 예상순'}</button>`).join('')}</div>`:'';
  return `<div class="rs-pick-intro">
    <div class="row between"><b>${esc(title)}${w.rosterSet?.ver?' · v'+esc(w.rosterSet.ver):''}</b>${sort}</div>
    <p class="small muted">${origin} ${w.year}년 예상은 게임이 선수단 전력으로 계산합니다.
      ${hiI('등록한 감독과 외국인 선수를 이어받습니다. 빈 외국인 자리는 평균 전력으로 가정합니다. 예상 1~3위는 쉬움, 4~7위는 보통, 8~10위는 어려움입니다.')}</p>
    ${rsExplainRanks(w)}
    ${UI.rs?.temp?'<p class="small warn">저장 공간을 사용할 수 없어 이번 방문 동안만 보관합니다.</p>':''}
  </div>`;
}
function clubCmpCols(fd,fin){ const C=[
  !fd&&{k:'prev',l:rsRankLabel('prev'),v:x=>x.prev,s:x=>`${x.prev}위`,lo:1,tip:UI.rsStart?(rsFileRanks()?'로스터에 입력한 정규시즌 순위':'파일에 순위가 없어 게임에서 정한 순위'):'지난 시즌 순위'},
  !fd&&{k:'proj',l:rsRankLabel('proj'),v:x=>x.proj,s:x=>`${x.proj}위`,lo:1,tip:UI.rsStart?'선수단 전력으로 계산한 시즌 전 예상 순위':'전력분석팀 예상 순위'},
  {k:'bud',l:'연간 예산',v:x=>{ const f=fin(x); return (f.I||0)+(f.sup||0); },s:x=>{ const f=fin(x); return cmpEok((f.I||0)+(f.sup||0)); },tip:'예상 수입 + 모기업 지원 한도(1년)'},
  fd?{k:'room',l:'연봉 여유',v:x=>{ const f=fin(x); return (f.avail||0)-(f.cap||0); },s:x=>{ const f=fin(x), d=(f.avail||0)-(f.cap||0); return `${d>=0?'+':'-'}${cmpEok(Math.abs(d))}`; },tip:'샐러리캡까지 채웠을 때 남거나 모자라는 돈'}
    :{k:'room',l:'연봉 여유',v:x=>x.room,s:x=>x.room==null?'-':x.room<0?`-${cmpEok(-x.room)}`:`+${cmpEok(x.room)}`,tip:'첫해 예산 여유(구단주 지원 목표 기준)'},
  {k:'ops',l:'운영비',v:x=>x.cmp&&x.cmp.ops,s:x=>cmpEok(x.cmp&&x.cmp.ops),lo:1,tip:'선수 연봉 밖 1년 운영 지출(구단 운영·스카우트·마케팅·시설 유지 등)'},
  {k:'att',l:'평균 관중',v:x=>x.cmp&&x.cmp.att,s:x=>x.cmp?`${cmpMan(x.cmp.att)}명`:'-',tip:'올해 일정·구장·시장으로 본 홈경기 평균 관중 예상'},
  {k:'seat',l:'좌석',v:x=>x.cmp&&x.cmp.seats,s:x=>x.cmp?cmpMan(x.cmp.seats):'-',tip:'홈구장 좌석 수'},
  {k:'pop',l:'구단 인기',v:x=>x.cmp&&x.cmp.pop,s:x=>x.cmp?String(x.cmp.pop):'-',tip:'구단 인기(100 = 리그 보통)'},
  {k:'fan',l:'팬 여론',v:x=>x.cmp&&x.cmp.fan,s:x=>x.cmp?String(x.cmp.fan):'-',tip:'취임 때 팬 여론'},
  {k:'sub',l:'채널 구독자',v:x=>x.cmp&&x.cmp.sub,s:x=>x.cmp?cmpMan(x.cmp.sub):'-',tip:'구단 공식 채널 구독자(시작 값)'}].filter(Boolean);
  return C; }
/* columns where clubs differ; best value per column is marked */
function clubCmpUse(L,cols){ return cols.filter(c=>{ const V=L.map(c.v).filter(v=>v!=null); return V.length&&new Set(V).size>1; }); }
function clubCmpTable(L,fd,fin){ if(!L?.length||fd&&!L.some(x=>x.cmp||x.fin))return ''; const cols=clubCmpUse(L,clubCmpCols(fd,fin)); if(!cols.length)return '';
  const best=cols.map(c=>{ const V=L.map(c.v).filter(v=>v!=null); return c.lo?Math.min(...V):Math.max(...V); }); const open=!UI.tpCmpOff;
  const rs=!!UI.rsStart&&!fd;
  return `<details class="tpcmp${rs?' rs-comparison':''}"${open?' open':''} ontoggle="UI.tpCmpOff=!this.open"><summary><b>구단 비교표</b>${fd?'':'<span class="small">구단명을 누르면 선수단을 볼 수 있습니다.</span>'}${rs?'':`<span class="small muted">${cols.map(c=>c.l).join(' · ')}</span>`}</summary>
    ${rs?`<button class="lnk rs-more-cols" data-a="rsRankMore" aria-pressed="${!!UI.rsStart.allCols}">${UI.rsStart.allCols?'순위만 보기':'예산·구장까지 보기'}</button>`:''}
    <div class="tw tpcmp-w${rs&&!UI.rsStart.allCols?' rs-compact':''}"><table class="tpcmp-t"><thead><tr><th>구단</th>${cols.map(c=>`<th${rs&&rsRankKey()===c.k?' aria-sort="ascending"':''} title="${esc(c.tip)}">${c.l}</th>`).join('')}<th></th></tr></thead><tbody>${L.map(x=>`<tr${UI.fdTid===x.tid?' class="on"':''}><td class="tpcmp-n">${fd?'':`<button class="tp-club" data-a="tpSquad" data-v="${x.tid}" aria-label="${esc(tnick(pickTeam(x.tid)))} 선수단 보기">` }${badge(x.tid,18,pickWorld())} <b>${esc(tnick(pickTeam(x.tid)))}</b>${fd?'':'<span aria-hidden="true">›</span></button>'}</td>${cols.map((c,i)=>`<td class="num${c.v(x)===best[i]?' top':''}">${c.s(x)}</td>`).join('')}<td><button class="btn small" data-a="start" data-v="${x.tid}">선택</button></td></tr>`).join('')}</tbody></table></div>
    ${rs?'':'<p class="small muted">모두 시작 리그에서 계산한 값입니다. 모든 구단이 같은 값인 항목(새 리그의 인기·여론 등)은 표에서 뺐습니다. 굵은 칸이 그 항목 1위입니다.</p>'}</details>`; }
/* 창단: money with the picked founding slot's support change and starting cash (same as the founding cards) */
function cmpFdAdj(x){ const f=x.fin||{}, A=UI.fdPk&&typeof FD_SLOT!=='undefined'?fdSlotA(UI.fdPk,!!UI.fdStr):null; if(!A)return f; const ds=TEAM_DEF[x.tid].indie?0:Math.round((f.sup||0)*A.d); return {...f,sup:(f.sup||0)+ds,avail:(f.avail||0)+ds,cash:A.cash}; }
/* the picked club against the league on the GM profile step: each value with its league rank */
function clubCmpCard(tid){ const W=UI.world; if(!W||!W.preview)return ''; const fd=UI.smode!=='take', L=fd?W.preview:(UI.shuffleS&&UI.shufflePreview?.rows||W.previewTake||W.preview); const x=L.find(y=>y.tid===tid); if(!x)return '';
  const fin=fd?cmpFdAdj:(y=>y.fin||{}); const cols=clubCmpUse(L,clubCmpCols(fd,fin)); if(!cols.length)return '';
  const rk=c=>{ const V=L.map(c.v).filter(v=>v!=null).sort((a,b)=>c.lo?a-b:b-a); const v=c.v(x); return v==null?null:V.indexOf(v)+1; };
  return `<section class="card tpcmp-me"><h2 class="sec">${badge(tid,20,pickWorld())} ${esc(tfull(pickTeam(tid)))} 한눈에 보기</h2><div class="tpcmp-g">${cols.map(c=>{ const r=rk(c); return `<span title="${esc(c.tip)}"><i>${c.l}</i><b>${c.s(x)}</b>${r&&!['prev','proj'].includes(c.k)?`<em>리그 ${r}위</em>`:''}</span>`; }).join('')}</div>${fd&&UI.fdPk?`<p class="small muted">돈은 고른 창단 ${UI.fdPk}순위 조건을 반영한 값입니다.</p>`:''}</section>`; }

/* Appointment only. Read the pick world, never the save currently loaded in G. */
function takeSquadRows(world,x){
  const players=world.players||{};
  const pool=x.pickIds?x.pickIds.map(id=>players[id]).filter(Boolean):
    Object.values(players).filter(p=>p.team===x.tid&&!(p.joinY>world.year));
  const year=world.winS?world.year:world.year-1;
  return pool.filter(p=>!p.foreign||world.winS||UI.rsStart||UI.patchStart).map(p=>{
    const h=p.hist?.length?seasonTotal(p,year,'1군',true):null;
    const rate=p.isP?(h?.outs?pRate(h).era:null):(h?.ab?bRate(h).ops:null);
    const line=!Number.isFinite(rate)?'–':p.isP?rate.toFixed(2):rate.toFixed(3).replace(/^0\./,'.');
    return {p,games:h?.g||0,line,star:x.top.some(q=>q.id===p.id)};
  }).sort((a,b)=>b.star-a.star||b.games-a.games||b.p.sal-a.p.sal||a.p.id-b.p.id);
}
// Only locally decoded roster photos from the pending start may reach a CSS URL.
function rsPickPark(tid){
  const world=pickWorld(), team=world?.teams?.[tid];
  if(!team||UI.smode!=='take')return null;
  const image=patchImage('park:'+tid,world);
  if(!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(image))return null;
  return {image,name:team.stad?.name||STAD_NM[tid]||'홈구장'};
}
function rsSquadPark(tid){
  const dialog=LIST_SHEET.dialog, park=rsPickPark(tid);
  dialog.classList.toggle('has-park',!!park);
  if(park)dialog.style.setProperty('--rs-park','url("'+park.image+'")');
  else dialog.style.removeProperty('--rs-park');
}
function takeSquadBody(world,x,pit){
  const park=rsPickPark(x.tid);
  const rows=takeSquadRows(world,x), teamName=esc(tfull(pickTeam(x.tid)));
  const roster=rows.filter(({p})=>!!p.isP===pit);
  const rank=UI.weakS?nTeams():x.proj;
  const year=world.winS?world.year:world.year-1;
  const strengths=list=>list.map(([k,r])=>esc(SLK[k]||k)+' '+r+'위').join(' · ');
  const tabs=[false,true].map((v,i)=>`<button class="btn" data-cpick="part" data-v="${i}" aria-pressed="${v===pit}">${v?'투수':'야수'} ${rows.filter(({p})=>!!p.isP===v).length}</button>`).join('');
  return `<div class="tp-squad-head"><button class="btn" data-cpick="club" data-v="-1" aria-label="이전 구단">‹</button>
    <strong>${badge(x.tid,30,pickWorld())} <span>${teamName}${park?`<small>${esc(park.name)}</small>`:''}</span></strong><button class="btn" data-cpick="club" data-v="1" aria-label="다음 구단">›</button></div>
    <div class="tp-overview"><b>${rsRankLabel('proj')} ${rank}위</b><span>${rsRankLabel('prev')} ${x.prev}위</span><span>신인 ${rsDraftRank(x)}순위</span></div>
    ${UI.weakS?'<p class="small warn">꼴찌 시작 적용 전 명단입니다. 취임할 때 선수 구성이 달라집니다.</p>':`<div class="tp-strength"><span>강점 <b>${strengths(x.best)}</b></span><span>약점 <b>${strengths(x.worst)}</b></span></div>`}
    ${rsSquadHeritage(x.tid)}
    <div class="tp-parts">${tabs}</div>
    <div class="tp-players" tabindex="0" role="region" aria-label="${teamName} ${pit?'투수':'야수'} 명단">
      <table><thead><tr><th>선수</th><th>나이</th><th>경기</th><th>${pit?'ERA':'OPS'}</th><th>연봉</th></tr></thead>
      <tbody>${roster.map(({p,games,line,star})=>`<tr><td><b>${esc(p.name)}</b><small>${esc(posLabel(p))}${star?' · 간판':''}${p.ys?' · 육성':''}${p.foreign?' · 외국인':''}</small></td><td>${p.age}</td><td>${games||'–'}</td><td>${line}</td><td>${p.sal==null?'–':money(p.sal)}</td></tr>`).join('')||'<tr><td colspan="5">등록된 선수가 없습니다.</td></tr>'}</tbody></table>
    </div>
    <div class="tp-squad-foot"><small>${year}년 1군 성적</small><button class="btn primary" data-cpick="choose" data-v="${x.tid}">이 구단 선택</button></div>`;
}
function tpSquad(v,button){
  if(!UI.world||UI.smode!=='take')return;
  const W=UI.world, world=W.win&&!UI.patchStart&&!UI.rsStart?W.win:W;
  const clubs=[...(UI.shuffleS?UI.shufflePreview.rows:W.previewTake||W.preview)].sort(rsPickOrder);
  let index=clubs.findIndex(x=>x.tid===+v),pit=false;
  if(index<0)return;
  const body=()=>takeSquadBody(world,clubs[index],pit);
  listSheetOpen('구단 정보 · 선수단',body(),(action,value)=>{
    if(UI.world!==W)return listSheetClose();
    if(action==='choose'){
      listSheetClose();
      A.start(String(clubs[index].tid));
      return;
    }
    if(action==='part')pit=value==='1';
    if(action==='club')index=(index+Number(value)+clubs.length)%clubs.length;
    listSheetBody(body());
    if(action==='club')rsSquadPark(clubs[index].tid);
  },()=>button);
  LIST_SHEET.dialog.classList.add('tp-squad');
  rsSquadPark(clubs[index].tid);
}
