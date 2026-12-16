/* Regional baseball in the existing amateur hub. The enclosing league view
   owns vertical scrolling. Selection, paging, confirmations and playback are UI only. */
const AM_DESKS=[['region','학교와 후원'],['cycle','창단·휴부'],['games','명승부'],['path','프로 가는 길'],['plans','육성 현황'],['desk','현장 소식']];
function amDeskTabs(){
  // Partner board (34g) sits next to 학교와 후원 while we run a club.
  const base=ME()>=0&&!G.unemp?[AM_DESKS[0],['mine','협력 학교'],...AM_DESKS.slice(1)]:AM_DESKS;
  if(!hsrOffice())return base;
  const n=hsrInbox().filter(x=>x.state==='sent').length;
  return [...base,['refs','추천 선수'+(n?' '+n:'')]];
}
const amDeskButton=(k,l)=>`<button class="lnk" data-a="amDesk" data-v="${esc(k)}">${esc(l)} ›</button>`;
const amLocalLink=n=>amLocalSchool(n)?`<button class="btn small" data-a="amPartner" data-v="${esc(n)}">${hsDir()?.n===n&&amHomeClub(amLocalSchool(n))?'연고 구단에 지원 신청':'지역 지원 내역'} ›</button>`:'';
function amDeskSelect(act,lab,L,value){
  return `<select class="am-fsel" data-a="${act}" aria-label="${esc(lab)}">${L.map(([k,n])=>`<option value="${esc(String(k))}"${String(value)===String(k)?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
}
function amDeskSeg(act,L,value){
  return `<div class="seg am-seg">${L.map(([k,n])=>`<button class="${k===value?'on':''}" data-a="${act}" data-v="${esc(k)}" aria-pressed="${k===value}">${esc(n)}</button>`).join('')}</div>`;
}
const amDeskPlayers=(id,n)=>{
  const p=G.players[id];
  if(G.amU?.L?.[id]?.n===n)return amLnkP({id,n});
  if(p&&p.name===n)return `<button class="lnk" data-a="player" data-v="${esc(String(id))}">${esc(n)}</button>`;
  if(typeof id==='string'&&id.startsWith('f')&&amFId(id))return amLnkP({id,n});
  return esc(n);
};
function amLocalStrip(S){
  const plan=G.amLife?.plan, last=G.amLife?.hist?.[0], g=amRecaps(S)[0];
  const total=AREA.reduce((k,a)=>k+a.hs.length,0);
  const msg=plan&&(plan.open.length||plan.risk.length)?`창단 준비 ${plan.open.length} · 휴부 심의 ${plan.risk.length}`:last&&(last.open.length||last.off.length)?`창단 ${last.open.length} · 휴부 ${last.off.length}`:'창단·휴부';
  const game=g?`${g.tags[0]||g.stage} · ${g.a} ${g.as}–${g.hs} ${g.h}`:'명승부';
  return `<div class="aml-strip"><b>지역 야구</b>${amDeskButton('region',`고교 ${total}곳 · 구단 지원`)}${amDeskButton('cycle',msg)}${amDeskButton('games',game)}${amDeskButton('path','프로 가는 길')}${ME()>=0&&!G.unemp?amDeskButton('mine','우리 협력 학교'):''}</div>`;
}
function amLocalView(S){
  const tabs=amDeskTabs(), k=tabs.some(([v])=>v===UI.amDesk)?UI.amDesk:'region';
  const body=k==='cycle'?amLifeView():k==='games'?amRecapsView(S):k==='path'?hsoUsPanel()+amPathView():k==='desk'?hsoBoard():k==='plans'?hsoPlans():k==='refs'?hsrClubView():k==='mine'?amPartnerView():amRegionView();
  return `<div class="aml" data-am-desk="${k}">
    <div class="ui-bar aml-bar"><h2 class="sec">${G.year} 지역 야구</h2><div class="ui-tools">${amDeskSeg('amDesk',tabs,k)}</div></div>${body}</div>`;
}
const amPopText=p=>p.toLocaleString('ko-KR',{maximumFractionDigits:1})+'만';
const amPopChange=r=>(r.dp>0?'+':'')+r.dp.toFixed(1)+'%';
const amRegionHelp='지역 인구와 야구팬 수가 늘면 창단 수요가 커집니다. 전국적으로도 성장하면 더 많은 학교가 생깁니다. 인구가 줄어도 초기 학교의 약 90%와 프로 구단 확장으로 창단한 팀을 권역별로 유지합니다.';
function amRegionTable(regs,selected){
  const regions=Object.values(regs), sum=k=>regions.reduce((s,r)=>s+r[k],0);
  const mode=POP_TR[popTrMode()].l, next=POP_TR[G.cfg?.popTrNext]?.l;
  const change={dp:(sum('pop')/sum('pop0')-1)*100};
  // Narrow tables keep each area label intact and put the change below
  // the population. Only the visible version participates in accessibility.
  const population=(tag,p,r)=>{
    const tone=r.dp>=.05?'aml-up':r.dp<-.05?'aml-down':'', delta=amPopChange(r);
    return `<${tag} class="num">${amPopText(p)}<span class="aml-pop-stack ${tone}">${delta}</span></${tag}>
      <${tag} class="num aml-pop-change ${tone}">${delta}</${tag}>`;
  };
  const total=`<tr><th>전국</th>${population('th',sum('pop'),change)}
    <th class="num">${sum('active')}</th><th class="num">${sum('places')}</th><th class="num">${sum('un')}</th></tr>`;
  const rows=regions.map(r=>`<tr class="${r===selected?'aml-sel':''}">
    <td><button class="lnk" data-a="amArea" data-v="${esc(r.a)}" aria-pressed="${r===selected}">${esc(r.a)}</button></td>
    ${population('td',r.pop,r)}
    <td class="num"><b>${r.active}</b></td><td class="num">${r.places}</td><td class="num">${r.un}</td></tr>`).join('');
  return csec(`전국 야구부 ${hiI(amRegionHelp)}`,`<div class="tw" data-tw-scroll><table class="am-lt aml-pop"><thead><tr><th>지역</th><th class="num">인구<span class="aml-pop-stack">기준 대비</span></th><th class="num aml-pop-change">기준 대비</th><th class="num">고교</th><th class="num">수요</th><th class="num">대학</th></tr></thead><tbody>${rows}</tbody><tfoot>${total}</tfoot></table></div>
    <div class="aml-row"><span>인구 추세 · ${esc(mode)}${next?' → '+esc(next)+' 예약':''}</span><button class="lnk" data-a="go" data-v="league:city">도시·시장 ›</button></div>
    <p class="aml-hint">${G.amFill?'매년 9월에 인구와 모집 상황, 전적, 재정을 살피고 1월에 참가 학교를 확정합니다.':'수요는 다음 시즌 44개교 합류를 포함한 추정치입니다. 합류 뒤부터 지역별로 창단과 휴부를 심의합니다.'}</p>`,amDeskButton('cycle','심의 내역'));
}
function amRegionView(){
  const regs=amRegions(), alumni=amAlumCounts(), J=hsDir(), my=ME(), own=G.schools?.[J?.n];
  const preferred=regs[UI.amArea]||regs[own?.area]||regs[my>=0?amLocalArea(my)?.k:'']||Object.values(regs)[0];
  const k=preferred.a, here=amLocalPrograms().filter(s=>s.area===k);
  const priority=x=>x.s.n===J?.n?9:(my>=0&&amLocalReach(x.s,my)?4:0)+(x.risk?(x.safe?2:3):amSupportOf(x.s)?.grant?0:1);
  const items=here.map(s=>{
    const risk=amLocalRisk(s.n), safe=risk&&amRiskSaved(s,risk,G.year,preferred,alumni);
    return {s,risk,safe,b:amLocalBudget(s,preferred,alumni)};
  }).sort((x,z)=>priority(z)-priority(x)||z.b.gap-x.b.gap||x.s.n.localeCompare(z.s.n,'ko'));
  const tab=UI.amKind||'all', match=items.filter(({s})=>tab==='all'||tab===(G.schools?.[s.n]?'hs':'col'));
  const pick=match.find(({s})=>s.n===UI.amPick)||match[0];
  const area=amDeskSelect('amArea','후원 지역',AREA.map(a=>[a.k,a.k]),k);
  const sel=amDeskSelect('amPick','후원 학교',match.map(({s,b,risk,safe})=>[s.n,s.n+(safe?' · 존속':risk?' · 휴부 심의':b.gap?' · '+money(b.gap)+' 부족':' · 충당')]),pick?.s.n);
  const kind=amDeskSelect('amKind','학교 유형',[['all','전체'],['hs','고교'],['col','대학']],tab);
  const line=`<div class="ui-tools aml-selects">${area}${kind}${sel}</div>`;
  const clubs=(G.teams||[]).filter(t=>amLocalArea(t.id)?.k===k);
  const next=G.teams.filter(t=>t.born===G.year+1&&amLocalArea(t.id,G.year+1)?.k===k);
  const local=(clubs.length?clubs.map(t=>esc(tshort(t.id))).join(' · '):'연고 구단 없음')+
    (next.length?' · '+next.map(t=>esc(tshort(t.id))).join(' · ')+' 내년부터 참여':'');
  const detail=pick?amSchoolAid(pick.s,pick.b,preferred,alumni):emptyState('이 지역의 야구부 등록을 기다리고 있습니다.');
  const schoolList=match.map(({s,b,risk,safe})=>{
    const a=amSupportOf(s);
    const status=risk?(safe?'존속':'휴부 심의'):s.born===G.year?'창단':G.schools?.[s.n]?'고교':'대학';
    const note=[a?.grant&&tshort(a.grant.tid)+' 후원',a?.mentor&&a.mentor.nm+' 지도'].filter(Boolean).join(' · ');
    return `<button data-a="amPick" data-v="${esc(s.n)}" class="aml-school${s===pick?.s?' aml-sel':''}" aria-pressed="${s===pick?.s}">
      <b>${schBadge(s.n,20)}${esc(s.n)}</b><span>${esc(status)}</span><span class="${b.gap?'aml-down':'aml-up'}">${b.gap?money(b.gap)+' 부족':'충당'}</span>
      ${note?`<small>${esc(note)}</small>`:''}</button>`;
  }).join('');
  const brief=`<p class="aml-hint">${esc(k)} · 인구 ${amPopText(preferred.pop)} 명 · 야구팬 ${amPopText(preferred.fans)} 명 · ${local}</p>`;
  const more=J?`<button class="lnk" data-a="amPartner" data-v="${esc(J.n)}">내 학교 ›</button>`:my>=0?`<button class="lnk" data-a="amArea" data-v="${esc(amLocalArea(my)?.k||k)}">연고지 ›</button>`:'';
  const help=amDeskButton('cycle','창단·휴부 현황');
  return `<div class="aml-area">
    <div class="aml-focus">${csec('구단과 학교 연결',line+brief+detail,more)}</div>
    <div class="aml-overview">${amRegionTable(regs,preferred)}${amAidLedger()}</div>
    <div class="aml-pool">${csec(`${esc(k)} · 지원 현황 ${match.length}곳`,`<div class="aml-schools">${schoolList||emptyState('아직 참가 학교가 없습니다.')}</div>`,help)}</div>
    </div>`;
}

function amAidLedger(){
  const my=ME(), own=hsDir()?.n, all=amLocalPrograms(), rows=[];
  for(const s of all){
    const x=amSupportOf(s);
    for(const key of Object.keys(AM_SUPPORT)){
      const a=x?.[key];
      if(!a||my>=0&&a.tid!==my||own&&s.n!==own)continue;
      rows.push({s,key,a});
    }
  }
  const lines=rows.sort((a,b)=>b.a.d-a.a.d).map(({s,key,a})=>`<div class="aml-row">
    <span>${dmd(a.d)} · ${amLnkS(s.n)}</span><span>${esc(my<0?tshort(a.tid)+' ':'')}${key==='grant'?'운영비':esc(a.nm)+' 지도'}</span><b>${money(AM_SUPPORT[key].cost)}</b></div>`);
  const total=rows.reduce((sum,r)=>sum+AM_SUPPORT[r.key].cost,0);
  return csec(`${my>=0?esc(tshort(my)):own?esc(own):'전국'} · 올해 협력 ${rows.length}건`,
    (lines.join('')||'<p class="aml-hint">이번 시즌 지원 내역이 없습니다.</p>')+
    `<p class="aml-hint">운영비는 3월부터, 선수 방문은 9월부터 신청합니다. 각각 구단당 연 2곳, 학교당 1회입니다. 지명 우선권은 없습니다.</p>`+amInvitePanel(my,own)+amPartnerOutcomes(my,own),`<b>${money(total)}</b>`);
}
/* Results since the previous partnership, including inactive schools.
   Only show published totals. No comparison with hidden ability or forecasts. */
function amPartnerOutcomes(tid,own){
  if(tid<0&&!own)return '';
  const programs=amLocalPrograms().concat(Object.values(G.amLife?.sleep||{}));
  const partners=programs.filter(s=>{
    const x=amSupportOf(s,G.year-1);
    return (tid>=0||s.n===own)&&[x?.grant,x?.mentor].some(v=>v&&(tid<0||v.tid===tid));
  });
  if(!partners.length)return '';
  const S=G.amL?.y===G.year?G.amL:null, picks=amProPicks(G.year);
  const changed=G.amLife?.hist?.find(y=>y.y===G.year);
  const rows=partners.map(s=>{
    const was=amSupportOf(s,G.year-1);
    const names=[was.grant&&(tid<0||was.grant.tid===tid)&&'운영비',was.mentor&&(tid<0||was.mentor.tid===tid)&&'방문 지도'].filter(Boolean);
    const saved=changed?.safe.find(r=>r.n===s.n), stats=Object.values(S?.rec||{}).find(t=>t[s.n])?.[s.n];
    const info=[amSleeping(s.n)?'휴부':saved?'존속 · '+saved.why:'참가'];
    if(stats&&stats[0]+stats[1]+stats[2])info.push('리그 '+stats[0]+'승 '+stats[1]+'패'+(stats[2]?' '+stats[2]+'무':''));
    const alumni=picks.filter(p=>p.hs===s.n||p.un===s.n&&!p.campus).length;
    if(alumni)info.push('출신 선수 '+alumni+'명 지명');
    return `<div class="aml-row">${amLnkS(s.n)}<b>${names.join(' · ')}</b></div><p class="aml-hint">${esc(info.join(' · '))}</p>`;
  }).join('');
  return `<details class="aml-outcomes"><summary>작년에 도운 학교 ${partners.length}곳의 올해 소식</summary>${rows}</details>`;
}
function amInvitePanel(my,own){
  const S=amSeasonOf(), now=dobj(G.day).m, y=G.year-(now<3?1:0);
  const match=(tid,hs)=>my>=0?tid===my:own?hs===own:true;
  const played=(S?.recaps?.invite||[]).filter(g=>match(g.tid,g.a));
  const planned=amInvitePairs(y).filter(x=>match(x.tid,x.hs));
  const season=planned.map(x=>`<div class="aml-row"><b>${y+1}년 3월 후보</b><span>${amLnkS(x.hs)} · ${amLnkS(x.un)}</span></div>`).join('');
  const games=played.map(g=>`<div class="aml-row"><span>${S.y}년 · ${esc(g.stage)}</span><button class="lnk" data-a="amInviteGo" data-v="${esc(amGameKey(g))}">${esc(g.a)} ${g.as}–${g.hs} ${esc(g.h)} ›</button></div>`).join('');
  const tip=`<p class="aml-hint">한 구단이 고교와 대학을 모두 도우면 다음 해 3월 1일 초청전 후보가 됩니다. 같은 지역, 먼저 맺은 인연 순으로 구단과 학교마다 한 경기씩 엽니다. 추가 비용은 없습니다.</p>`;
  return `<details class="aml-invites"${(my>=0||own)&&(games||season)?' open':''}><summary>구단 초청전 · 고교와 대학</summary>${season}${games}${tip}</details>`;
}
function amAidHistory(s){
  const seasons=[];
  for(let y=G.year-1;y>=G.year-3;y--){
    const x=amSupportOf(s,y)||{};
    const entries=[];
    if(x.contract)entries.push('신인 계약 '+x.contract.n+'명 · 용품 '+hsqWon(x.contract.amt));
    if(x.grant)entries.push(esc(tshort(x.grant.tid,y))+' 운영비 '+money(AM_SUPPORT.grant.cost));
    if(x.mentor)entries.push(esc(tshort(x.mentor.tid,y))+' '+amDeskPlayers(x.mentor.id,x.mentor.nm)+' 방문 지도');
    for(const d of x.debuts||[])entries.push(amDeskPlayers(d.id,d.n)+' 1군 데뷔'+(G.schools?.[s.n]?' · 동문회 장비 '+money(AM_DEBUT_GIFT):''));
    for(const d of s.don||[])if(d.y===y)entries.push(esc(d.who)+' · '+esc(d.why)+' '+hsqWon(d.amt));
    if(entries.length)seasons.push(`<div class="aml-row"><b>${y}년</b><div>${entries.join('<br>')}</div></div>`);
  }
  return seasons.length?`<details class="aml-past"><summary>지난 3년 구단 협력과 동문 소식</summary>${seasons.join('')}</details>`:'';
}
function amSchoolAid(s,b,r,alumni){
  const risk=amLocalRisk(s.n), safe=risk&&amRiskSaved(s,risk,G.year,r,alumni), my=ME(), J=hsDir(), hs=G.schools?.[s.n];
  const x=amSupportOf(s), funded=b.need-b.gap;
  const amount=b.gap?`<b class="aml-down">${money(b.gap)} 부족</b>`:'<b class="aml-up">필요액 충당</b>';
  const tag=risk?safe?'존속 · '+safe:'휴부 심의':s.born===G.year?'올해 창단':hs?'고교':'대학';
  const facts=[['필요액',b.need],['지자체',b.town],['동문회',b.alumniFund],['장비',b.equipment],['구단',b.grant]];
  const hint='내년 원정비와 장비비 중 외부 지원이 필요한 금액의 예상치입니다. 지역 인구와 프로 동문, 학교 전력에 따라 지원 규모가 달라집니다. 구단 후원 확정액은 한 번만 반영합니다.';
  const who=J?.n===s.n?`운영 계좌 ${money(J.bud)}`:my>=0&&hs?`구단 친분 ${schRelPeek(s,my)}`:'';
  const home=amHomeClub(s), own=!!G.unemp&&J?.n===s.n, partner=home?esc(tshort(home.id)):'없음';
  const eligible=home&&(own||home.id===my);
  const details=eligible?' · 친분 '+schRelPeek(s,home.id):'';
  const badge=`<div class="aml-row" data-am-home="${home?.id??''}"><b>연고 협력 구단</b><span>${partner}${details}</span></div>`;
  let controls=badge;
  if(!amLocalOn())controls+='<p class="aml-hint">아마추어 시즌이 열리면 지원할 수 있습니다.</p>';
  else if(eligible)controls+=(own?'<p class="aml-hint">연고 협력 구단 한 곳에 활동별로 연 1회 신청합니다.</p>':'')+amAidOptions(s,home.id,own);
  else if(!home&&amAnnualPartner(s)!=null)controls+='<p class="aml-hint">올해 협력 구단이 연고지를 옮겼습니다. 이미 받은 지원은 유지되며, 다음 시즌에 새 협력 구단을 확인할 수 있습니다.</p>';
  else if(own)controls+='<p class="aml-hint">지역에 협력 구단이 없습니다. 운영실에서 동문과 지역 상점에 도움을 요청할 수 있습니다.</p>'+hsoLink('aid','학부모·후원');
  else if(my>=0){
    controls+=`<p class="aml-hint">운영비와 방문 지도는 학교의 연고 협력 구단이 맡습니다. ${hs?'별도 장비 후원은 학교 정보에서 할 수 있습니다.':''}</p>`;
    if(hs&&!schGave(s)&&risk&&!safe)controls+=`<p class="aml-hint">학교 정보에서 장비를 후원해도 내년에 출전할 수 있습니다. ${amLnkS(s.n)}</p>`;
  }
  const gifts=(s.don||[]).filter(d=>d.y===G.year).map(d=>`<p class="aml-hint">${dmd(d.d)} · ${esc(d.who)} · ${esc(d.why)} ${hsqWon(d.amt)}</p>`).join('');
  const alumniDays=(x?.debuts||[]).map(v=>`<p class="aml-hint">${dmd(v.d)} · ${amDeskPlayers(v.id,v.n)}(${esc(tshort(v.t))}) 1군 데뷔${hs?' · 동문회 장비 '+money(AM_DEBUT_GIFT)+' 후원':''}</p>`).join('');
  const kit=x?.contract, gear=kit?`<div class="aml-row"><b>신인 계약 용품 · ${kit.n}명</b><span>${hsqWon(kit.amt)}</span></div>
    <p class="aml-hint">${Object.entries(kit.club).map(([t,v])=>esc(tshort(+t))+' '+hsqWon(v)).join(' · ')}<br>신인 계약금의 7%만큼 장비를 받았습니다. 외부 지원 예상액에는 연간 장비비 한도까지 반영합니다.</p>`:'';
  const help=x?.grant||x?.mentor?`<p class="aml-hint aml-up">${x.grant?esc(tshort(x.grant.tid))+' 운영비 '+money(b.grant)+' 지원 ':''}${x.mentor?esc(tshort(x.mentor.tid))+' '+amDeskPlayers(x.mentor.id,x.mentor.nm)+(x.mentor.alum?' 동문':'')+' 방문 지도':''}</p>`:'';
  return `<div class="aml-school-head"><div>${schBadge(s.n,40)}<strong><button class="lnk" data-a="amSch" data-v="${esc(s.n)}">${esc(s.n)}</button></strong> <span class="pill">${esc(tag)}</span></div><span>현역 프로 동문 ${b.alums}명 ${who?' · '+who:''}</span></div>
    <div class="aml-row"><b>${G.year+1}년 원정·장비 외부 지원 ${hiI(hint)}</b>${amount}</div>
    <div class="aml-fund" role="img" aria-label="필요액의 ${Math.round(100*funded/b.need)}% 확보"><i style="width:${100*funded/b.need}%"></i></div>
    <div class="aml-facts">${facts.map(([l,v])=>`<div><span>${l}</span><b>${money(v)}</b></div>`).join('')}</div>
    ${gear}${help}${alumniDays}${gifts}${controls}${hsoMini(s)}${amAidHistory(s)}`;
}
function amAidOptions(s,tid,ask){
  const x=amSupportOf(s);
  const fields=Object.entries(AM_SUPPORT).map(([k,v])=>{
    const why=ask?amAskWhy(s.n,k,tid):amSupportWhy(s.n,k,tid);
    const pct=ask&&!why?amAskPct(s,k,tid):0, m=k==='mentor'&&!why?amMentor(s,tid):null;
    const n=ask?1:v.limit-amLocalCount(tid,k);
    const effect=m?m.nm+(m.alum?' 동문':'')+' 방문 · 겨울 성장':G.schools?.[s.n]?'존속 보장 · 겨울 성장':'원정 지원 · 진학과 겨울 성장';
    const network=ask&&!why?pct-amAskPct(s,k,tid,undefined,true):0;
    const detail=why||[effect,ask?'승인 '+pct+'%':'',network?'단장 인맥 +'+network+'%p 포함':'',n+'회 남음'].filter(Boolean).join(' · ');
    const on=UI.amPledge?.n===s.n&&UI.amPledge.tid===tid&&UI.amPledge.k===k&&UI.amPledge.d===G.day&&UI.amPledge.ask===ask;
    const btn=on&&!why?`<div class="aml-confirm" role="group" aria-label="지원 확인">
      <b>${esc(tshort(tid))} → ${esc(s.n)} · ${v.n}</b>
      ${k==='mentor'?hsoSelectMentor(s,tid):''}
      <span>${ask?`승인되면 구단이 ${money(v.cost)}을 부담합니다. 거절되면 내년에 다시 신청할 수 있습니다.`:`구단 운영비에서 ${money(v.cost)}을 즉시 지출합니다.`}</span>
      <div class="ui-tools"><button class="btn" data-a="amPledgeCancel">취소</button><button class="btn primary" data-a="amPledgeConfirm">${ask?'신청 확정':'지원 확정'}</button></div></div>`:'';
    return `<div class="aml-action"><div><b>${v.n} · ${money(v.cost)}</b><span class="aml-hint">${esc(detail)}</span></div>
      <button class="btn small" data-a="amPledge" data-v="${k}" data-n="${esc(s.n)}" data-tid="${tid}"${why||on?' disabled':''}>${x?.[k]?'완료':ask?'신청하기':k==='grant'?'운영비 지원':'선수 파견'}</button>${btn}</div>`;
  });
  return `<div class="aml-actions">${fields.join('')}</div>`;
}

/* popYear stores a winter under the season just completed. A January school
   registration uses that winter's population, including the calendar rollover.
   Read both histories without synthesizing missing years in older saves. */
function amTrendSeries(regs,area){
  if(!G.amFill||!G.amLife?.hist?.length)return [];
  const cities=Object.values(regs).filter(r=>!area||r.a===area).flatMap(r=>r.cities);
  const groups=AREA.filter(a=>!area||a.k===area);
  const data=popGet(), P=data.c, years=new Map();
  const minYear=Math.max(G.amFill,G.year-60);
  for(const c of cities)for(const [year,pop] of P[c.city]?.h||[]){
    const y=year+1;
    if(y<minYear||y>G.year)continue;
    if(!years.has(y))years.set(y,{y,count:0,pop:0});
    const row=years.get(y);row.count++;row.pop+=pop;
  }
  // Recent annual records, then the recorded draft-season samples, then
  // the existing city's decennial snapshots. Never invent intermediate years.
  function earlier(y,pop){
    if(y<minYear||y>G.year||years.get(y)?.count===cities.length||!(pop>0))return;
    years.set(y,{y,count:cities.length,pop});
  }
  for(const r of G.amPools||[])if(r.pop?.length===AREA.length){
    earlier(r.y,AREA.reduce((v,a,i)=>v+(!area||a.k===area?r.pop[i]:0),0)/10);
  }
  for(const [year,snapshot] of Object.entries(data.dec||{})){
    if(cities.every(x=>Number.isFinite(snapshot?.[x.city])))earlier(+year+1,cities.reduce((v,c)=>v+snapshot[c.city],0));
  }
  return [...years.values()].filter(r=>r.count===cities.length).sort((a,b)=>a.y-b.y)
    .map(r=>({y:r.y,pop:r.pop,n:groups.reduce((n,a)=>n+amYearSchools(a,r.y).length,0)}));
}
/* Show the actual regional demand calculation from day one. Older saves
   without annual samples should never get synthetic history or a flat graph. */
function amDemand(regs,area){
  const regions=area?[regs[area]]:Object.values(regs);
  const sum=k=>regions.reduce((v,r)=>v+r[k],0);
  const n=sum('active'), demand=sum('places'), floor=sum('floor'), growth=sum('expansion');
  const setting=POP_TR[popTrMode()].l, scheduled=POP_TR[G.cfg?.popTrNext]?.l;
  const change=k=>amPopChange({dp:(sum(k)/sum(k+'0')-1)*100});
  const items=[['현재 참가',n],['예상 수요',demand],[G.amFill?'최소 유지':'합류 후 최소',floor]];
  const missing=regions.reduce((v,r)=>v+Math.max(0,r.floor-r.active),0);
  const outlook=!G.amFill?'기존 학교가 모두 합류한 뒤 지역별 창단과 휴부를 심의합니다.':
    missing?'최소 팀 수에 못 미치는 권역에서 창단과 재창단을 우선 검토합니다.':
    n<demand?'참가 학교보다 수요가 '+(demand-n)+'곳 많습니다. 창단과 휴부 중인 팀의 복귀를 검토합니다.':
    n>demand?'참가 학교가 수요보다 '+(n-demand)+'곳 많습니다. 모집과 재정, 성적을 함께 심의합니다.':
    '현재 참가 학교 수와 예상 수요가 같습니다. 모집과 운영이 모두 어려운 학교는 심의를 받을 수 있습니다.';
  return `<div class="aml-demand">
    <div class="aml-row"><b>인구 추세 · ${esc(setting)}${scheduled?' → '+esc(scheduled)+' 예약':''}</b><button class="lnk" data-a="go" data-v="league:city">도시·시장 ›</button></div>
    <div class="aml-capacity">${items.map(([label,num])=>`<div><span>${label}</span><b>${num}곳</b></div>`).join('')}</div>
    <div class="aml-row"><span>인구 ${amPopText(sum('pop'))} 명</span><span>기준 대비 ${change('pop')}</span></div>
    <div class="aml-row"><span>야구팬 ${amPopText(sum('fans'))} 명</span><span>기준 대비 ${change('fans')}</span></div>
    <p class="aml-hint">${outlook}${growth?' 프로 구단 확장으로 생긴 '+growth+'곳은 최소 팀 수에 포함합니다.':''}</p>
    <details><summary>예상 수요는 어떻게 정하나요?</summary>
      <p class="aml-hint">권역별 인구 변화율에 75%, 야구팬 수 변화율에 25%의 비중을 둡니다. 수요가 늘 때는 전국 추세에 따라 증가율을 최대 두 배까지 반영하고, 줄 때는 감소율의 30%만 반영합니다.</p>
      <p class="aml-hint">처음 참가한 팀 수의 약 90%를 권역마다 유지합니다. 해마다 지역별로 최대 한 곳씩, 전국에서 최대 세 곳씩 창단하거나 휴부할 수 있습니다.</p>
    </details>
  </div>`;
}
function amTrendView(regs){
  const area=regs[UI.amTrendArea]?.a||'', all=amTrendSeries(regs,area);
  const controls=amDeskSelect('amTrendArea','추이 지역',[['','전국'],...AREA.map(a=>[a.k,a.k])],area);
  const now=amDemand(regs,area);
  if(all.length<2)return csec('인구와 고교 야구부',now+'<p class="aml-hint">등록 기록이 두 해 이상 쌓이면 인구와 야구부 수를 그래프로 비교합니다.</p>',controls);
  const recent=all.filter(r=>r.y>=G.year-10);
  const select=recent.length>1&&recent.length<all.length;
  const long=!select||UI.amTrendSpan!=='recent', series=long?all:recent;
  const span=select?amDeskSeg('amTrendSpan',[['recent','최근 10년'],['long','장기 기록']],long?'long':'recent'):'';
  const first=series[0], last=series.at(-1);
  const rate=(r,k)=>100*(r[k]/first[k]-1);
  const change=series.flatMap(r=>[rate(r,'pop'),rate(r,'n')]);
  const lo=Math.min(-1,Math.floor(Math.min(...change))), hi=Math.max(1,Math.ceil(Math.max(...change)));
  const label=v=>(v>0?'+':'')+v.toFixed(1)+'%';
  const x=r=>44+290*(r.y-first.y)/(last.y-first.y), y=v=>8+66*(hi-v)/(hi-lo);
  const line=(k,cls)=>{
    const points=series.map(r=>[x(r),y(rate(r,k))]);
    return `<g class="${cls}"><polyline points="${points.map(p=>p.join(',')).join(' ')}"/>${points.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="${points.length>25?1.5:2.5}"><title>${series[i].y}년 · ${k==='pop'?amPopText(series[i].pop):series[i].n+'개교'}</title></circle>`).join('')}</g>`;
  };
  const rows=series.map(r=>`<tr><td>${r.y}</td><td class="num">${amPopText(r.pop)}</td><td class="num">${r.n}</td></tr>`).join('');
  const info=`${area||'전국'} · ${first.y}년 대비 ${last.y}년 인구 ${label(rate(last,'pop'))}, 고교 야구부 ${label(rate(last,'n'))}`;
  return csec('인구와 고교 야구부 추이',now+`${span}<p class="aml-hint">${first.y}년 대비 ${last.y}년 변화${last.y-first.y+1>series.length?' · 인구 기록이 남은 해만 표시합니다.':''}</p>
    <div class="aml-row"><b class="aml-popline">인구 ${label(rate(last,'pop'))}</b><b class="aml-teamline">야구부 ${first.n} → ${last.n}곳</b></div>
    <svg class="aml-trend" viewBox="0 0 344 96" role="img" aria-label="${esc(info)}">
      <text x="1" y="12">+${hi}%</text><text x="1" y="77">${lo}%</text>
      <path d="M39 ${y(0)}H341"/><text x="44" y="94">${first.y}년</text><text text-anchor="end" x="334" y="94">${last.y}년</text>
      ${line('pop','aml-popline')}${line('n','aml-teamline')}
    </svg>
    <details class="aml-years"><summary>연도별 수치 보기</summary><table class="am-lt"><thead><tr><th>등록 연도</th><th class="num">인구</th><th class="num">참가 학교</th></tr></thead><tbody>${rows}</tbody></table></details>`,controls);
}
function amLifeView(){
  const st=G.amLife, p=st?.plan, regs=amRegions(), al=amAlumCounts();
  const count=Object.values(regs).reduce((v,r)=>v+r.active,0);
  const sleepers=Object.values(st?.sleep||{}), h=st?.hist||[];
  const review=(p?.risk||[]).map(r=>{
    const s=G.schools?.[r.n]; if(!s)return '';
    const safe=amRiskSaved(s,r,p.y,regs[r.a],al), b=amLocalBudget(s,regs[r.a],al);
    return `<div class="aml-risk"><div class="aml-row">${amLnkS(r.n)}<span class="${safe?'aml-up':'aml-down'}">${safe?'존속 · '+esc(safe):'휴부 심의'}</span></div>
      <p>${esc(r.a)} · 인구 ${amPopChange(regs[r.a])} · ${r.w}승 ${r.l}패 · 신입 유망주 ${r.intake}명</p>
      <div class="aml-row"><b>${b.gap?money(b.gap)+' 부족':'필요액 충당'}</b>${amLocalLink(r.n)}</div></div>`;
  }).join('');
  const next=(p?.open||[]).map(r=>`<div class="aml-row"><span>${esc(r.a)} · ${r.back?amLnkS(r.n):`<b>${esc(r.n)}</b>`}</span><span class="aml-up">${r.back?'재창단':'창단'} 준비</span></div>`).join('');
  const forecast=review+next||emptyState(p?'올해는 변동 예정인 학교가 없습니다.':!G.amFill?'기존 주말리그 참가 학교가 모두 합류한 뒤부터 지역별 수요를 심의합니다.':'9월 1일에 다음 시즌 창단과 휴부 후보를 발표합니다.');
  const past=h.map(x=>{
    const rows=[
      ...x.open.map(z=>[z,z.back?'재창단':'창단','aml-up',null]),
      ...x.safe.map(z=>[z,'존속 · '+z.why,'aml-up',null]),
      ...x.off.map(z=>[z,`휴부 · ${Object.values(z.moves).reduce((a,b)=>a+b,0)}명 전학`,'aml-down',z.moves])
    ];
    return `<div class="aml-season"><div class="aml-row"><b>${x.y}년 · 고교 ${x.total}곳</b><span>창단 ${x.open.length} · 휴부 ${x.off.length}</span></div>
      ${rows.map(([z,msg,cl,moves])=>`<div class="aml-row"><span>${esc(z.a)} · ${amLnkS(z.n)}</span><span class="${cl}">${esc(msg)}</span></div>
        ${moves?`<details><summary>전학생을 받은 학교 ${Object.keys(moves).length}곳</summary>${amDestinations(moves)}</details>`:''}`).join('')||'<p class="aml-hint">변동 없음</p>'}</div>`;
  }).join('');
  const off=sleepers.map(s=>`<div class="aml-row">${amLnkS(s.n)}<span>${esc(s.area)} · ${s.paused}년부터</span></div>`).join('');
  return `<div class="aml-two"><div>${csec(`${G.year+1}년 참가 심의`,forecast+
    '<p class="aml-hint">12월 말까지 운영비나 장비를 지원받거나 지명 지원금을 확보하면 내년에도 리그에 참가합니다. 전학 자리가 부족해도 휴부를 미룹니다.</p>',amDeskButton('region','지역별 지원'))}
    ${amPoolSummary(regs)}
    ${csec(`휴부 중인 야구부 ${sleepers.length}곳`,(off||emptyState('현재 휴부 중인 야구부가 없습니다.'))+
    '<p class="aml-hint">휴부한 학교는 기록과 시설을 보관합니다. 두 시즌을 쉰 뒤 지역 수요가 회복되면 재창단 심의에서 우선권을 받습니다.</p>')}</div>
    <div>${amTrendView(regs)}${csec(`참가 학교 변동 · 현재 ${count}곳`,past||emptyState('1월에 확정한 창단·휴부·존속 기록을 이곳에 보관합니다.'))}</div></div>`;
}
function amDestinations(moves){
  return `<div class="aml-dest">${Object.entries(moves).map(([n,v])=>`<span>${amLnkS(n)} ${v}명</span>`).join('')}</div>`;
}
function amPausedSchool(s){
  const n=s.n, off=G.amLife?.hist.find(x=>x.y===s.paused)?.off.find(x=>x.n===n);
  const periods=amSchoolPeriods(n).map(([y,b])=>`<p>${y}년 휴부${b?' · '+b+'년 재창단':''}</p>`).join('');
  const card=csec('휴부 기록',periods+(off?amDestinations(off.moves):''),amDeskButton('cycle','창단·휴부'));
  return `<section class="club-page-body ws-own sch-page hs5-page" data-club-view="sch:${esc(n)}"><div class="club-profile-grid panel-flow">${card}${hs5SeasonView(n)}${hs5CoachView(s)}${hs5AlumniView(n)}</div></section>`;
}

/* Hide the final score and standout lines until the last inning in playback.
   Column order follows baseball convention, road team batting first. */
const amGameKey=g=>g.d+'-'+g.lvl+'-'+g.h;
function amInviteResult(g){
  if(g.lvl!=='invite')return '';
  const matriculated=(g.admitted||[]).map(x=>amDeskPlayers(x.id,x.n)).join(', ');
  return `<p class="aml-hint">두 학교를 후원한 구단이 출전 선수를 관찰했습니다. 출전한 고교 3학년은 진학할 때 상대 대학 야구부를 더 선호합니다. 초청전은 공식 기록에 포함되지 않습니다.</p>
    ${matriculated?`<p class="aml-hint aml-up">${amLnkS(g.a)} ${matriculated} → ${amLnkS(g.h)} 진학</p>`:''}`;
}
function amRecapsView(S){
  const source=amRecaps(S).length?S:G.amLp;
  const all=amRecaps(source);
  const options=[['all','전체'],['hs','고교'],['col','대학'],...(all.some(g=>g.lvl==='invite')?[['invite','초청전']]:[])];
  const kind=options.some(([k])=>k===UI.amMatchKind)?UI.amMatchKind:'all';
  const games=all.filter(g=>kind==='all'||g.lvl===kind);
  const filter=amDeskSeg('amMatchKind',options,kind);
  const help='하루에 고교와 대학에서 한 경기씩 뽑고 전국대회 결승은 모두 남깁니다. 관심 학교, 라이벌전, 역전과 연장전을 우선합니다.';
  if(!games.length)return csec(`명승부 ${hiI(help)}`,emptyState('개막 뒤 실제로 치른 경기에서 명승부를 선정합니다.'),filter);
  const key=amGameKey, g=games.find(x=>key(x)===UI.amMatchPick)||games[0], max=g.line.a.length;
  const inn=key(g)===UI.amMatchPick?Math.max(0,Math.min(max,UI.amInning??max)):max, done=inn===max;
  const sum=(k,i)=>g.line[k].slice(0,i).reduce((a,b)=>a+(+b||0),0);
  const cell=(k,i)=>i<inn?g.line[k][i]:'·';
  const width=typeof innerWidth==='number'&&innerWidth<600?5:10;
  const windows=Array.from({length:Math.ceil(max/width)},(_,i)=>Array.from({length:Math.min(max-i*width,width)},(_,j)=>i*width+j));
  const score=windows.map((L,i)=>`<div class="tw" data-tw-scroll><table class="am-lt aml-lines"><thead><tr><th>학교</th>${L.map(j=>`<th>${j+1}</th>`).join('')}<th>득점</th></tr></thead>
    <tbody>${['a','h'].map(k=>`<tr><td>${amLnkS(g[k])}</td>${L.map(j=>`<td class="${j===inn-1?'aml-sel':''}">${cell(k,j)}</td>`).join('')}
    <td><b>${sum(k,Math.min(inn,L.at(-1)+1))}</b></td></tr>`).join('')}</tbody></table></div>`).join('');
  const final=done?g.tags.join(' · ')||'경기 종료':inn?inn+'회 종료':'경기 시작 전';
  const stars=g.stars.map((x,i)=>x?`<div class="aml-star"><div><span>${esc(i?g.a:g.h)} · ${x.gr}학년</span>
    <b>${amDeskPlayers(x.id,x.n)}</b></div><b>${esc(x.b)}</b></div>`:'').join('');
  const last=inn?`${inn}회초 ${esc(g.a)} ${g.line.a[inn-1]}점 · ${inn}회말 ${g.line.h[inn-1]==='X'?'홈팀 리드로 종료':esc(g.h)+' '+g.line.h[inn-1]+'점'}`:'다음 회를 누르면 이닝별 득점을 확인합니다.';
  const watch=`<div class="aml-score"><div class="aml-row"><b>${esc(g.stage)} · ${dmd(g.d)}</b><span class="aml-up">${esc(final)}</span></div>${score}
    <p class="aml-hint" aria-live="polite">${last}${done&&g.hs===g.as&&g.w?' · '+esc(g.w)+' 추첨승':''}</p>
    <div class="ui-tools">${[[0,'처음부터'],[inn-1,'이전 회'],[inn+1,'다음 회'],[max,'최종 결과']].map(([v,l])=>`<button class="btn small" data-a="amInning" data-v="${v}" data-game="${esc(key(g))}"${v<0||v>max||v===inn?' disabled':''}>${l}</button>`).join('')}</div>
    ${done?`${amInviteResult(g)}<h3>양 팀의 활약 선수</h3>${stars}`:''}</div>`;
  const list=games.map(x=>`<button class="aml-game${g===x?' aml-sel':''}" data-a="amMatchPick" data-v="${esc(key(x))}" aria-pressed="${g===x}">
    <span>${dmd(x.d)} · ${esc(x.stage)}</span><b>${esc(x.a)} – ${esc(x.h)}</b></button>`).join('');
  const select=amDeskSelect('amMatchPick','명승부 선택',games.map(x=>[key(x),dmd(x.d)+' '+x.a+' – '+x.h]),key(g));
  return `<div class="aml-recap"><div>${csec(`${source.y} 명승부 ${hiI(help)}`,`<div class="aml-game-picker">${select}</div>`+watch,filter)}</div>
    <div class="aml-game-list">${csec('경기 선택',list)}</div></div>`;
}
function amPathSlice(rows){
  const size=18,pages=Math.ceil(rows.length/size),page=Math.max(0,Math.min(pages-1,UI.amPathPage||0));
  const nav=pages>1?`<div class="ui-tools"><button class="btn small" data-a="amPathPage" data-v="${page-1}"${page?'':' disabled'}>이전</button><span>${page+1} / ${pages}</span><button class="btn small" data-a="amPathPage" data-v="${page+1}"${page===pages-1?' disabled':''}>다음</button></div>`:'';
  return {items:rows.slice(page*size,(page+1)*size),nav};
}
/* The saved pool counts every slot, including opportunistic local picks.
   Use the archived league size. Current membership can differ by many clubs.
   Omit the split on incomplete saves instead of inferring a reason for a pass. */
function amPickUsage(r){
  if(!r?.teams||r.picked==null||!r.slots)return '';
  const ordered=r.teams*DRAFT_ROUNDS, extra=r.slots-ordered, skipped=r.slots-r.picked;
  if(extra<0||skipped<0||!extra&&!skipped)return '';
  const log=G.dlog?.[r.y];
  if(!log||log.length!==r.picked||log.some(x=>!Number.isInteger(x.rd)||x.rd<0||x.rd>DRAFT_ROUNDS))return '';
  const early=log.filter(x=>x.rd===0).length, main=r.picked-early;
  if(main>ordered||early>extra)return '';
  const intro=hiI('그해 전체 드래프트의 지명 인원과 순번 수입니다. 1라운드 앞에 신생 구단 우선지명과 연고 지명이 있을 수 있습니다. 연고 지명은 해당 권역 선수만 뽑을 수 있으며, 구단이 건너뛸 수 있습니다.');
  return `<div class="aml-row aml-usage"><span>1~${DRAFT_ROUNDS}라운드 ${main}/${ordered} ${intro}</span>
    ${extra?`<span>우선·연고 지명 ${early}/${extra}</span>`:''}${skipped?`<b>건너뛴 순번 ${skipped}개</b>`:''}</div>`;
}
function amPathView(){
  const years=Object.keys(G.dlog||{}).map(Number).sort((a,b)=>b-a).filter(y=>G.dlog[y]?.length);
  const varsity=amVarsityPaths();
  if(!years.length&&!varsity.length)return csec('프로 가는 길',emptyState('신인 드래프트가 끝나면 고교에서 대학과 프로로 이어지는 선수별 진로가 공개됩니다.'),amDeskButton('games','명승부'));
  const open=varsity.length>0&&(UI.amPathYear===-1||!years.length);
  const y=open?-1:years.includes(UI.amPathYear)?UI.amPathYear:years[0];
  const select=amDeskSelect('amPathYear','진학·지명 기록',[...(varsity.length?[[-1,'현재 대학 야구부']]:[]),...years.map(y=>[y,y+'년 드래프트'])],y);
  if(open)return amVarsityView(varsity,select);
  // Include every recorded pick. A returning player or an older draft may
  // have no known school. Never assign one just to make the counts agree.
  const linked=new Map(amProPicks(y).map(x=>[x.id,x]));
  const all=G.dlog[y].map(x=>linked.get(x.id)||x);
  const unknown=x=>!x.hs&&!x.un, missing=all.filter(unknown).length;
  const test=(x,v)=>v==='via'?x.hs&&x.un&&!x.campus:v==='hs'?x.hs&&!x.un:v==='col'?x.un:v==='missing'?unknown(x):v==='watch'?x.watched?.includes(ME()):true;
  const options=[['all','전체'],['hs','고졸'],['col','대졸'],['via','고교부터 추적'],
    ...(missing?[['missing','학교 미확인']]:[]),...(ME()>=0?[['watch','관심']]:[])];
  const k=options.some(([v])=>v===UI.amPathKind)?UI.amPathKind:'all';
  const filters=amDeskSeg('amPathKind',options.map(([v,l])=>[v,l+' '+all.filter(x=>test(x,v)).length]),k);
  const paths=all.filter(x=>test(x,k)).sort((a,b)=>Number(!!test(b,'via'))-Number(!!test(a,'via'))||a.rd-b.rd||a.no-b.no);
  const {items,nav}=amPathSlice(paths);
  const rows=items.map(x=>{
    const h=x.hs?amLnkS(x.hs):'', u=x.un?amLnkS(x.un):'';
    const college=x.campus?' (일반 진학)':'', pick=x.terr?'연고 지명':x.rd===0?dpkTxt(x):x.rd+'R '+x.no+'순위';
    const before=x.before?amLnkS(x.before)+' → ':'';
    const club=`<span>${badge(x.t,20)}<b>${esc(tshort(x.t,y))}</b></span>`;
    const debut=x.debut?`<span class="aml-debut">첫 1군 · ${x.debut.y}년 ${dmd(x.debut.d)} ${esc(tshort(x.debut.t,x.debut.y))} 대 ${esc(tshort(x.debut.opp,x.debut.y))}</span>`:'';
    return `<div class="aml-path aml-drafted"><div><b>${amDeskPlayers(x.id,x.nm)}</b> <span>${esc(x.pos||'')}</span></div>
      <div>${unknown(x)?'<span>학교 미확인</span>':before+h+(h&&u?' → ':'')+u+college}</div><div>${club}<span>${pick}</span>${debut}</div></div>`;
  }).join('');
  const msg=k==='missing'?'출신 학교 기록이 없는 지명자입니다. 전체 지명 인원에 포함됩니다.':
    k==='watch'?'지명 당시 우리 구단이 지켜보던 선수입니다.':
    '고교부터 추적에는 고교를 졸업하고 대학 야구부에서 뛴 지명자가 표시됩니다.';
  const body=`${amPickUsage(G.amPools?.find(r=>r.y===y))}<div class="aml-row">${filters}${nav}</div><p class="aml-hint">${msg}</p>
    <div class="aml-paths">${rows||emptyState('해당하는 지명자가 없습니다.')}</div>`;
  const switchTo=varsity.length?`<button class="lnk" data-a="amPathYear" data-v="-1">대학 진학생 ${varsity.length}명 ›</button>`:'';
  return csec('프로 가는 길',body,`<div class="ui-tools">${switchTo}${select}</div>`);
}

function amEarlierRows(player){
  const rows=player.hsY||player.hs4Y;
  if(!player.hs4School||!rows?.length)return '';
  const p={isP:!!(player.P??player.isP),college:false,amY:rows};
  amTotFix(p);
  return `<h3>고교 기록 · ${amLnkS(player.hs4School)}</h3>${amYearTable(p)}`;
}
function amCrownPanel(S){
  const T=S.tour?.uc;
  const help='세 조 1·2위와 조 3위 중 상위 두 학교가 8강에 진출합니다. 조 간 비교는 승률, 경기당 득실차, 경기당 득점 순입니다. 같은 조와의 8강 맞대결을 가급적 피합니다.';
  if(T){
    const next=T.ch?'':`<div class="am-lc"><div class="am-lc-h">${dmd(T.days[T.rd.length])} · 왕중왕전 ${amRvRd(T.cur.length)}</div>${T.cur.flatMap((n,i)=>i%2?[]:[`<div class="aml-row">${amLnkS(n)}<span>대</span>${amLnkS(T.cur[i+1])}</div>`]).join('')}</div>`;
    return `<div class="aml-crown">${amTourBox(T)}${amTourLeadBox(S,T)}</div>${next}`;
  }
  const field=S.live&&S.y===G.year?amCrownField(S):[];
  const rows=field.map(r=>`<div class="aml-row"><span>${esc(r.g.replace('U-리그 ',''))} ${r.rank}위</span>${amLnkS(r.n)}<span>${r.w}승 ${r.l}패</span></div>`);
  return `<div class="am-lc"><div class="am-lc-h">대학 왕중왕전 ${hiI(help)}</div>
    <p class="aml-hint">8월 19일 8강 · 24일 4강 · 29일 결승</p>
    <p class="aml-hint">각 조 1·2위와 3위 중 상위 두 팀이 진출합니다.</p>
    ${rows.length?`<b>현재 진출권</b>${rows.join('')}`:''}</div>`;
}
/* A confirmation is valid only for the reviewed school, club and game date. */
// The phone stack restores the previous scroll offset after rendering. An
// explicit selection must reveal the school or action in that scroll owner.
// Keep an already visible selection in place. Ignore a superseded render.
function amRevealSchool(key){
  const card=document.querySelector('.aml .aml-focus');
  if(!card)return;
  requestAnimationFrame(()=>{
    if(!card.isConnected)return;
    const row=Object.hasOwn(AM_SUPPORT,key)?card.querySelector('[data-a="amPledge"][data-v="'+key+'"]')?.closest('.aml-action'):null;
    const focus=row?.querySelector('.aml-confirm')||row||card.querySelector('.aml-school-head');
    if(!focus)return;
    let sc=card.parentElement;
    while(sc&&!(sc.scrollHeight>sc.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;
    if(!sc)return;
    const r=focus.getBoundingClientRect(), frame=sc.getBoundingClientRect();
    if(r.top>=Math.max(0,frame.top)&&r.bottom<=Math.min(innerHeight,frame.bottom))return;
    const dest=row?(focus===row?card.querySelector('[data-am-home]'):row):card;
    wsTarget(sc,dest||focus);
  });
}
function amDeskUpdate(changes){
  Object.assign(UI,{amPledge:null},changes);
  render();
}
Object.assign(A,{
  amDesk(v){
    UI.hsrReply=null;
    const key=amDeskTabs().some(([k])=>k===v)?v:'region';
    UI.amSch=null; UI.amP=null; UI.amPledge=null; UI.amRet=null;
    UI.it=UI.it||{}; UI.it.amhub='local';
    if(UI.tab!=='league'||UI.lseg!=='am'||UI.modal)A.go('league:am');
    UI.it.amhub='local'; UI.amDesk=key; render();
  },
  amArea(v){ amDeskUpdate({amArea:v,amPick:null}); amRevealSchool(); },
  amPick(v){ amDeskUpdate({amPick:v}); amRevealSchool(); },
  amTrendArea(v){ amDeskUpdate({amTrendArea:v}); },
  amTrendSpan(v){ amDeskUpdate({amTrendSpan:v==='recent'?'recent':'long'}); },
  amKind(v){ amDeskUpdate({amKind:v,amPick:null}); },
  amPartner(v){
    const s=amLocalSchool(v);
    if(!s)return toast('등록된 학교가 없습니다.');
    Object.assign(UI,{amPick:s.n,amArea:s.area,amKind:'all'});
    A.amDesk('region'); amRevealSchool();
  },
  amPledge(k,el){
    const n=el?.dataset.n, tid=Number(el?.dataset.tid), ask=!!G.unemp;
    if(!ask&&tid!==ME())return;
    const why=ask?amAskWhy(n,k,tid):amSupportWhy(n,k,tid);
    if(why)return toast(why);
    const pid=k==='mentor'?amMentor(amLocalSchool(n),tid)?.id:null;
    amDeskUpdate({amPick:n,amPledge:{k,n,tid,ask,d:G.day,pid}});
    amRevealSchool(k);
  },
  amPledgeCancel(){ const k=UI.amPledge?.k; amDeskUpdate({}); amRevealSchool(k); },
  amPledgeConfirm(){
    const p=UI.amPledge; UI.amPledge=null;
    if(!p||p.d!==G.day||p.ask!==!!G.unemp||!p.ask&&p.tid!==ME()||UI.amPick!==p.n||UI.it?.amhub!=='local'){
      toast('지원 내용을 다시 확인해 주세요.'); render(); return;
    }
    const w=p.ask?amLocalAsk(p.n,p.k,p.tid,p.pid):amSupport(p.n,p.k,p.tid,p.pid);
    if(w)toast(w);
    else{
      const ok=amSupportOf(amLocalSchool(p.n))?.[p.k]?.tid===p.tid;
      toast(ok?p.n+' · '+AM_SUPPORT[p.k].n+' 확정':tshort(p.tid)+'에서 이번 요청을 거절했습니다.');
      save();
    }
    render(); amRevealSchool(p.k);
  },
  amInviteGo(v){
    Object.assign(UI,{amMatchKind:'invite',amMatchPick:v,amInning:null});
    A.amDesk('games');
  },
  amMatchPick(v){ amDeskUpdate({amMatchPick:v,amInning:null}); },
  amMatchKind(v){ amDeskUpdate({amMatchKind:v,amMatchPick:null,amInning:null}); },
  amInning(v,el){ amDeskUpdate({amMatchPick:el.dataset.game,amInning:+v}); },
  amPathYear(v){ amDeskUpdate({amPathYear:+v,amPathKind:'all',amPathPage:0}); },
  amPathKind(v){ amDeskUpdate({amPathKind:v,amPathPage:0}); },
  amPathPage(v){ amDeskUpdate({amPathPage:+v}); }
});

function amVarsityView(varsity,select){
  const F=new Set(G.amFw?.[ME()]||[]), active=hsDir()?.n;
  const opts=[['all','전체'],['0','진학 예정'],['1','1학년'],['2','2학년'],['3','3학년'],['4','4학년'],...(ME()>=0?[['watch','관심']]:[])];
  const k=opts.some(([v])=>v===UI.amPathKind)?UI.amPathKind:'all';
  const filter=(x,v)=>v==='all'||(v==='watch'?F.has(x.id):String(x.g)===v);
  const rows=varsity.filter(x=>filter(x,k));
  const score=x=>(F.has(x.id)?30:0)+(x.hs===active?15:0)+(F.has('s:'+x.hs)||F.has('s:'+x.un)?10:0)+x.g;
  rows.sort((a,b)=>score(b)-score(a)||a.un.localeCompare(b.un,'ko')||a.n.localeCompare(b.n,'ko'));
  const {items,nav}=amPathSlice(rows);
  const filters=amDeskSeg('amPathKind',opts.map(([v,l])=>[v,l+' '+varsity.filter(x=>filter(x,v)).length]),k);
  const html=items.map(x=>{
    const star=ME()>=0?`<button class="am-star${F.has(x.id)?' on':''}" aria-label="${esc(x.n)} 관심 선수" aria-pressed="${F.has(x.id)}" data-a="amFollow" data-v="${x.id}">${F.has(x.id)?'★':'☆'}</button>`:'';
    return `<div class="aml-path"><div>${star}<b>${amDeskPlayers(x.id,x.n)}</b></div>
      <div>${amLnkS(x.hs)} → ${amLnkS(x.un)}</div><div><b>${x.g?x.g+'학년':'진학 예정'}</b><span>${x.y}년 드래프트</span></div></div>`;
  }).join('');
  return csec('대학 진학생',`<div class="aml-row">${filters}${nav}</div>
    <p class="aml-hint">고교에서 대학 야구부로 진학한 선수를 관심 순으로 봅니다. 이름을 눌러 고교 시절과 대학 기록을 함께 확인하세요.</p>
    <div class="aml-paths">${html||emptyState('해당하는 선수가 없습니다.')}</div>`,select);
}

function amContractView(){
  const report=G.amKit;
  if(!report||!Object.keys(report.club).length)return '';
  const ids=Object.keys(report.club).map(Number), data=report.club;
  const amount=v=>Math.round(mvAdj(v)*100).toLocaleString('ko-KR');
  const byClub=ids.map(t=>{
    const q=data[t];
    return `<tr><td>${esc(tshort(t,report.y))}</td><td class="num">${amount(q.ms)}</td><td class="num">${amount(q.hs)}</td><td class="num">${amount(q.un)}</td></tr>`;
  }).join('');
  return `<details class="aml-years aml-contract"><summary>${report.y}년 신인 계약과 야구용품 지원</summary>
    <p class="aml-hint">신인을 뽑은 구단이 출신 중학교에 계약금의 3%, 마지막 학교에 7%만큼 용품을 보냅니다. 중학교는 구단별 합계만 집계합니다. 지원 중단 중인 고교는 제외합니다.</p>
    <table class="am-lt"><caption>용품 지원액 · 만 원</caption><thead><tr><th>구단</th><th class="num">중학교</th><th class="num">고교</th><th class="num">대학</th></tr></thead>
    <tbody>${byClub}</tbody></table></details>`;
}
function amPoolSummary(regs){
  const total=Object.values(regs).reduce((n,r)=>n+r.floor,0);
  const r=amCurrentPool(), prev=(G.amPools||[]).filter(z=>z.y<G.year).slice(0,60);
  let info='';
  if(r){
    const result=r.picked!=null?'실제 지명 '+r.picked+'명':'순번당 후보 '+(r.total/Math.max(1,r.slots)).toFixed(2)+'명';
    info=`<div class="aml-row"><b>${r.y}년 전체 후보 ${r.total}명</b><span>${r.basic?'기본 ':''}지명 순번 ${r.slots}개</span></div>
      <div class="aml-row"><span>고교 ${r.hs}명 · 대학 ${r.un}명${r.other?' · 기타 '+r.other+'명':''}</span><b>${result}</b></div>${amPickUsage(r)}`;
    const extra=[r.campus?'대학 일반 진학 '+r.campus+'명':'',r.other?'기타 '+r.other+'명':''].filter(Boolean);
    const groups=r.roles?[['투수',r.roles.P],['포수',r.roles.C],['내야수',r.roles.IF],['외야수',r.roles.OF]]:[['투수',r.pitchers],['야수',r.varsity-r.pitchers]];
    const positions=groups.map(([label,n])=>`<span>${label} ${n}명</span>`).join(' · ');
    if(r.varsity!=null)info+=`<div class="aml-intake">
      <div class="aml-row"><b>야구부 소속 ${r.varsity}명</b><span>순번당 ${(r.varsity/Math.max(1,r.slots)).toFixed(2)}명</span></div>
      <p class="aml-hint">고교 ${r.hs}명 · 대학 야구부 ${r.un-r.campus}명<br><span class="aml-positions">${positions}</span></p>
      ${extra.length?`<p class="aml-hint">${extra.join(' · ')}은 전체 후보에만 포함합니다.</p>`:''}</div>`;
    info+=`<p class="aml-hint">${r.basic?'시즌 중 후보는 달라질 수 있습니다. 기본 순번은 우선 지명과 연고 지명을 제외합니다.':'구단이 순번을 건너뛰면 실제 지명 인원은 줄어듭니다.'}</p>`;
  }
  // Compare registered candidates per actual pick. A larger league can have
  // more names and fewer choices per turn. Ignore incomplete legacy rows.
  const samples=prev.filter(v=>Number.isFinite(v.varsity)&&v.slots>0);
  const low=samples.length>1?samples.reduce((a,b)=>a.varsity*b.slots<=b.varsity*a.slots?a:b):null;
  const minimum=low?`<div class="aml-low">
    <span>지명 순번당 야구부 후보가 가장 적었던 해</span>
    <b>${low.y}년 · 순번당 ${(low.varsity/low.slots).toFixed(2)}명</b>
    <span>고교·대학 야구부 ${low.varsity}명 · 지명 순번 ${low.slots}개</span>
  </div>`:'';
  const past=prev.length?`<details class="aml-years aml-drafts"><summary>지난 드래프트 보기 · ${prev.length}년</summary>${minimum}
    <table class="am-lt"><thead><tr><th>연도</th><th class="num">고교 수</th><th class="num">전체 후보<br>야구부 소속</th><th class="num">순번</th><th class="num">지명</th></tr></thead>
    <tbody>${prev.map(v=>`<tr${low===v?' class="aml-sel"':''}><td>${v.y}</td><td class="num">${v.schools}</td><td class="num">${v.total}<br><b>${v.varsity??'–'}</b></td><td class="num">${v.slots}</td><td class="num">${v.picked}</td></tr>`).join('')}</tbody></table></details>`:'';
  const floor=G.amFill?'권역별 최소 팀 수는 전국을 합해 '+total+'곳입니다.':'기존 야구부가 모두 합류하면 권역별 최소 팀 수를 적용합니다.';
  return csec('신인 드래프트 후보',info+`<p class="aml-hint">${floor} 휴부해도 기본 후보를 줄이지 않고 재학생을 다른 학교로 연결합니다.</p>`+amContractView()+past,amDeskButton('path','프로 가는 길'));
}
