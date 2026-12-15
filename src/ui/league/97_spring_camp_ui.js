/* ---------- 스태프·육성 > 훈련·육성 > 스프링캠프: 장소 예약 · 훈련 강도 · 연습경기 · 시범경기 기록 ---------- */
function sprcSiteBtns(lvl){ const T=lvl===1?SPRC1:SPRC2,P=sprcPlan(G.user),cur=P[lvl===1?'s1':'s2'],open=sprcOpen(),key=sprcCal().y+':'+lvl,selected=(UI.sprcSites||{})[key]||cur||'',D=T[selected],o=D?sprcOdds(G.user,lvl,selected):null,remaining=D?Math.max(0,sprcSl(lvl,selected)-sprcTaken(lvl,selected)):0,full=D&&remaining<=0&&cur!==selected&&!o.sb,failed=D&&(P.fail||{})[lvl+selected],wait=failed!=null&&G.day-failed<7?7-(G.day-failed):0;
  const options=Object.entries(T).map(([k,d])=>{const x=sprcOdds(G.user,lvl,k),left=Math.max(0,sprcSl(lvl,k)-sprcTaken(lvl,k)),mine=cur===k;return `<option value="${k}"${k===selected?' selected':''}>${esc(d.l)} · ${mine?'예약됨':left>0?left+'자리 남음':x.sb?'일반 예약 마감':'마감'}${x.sb?' · 자매구단 우선 예약':''} · +${money(x.c)}</option>`;}).join('');
  return `<div class="sprc-sites"><label class="sprc-select"><span>${lvl}차 캠프 장소</span><select data-list-action="sprcSiteChoose" data-lvl="${lvl}" aria-label="${lvl}차 캠프 장소" ${!open?'disabled':''}><option value="" ${!selected?'selected':''}>장소 선택</option>${options}</select></label><button class="btn small primary" data-a="sprcBook" data-v="${lvl}:${selected}" ${!open||!D||full||wait||cur===selected?'disabled':''}>${cur===selected?'예약됨':wait?wait+'일 뒤 재시도':'예약하기'}</button></div>${D?`<p class="small keep">${esc(D.d)} · ${full?'현재 일반 예약 마감':o.sb&&!remaining?'자매구단 우선 예약 가능':selected==='home'?'국내 훈련':o.q>=.8?'예약 성사 높음':o.q>=.55?'예약 성사 보통':'예약 성사 낮음'}${cur&&cur!==selected?' · 예약을 바꾸면 기존 추가 비용의 70%를 돌려받습니다.':''}</p>`:''}${sprcMsgFor(lvl)}`; }
/* 예약 결과 안내는 누른 차수 버튼 바로 아래, 그날에만 보인다: 맨 위에만 떠서 못 보거나, 며칠 뒤 다른 곳을 잡았는데 옛 결렬 안내가 남던 문제(플레이테스트 3) */
function sprcMsgFor(lvl){ const M=UI.sprcMsg; if(!M||typeof M!=='object'||M.lvl!==lvl||M.day!==G.day)return ''; return `<div class="note ${M.ok?'':'bad'}" role="status">${esc(M.t)}</div>`; }
function sprcStatTable(st,isP,limit=14){ const rows=lightRows(st,G.user).filter(x=>!!x.p.isP===isP&&x.a.length===(isP?6:8)).sort((x,y)=>y.a[1]-x.a[1]).slice(0,limit),legacy=!isP&&lightLegacyCount(st)?'<p class="small muted">이전 형식의 합계 기록은 출전 구단을 확인할 수 없어 별도 보관합니다. 아래 구단별 기록에는 합산하지 않습니다.</p>':'';
  if(!rows.length)return legacy;
  const ip=o=>`${Math.floor(o/3)}${o%3?'.'+o%3:''}`;
  return legacy+`<div class="tw"><table class="mst"><thead><tr>${isP?'<th>투수</th><th>경기</th><th>이닝</th><th>ERA</th><th>삼진</th><th>볼넷</th>':'<th>타자</th><th>타석</th><th>타율</th><th>홈런</th><th>OPS</th>'}</tr></thead><tbody>${rows.map(({p,a})=>isP?`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button></td><td>${a[0]}</td><td>${ip(a[1])}</td><td>${exhEra(a).toFixed(2)}</td><td>${a[5]}</td><td>${a[4]}</td></tr>`:`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button></td><td>${a[1]}</td><td>${exhF3(exhAvg(a))}</td><td>${a[4]}</td><td>${exhF3(exhOps(a))}</td></tr>`).join('')}</tbody></table></div>`; }
