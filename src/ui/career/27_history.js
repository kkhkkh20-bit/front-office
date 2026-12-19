/* ---------- 역사·시상 ---------- */
function histView(){
  const ys=[...new Set([...Object.keys(G.awards||{}),...Object.keys(G.psMvp||{}),...awardHistoryRows().filter(r=>r.ps).map(r=>r.y)].map(Number).filter(Number.isInteger))].sort((a,b)=>b-a); const y=ys.includes(+UI.hy)?+UI.hy:ys[0];
  const A=y?(G.awards||{})[y]:null;
  const ggName=k=>k.startsWith('OF')?'외야수':k==='P'?'투수':POSK[k];
  const race=G.sea&&G.sea.y===G.year&&!(G.awards||{})[G.year]?awbRace(G.year):''; /* 시즌 중 MVP 레이스·신인왕 경쟁 */
  const aw2=race+(y?`<div class="chips">${ys.map(v=>`<button data-a="hy" data-v="${v}" class="${v===y?'on':''}">${v}</button>`).join('')}</div>${A?awBoard(A,y):awbPS(y)}`:race?'':'<p class="small muted">첫 시즌이 끝나면 시상 결과가 쌓입니다.</p>'); /* 시상 보드(45b_award_board) */
  const all=careerBoard(); /* 현역·FA·무적·해외·은퇴를 한 기준으로(검수 11-09zp) */ const open=x=>G.players[x.id]||(G.arch&&G.arch[x.id]);
  const board=(label,f,fmt,flt)=>`<div class="ldr"><div class="eyebrow">${label}</div>${all.filter(flt||(()=>true)).sort((a,b)=>f(b)-f(a)).slice(0,8).map((x,i)=>`<div class="ldr-r"><i>${i+1}</i><span>${open(x)?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.dn||x.name)}</button>`:esc(x.dn||x.name)} <span class="small muted">${x.act?tshort(x.t):x.lab}</span></span><b class="num">${fmt(f(x))}</b></div>`).join('')}</div>`;
  const hof=hofList();
  const champs=G.history.filter(h=>h.champ===G.user&&finCurrentSeason(G.user,h.y)).map(h=>h.y);
  const hv=inTabs('histv',[['sum','지난 시즌'],['lore','시작 전 구단 역사'],['aw','시상'],['awhist','시상·올스타 역대'],['tro','우승 트로피'],['ret','영구결번'],['events','올스타·라이벌'],['inc','사건·징계'],['ldr','통산 순위'],['hof','명예의 전당'],['teams','구단 역대'],['champs','우승팀'],['psrec','포스트시즌 기록'],['mgrs','역대 감독'],['mile','기록 도전'],['grec','한 경기 기록'],['abroad','해외파'],['book','리그 연감'],...(typeof rsPastHas==='function'&&rsPastHas()?[['past','은퇴 인물·옛 구단']]:[])],'sum'); /* 12-19 stage d (72x_roster_past): only when the roster file had the sheets */
  if(hv.cur==='past')return hv.bar+rsPastRoom();
  if(hv.cur==='lore')return hv.bar+clubLoreRoom();
  if(hv.cur==='book')return hv.bar+yearbookView();
  if(hv.cur==='teams')return hv.bar+teamAllTimeView();
  if(hv.cur==='champs')return hv.bar+champTeamsView();
  if(hv.cur==='psrec')return hv.bar+psRecView();
  if(hv.cur==='awhist')return hv.bar+awardHistView();
  if(hv.cur==='mgrs')return hv.bar+mgrHistView();
  if(hv.cur==='mile')return hv.bar+mileWatchView();
  if(hv.cur==='grec')return hv.bar+gameRecView();
  if(hv.cur==='abroad')return hv.bar+abroadView();
  if(hv.cur==='events')return hv.bar+leagueEventsView();
  if(hv.cur==='inc')return hv.bar+'<div class="asg-page ws-own">'+incSeasonCard()+'</div>'; /* 93b_incidents */
  if(hv.cur==='tro')return hv.bar+trophyRoom();
  if(hv.cur==='ret')return hv.bar+retiredNumberRoom();
  if(hv.cur==='sum'&&fmOn()){ /* PC(FM식): 연도별 요약 표 | 역대 우승·우리 구단 연혁 | 최근 시상·통산 WAR */
    /* cafe 12-17: pre-start champions (lore, roster file) count too, split 시작 전 · 플레이 중 like the trophy card */
    const me=G.user, LY=leagueYears(), HH=LY.filter(e=>e.champ&&e.kind!=='league'), cnt=lyTitleCounts(LY), mx=Math.max(1,...cnt.map(x=>x.c.length)), anyPre=HH.some(e=>e.pre);
    const champ=fxBox('fxh-ch',fxHead('역대 한국시리즈 우승',`${HH.length}시즌${HH.length?' · '+HH[0].y+'~'+HH[HH.length-1].y:''}`),cnt.map((x,i)=>`<div class="fx-odd${!x.past&&x.tid===me?' me':''}" title="${x.c.join(', ')}"><span>${i+1}</span>${x.tid==null?'<span>해체</span>':x.past?'<span>전신</span>':badge(x.tid,16)}<b>${esc(x.tid==null?x.club:x.past?tshort(x.tid,x.y):tnick(G.teams[x.tid]))}</b><p class="fx-bar"><i style="width:${x.c.length?Math.max(2,x.c.length/mx*100):0}%"></i></p><em>${x.c.length}회</em></div><p class="fx-none fx-yrs">${x.c.length?(anyPre?`우승 ${x.c.length} · 시작 전 ${x.pre} · 플레이 중 ${x.c.length-x.pre}`:'우승 '+x.c.join(' · ')):''}${x.lg.length?`${x.c.length?' · ':''}전·후기 통합 ${x.lg.length}회`:''}${x.r?`${x.c.length||x.lg.length?' · ':''}준우승 ${x.r}회`:''}${anyPre&&x.c.length?` · 최근 ${x.c.slice(-3).join(' · ')}`:''}</p>`).join('')||'<p class="fx-none">아직 기록이 없습니다.</p>');
    const so=standOrder(),from=finClubEra(me)?.fromYear??G.startY,MY=histList().filter(h=>from==null||h.y>=from).map(h=>{ const i=h.order.findIndex(o=>o.tid===me); return {y:h.y,rk:i+1,rt:seasonTxt(h,me,i+1),sp:!!(h.ps&&h.ps.seedsL),fr:kboFinalRank(h,me)||i+1,o:h.order[i],ps:h.champ===me?'우승':h.runner===me?'준우승':psQualified(h,me)?'가을야구':''}; }).filter(x=>x.rk>0); /* stage 6: league rank and seeds in split seasons */
    const cur=so.live&&finCurrentSeason(me,G.year)?(rk=>({y:G.year,rk,rt:raceTxt(me,rk),sp:raceOn(),o:so.order.find(o=>o.tid===me),ps:'진행 중'}))(so.order.findIndex(o=>o.tid===me)+1):null, ML=cur?[...MY,cur]:MY, n=G.teams.length;
    const mine=fxBox('fxh-me',fxHead(`${esc(tshort(me))} 연혁`,from!=null?`${from}년 창단`:''),(ML.length>=2?`<h4>${ML.some(x=>x.sp)?'정규시즌 통합 순위 추이':'정규시즌 순위 추이'}</h4>${fmArea(ML.map(x=>({v:n+1-x.rk,l:String(x.y)})),'var(--team-hi)',v=>Math.round(n+1-v)+'위',null,null,{lo:1,hi:n})}`:'')+(ML.length?`<table class="fx-t fx-ntt"><thead><tr><th>시즌</th><th>최종</th><th>정규</th><th>승-패-무</th><th>가을야구</th></tr></thead><tbody>${[...ML].reverse().map(x=>`<tr><td>${x.y}</td><td>${x.fr?x.fr+'위':'-'}</td><td>${x.rt||x.rk+'위'}</td><td>${x.o?`${x.o.w}-${x.o.l}-${x.o.t||0}`:'-'}</td><td>${x.ps||'-'}</td></tr>`).join('')}</tbody></table>`:'<p class="fx-none">첫 시즌을 마치면 순위가 쌓입니다.</p>'),fxBtn('go','club:chron','구단 연대기'));
    const sh=A&&awShown(A,'mvp'), face=(l,x)=>x?`<button class="fx-pl"${G.players[x.id]?` data-a="player" data-v="${x.id}"`:''}>${G.players[x.id]?avImg(G.players[x.id]):''}<span><i>${l}</i><b>${esc(x.name)}</b><em>${esc(tshort(x.t))} · ${esc(x.line)}</em></span></button>`:'';
    const awb=fxBox('fxh-aw',fxHead(y?`${y} 시상`:'시상',sh?'MVP·신인왕·골든글러브':y?'발표 전':'첫 시즌 뒤'),sh?`<div class="fx-pls">${face('MVP',A.mvp)}${face('신인왕',A.roy)}</div>${awShown(A,'gg')?`<h4>골든글러브</h4>${['P','C','1B','2B','3B','SS','OF0','OF1','OF2','DH'].filter(k=>A.gg[k]).map(k=>`<div class="fx-li${A.gg[k].t===me?' me':''}"><b>${ggName(k)}</b><span>${esc(A.gg[k].name)} · ${esc(tshort(A.gg[k].t))}</span></div>`).join('')}`:`<p class="fx-none">${dmd(KD(12,9))} 골든글러브 시상식에서 발표합니다.</p>`}`:`<p class="fx-none">${y?`${dmd(KD(11,24))} 시상식에서 발표합니다.`:'첫 시즌이 끝나면 시상 결과가 쌓입니다.'}</p>`,fxBtn('itab','histv:aw','시상'));
    const W=[...all].sort((a,b)=>b.war-a.war).slice(0,10);
    const ldr=fxBox('fxh-ld',fxHead('통산 WAR 순위'),W.map((x,i)=>{ const p=open(x); return `<${p?`button data-a="player" data-v="${x.id}"`:'div'} class="fx-rk${x.act&&x.t===me?' me':''}"><i>${i+1}</i><b>${esc(x.dn||x.name)}</b><span>${x.act?esc(tshort(x.t)):x.lab}</span><em>${x.war.toFixed(1)}</em></${p?'button':'div'}>`; }).join('')||'<p class="fx-none">기록 없음</p>',fxBtn('itab','histv:ldr','통산 순위')+fxBtn('itab','histv:hof','명예의 전당'));
    /* 지난 시즌 최종 순위: 시즌이 적을 때 왼쪽 칸이 비지 않게 */
    const LH=G.history[G.history.length-1], lastOrd=LH&&LH.order&&LH.order[0]&&LH.order[0].w!=null?`<h4>${LH.y} 최종 순위</h4><table class="fx-t"><thead><tr><th>순위</th><th>구단</th><th>승-패-무</th><th>정규</th><th>가을</th></tr></thead><tbody>${finalStandRows(LH).map(({o,rank,reg,regT,ps})=>`<tr class="${o.tid===me?'me':''}"><td>${rank}</td><td>${badge(o.tid,14)} ${esc(tshort(o.tid,LH.y))}</td><td>${o.w}-${o.l}-${o.t||0}</td><td>${LH.ps&&LH.ps.seedsL?esc(regT):reg}</td><td>${o.tid===LH.champ?'우승':o.tid===LH.runner?'준우승':ps?'진출':'-'}</td></tr>`).join('')}</tbody></table>`:''; /* KBO 최종 순위(한국시리즈 우승 1위·준우승 2위, 카페 11-21) */
    return hv.bar+`<div class="fmx fmx-fit fmx-hi nolink ws-own">${fxBox('fxh-sm',fxHead('연도별 시즌 요약',`${LY.length}시즌`),`<div class="fx-scr">${seasonSummary(true)||'<p class="fx-none">기록 없음</p>'}${lastOrd}</div>`) /* one scroll area: with 16-20 clubs the final order squeezed the summary to one line */}${champ}${mine}${awb}${ldr}</div>`; }
  if(hv.cur==='sum')return hv.bar+seasonSummary();
  if(hv.cur==='aw')return hv.bar+ggVotingView(A)+csec('시즌 시상',aw2);
  if(hv.cur==='ldr')return hv.bar+allTimeView(); /* cafe 12-10: stat picker + single-season lines (allTimeView below) */
  return hv.bar+hofWatchView()+csec(`명예의 전당 ${hof.length}명`,hof.length?`<div class="list">${hof.map(r=>`<div class="item" style="cursor:default"><span class="nm">${v3Img('hall_of_fame_plaque',32,'hof-v3','명예의 전당 명패')}<b>${esc(r.name)}</b> <span class="small muted">${r.pos} · ${r.y} 은퇴 · ${r.seasons}시즌</span></span><span class="sub">${hofPenMet(r.sv,r.hld)&&!(hofQual(r.warExact??r.warA??r.war,r.mvp,r.gg))?`<b>${esc(hofWhy(r))}</b> · `:''}WAR ${r.war}${r.isP?` · ${r.w}승 ${r.sv}세이브${r.hld?` ${r.hld}홀드`:''} ${r.so}탈삼진`:` · ${r.h}안타 ${r.hr}홈런 ${r.rbi}타점`}${r.mvp?` · MVP ${r.mvp}회`:''}${r.gg?` · 골든글러브 ${r.gg}회`:''}</span></div>`).join('')}</div>`:`<p class="small muted">아직 헌액자가 없습니다. 통산 WAR 38 이상, MVP 2회, 골든글러브 6회, 불펜은 ${HOF_PEN.sv}세이브·${HOF_PEN.hld}홀드 등을 남기고 은퇴한 선수가 오릅니다(게임 기준).</p>`)+gmHofSec()
   +`<section class="card"><div class="row between"><span class="small">우리 구단 우승 ${champs.length}회 · 영구결번 ${(G.retNos||[]).length}명</span><button class="btn small" data-a="go" data-v="club:chron">우리 구단 연대기</button></div></section>`;
}

/* ===== 우승 트로피 진열장: 리그 역사(G.history)의 한국시리즈 우승·준우승·정규시즌 1위를 연도별 트로피로 =====
   옛 저장도 G.history만 있으면 그대로 그린다. 우리 구단과 상대 구단을 같은 모양으로 보여 준다 */
function trophyIn(h,tid){ return h.order.some(o=>(o&&typeof o==='object'?o.tid:o)===tid); } /* 12-18 QC: seasons the club played */
function trophyOf(tid){ const H=histList().filter(h=>h.order&&finCurrentSeason(tid,h.y)&&trophyIn(h,tid)); /* 12-04: the start season's derived postseason (histDisp) */ const ys=f=>H.filter(f).map(h=>h.y);
  return {c:ys(h=>h.champ===tid),r:ys(h=>h.runner===tid),f:ys(h=>seasonFirst(h,tid)), /* stage 6: a league's first in split seasons */y0:H.length?H[0].y:null,y1:H.length?H[H.length-1].y:null}; }
function trophyPlayedOf(tid,cutoff){ const T=trophyOf(tid); if(cutoff==null)return T; const H=(G.history||[]).filter(h=>h.order&&h.y>cutoff&&finCurrentSeason(tid,h.y)&&trophyIn(h,tid)), after=ys=>ys.filter(y=>y>cutoff); return {c:after(T.c),r:after(T.r),f:after(T.f),y0:H.length?H[0].y:null,y1:H.length?H[H.length-1].y:null}; }
function retiredNumbers(tid){ const L=[...playerReservedNos(tid)].sort((a,b)=>a.no-b.no); return `<section class="retired-numbers" aria-label="${esc(tname(tid))} 영구결번"><h3>영구결번 <span class="small muted">${L.length}명</span></h3>${L.length?`<div class="row wrapr">${L.map(r=>`<div class="retired-number"><b>${r.no}</b>${r.preset?`<button type="button" class="lnk" data-a="clubLore" data-v="${esc(r.pid)}">${esc(r.name)}</button>`:`<span>${esc(r.name)}</span>`}<small>${r.preset&&!r.y?'시작 전 지정':r.y+'년 지정'}${r.disc?' · 구단 지정':''}</small></div>`).join('')}</div>`:'<p class="small muted">아직 지정된 영구결번이 없습니다.</p>'}</section>`; }
function trophyFormer(tid){
  const current=finClubEra(tid);
  if(!current)return '';
  const old=G.ownership.clubs[tid].successors.filter(x=>x.fromYear<=current.fromYear);
  const lore=clubLoreFor(tid);
  const H=histList().filter(h=>h.champ===tid&&(G.clubLore?.cutoff==null||h.y>G.clubLore.cutoff));
  const rows=old.map((x,i)=>{
    const years=H.filter(h=>h.y<x.fromYear&&(!i||h.y>=old[i-1].fromYear)).map(h=>h.y);
    if(!i&&lore)years.push(...lore.titles.filter(t=>t.kind==='ks').map(t=>t.y));
    const list=[...new Set(years)].sort((a,b)=>a-b);
    const src=finOldLogoSrc(x); /* 12-18 QC: the predecessor's emblem stays in its history */
    return `<p class="small muted keep">${src?`<img class="former-logo" src="${esc(src)}" alt="${esc(x.old)} 로고" width="20" height="20" style="vertical-align:middle;object-fit:contain;margin-right:4px">`:''}${esc(x.old)} · ${x.fromYear-1}년까지 우승 ${list.length}회${list.length?' ('+list.join(' · ')+')':''}</p>`;
  });
  return `<details class="mfold" data-former-titles><summary>전신 구단 기록 · ${current.fromYear}년 창단 전</summary>${rows.join('')}</details>`;
}
function trophyCase(tid,compact){ const lore=finClubEra(tid)?null:clubLoreFor(tid); if(lore)return trophyLoreCase(tid,compact,lore); const T=trophyPlayedOf(tid,G.clubLore?.cutoff), last=T.c.length?T.c[T.c.length-1]:null;
  let streak=0; if(last!=null&&last===T.y1)for(let y=last;T.c.includes(y);y--)streak++;
  const note=T.y0==null?'아직 끝난 시즌이 없습니다.':last==null?`${T.y0}년 기록 이후 아직 우승이 없습니다.`:last===T.y1?(streak>=2?`${streak}년 연속 우승 · 디펜딩 챔피언`:'디펜딩 챔피언'):`마지막 우승 ${last}년 · ${T.y1-last}시즌째 무관`;
  const shelf=[...T.c.map(y=>[y,'c']),...T.r.map(y=>[y,'r']),...T.f.map(y=>[y,'f'])].sort((a,b)=>b[0]-a[0]||'cfr'.indexOf(a[1])-'cfr'.indexOf(b[1]));
  const ic=k=>cupImg(k,compact?30:38), lab={c:'우승',r:'준우승',f:'정규 1위'};
  return `<div class="trc${tid===G.user?' me':''}${compact?' sm':''}"><div class="trc-h">${badge(tid,compact?22:28)}<b>${esc(tname(tid))}</b><span class="num">우승 ${T.c.length} · 준우승 ${T.r.length} · 정규 1위 ${T.f.length}</span></div><p class="trc-n">${note}</p>${trophyFormer(tid)}${compact?'':trophyYears(tid)}<div class="trc-s">${shelf.length?shelf.map(([y,k])=>`<span class="trc-t ${k}" title="${y} ${k==='f'?'정규시즌 1위':'한국시리즈 '+lab[k]}">${ic(k)}<i>${y}</i><em>${lab[k]}</em></span>`).join(''):'<span class="trc-e">진열장이 비어 있습니다</span>'}</div>${retiredNumbers(tid)}</div>`; }
/* Historical titles remain view-only; the initial world simulation is not a played season. */
function trophyLoreCase(tid,compact,lore){ const T=trophyPlayedOf(tid,lore.cutoff), before=(lore.titles||[]).filter(x=>x.kind==='ks').map(x=>x.y), league=(lore.titles||[]).filter(x=>x.kind==='league').map(x=>x.y), all=[...before,...T.c].sort((a,b)=>a-b), last=all.at(-1), y1=T.y1;
  let streak=0; if(last!=null&&last===y1)for(let y=last;all.includes(y);y--)streak++;
  const note=last==null?'아직 한국시리즈 우승이 없습니다.':last===y1?(streak>=2?`${streak}년 연속 우승 · 디펜딩 챔피언`:'디펜딩 챔피언'):`마지막 한국시리즈 우승 ${last}년`, shelf=[...before.map(y=>[y,'c',true]),...league.map(y=>[y,'l',true]),...T.c.map(y=>[y,'c',false]),...T.r.map(y=>[y,'r',false]),...T.f.map(y=>[y,'f',false])].sort((a,b)=>b[0]-a[0]||'clrf'.indexOf(a[1])-'clrf'.indexOf(b[1])), lab={c:'한국시리즈 우승',l:'전·후기 통합우승',r:'한국시리즈 준우승',f:'정규시즌 1위'};
  return `<div class="trc${tid===G.user?' me':''}${compact?' sm':''}"><div class="trc-h">${badge(tid,compact?22:28)}<b>${esc(tname(tid))}</b><span class="num">한국시리즈 우승 ${all.length}${league.length?' · 전·후기 통합우승 '+league.length:''}</span></div><p class="trc-n small">한국시리즈: 시작 전 ${before.length}회 · 플레이 중 ${T.c.length}회</p><p class="trc-n">${note}</p><p class="trc-n small">플레이 중 준우승 ${T.r.length}회 · 정규시즌 1위 ${T.f.length}회</p>${compact?'':trophyYears(tid,lore.cutoff)}<div class="trc-s">${shelf.length?shelf.map(([y,k,preset])=>`<span class="trc-t ${k}" title="${y} ${lab[k]} · ${preset?'시작 전':'플레이 중'}">${cupImg(k==='l'?'c':k,compact?30:38)}<i>${y}</i><em>${lab[k]}</em>${preset?'<small class="small muted">시작 전</small>':''}</span>`).join(''):'<span class="trc-e">진열장이 비어 있습니다</span>'}</div>${retiredNumbers(tid)}</div>`; }
/* 연도별 최종 순위(KBO: 한국시리즈 우승 1위·준우승 2위, 카페 11-21)와 가을야구 결과(최근 8시즌) */
function trophyYears(tid,cutoff=G.clubLore?.cutoff){ const H=histList().filter(h=>h.order&&finCurrentSeason(tid,h.y)&&(cutoff==null||h.y>cutoff)&&trophyIn(h,tid)).slice(-8).reverse(); /* 12-18 QC: only seasons the club played (an expansion club has no rank before it joined) */ if(!H.length)return '';
  return `<div class="trc-y">${H.map(h=>{ const i=h.order.findIndex(o=>o.tid===tid), r=clubSeasonResult(h,tid); return `<span class="${h.champ===tid?'c':r?'p':''}"><i>${h.y}</i><b>${kboFinalRank(h,tid)||i+1}위</b><em>${r||'-'}</em></span>`; }).join('')}</div>`; }
function trophyRoom(){ const count=x=>x.T.c.length+(x.lore?x.lore.titles.length:0), L=G.teams.map(t=>({t,T:trophyPlayedOf(t.id,rsLoreFor(G,t.id)?.cutoff??G.clubLore?.cutoff),lore:finClubEra(t.id)?null:clubLoreFor(t.id)})).sort((a,b)=>(b.t.id===G.user)-(a.t.id===G.user)||count(b)-count(a)||b.T.r.length-a.T.r.length||b.T.f.length-a.T.f.length);
  return `<div class="trc-page ws-own"><p class="small muted">${L.some(x=>x.lore)?'새 게임의 기존 구단은 시작 전 역사와 플레이 중 기록을 함께 표시합니다. 전·후기 통합우승은 한국시리즈 우승과 구분합니다.':'이 리그에서 치른 시즌만 집계합니다.'} 금색 트로피는 한국시리즈 우승, 은색 트로피는 준우승, 야구공 방패 트로피는 정규시즌 1위입니다.</p><div class="trc-room">${L.map(x=>trophyCase(x.t.id)).join('')}</div></div>`; }

/* 전체 구단 결번은 트로피 진열장과 별도로, 기록이 있는 구단부터 바로 보여 준다. */
function retiredNumberRoom(){ const L=G.teams.map(t=>({t,n:playerReservedNos(t.id).length})).sort((a,b)=>Number(b.n>0)-Number(a.n>0)||(b.t.id===G.user)-(a.t.id===G.user)||a.t.id-b.t.id), total=sum(L.map(x=>x.n));
  return `<div class="rn-page ws-own"><div class="rn-intro"><h2 class="sec">전체 구단 영구결번</h2><p class="small muted keep">${L.length}개 구단 · 총 ${total}명</p></div><div class="rn-teams">${L.map(({t,n})=>`<article class="rn-team${t.id===G.user?' me':''}" data-team="${t.id}"><div class="row wrapr">${badge(t.id,22)}<b>${esc(tname(t.id))}</b>${t.id===G.user?'<span class="pill">우리 구단</span>':''}<span class="small muted">${n}명</span></div>${n?retiredNumbers(t.id):'<p class="small muted">아직 지정된 영구결번이 없습니다.</p>'}</article>`).join('')}</div></div>`; }

/* ===== 리그 연감(장기 기획 11-11): 해마다 우승·1위·시상·규정 변화·구단 변화(이름·연고·구장)·라이벌 탄생을 한 장에 =====
   이름은 그해 이름(tshort(id,y))으로 보인다 */
/* cafe 12-17 (김응삼): one year at a time with a year selector. Played seasons and years before the start (lore, roster file) from the shared
   league-year source; standings, series, awards and stat leaders appear only when that year has them. Names are the names of that year. */
function ybYears(){ const ys=new Set(leagueYears().map(e=>e.y)); for(const k of Object.keys(G.awards||{}))if(Number.isInteger(+k))ys.add(+k); if(typeof rsAwardRows==='function')for(const o of rsAwardRows(G))ys.add(o.y); for(const y of atYears())if(y<G.year||!G.sea||G.sea.y!==y)ys.add(y); return [...ys].filter(Number.isInteger).sort((a,b)=>b-a); }
function ybEvents(y){ const L=[]; for(const t of G.teams){ let C=[]; try{ C=clubChron(t.id); }catch(e){} for(const x of C)if(x.y===y&&['rebrand','honor','retNo'].includes(x.k))L.push(`${badge(t.id,14)} ${esc(x.t)}`); }
  for(const r of Object.values((G.rivalries&&G.rivalries.pairs)||{}))if(r.emerged!=null&&dobj(r.emerged).y===y)L.push(`라이벌 탄생: ${esc(r.label)}`);
  for(const x of (G.lgr&&G.lgr.hist)||[])if(x.y===y+1)L.push(`${y+1}시즌 규정: ${esc(x.why.join(' · '))}`); return L; }
function ybStand(e){ if(!e.order.length)return ''; const O=e.order, has=k=>O.some(o=>o[k]!=null&&o[k]!==''), cols=[has('rk')&&['정규',o=>o.rk!=null?o.rk+'위':'-'],['구단',o=>`${o.tid!=null?badge(o.tid,14)+' ':''}${lyName(o)}`,1],has('w')&&['승-패-무',o=>lyWLT(o.w,o.l,o.t),0,1],has('fin')&&['최종',o=>o.fin!=null?o.fin+'위':'-'],has('stage')&&['가을야구',o=>esc(o.stage||'-')]].filter(Boolean);
  return `<h4>순위</h4><div class="tw"><table class="sqt ly-st"><thead><tr>${cols.map(c=>`<th${c[2]?' class="stk"':''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${O.map(o=>`<tr class="${o.tid!=null&&o.tid===G.user&&!e.pre?'me':''}">${cols.map(c=>`<td${c[2]?' class="stk"':c[3]?' class="num"':''}>${c[1](o)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function ybAwards(y){ const A=lyAwards(y); if(!A.length)return ''; const who=x=>`${G.players[x.id]||G.arch?.[x.id]?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button>`:esc(x.name)}${x.club||x.tid!=null?` <span class="small muted">${esc(x.club||tshort(x.tid,y))}</span>`:''}`;
  const main=A.filter(x=>x.k!=='gg'), gg=A.filter(x=>x.k==='gg');
  return `<h4>시상</h4><div class="yb-g">${main.map(x=>`<span><i>${esc(x.l)}</i>${who(x)}</span>`).join('')}</div>${gg.length?`<div class="yb-g yb-gg"><i>골든글러브</i>${gg.map(x=>`<span><i>${esc(x.pos)}</i>${who(x)}</span>`).join('')}</div>`:''}`; }
const YB_LD=['타율','홈런','타점','안타','도루','평균자책점','승리','탈삼진','세이브','홀드'];
function ybLeaders(y){ let R=[]; try{ R=playerRows(y); }catch(_){ R=[]; } if(!R.length)return ''; const L=leaderCats(R,y).filter(c=>YB_LD.includes(c[0])).map(([l,arr,v,f])=>{ const a=fxTop(arr,v); if(!a)return ''; const tt=a.h.t??a.p.team, id=a.p.arch?a.p.arch.id:a.p.id;
    return `<span><i>${l}</i>${G.players[id]||G.arch?.[id]?`<button class="lnk" data-a="player" data-v="${id}">${esc(a.p.name)}</button>`:esc(a.p.name)}${tt!=null&&G.teams[tt]?` <span class="small muted">${esc(tshort(tt,y))}</span>`:''} <b class="num">${(f||v)(a)}</b></span>`; }).filter(Boolean);
  return L.length?`<h4>부문별 1위 ${hiI('비율 기록은 그해 규정 타석·이닝을 채운 선수만 봅니다. 시작 전 시즌은 로스터 파일 기록 시트에 적힌 선수만 셉니다.')}</h4><div class="yb-g">${L.join('')}</div>`:''; }
function yearbookView(){ const ys=ybYears(); if(!ys.length)return csec('리그 연감','<p class="small muted">첫 시즌이 끝나면 연감이 쌓입니다.</p>');
  const y=ys.includes(+UI.ybY)?+UI.ybY:ys[0], e=leagueYear(y)||{y,pre:y<lyPreEnd(),champ:null,runner:null,kind:'',order:[],series:[]}, h=e.h, L=ybEvents(y), pi=ys.indexOf(y);
  const sel=filterBar({id:'ybY',inline:true,reset:false,side:`<button type="button" class="btn small" data-a="ybY" data-v="${ys[pi+1]??''}"${pi+1<ys.length?'':' disabled'}>이전 해</button><button type="button" class="btn small" data-a="ybY" data-v="${ys[pi-1]??''}"${pi>0?'':' disabled'}>다음 해</button>`,groups:[{l:'연도',a:'ybY',cur:y,def:ys[0],nochip:true,opts:ys.map(v=>[v,v<lyPreEnd()?`${v} · 시작 전`:String(v)])}]});
  const top=h&&h.order&&h.order[0]&&h.order[0].w!=null?pennantsOf(h).map(f=>{ const o=h.order.find(x=>raceId(x)===f.tid)||{}; return `<span><i>${f.lgN?esc(f.lgN)+' 1위':'정규시즌 1위'}</i>${esc(tshort(f.tid,y))}${o.w!=null?` (${o.w}승 ${o.l}패)`:''}</span>`; }).join(''):(o=>o?`<span><i>정규시즌 1위</i>${lyName(o)}${o.w!=null||o.l!=null?` (${[o.w!=null?o.w+'승':'',o.l!=null?o.l+'패':''].filter(Boolean).join(' ')})`:''}</span>`:'')(e.order.find(o=>o.rk===1));
  const head=`<div class="yb-g">${e.champ?`<span><i>${e.kind==='league'?'전·후기 통합우승':'우승'}</i>${e.champ.tid!=null?badge(e.champ.tid,16)+' ':''}${lyName(e.champ)}</span>`:''}${e.runner?`<span><i>준우승</i>${lyName(e.runner)}</span>`:''}${top}</div>`;
  const body=[ybStand(e),e.series.length?`<h4>포스트시즌</h4>${lySeriesTable(e)}`:'',ybAwards(y),ybLeaders(y),L.length?`<h4>리그 소식</h4><ul class="yb-ev">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:''].join('');
  return csec(`리그 연감 ${hiI('구단 이름은 그해 이름입니다. 시작 전 표시는 게임을 시작하기 전의 기록(기본 리그 역사나 로스터 파일)입니다. 그해 남은 기록만 보입니다.')}`,`${sel}<div class="yb-y"><h3>${y}${e.pre?' '+lyPreTag():''}</h3>${head}${body||(e.champ?'':'<p>이 해에 남은 기록이 없습니다.</p>')}</div>`); }

/* 단장 명예의 전당(91_person_ledger) */
function gmHofSec(){ const H=(G.gmHof||[]).slice().sort((a,b)=>b.y-a.y||b.c-a.c); const M=G.gmMerit&&G.gmMerit[legMeK()];
  return csec(`단장 명예의 전당 ${H.length}명`,(M?`<p class="small">현역 공로상: ${esc(legMeName())} 단장 (${M.y}년 · ${M.s}시즌 · 우승 ${M.c}회)</p>`:'')+(H.length?`<div class="list">${H.map(h=>`<div class="item" style="cursor:default"><span class="nm"><b>${esc(h.n)}</b>${h.u?' <span class="pill acc">우리 계보</span>':''}</span><span class="sub">${h.y}년 헌액 · ${h.y0}~${h.y1} · ${h.ts.map(t=>esc(tshort(t,h.y1))).join('·')} · ${h.s}시즌 ${h.w}승 ${h.l}패 · 우승 ${h.c}회</span></div>`).join('')}</div>`:'<p class="small muted">아직 헌액된 단장이 없습니다. 물러난 단장 가운데 우승 3회, 또는 15시즌·우승 1회, 또는 10시즌·승률 .560을 넘긴 사람이 해마다 12월에 오릅니다(게임 기준).</p>')); }

/* ===== 구단 역대 기록(OOTP Team History 참고): 리그 역사(G.history)의 연도별 순위로 구단마다 통산 성적·가을야구·우승을 모은다.
   가을야구는 그해 순위 5위 안(실제 와일드카드 결정전 포함 KBO 방식), 우승·준우승은 한국시리즈 결과. 옛 저장도 G.history만 있으면 그린다 */
function teamAllTimeView(){ const T=teamAllTime(); if(!T.n)return csec('구단 역대 기록','<p class="small muted">첫 시즌을 마치면 구단별 통산 기록이 쌓입니다.</p>');
  const pct=r=>(r.w/Math.max(1,r.w+r.l)).toFixed(3).replace(/^0/,'');
  const rows=T.rows.map((r,i)=>`<tr class="${!r.former&&r.tid===G.user?'me':''}"><td>${i+1}</td><td class="stk">${r.former?'전신':badge(r.tid,14)} ${esc(r.former?tshort(r.tid,r.last):tshort(r.tid))}</td><td>${r.ys}</td><td>${r.w}-${r.l}-${r.t}</td><td>${pct(r)}</td><td>${r.ps}</td><td title="${r.ch.join(', ')}">${r.ch.length}${r.ch.length?` <span class="small muted">(${r.ch[r.ch.length-1]})</span>`:''}</td><td>${r.ru}</td><td>${r.best?`${r.best.y} ${r.best.w}-${r.best.l}-${r.best.t} (${esc(seasonRankTxt(r.best.y,r.tid,r.best.rk))})`:'-'}</td></tr>`).join('');
  return csec('구단 역대 기록',`<p class="small muted">이 리그 ${T.n}시즌(정규시즌) 기준. 가을야구는 포스트시즌 진출(양대 리그 시즌은 리그별 진출), 우승·준우승은 한국시리즈 결과입니다. 괄호는 마지막 우승 연도.</p><div class="tw"><table class="sqt"><thead><tr><th>#</th><th class="stk">구단</th><th>시즌</th><th>통산 승-패-무</th><th>승률</th><th>가을야구</th><th>우승</th><th>준우승</th><th>최고 시즌</th></tr></thead><tbody>${rows}</tbody></table></div>`); }

/* ===== 기록 도전(OOTP Milestone Watch 참고): KBO에서 의미 있게 보는 통산 이정표에 가까운 현역 선수.
   이정표까지 남은 양이 '가까움' 기준 안이면 올린다(1군 통산, 이 리그 기준). 달성은 대기록(feats)에 남는다 */
function mileWatchView(){ const L=mileWatch(); const byK={}; for(const x of L)(byK[x.l]=byK[x.l]||[]).push(x);
  const blk=Object.entries(byK).map(([l,xs])=>`<div class="ldr"><div class="eyebrow">${l}</div>${xs.slice(0,8).map(x=>`<div class="ldr-r mile-r${x.p.team===G.user?' me':''}"><i>${x.g.toLocaleString()}</i><span><button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button> <span class="small muted">${esc(tshort(x.p.team))} · ${x.v.toLocaleString()}</span>${x.p.hist.some(h=>h.src==='import')?' '+preStatTag():''}<span class="mile-bar"><b style="width:${Math.round(x.v/x.g*100)}%"></b></span></span><b class="num">${x.left}</b></div>`).join('')}</div>`).join('');
  return csec('기록 도전',`<p class="small muted">통산 이정표(1군, 이 리그 기준)에 가까운 현역 선수입니다. 왼쪽은 도전하는 기록, 오른쪽은 남은 개수입니다.</p>${blk?`<div class="ldrs">${blk}</div>`:'<p class="small muted">지금 이정표에 가까운 선수가 없습니다.</p>'}`); }
function gameRecView(){ const B=G.gbest||{}; const ks=Object.keys(GBK).filter(k=>B[k]);
  const rows=ks.map(k=>{ const r=B[k], p=G.players[r.pid]||(G.arch&&G.arch[r.pid]); return `<tr class="${r.tid===G.user?'me':''}"><td>${GBK[k][0]}</td><td class="num"><b>${r.v}</b></td><td>${p?`<button class="lnk" data-a="player" data-v="${r.pid}">${esc(r.name)}</button>`:esc(r.name)}</td><td>${r.tid!=null&&G.teams[r.tid]?esc(tshort(r.tid,r.y)):'-'}</td><td>${r.y} · ${esc(r.vs||dmd(r.d))}</td><td>${r.tie?`${r.tie}번`:'-'}</td></tr>`; }).join('');
  return csec('한 경기 최다 기록',`<p class="small muted">1군 정규시즌 한 경기 최고 기록입니다. 같은 기록은 먼저 세운 선수를 남기고 타이 횟수를 셉니다. 2026-11-12 업데이트 뒤 치른 경기부터 셉니다.</p>${rows?`<div class="tw"><table class="sqt"><thead><tr><th>부문</th><th>기록</th><th>선수</th><th>당시 구단</th><th>경기</th><th>타이</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">아직 집계된 경기가 없습니다. 경기를 치르면 쌓입니다.</p>'}`); }
/* 우승팀(OOTP Playoff History 참고) */
/* cafe 12-17: champions of the years before the start (lore, roster file titles, 포스트시즌 sheet) from the shared league-year source */
function lySeriesTxt(s){ return s&&(s.ww!=null||s.lw!=null)?[s.ww!=null?s.ww+'승':'',s.lw!=null?s.lw+'패':'',s.t?s.t+'무':''].filter(Boolean).join(' '):''; } /* 12-18 QC: blank wins/losses stay blank */
function lyPreChampsView(){ const L=leagueYears().filter(e=>!e.h&&e.champ).reverse(); if(!L.length)return '';
  const n=L.filter(e=>e.kind!=='league').length;
  return csec('시작 전 우승 기록',`<details${histList().some(h=>h.champ!=null&&h.y>=lyPreEnd())?'':' open'}><summary>${L.length}시즌 · 한국시리즈 ${n} · 당시 구단명으로 보기</summary>
    <div class="tw"><table class="sqt"><thead><tr><th>연도</th><th class="stk">우승 구단</th><th>준우승</th><th>한국시리즈</th><th>구분</th></tr></thead>
    <tbody>${L.map(e=>{ const ks=e.series.find(s=>s.k==='ks'&&lySame(s.w,e.champ)), current=e.champ.tid!=null&&finCurrentSeason(e.champ.tid,e.y); return `<tr class="${current&&e.champ.tid===G.user?'me':''}"><td>${e.y}</td><td class="stk">${current?badge(e.champ.tid,14)+' ':''}${lyName(e.champ)}</td><td>${e.runner?lyName(e.runner):'-'}</td><td>${ks?lySeriesTxt(ks):'-'}</td><td>${e.kind==='league'?'전·후기 통합':'한국시리즈'} ${lyPreTag()}</td></tr>`; }).join('')}</tbody></table></div></details>`); }
function champTeamsView(){ const H=histList().filter(h=>h.champ!=null).reverse(); if(!H.length)return lyPreChampsView()|| csec('역대 우승팀','<p class="small muted">첫 한국시리즈가 끝나면 우승팀 기록이 쌓입니다.</p>');
  const pl=x=>`<div class="fx-li"><b>${G.players[x.id]||G.arch?.[x.id]?`<button class="lnk" data-a="player" data-v="${x.id}">${esc(x.name)}</button>`:esc(x.name)}</b><span class="small muted">${esc(x.pos)} · WAR ${x.w.toFixed(1)} · ${esc(x.l)}</span></div>`;
  const pe=lyPreEnd();
  return lyPreChampsView()+H.map(h=>{ const c=h.cr, name=tshort(h.champ,h.y), crest=finCurrentSeason(h.champ,h.y)&&name===tshort(h.champ)?badge(h.champ,16)+' ':''; const head=`${h.y} ${crest}${esc(name)}${h.y<pe?' '+lyPreTag():''}`; const ks=h.ps&&h.ps.ks; const sub=`${c&&c.w!=null?`정규시즌 ${c.w}-${c.l}-${c.t} (${esc(seasonTxt(h,h.champ,c.rk))})`:''}${h.runner!=null?` · 상대 ${esc(tshort(h.runner,h.y))}`:''}${ks&&ks[2]!=null?` ${ks[2]}승 ${ks[3]}패`:''}${c&&c.mg?` · 감독 ${esc(c.mg)}`:''}`;
    return csec(head,`<p class="small muted">${sub}${c&&c.mvp?` · 한국시리즈 MVP ${esc(c.mvp.n)}(${esc(c.mvp.line)})`:''}</p>${c?`<div class="ldrs"><div class="ldr"><div class="eyebrow">주요 타자</div>${c.b.map(pl).join('')}</div><div class="ldr"><div class="eyebrow">주요 투수</div>${c.p.map(pl).join('')}</div></div>`:h.psD?'<p class="small muted">게임 시작 전 시즌이라 경기별 기록과 우승 명단은 남아 있지 않습니다.</p>':'<p class="small muted">이 시즌은 우승 명단을 기록하기 전(2026-11-12 업데이트 이전)에 끝났습니다.</p>'}`); }).join(''); }
/* 역대 감독(OOTP Managers 참고) */
function mgrHistView(){ const M=G.mgrH||{}; const tids=G.teams.map(t=>t.id).filter(t=>(M[t]||[]).length); if(!tids.length)return csec('역대 감독','<p class="small muted">시즌을 마치면 구단별 감독 재임 기록이 쌓입니다(이 업데이트 이후 시즌부터).</p>');
  return tids.map(tid=>{ const groups=new Map();
    for(const st of [...M[tid]].reverse()){
      const year=st.y1??st.y0, first=finClubId(tid,st.y0), last=finClubId(tid,year), mixed=first!==last, key=mixed?null:last;
      if(!groups.has(key))groups.set(key,{L:[],mixed,year});
      groups.get(key).L.push(st);
    }
    return [...groups.values()].map(({L,mixed,year})=>{
      const current=!mixed&&finCurrentSeason(tid,year), head=mixed?'역대 감독 · 이전 저장 합산 기록':`${current?badge(tid,16)+' ':''}${esc(current?tshort(tid):tshort(tid,year))} 역대 감독`;
      return csec(head,`<div class="tw"><table class="sqt"><thead><tr><th class="stk">감독</th><th>재임</th><th>승-패-무</th><th>승률</th><th>가을야구</th><th>우승</th><th>최고 순위</th></tr></thead><tbody>${L.map(s=>`<tr class="${current&&tid===G.user?'me':''}"><td class="stk">${esc(s.name)}${s.act?' <span class="small muted">대행</span>':''}${mixed?` <span class="small muted">${esc(tshort(tid,s.y0))} → ${esc(tshort(tid,s.y1))}</span>`:''}</td><td>${s.y0===s.y1?s.y0:`${s.y0}~${s.y1}`}</td><td>${s.w}-${s.l}-${s.t||0}</td><td>${(s.w/Math.max(1,s.w+s.l)).toFixed(3).replace(/^0/,'')}</td><td>${s.ps}</td><td>${s.ch}</td><td>${s.best?`${s.best.y} ${esc(seasonRankTxt(s.best.y,tid,s.best.rk))}`:'-'}</td></tr>`).join('')}</tbody></table></div>`); }).join(''); }).join('')+'<p class="small muted">시즌 중 감독이 바뀌면 그 시즌을 마친 감독에게 한 시즌 성적을 붙입니다.</p>'; }
/* 명예의 전당 예정(OOTP Upcoming Eligible 참고) */
function hofWatchView(){ const L=hofWatch(); if(!L.length)return ''; const row=x=>`<div class="ldr-r${x.tid!=null&&x.tid===G.user?' me':''}"><i>${x.met?'✓':''}</i><span>${x.ref?`<button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button>`:`<b>${esc(x.p.name)}</b>`} <span class="small muted">${esc(x.st)} · ${x.age}세 · ${x.seasons}시즌${x.mvp?` · MVP ${x.mvp}`:''}${x.gg?` · 골든글러브 ${x.gg}`:''}${x.sv>=HOF_PEN.sv*.8?` · ${x.sv}세이브`:''}${x.hld>=HOF_PEN.hld*.8?` · ${x.hld}홀드`:''}</span></span><b class="num">${x.war.toFixed(1)}</b></div>`;
  const met=L.filter(x=>x.met), near=L.filter(x=>!x.met);
  return csec('명예의 전당 예정',`<p class="small muted">은퇴하면 바로 헌액되는 기준(통산 WAR 38, MVP 2회, 골든글러브 6회, WAR 30+MVP 1회, ${HOF_PEN.sv}세이브, ${HOF_PEN.hld}홀드)을 이미 채운 현역(✓)과 가까운 현역입니다. FA·무소속·해외 선수도 은퇴하면 같은 기준으로 헌액되어 함께 보여 줍니다. 오른쪽은 통산 WAR(이 리그 1군).</p><div class="ldrs">${met.length?`<div class="ldr"><div class="eyebrow">기준 충족 ${met.length}명</div>${met.slice(0,12).map(row).join('')}</div>`:''}${near.length?`<div class="ldr"><div class="eyebrow">근접 ${near.length}명</div>${near.slice(0,12).map(row).join('')}</div>`:''}</div>`); }
/* 포스트시즌 기록(모든 구단): 해마다 라운드별 타자·투수 상위 */
/* series results of a year (round, winner, loser, W-L-T), stored seasons and pre-start years alike (cafe 12-17) */
function lySeriesTable(e){ if(!e||!e.series.length)return ''; const L=[...e.series].reverse();
  return `<div class="tw"><table class="sqt ly-ser"><thead><tr><th>라운드</th><th class="stk">승리 구단</th><th>패배 구단</th><th>승-패-무</th></tr></thead><tbody>${L.map(s=>`<tr class="${[s.w.tid,s.l.tid].includes(G.user)&&G.user!=null?'me':''}"><td>${esc(s.rn||s.k)}</td><td class="stk">${s.w.tid!=null?badge(s.w.tid,14)+' ':''}${lyName(s.w)}</td><td>${lyName(s.l)}</td><td class="num">${lyWLT(s.ww,s.lw,s.t)}</td></tr>`).join('')}</tbody></table></div>`; }
function psRecView(){ const P=G.psSer||{}, LY=new Map(leagueYears().filter(e=>e.series.length).map(e=>[e.y,e])); const ys=[...new Set([...Object.keys(P).map(Number),...LY.keys()])].sort((a,b)=>b-a); if(!ys.length)return csec('포스트시즌 기록','<p class="small muted">2026-11-12 업데이트 뒤 가을야구부터 모든 구단 선수의 포스트시즌 기록이 쌓입니다.</p>');
  const y=ys.includes(+UI.psy)?+UI.psy:ys[0]; const R=P[y]||{}, E=LY.get(y); const ord=['ks','lc0','lc1','dw1','dw2','dw3','dw4','cs2','cs2b','cs1','cs1b','po','spo','wc','tb'].filter(r=>R[r]); /* stage 6: two-league series */
  const chips=ys.length>12?filterBar({id:'psy',inline:true,reset:false,groups:[{l:'연도',a:'psy',cur:y,def:ys[0],nochip:true,opts:ys.map(v=>[v,LY.get(v)?.pre?`${v} · 시작 전`:String(v)])}]}):`<div class="chips">${ys.map(v=>`<button data-a="psy" data-v="${v}" class="${v===y?'on':''}">${v}</button>`).join('')}</div>`;
  const ser=E?`<h3>${y} 시리즈 결과${E.pre?' '+lyPreTag():''}</h3>${lySeriesTable(E)}`:'';
  if(!ord.length)return csec('포스트시즌 기록',`${chips}${ser}<p>${E&&E.pre?'게임 시작 전 시즌이라 시리즈 결과만 남아 있습니다.':'이 해에는 선수별 포스트시즌 기록이 남아 있지 않습니다.'}</p>`);
  const ops=o=>{ const ob=obpOf(o) /* 희생플라이 분모 포함(검수 11-17 #208) */, sl=o.ab?((o.h||0)+(o.d||0)+2*(o.tr||0)+3*(o.hr||0))/o.ab:0; return ob+sl; };
  const nm=(id,o)=>G.players[id]?`<button class="lnk" data-a="player" data-v="${id}">${esc(o.n)}</button>`:esc(o.n);
  const blk=r=>{ const E=Object.entries(R[r]).flatMap(([id,o])=>o&&o.tw&&typeof o.tw==='object'?[[id,o],[id,{...o.tw,t:o.t,n:o.n}]]:[[id,o]]); /* two-way: the other side (o.tw) is listed in its own table (review #38) */ const B=E.filter(([,o])=>!o.isP&&(o.pa||0)>=6).sort((a,b)=>ops(b[1])-ops(a[1])).slice(0,5), Pp=E.filter(([,o])=>o.isP&&(o.outs||0)>=6).sort((a,b)=>((b[1].outs||0)/3-(b[1].er||0)*2)-((a[1].outs||0)/3-(a[1].er||0)*2)).slice(0,5);
    return `<div class="ldr"><div class="eyebrow">${esc(psRoundName(r,y))} · 타자</div>${B.map(([id,o])=>`<div class="ldr-r${o.t===G.user?' me':''}"><i title="${esc(tshort(o.t,y))}">${badge(o.t,18)}</i><span>${nm(id,o)} <span class="small muted">${o.ab||0}타수 ${o.h||0}안타 ${o.hr||0}홈런 ${o.rbi||0}타점</span></span><b class="num">${ops(o).toFixed(3).replace(/^0/,'')}</b></div>`).join('')||'<p class="small muted">기록 없음</p>'}<div class="eyebrow">${esc(psRoundName(r,y))} · 투수</div>${Pp.map(([id,o])=>`<div class="ldr-r${o.t===G.user?' me':''}"><i title="${esc(tshort(o.t,y))}">${badge(o.t,18)}</i><span>${nm(id,o)} <span class="small muted">${ipStr(o.outs||0)}이닝 ${o.so||0}탈삼진${o.w?` ${o.w}승`:''}${o.sv?` ${o.sv}세`:''}</span></span><b class="num">${((o.er||0)*27/Math.max(1,o.outs||0)).toFixed(2)}</b></div>`).join('')||'<p class="small muted">기록 없음</p>'}</div>`; };
  return csec('포스트시즌 기록',`${chips}${ser}${awbPS(y)}<p class="small muted">${y} 가을야구 라운드별 상위 기록입니다(타자 6타석·투수 2이닝 이상, 모든 구단). 오른쪽은 OPS·평균자책점.</p><div class="ldrs">${ord.map(blk).join('')}</div>`); }
/* cafe 12-11 (iPad): the native club select clipped its last row, so the user club could be unreachable. Our club goes first, plus a one-tap 우리 구단 toggle */
function histClubOpts(teams){ const u=G.user, me=teams.find(t=>t.id===u); return [['all','모든 구단'],...(me?[[String(u),'우리 구단 · '+tshort(u)]]:[]),...teams.filter(t=>t.id!==u).map(t=>[String(t.id),tshort(t.id)])]; }
function histOurChip(a,cur){ if(G.user==null||!G.teams[G.user])return ''; const on=String(cur)===String(G.user); return `<button type="button" class="btn small hist-our${on?' on':''}" data-a="${a}" data-v="${on?'all':G.user}" aria-pressed="${on}">우리 구단</button>`; }
/* cafe 12-10 (은퇴 선수): browse archived ex-players (G.arch, no live G.players entry). Read-only UI over saved rows; no G writes, no RNG */
function retiredRows(){ const out=[], ix=retiredYearIx(), abr=new Set((G.abroad||[]).filter(r=>!r.back&&r.end==null).map(r=>String(r.id))); for(const a of Object.values(G.arch||{})){ if(!a||G.players[a.id]||!Array.isArray(a.rows)||!a.rows.length||abr.has(String(a.id)))continue; /* still playing abroad: not retired */
    const tot={war:0}; for(const r of a.rows){ for(const k of ARCH_K)tot[k]=(tot[k]||0)+(r[k]||0); tot.war+=+r.war||0; }
    const ys=a.rows.map(r=>r.y).filter(Number.isFinite); const ln=archLine(tot);
    out.push({a,tot,ln,y0:ys.length?Math.min(...ys):null,y1:ys.length?Math.max(...ys):null,ry:retiredYearOf(a,ix)??a.y,t:a.t??(a.rows[a.rows.length-1]||{}).t,ts:new Set(a.rows.map(r=>r.t))}); }
  return out; }
function retiredView(){ const S=UI.retv=Object.assign({f:'all',t:'all',p:'H',s:'war',n:100},UI.retv||{});
  const all=retiredRows(); const isP=S.p==='P';
  const L=all.filter(x=>!!x.a.isP===isP&&(S.f==='all'||S.f==='fo'&&x.a.foreign||S.f==='kr'&&!x.a.foreign)&&(S.t==='all'||x.ts.has(+S.t)||x.t===+S.t))
    .sort(S.s==='y'?(a,b)=>(b.ry||0)-(a.ry||0)||b.tot.war-a.tot.war:S.s==='nm'?(a,b)=>String(a.a.name).localeCompare(String(b.a.name),'ko'):(a,b)=>b.tot.war-a.tot.war);
  const teams=(G.teams||[]).filter(t=>t&&!t.indie);
  const fb=filterBar({id:'retp',inline:true,reset:false,side:histOurChip('retT',S.t),groups:[{l:'구분',a:'retF',cur:S.f,def:'all',opts:[['all','전체'],['kr','국내'],['fo','외국인']]},{l:'구단',a:'retT',cur:S.t,def:'all',opts:histClubOpts(teams)},{l:'투타',a:'retP',cur:S.p,def:'H',nochip:true,opts:[['H','야수'],['P','투수']]},{l:'정렬',a:'retS',cur:S.s,def:'war',nochip:true,opts:[['war','통산 WAR'],['y','은퇴 연도'],['nm','이름']]}]});
  const head=['이름','포지션','마지막 구단','활동 연도',...(isP?['경기','승','ERA']:['경기','타율','홈런']),'WAR','수상'];
  const minor=new Set(['포지션','활동 연도','수상',isP?'승':'홈런']);
  const row=x=>{ const a=x.a, aw=(a.aw||[]).length;
    const st=isP?[x.tot.g,x.tot.w,x.ln.era!=null?x.ln.era.toFixed(2):'-']:[x.tot.g,x.tot.ab?fmt3(x.ln.avg):'-',x.tot.hr];
    return `<tr${rowTap('player',a.id,a.name+' 선수 카드')}><td class="ret-nm"><b>${esc(a.name)}</b>${a.foreign?' <span class="small muted">외</span>':''}</td><td class="ret-mn">${esc(a.pos||'')}</td><td>${x.t!=null&&G.teams[x.t]?`${badge(x.t,16)} <span class="ret-tn">${esc(tshort(x.t))}</span>`:'-'}</td><td class="ret-mn num">${x.y0!=null?(x.y0===x.y1?x.y0:x.y0+'–'+x.y1):'-'}</td><td class="num">${st[0]||0}</td><td class="num${isP?' ret-mn':''}">${st[1]}</td><td class="num${isP?'':' ret-mn'}">${st[2]}</td><td class="num"><b>${x.tot.war.toFixed(1)}</b></td><td class="ret-mn num">${aw||''}</td></tr>`; };
  const shown=L.slice(0,S.n);
  const tbl=`<div class="sf-tw ret-tw"><table class="sf-t tf-t ret-t"><thead><tr>${head.map(h=>`<th${minor.has(h)?' class="ret-mn"':''}>${h}</th>`).join('')}</tr></thead><tbody>${shown.map(row).join('')||`<tr><td colspan="${head.length}" class="muted wrap">조건에 맞는 선수가 없습니다. 첫 시즌이 끝나고 선수들이 유니폼을 벗으면 이곳에 기록이 쌓입니다.</td></tr>`}</tbody></table>${L.length>shown.length?`<div class="row ret-more"><button type="button" class="btn small" data-a="retMore">더 보기 <span class="muted">(${shown.length}/${L.length})</span></button></div>`:''}</div>`;
  return `<section class="card ret-page"><div class="row between"><h2 class="sec">은퇴 선수 <em class="small muted">${L.length}명</em></h2></div>${fb}<p class="small muted">기억할 만한 선수(우리 구단 출신·수상자·포스트시즌 출전·명예의 전당·트레이드 관련) 위주로 기록이 남습니다.</p>${tbl}</section>`; }
/* cafe 12-10 (OOTP-style all-time leaders): 통산 순위 with a stat picker + single-season top lines. Read-only over recorded 1군 rows (live p.hist, G.arch rows);
   same targets as careerBoard, season lines from playerRows/isQual (the award/title rules). No G writes, no RNG */
const AT_ST={H:[['war','WAR'],['g','경기'],['h','안타'],['hr','홈런'],['rbi','타점'],['r','득점'],['sb','도루'],['bb','볼넷'],['avg','타율',1],['obp','출루율',1],['slg','장타율',1],['ops','OPS',1]],
  P:[['war','WAR'],['g','경기'],['w','승'],['sv','세이브'],['hld','홀드'],['ip','이닝'],['so','탈삼진'],['era','평균자책점',1,1],['whip','WHIP',1,1]]};
function atVal(h,k,war){ if(k==='war')return war; if(k==='ip')return h.outs||0; if(k==='avg'||k==='obp'||k==='slg'||k==='ops')return bRate(archFull(h))[k]; if(k==='era'||k==='whip')return h.outs?pRate(archFull(h))[k]:null; return h[k]||0; }
function atFmt(k,v){ return v==null?'-':k==='war'?(+v).toFixed(1):k==='ip'?ipStr(v):k==='era'||k==='whip'?(+v).toFixed(2):['avg','obp','slg','ops'].includes(k)?fmt3(v):String(v); }
function atYears(){ const ys=new Set((G.history||[]).map(h=>+h.y).filter(Number.isInteger)); for(const p of Object.values(G.players))for(const h of p.hist||[])if(h.src==='import'&&!h.y2&&h.lvl==='1군')ys.add(h.y); for(const a of Object.values(G.arch||{}))for(const h of a.preStats||[])if(!h.y2&&(h.lvl||'1군')==='1군')ys.add(h.y); /* imported seasons (owner 12-11) */ if(!ys.has(G.year)&&playerRows(G.year).length)ys.add(G.year); return [...ys].sort((a,b)=>a-b); }
function atCareer(){ const key=G.day+':'+(G.games||[]).length+':'+Object.keys(G.arch||{}).length; if(UI._atC&&UI._atC.k===key&&UI._atC.g===G)return UI._atC.v; const out=[];
  for(const x of careerBoard()){ const p=G.players[x.id], a=!p&&G.arch?G.arch[x.id]:null; let rows=null, wf=null;
    if(p){ const cov=impCover(p.hist); rows=(p.hist||[]).filter(h=>h.lvl==='1군'&&!cov(h)&&careerPlayed(h)); wf=h=>warOf(h,p); } else if(a&&a.rows){ rows=archCareerRows(a); wf=r=>r.src==='import'?0:+r.war||0; }
    const tot={war:0}, ts=new Set(); let y0=null,y1=null, lt=null;
    if(rows){ for(const r of rows){ for(const k of ARCH_K)tot[k]=(tot[k]||0)+(r[k]||0); tot.war+=wf(r); ts.add(r.t); if(y0==null||r.y<y0)y0=r.y; if(y1==null||r.y>=y1){ y1=r.y; lt=r.t; } } }
    else { Object.assign(tot,{war:+x.war||0,h:x.h,hr:x.hr,w:x.w,sv:x.sv}); }
    out.push({id:x.id,name:x.dn||x.name,isP:!!x.isP,tot,ts,y0,y1,t:p&&p.team!=null?p.team:lt,live:!!p,act:!!x.act,lab:x.lab,part:!rows,open:!!(p||a)}); }
  UI._atC={k:key,v:out,g:G}; return out; }
function atSeason(isP,tid){ const key=G.day+':'+(G.games||[]).length+':'+Object.keys(G.arch||{}).length+':'+isP+':'+tid; if(UI._atS&&UI._atS.k===key&&UI._atS.g===G)return UI._atS.v; const out=[];
  for(const y of atYears())for(const x of (tid==='all'?playerRows(y):playerRowsT(y,+tid))){ if(!!x.p.isP!==isP)continue; const id=x.p.arch?x.p.arch.id:x.p.id; const q=G.players[id];
    out.push({id,name:x.p.name,y,t:tid==='all'?(x.h.t??(q?q.team:null)):+tid,h:x.h,war:x.w,qual:isQual(x,y),live:!!q,act:!!(q&&q.team!=null),open:!!(q||(G.arch&&G.arch[id]))}); }
  UI._atS={k:key,v:out,g:G}; return out; }
function allTimeView(){ const S=UI.atv=Object.assign({m:'car',p:'H',k:'war',f:'all',t:'all',n:20},UI.atv||{}); const isP=S.p==='P', ST=AT_ST[S.p]; if(!ST.some(s=>s[0]===S.k))S.k='war';
  const st=ST.find(s=>s[0]===S.k), rate=!!st[2], low=!!st[3], car=S.m==='car';
  const ys=atYears(), nS=Math.max(1,ys.length), minPA=Math.min(3000,nS*300), minIP=Math.min(1000,nS*100);
  const fF=x=>S.f==='all'||S.f==='act'&&x.act||S.f==='ret'&&!x.live;
  let L;
  if(car)L=atCareer().filter(x=>x.isP===isP&&fF(x)&&(S.t==='all'||x.ts.has(+S.t))&&!(x.part&&!['war','h','hr','w','sv'].includes(S.k))&&(!rate||(isP?(x.tot.outs||0)>=minIP*3:(x.tot.pa||0)>=minPA))).map(x=>({...x,v:atVal(x.tot,S.k,x.tot.war),g:x.tot.g,sub:isP?x.tot.outs:x.tot.pa}));
  else L=atSeason(isP,S.t).filter(x=>fF(x)&&(!rate||x.qual)).map(x=>({...x,v:atVal(x.h,S.k,x.war),g:x.h.g,sub:isP?x.h.outs:x.h.pa}));
  L=L.filter(x=>x.v!=null&&(rate||x.v>0)).sort((a,b)=>low?a.v-b.v:b.v-a.v);
  const shown=L.slice(0,S.n), teams=(G.teams||[]).filter(t=>t&&!t.indie);
  const fb=filterBar({id:'atl',inline:true,reset:false,side:histOurChip('atT',S.t),groups:[{l:'보기',a:'atM',cur:S.m,def:'car',nochip:true,opts:[['car','통산'],['sea','단일 시즌']]},{l:'투타',a:'atP',cur:S.p,def:'H',nochip:true,opts:[['H','타자'],['P','투수']]},{l:'부문',a:'atK',cur:S.k,def:'war',nochip:true,opts:ST.map(s=>[s[0],s[1]])},{l:'구분',a:'atF',cur:S.f,def:'all',opts:[['all','전체'],['act','현역'],['ret','은퇴']]},{l:'구단',a:'atT',cur:S.t,def:'all',opts:histClubOpts(teams)}]});
  const subL=isP?'이닝':'타석';
  const head=['#','이름',car?'구단':'연도',car?'활동 연도':'구단','경기',subL,st[1]], mn=new Set([car?'활동 연도':'',subL,S.k==='g'?'':'경기'].filter(Boolean));
  const row=(x,i)=>{ const tm=x.t!=null&&G.teams[x.t]?`${badge(x.t,16)} <span class="ret-tn">${esc(tshort(x.t))}</span>`:'';
    const c3=car?`${tm||''}${!x.act?` <span class="small muted">${esc(x.lab||'')}</span>`:''}`:String(x.y), c4=car?(x.y0!=null?(x.y0===x.y1?x.y0:x.y0+'–'+x.y1):'-'):(tm||'-');
    return `<tr${x.open?rowTap('player',x.id,x.name+' 선수 카드'):''}><td class="num">${i+1}</td><td class="ret-nm"><b>${esc(x.name)}</b></td><td${car?'':' class="num"'}>${c3}</td><td class="${car?'ret-mn num':''}">${c4}</td><td class="num${mn.has('경기')?' ret-mn':''}">${x.g!=null?x.g:'-'}</td><td class="num ret-mn">${x.sub!=null?(isP?ipStr(x.sub):x.sub):'-'}</td><td class="num"><b>${atFmt(S.k,x.v)}</b></td></tr>`; };
  const note=car?(rate?`통산 ${isP?'평균자책점·WHIP':'타율·출루율·장타율·OPS'}은 ${isP?minIP+'이닝':minPA+'타석'} 이상인 선수만 셉니다(리그 ${nS}시즌 기준 시즌당 ${isP?'100이닝':'300타석'}, 최대 ${isP?'1000이닝':'3000타석'}). `:'')+'1군 기록만 모아 현역과 리그를 떠난 선수를 함께 비교합니다.'
    :(rate?`단일 시즌 ${isP?'평균자책점·WHIP':'타율·출루율·장타율·OPS'}은 그해 ${isP?'규정이닝(팀 경기 수)':'규정타석(팀 경기 수×3.1)'}을 채운 시즌만 셉니다. `:'')+`${ys.length?ys[0]+(ys.length>1?'–'+ys[ys.length-1]:''):''} 1군 시즌 기록에서 뽑았습니다.${S.t!=='all'?' 구단을 고르면 그 구단에서 낸 기록만 셉니다.':''}`;
  const tbl=`<div class="sf-tw ret-tw"><table class="sf-t tf-t ret-t at-t"><thead><tr>${head.map(h=>`<th${mn.has(h)?' class="ret-mn"':''}>${h}</th>`).join('')}</tr></thead><tbody>${shown.map(row).join('')||`<tr><td colspan="${head.length}" class="muted wrap">조건에 맞는 기록이 없습니다.</td></tr>`}</tbody></table>${L.length>shown.length&&S.n<50?`<div class="row ret-more"><button type="button" class="btn small" data-a="atMore">50위까지 보기</button></div>`:''}</div>`;
  return `<section class="card ret-page at-page"><div class="row between"><h2 class="sec">${car?'통산 기록 순위':'단일 시즌 기록 순위'} <em class="small muted">${esc(st[1])}</em></h2></div>${fb}<p class="small muted">${note}</p>${tbl}</section>`; }