/* First/Futures camps are different squads; first/second phases remain dates. */
function sprcUiSelect(label,action,options,current,extra=''){ return `<label class="sprc-select"><span>${esc(label)}</span><select data-list-action="${action}" aria-label="${esc(label)}" ${extra}>${options.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(current)?' selected':''}>${esc(String(l))}</option>`).join('')}</select></label>`; }
function sprcSquadControls(V){ const current=['first','futures','roster'].includes(UI.sprcGroup)?UI.sprcGroup:'first'; return `<div class="sprc-squadbar ws-navigation">${sprcUiSelect('캠프','sprcGroup',[['first','1군 캠프'],['futures','2군 캠프'],['roster','참가 명단']],current)}<span class="small keep sprc-squad-count">${V.legacy?'이전 캠프 기록':`1군 <b>${V.first.length}/${V.cap}</b> · 2군 <b>${V.futures.length}</b>${V.unavailable.length?` · 참가 불가 ${V.unavailable.length}`:''}`}</span></div>`; }
function sprcGroupHelp(V){ return `<details class="sprc-attendance-help"><summary class="small keep">참가 명단·유망주 육성 안내</summary><p class="small keep">${V&&V.legacy?'진행 중이거나 보관된 기존 캠프에는 1·2군 명단 기록이 없습니다. 이 캠프는 기존 방식으로 마치며, 다음 캠프부터 참가 명단을 나눌 수 있습니다.':'참가 가능한 1·2군 선수 전체가 1군 또는 2군 캠프에서 훈련합니다. 참가 명단에서 배정을 조정할 수 있으며, 캠프 명단은 정규시즌 1군 엔트리와 별개입니다. 부상·병역·해외 체류·합류 전 등 참가 불가 사유도 명단에 표시합니다.'}</p><p class="small keep">1차·2차는 캠프의 앞·뒤 일정입니다. 1군·2군 구분과는 별개입니다. 2군 캠프도 담당 코치진의 지도와 별도 연습경기를 통해 유망주를 육성합니다. 잠재력 평가는 성장 보장이 아니며, 선수마다 성장 속도는 다릅니다.</p></details>`; }
function sprcSquadMsg(){ const M=UI.sprcSquadMsg; return M&&M.day===G.day?`<p class="note small keep ${M.ok?'':'bad'}" role="status">${esc(M.text)}</p>`:''; }
function sprcRosterHtml(V){ if(V.legacy)return csec('참가 명단',sprcGroupHelp(V));
  const group=UI.sprcRFGroup||'all',position=UI.sprcRFPos||'all',sort=UI.sprcRFSort||'recommended',rec=new Set(V.recommended||[]),report=new Map();
  const rp=p=>{if(!report.has(p.id))report.set(p.id,scoutReport(p));return report.get(p.id);};
  const match=p=>position==='all'||position==='P'&&p.isP||position==='B'&&!p.isP||!p.isP&&[p.pos,...subsOf(p)].includes(position);
  const rows=V.rows.filter(x=>(group==='all'||x.group===group)&&match(x.p)).slice().sort((a,b)=>sort==='age'?a.p.age-b.p.age:sort==='current'?(rp(b.p).cur||0)-(rp(a.p).cur||0):sort==='potential'?(rp(b.p).ofp||0)-(rp(a.p).ofp||0):Number(rec.has(b.p.id))-Number(rec.has(a.p.id))||((a.group==='first'?0:a.group==='futures'?1:2)-(b.group==='first'?0:b.group==='futures'?1:2))||a.p.id-b.p.id);
  const filters=`<div class="sprc-roster-filters">${sprcUiSelect('배정','sprcRFGroup',[['all','전체'],['first','1군 캠프'],['futures','2군 캠프'],['out','참가 불가']],group)}${sprcUiSelect('포지션','sprcRFPos',[['all','전체'],['P','투수'],['B','야수'],...['C','1B','2B','3B','SS','LF','CF','RF'].map(k=>[k,POSK[k]||k])],position)}${sprcUiSelect('정렬','sprcRFSort',[['recommended','감독 추천순'],['age','어린 선수순'],['current','현재 능력순'],['potential','잠재력 평가순']],sort)}<button class="btn small" data-a="sprcRosterAuto" ${!V.editable?'disabled':''}>감독 추천으로</button></div>`;
  const body=rows.map(x=>{const p=x.p,R=rp(p),st=trimPotSt(p),day=k=>Array.isArray(x.days?.[k])?x.days[k].length:Number(x.days?.[k]||0),options=x.group==='out'?[['out','참가 불가']]:[['first','1군 캠프'],['futures','2군 캠프']];return `<tr><td><div class="sprc-player">${avImg(p)}<span><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><small>${esc(posLabel(p))} · ${p.age}세${rec.has(p.id)?' · 감독 추천':''}</small></span></div></td><td>${rchipRep(R)}</td><td class="sprc-pot">${st==null?'<span class="muted">확인 전</span>':potStars(st)}</td><td><select data-list-action="sprcRosterMove" data-pid="${p.id}" aria-label="${esc(p.name)} 캠프 배정" ${!V.editable||x.group==='out'?'disabled':''}>${options.map(([v,l])=>`<option value="${v}"${x.group===v?' selected':''}>${l}</option>`).join('')}</select>${x.group==='out'&&x.why?`<small class="sprc-row-why keep">${esc(x.why)}</small>`:''}</td><td class="num">${day('first')}일</td><td class="num">${day('futures')}일</td></tr>`;}).join('');
  return csec('캠프 참가 명단',`<p class="small keep sprc-roster-tip">1군 캠프는 게임 기준 최대 ${V.cap}명입니다. 감독 추천 명단을 바탕으로 키우고 싶은 선수의 배정을 바꿀 수 있습니다. ${V.started?'진행 중 변경은 이미 기록된 참가일과 성적을 바꾸지 않습니다.':'정규시즌 엔트리와 선수 보직은 바뀌지 않습니다.'}</p>${sprcSquadMsg()}${filters}<div class="tw sprc-roster-table"><table class="mst"><thead><tr><th>선수</th><th>현재</th><th>잠재력 평가</th><th data-tw-pin>캠프 배정</th><th>1군 참가</th><th>2군 참가</th></tr></thead><tbody>${body||'<tr><td colspan="6" class="muted">조건에 맞는 선수가 없습니다.</td></tr>'}</tbody></table></div>`,`${rows.length}명 표시`);
}
function sprcFixtureList(P,group){
  const fut=group==='futures';
  if(!P.pg?.length)return `<p class="small muted keep">${fut?'캠프가 시작되면 별도의 2군 연습경기가 편성됩니다.':'잡힌 연습경기가 없습니다.'}</p>`;
  return `<div class="sprc-fixtures sw-fixtures">${P.pg.map(g=>{
    const r=P.pgR?.find(x=>x.d===g.d),nm=r?.o||g.o||sprcOppName(g);
    const result=r?`${r.us}:${r.op} ${r.us>r.op?'승':r.us<r.op?'패':'무'}`:'<span class="muted">예정</span>';
    const watch=typeof specialWatchButton==='function'?specialWatchButton(specialCampFixture(group,g,r)):'';
    return `<div><time>${dmd(g.d)}</time><span>${esc(nm)}</span><b>${result}</b>${watch}</div>`;
  }).join('')}</div>`;
}
function sprcFuturesHtml(V){ if(V.legacy)return csec('2군 캠프',sprcGroupHelp(V));const F=V.fut||{},stats=UI.sprcFutStats||'bat',games=F.pgR||[],w=games.filter(x=>x.us>x.op).length,l=games.filter(x=>x.us<x.op).length;
  const sites=Object.entries(SPRC_FUT_SITES).map(([k,x])=>[k,`${x.l}${x.c?' · 추가 '+money(x.c):' · 기본 운영비'}`]),focus=Object.entries(SPRC_FUT_FOCUS).map(([k,x])=>[k,typeof x==='string'?x:x.l]),site=SPRC_FUT_SITES[F.site]||SPRC_FUT_SITES.home,key=sprcCal().y,selected=(UI.sprcFutSites||{})[key]||F.site||'home',choice=SPRC_FUT_SITES[selected]||site;
  const controls=`<div class="sprc-futures-plan"><div class="sprc-fut-book">${sprcUiSelect('2군 캠프 장소','sprcFutSite',sites,selected,!V.editable||V.started?'disabled':'')}<button class="btn small primary" data-a="sprcFutBook" data-v="${selected}" ${!V.editable||V.started||selected===(F.site||'home')?'disabled':''}>${selected===(F.site||'home')?'운영 장소':'예약하기'}</button></div>${sprcUiSelect('훈련 강도','sprcFutInt',SPRC_INTK.map(k=>[k,SPRC_INT[k].l+' · 부상 위험 '+injOptLv(sprcIntInjM(k))[0]]),F.int||'norm',!V.editable||V.started?'disabled':'')}${sprcUiSelect('훈련 방향','sprcFutFocus',focus,F.focus||'skill',!V.editable||V.started?'disabled':'')}</div>`;
  const fixture=sprcFixtureList(F,'futures');
  const table=stats==='games'?fixture:sprcStatTable(V.futuresStats,stats==='pit',Infinity)||'<p class="small muted keep">아직 2군 연습경기 출전 기록이 없습니다.</p>';
  return csec('2군 캠프 계획',`${sprcSquadMsg()}${controls}${V.started?'<p class="small keep">장소·강도·훈련 방향은 출국 전에 확정합니다. 캠프 기간에는 참가 명단을 조정할 수 있습니다.</p>':''}<p class="small keep">${esc(choice.d||'2군 코치진이 기본기와 기술 훈련을 지도합니다.')} · ${selected===(F.site||'home')?'현재 프로그램 추가 비용 '+money(F.c||0):'선택한 장소 추가 비용 '+money(choice.c)+(F.c?' · 바꾸면 이전 추가 비용의70%를 돌려받습니다.':'')}</p>${sprcGroupHelp(V)}`)+csec('2군 연습경기',`${typeof specialFeature==='function'?specialFeature('futures'):''}<div class="sprc-futures-records">${sprcUiSelect('기록','sprcFutStats',[['bat','타자 기록'],['pit','투수 기록'],['games','일정·결과']],stats)}<span class="small keep">${w}승 ${l}패${games.length-w-l?` ${games.length-w-l}무`:''} · ${games.length}/${(F.pg||[]).length}경기</span></div><p class="small muted keep">2군 캠프 참가 선수의 연습경기 기록입니다. 정규시즌 성적과는 별도로 보관합니다.</p>${table}`);
}
Object.assign(A,{
  sprcGroup(v){if(!['first','futures','roster'].includes(v))return;UI.sprcGroup=v;render();},
  sprcGroupOpen(v){UI.sprcGroup=['first','futures','roster'].includes(v)?v:'first';A.go('staff:sc');},
  sprcRFGroup(v){UI.sprcRFGroup=v;render();},sprcRFPos(v){UI.sprcRFPos=v;render();},sprcRFSort(v){UI.sprcRFSort=v;render();},sprcFutStats(v){UI.sprcFutStats=v;render();},
  sprcRosterMove(v,el){const err=sprcSquadSet(+el.dataset.pid,v);UI.sprcSquadMsg={day:G.day,ok:!err,text:err||'캠프 배정을 변경했습니다.'};if(!err)save();render();},
  sprcRosterAuto(){const err=sprcSquadAuto(G.user);UI.sprcSquadMsg={day:G.day,ok:!err,text:err||'감독 추천 명단으로 맞췄습니다.'};if(!err)save();render();},
  sprcFutSite(v){UI.sprcFutSites=UI.sprcFutSites||{};UI.sprcFutSites[sprcCal().y]=v;render();},sprcFutBook(v){A.sprcFutSet('site',v);},sprcFutInt(v){A.sprcFutSet('int',v);},sprcFutFocus(v){A.sprcFutSet('focus',v);},
  sprcFutSet(k,v){const err=sprcFuturesSet(k,v);UI.sprcSquadMsg={day:G.day,ok:!err,text:err||'2군 캠프 계획을 변경했습니다.'};if(!err)save();render();},
  sprcSiteChoose(v,el){UI.sprcSites=UI.sprcSites||{};UI.sprcSites[sprcCal().y+':'+el.dataset.lvl]=v;render();}
});

function sprcView(){ if(G.unemp)return csec('스프링캠프','<p class="small muted">구단을 맡고 있지 않습니다.</p>'); const c=sprcCal(); const pre=G.day<c.camp, inCamp=G.day>=c.camp&&G.day<c.campEnd; const out=[];
  const V=typeof sprcSquadView==='function'?sprcSquadView(G.user):null; const group=UI.sprcGroup||'first', toolbar=V?sprcSquadControls(V):'';
  if(V&&group==='roster')return toolbar+sprcRosterHtml(V);if(V&&group==='futures')return toolbar+sprcFuturesHtml(V);
  const m=G.mgr[G.user]; const P=(pre&&!sprcOpen())?null:sprcPlan(G.user);
  const who=typeof sprcGroupHelp==='function'?sprcGroupHelp(V):'<p class="small keep">1차·2차는 캠프 일정이며 1군·2군 참가 구분과 별개입니다.</p>';
  if(pre&&!sprcOpen())out.push(csec('스프링캠프 계획','<p class="small">캠프 장소 예약은 시즌 결산이 끝난 뒤(11월)부터 1월 24일까지 합니다. 좋은 곳은 다른 구단이 11~12월에 먼저 채웁니다.</p>'+who));
  if(pre&&P){ const pref=sprcMgrPref(m), cap=sprcPgCap(P); const S=G.scp; const mates={}; for(const t of G.teams){ if(t.id===G.user)continue; const Q=S.t[t.id]; if(Q&&Q.s2)(mates[Q.s2]=mates[Q.s2]||[]).push(tshort(t.id)); }
    const left=c.camp-1-G.day; const d1=SPRC1[P.s1], d2=SPRC2[P.s2];
    out.push(csec('스프링캠프 계획',`${typeof UI.sprcMsg==='string'?`<div class="note bad">${esc(UI.sprcMsg)}</div>`:''}
      <p class="small">${dmd(c.camp)} 출국 · 1차 ${dmd(c.camp)}~2월 19일 · 2차 2월 20일~${dmd(c.campEnd)} 귀국. 비용은 기본 운영비(대만·국내 기준)보다 더 드는 돈입니다. 예약 성사와 값은 단장 명성(현지 네트워크)과 지난해에도 쓴 곳인지에 달렸습니다.</p>
      ${who}<div class="eyebrow">1차 캠프 · 몸 만들기와 기술 훈련</div>${sprcSiteBtns(1)}
      <div class="eyebrow">2차 캠프 · 실전과 연습경기</div>${sprcSiteBtns(2)}${mates[P.s2]?`<p class="small muted">같은 캠프지: ${esc(mates[P.s2].join(', '))}</p>`:''}
      <div class="eyebrow">훈련 강도 · 감독과 함께</div><div class="talk">${SPRC_INTK.map(k=>`<button class="btn small ${P.int===k?'on':''}" data-a="sprcInt" data-v="${k}">${SPRC_INT[k].l}${k===pref?' · 감독 희망':''}${injLvTag(sprcIntInjM(k))}</button>`).join('')}</div>
      <p class="small muted">${esc(SPRC_INT[P.int].d)}</p>
      ${m&&!m.interim?`<div class="mop"><b>${esc(m.name)} 감독</b><span>"${pref==='hard'?'캠프는 빡세게 가야 시즌을 버팁니다.':pref==='easy'?'선수들이 알아서 몸을 만들게 두는 게 맞습니다.':'정해진 일정대로 무리 없이 가겠습니다.'}"</span>${P.int!==pref?`<span class="small warn">감독 희망과 다릅니다. 캠프 시작 때 감독 관계가 깎이고 캠프 효과도 조금 줄어듭니다.</span>`:''}</div>`:''}
      <div class="eyebrow">연습경기</div><p class="small muted keep">캠프가 시작되면 이 화면에서 연습경기 일정을 보고 관람할 수 있습니다.</p><div class="talk">${[...new Set(SPRC_PGN.concat(cap))].sort((a,b)=>a-b).map(n=>`<button class="btn small ${P.pgN===n?'on':''}" data-a="sprcPg" data-v="${n}:" ${!P.s1||!P.s2||n>cap?`disabled title="${esc(!P.s1||!P.s2?'1차·2차 캠프 장소를 먼저 정하세요':sprcPgWhy(P,cap))}"`:''}>${n}경기</button>`).join('')}</div>${P.s1&&P.s2&&SPRC_PGN.some(n=>n>cap)?`<p class="small warn">${esc(sprcPgWhy(P,cap))}</p>`:!P.s1||!P.s2?'<p class="small warn">1차·2차 캠프 장소를 먼저 정해야 연습경기 수를 고를 수 있습니다.</p>':''}
      <div class="talk">${Object.entries(SPRC_LV).map(([k,l])=>`<button class="btn small ${P.pgLv===k?'on':''}" data-a="sprcPg" data-v=":${k}">${l}</button>`).join('')}</div>
      <ul class="small sprc-pgfx" style="margin:4px 0;padding-left:18px">${Object.entries(SPRC_LV).map(([k,l])=>`<li class="${sprcPgLvOf(P)===k?'':'muted'}"><b>${esc(l)}</b>: ${esc(SPRC_PGFX[k].d)}</li>`).join('')}</ul>
      <p class="small muted">효과는 실제로 치른 경기 수와 상대로 정해집니다(일본 1군·국내 구단은 강팀, 일본 2군·대만·호주·미국·국내 대학은 약한 상대). ${P.s1&&P.s2?`지금 장소로 잡을 수 있는 연습경기는 최대 ${cap}경기입니다.`:'장소를 정하면 잡을 수 있는 연습경기 수가 나옵니다.'} 상대 구단 사정에 따라 몇 경기는 못 잡을 수 있습니다. 일본 1군 상대는 2차가 일본일 때만 잡힙니다.</p>
      <p class="small">${left>0?`예약 마감까지 ${left}일`:'오늘 예약 마감'} · ${c.y}년 캠프 추가 비용 ${money((P.c1||0)+(P.c2||0))}</p>`));
    out.push(csec('다른 구단 예약 현황',`<div class="list">${[...Object.entries(SPRC1).map(([k,D])=>[1,k,D]),...Object.entries(SPRC2).map(([k,D])=>[2,k,D])].map(([lvl,k,D])=>{ const L=G.teams.filter(t=>(S.t[t.id]||{})[lvl===1?'s1':'s2']===k).map(t=>tshort(t.id)); return L.length?`<div class="small"><b>${lvl}차 ${esc(D.l)}</b> ${esc(L.join(', '))} (${L.length}/${sprcSl(lvl,k)})</div>`:''; }).join('')||'<p class="small muted">아직 예약한 구단이 없습니다.</p>'}</div>`)); }
  if(!pre&&G.scp&&G.scp.y===G.year&&G.scp.t[G.user]&&(G.scp.t[G.user].s1||G.scp.t[G.user].dom1||G.scp.t[G.user].dom2)){ const Q=G.scp.t[G.user],a=SPRC1[Q.s1],b=SPRC2[Q.s2]; const R0=Q.pgR||[]; const w=R0.filter(x=>x.us>x.op).length, l=R0.filter(x=>x.us<x.op).length;
    const wx=v=>v>=1.04?'맑고 따뜻함':v>=.97?'무난함':'쌀쌀하고 비가 잦음';
    const fixtures=(typeof specialFeature==='function'?specialFeature('first'):'')+sprcFixtureList(Q,'first');
    const training=inCamp?campCard(fixtures):'';
    out.push(training+csec(`${G.year} 스프링캠프`,`<dl class="tsum"><div><dt>1차</dt><dd>${esc(sprcSiteLabel(Q,1))}${a&&Q.wx1?` · ${wx(Q.wx1/a.wx)}`:''}</dd></div><div><dt>2차</dt><dd>${esc(sprcSiteLabel(Q,2))}${b&&Q.wx2?` · ${wx(Q.wx2/b.wx)}`:''}</dd></div><div><dt>훈련 강도</dt><dd>${SPRC_INT[Q.int].l}${Q.gap?' · 감독과 이견':''}</dd></div><div><dt>연습경기</dt><dd>${w}승 ${l}패${R0.length-w-l?` ${R0.length-w-l}무`:''} · ${R0.length}/${(Q.pg||[]).length}경기</dd></div></dl>
      ${who}<p class="small">${esc(sprcPgFxText(Q))}${inCamp?' (지금까지 치른 경기 기준)':''}</p>
      ${Q.dom1||Q.dom2?'<p class="small warn">예약 가능한 장소와 예산을 확보하지 못한 차수는 국내에서 일반 훈련합니다. 해외 캠프 추가 효과·비용·해당 차수 연습경기는 없습니다.</p>':''}
      ${training?'':fixtures}
      ${sprcStatTable(G.scp.pgS,false)}${sprcStatTable(G.scp.pgS,true)}`)); }
  const E=G.exh&&G.exh.y===G.year?G.exh:null;
  if(E){ const st=exhStand(); const ds=Object.keys(E.days).map(Number).sort((a,b)=>a-b); const mine=E.res.filter(x=>x.h===G.user||x.a===G.user); const nx=ds.find(d=>d>G.day);
    out.push(csec(`${G.year} 시범경기`,`<p class="small muted">${dmd(ds[0])}~${dmd(ds[ds.length-1])} · 팀당 ${exhCountText(E)}경기${E.done?' · 종료':nx?` · 다음 ${dmd(nx)}`:''} ${hiI('연장·더블헤더 없음 · 정규시즌 순위와 무관')}</p>
      <div class="tw"><table class="mst"><thead><tr><th>순위</th><th>구단</th><th>승</th><th>패</th><th>무</th></tr></thead><tbody>${st.map((x,i)=>`<tr class="${x.tid===G.user?'me':''}"><td>${i+1}</td><td>${esc(tshort(x.tid))}</td><td>${x.r[0]}</td><td>${x.r[1]}</td><td>${x.r[2]}</td></tr>`).join('')}</tbody></table></div>
      ${mine.length?`<div class="list">${mine.map(x=>{ const me=x.h===G.user, us=me?x.hs:x.as, op=me?x.as:x.hs; return `<div class="small">${dmd(x.d)} ${me?'홈':'원정'} ${esc(tshort(me?x.a:x.h))} <b>${us}:${op}</b> ${us>op?'승':us<op?'패':'무'}</div>`; }).join('')}</div>`:''}
      <div class="eyebrow">시범경기 기록 · 우리 구단</div>${sprcStatTable(E.ps,false)||'<p class="small muted">아직 기록이 없습니다.</p>'}${sprcStatTable(E.ps,true)}`)); }
  return toolbar+(out.join('')||csec('스프링캠프','<p class="small muted">올해 캠프 기록이 없습니다.</p>')); }
/* 특수 아카데미 제휴(육성 > 해외 연수 · 시설 투자) */
function acadCard(){ if(G.unemp)return ''; const lv=acadLv(), nx=ACAD[lv+1], t=team(G.user);
  return `<section class="card"><div class="row between"><span class="eyebrow">특수 아카데미 제휴 · ${lv}/3단계</span><span class="small muted">${esc(ACAD[lv].l)}${ACAD[lv].y?` · 연 ${money(ACAD[lv].y)}`:''}</span></div>
    <p class="small">미국 피칭 랩·컨디셔닝 센터·국내 아카데미 같은 곳에 구단 돈으로 선수를 보내는 인프라입니다. ${esc(ACAD[lv].d)}</p>
    ${nx?`<div class="row between"><span class="small">다음: <b>${esc(nx.l)}</b>${nx.y?` · 제휴비 연 ${money(nx.y)}`:''} · ${esc(nx.d)}</span><button class="btn small primary" data-a="acadUp" data-v="${lv+1}" ${spendable(G.user)<nx.c?'disabled':''}>구단 자금으로 · ${money(nx.c)}</button></div>`:'<span class="pill good">최고 단계</span>'}
    ${UI.acadMsg?`<div class="note bad">${esc(UI.acadMsg)}</div>`:''}</section>`; }
Object.assign(A,{
  sprcBook(v){ const [l,k]=String(v).split(':'); const nm=((+l===1?SPRC1:SPRC2)[k]||{}).l||''; const r=sprcBook(+l,k); UI.sprcMsg={lvl:+l,day:G.day,ok:!r,t:r||`${l}차 캠프 장소를 ${nm}(으)로 예약했습니다.`}; if(!r)toast(`${l}차 캠프 예약: ${nm}`); else toast(r); save(); render(); },
  sprcInt(v){ UI.sprcMsg=sprcSetInt(v)||null; save(); render(); },
  sprcPg(v){ const [n,lv]=String(v).split(':'); UI.sprcMsg=sprcSetPg(n===''?null:+n,lv||null)||null; save(); render(); },
  acadUp(){ UI.acadMsg=acadUp()||null; save(); render(); } });
Object.assign(GUARD,{ acadUp(v){ const n=ACAD[+v]; if(!n||+v!==acadLv()+1)return null; const t=team(G.user); return {subj:`특수 아카데미 제휴: ${n.l}`,kind:'시설',lines:[`비용 ${money(n.c)}${n.y?` · 이후 해마다 제휴비 ${money(n.y)}`:''} · ${capexTxt()}`,...spendSplitLines(n.c),n.d],warn:'비용은 바로 나가고 되돌릴 수 없습니다.'}; } }); /* yearly fee shown (Codex review 12-02: purchase card omitted ACAD.y) */
/* 연습경기 수가 막힌 이유(플레이테스트 4 #11): 캠프지마다 연습 상대를 잡을 수 있는 수가 정해져 있다 */
function sprcPgWhy(P,cap){ const a=SPRC1[P.s1], b=SPRC2[P.s2]; return `${cap}경기보다 많이는 잡을 수 없습니다. 연습 상대는 1차 캠프지(${a?a.l:'-'})에서 최대 ${a?a.pg:0}경기, 2차 캠프지(${b?b.l:'-'})에서 최대 ${b?b.pg*2:0}경기입니다. 더 치르려면 상대 팀이 많은 캠프지(2차 오키나와 최대 8경기 등)를 고르세요.`; }
