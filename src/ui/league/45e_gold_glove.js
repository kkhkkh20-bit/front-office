/* League > Records. This view reads snapshots, never the vote before the ceremony.
   Stored arrays already follow the final ballot, so always re-sort copies before publication. */
function ggcSeason(){
  const history=G.awards||{}, years=[...new Set([G.year,...Object.keys(history).map(Number).filter(y=>history[y]&&(history[y].cand?.gg||history[y].gg))])].sort((a,b)=>b-a);
  const current=history[G.year]||G.teams.some(t=>tgp(t.id,G.year)>0);
  const y=years.includes(UI.ggcYear)?UI.ggcYear:current?G.year:(years[1]||G.year);
  const award=history[y], dual=award?!!award.L1:lg2DivOn(y), lg=dual?(UI.ggcLg===1?1:0):null;
  const hidden=y===G.year&&pitchStatsHidden(y), shown=!hidden&&!!awShown(award,'gg');
  const set=award?awSets(award)[lg??0]:null;
  const winners=shown?set.gg:{};
  const lists=hidden?{}:set?(set.cand.gg||{}):ggRaceNow(y,lg);
  const groups=GG_PK.map(k=>{
    const seats=k==='OF'?3:1;
    const won=(k==='OF'?['OF0','OF1','OF2']:[k]).map(key=>winners[key]).filter(Boolean);
    const rows=[...(lists[k]||[])];
    for(const c of won)if(!rows.some(r=>r.id===c.id))rows.push(c);
    if(!shown)rows.sort((a,b)=>(b.s||0)-(a.s||0)||a.id-b.id);
    return {k,seats,won,rows};
  });
  const partial=!!award&&(award.cmp||shown&&groups.some(g=>g.won.length&&!lists[g.k]?.length));
  return {y,years,lg,award,hidden,shown,winners,groups,partial};
}
function ggcPerson(c,y,shown,won,detailed){
  const p=awP(c.id), mine=!G.unemp&&c.t===G.user;
  const info=(c.line||'').split(' · '), line=detailed?info.join(' · '):info.slice(0,3).join(' · ');
  const tag=p?'button':'div';
  return `<${tag} class="ggc-person${mine?' ggc-own':''}${won?' ggc-winner':''}"${p?` type="button" data-a="player" data-v="${c.id}"`:''}>
    <span class="ggc-avatar">${cerFace(c)}</span>
    <span class="ggc-copy"><span class="ggc-who"><b>${esc(c.name)}</b><span class="ggc-club">${awbTeam(c.t,16,y)}</span>${won?'<strong>수상</strong>':''}${shown&&c.v!=null?`<span class="ggc-votes">${c.v}표</span>`:''}</span>
    ${line?`<span class="ggc-line">${esc(line)}</span>`:''}</span>
  </${tag}>`;
}
function ggcCard(group,season,focus){
  const {k,seats,rows,won}=group, n=rows.length;
  const show=focus?rows:rows.slice(0,3);
  const action=n>show.length?`<button type="button" class="btn small" data-a="ggcPos" data-v="${k}" aria-label="${ggPosName(k)} 후보 ${n}명 모두 보기">전체 ${n}명 ›</button>`:`<span>${n}명</span>`;
  return `<section class="card ggc-card" data-ggc="${k}">
    <header class="ui-bar"><h3>${ggPosName(k)}</h3><span>${seats}명 선정</span>${action}</header>
    <div class="ggc-players">${show.map(c=>ggcPerson(c,season.y,season.shown,won.some(w=>w.id===c.id),focus)).join('')||'<p class="ggc-empty">해당하는 선수가 없습니다.</p>'}</div></section>`;
}
function ggNomineesView(){
  const S=ggcSeason(), {y,years,lg,award,hidden,shown,winners,groups,partial}=S;
  const focus=GG_PK.includes(UI.ggcPos)?UI.ggcPos:'', mine=UI.ggcMine&&!G.unemp;
  const ready=Object.values(winners).some(Boolean), field=ready&&UI.ggcField;
  const all=groups.filter(g=>!focus||g.k===focus).map(g=>mine?{...g,rows:g.rows.filter(c=>c.t===G.user)}:g);
  const pick=(a,lab,val,L)=>`<select data-list-action="${a}" aria-label="${lab}">${L.map(([v,t])=>`<option value="${v}"${val===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const count=sum(all.map(g=>g.rows.length)), available=groups.some(g=>g.rows.length);
  const status=hidden?'결과 확인 전':!award?'예상 후보':shown?'수상 결과':'후보 확정';
  const hint=hidden?'':partial?'보관된 기록만 표시합니다.':field?'':shown?'득표순':award?`기록순${award.days?.gg?' · '+awDateText(award.days.gg,y)+' 발표':''}`:'현재까지의 1군 기록 기준';
  const filter=field?'':`${pick('ggcPos','포지션',focus,[['','포지션 전체'],...GG_PK.map(k=>[k,ggPosName(k)])])}
    ${G.unemp?'':`<button type="button" class="btn ggc-mine${mine?' on':''}" aria-pressed="${!!mine}" data-a="ggcMine">${mine?'✓ ':''}우리 구단</button>`}`;
  const note=hidden?'경기 결과를 확인한 뒤 후보를 볼 수 있습니다.':!available?(award?'이 시즌의 후보 기록이 남아 있지 않습니다.':'정규시즌 1군 기록이 쌓이면 포지션별 예상 후보가 표시됩니다.'):!count?'조건에 맞는 선수가 없습니다.':'';
  const content=field?ggField({y,gg:winners},true):note?`<p class="ggc-empty">${note}</p>`:
    `<div class="ggc-grid${focus?' ggc-expanded':''}">${all.filter(g=>!mine||g.rows.length).map(g=>ggcCard(g,S,!!focus)).join('')}</div>`;
  return `<section class="ws-own ggc" aria-label="골든글러브 후보">
    <div class="ggc-tools ui-bar">${pick('ggcYear','시즌',y,years.map(z=>[z,z+' 시즌']))}
      ${lg==null?'':pick('ggcLeague','리그',lg,[0,1].map(i=>[i,award?.lgN?.[i]||lg2Name(i)]))}
      ${filter}${ready?`<button type="button" class="btn ggc-swap" data-a="ggcField">${field?'‹ 후보 명단':'수상 라인업'}</button>`:''}
    </div>
    <div class="ggc-status">${ggTrophyImg(36)}<h2>골든글러브 ${status}${available&&!field?' · '+count+'명':''}</h2><span>${hint}</span>
      ${focus&&!field?'<button class="btn small" type="button" data-a="ggcPos" data-v="">‹ 전체 보기</button>':''}</div>
    <div class="ggc-scroll ui-scroll" role="region" tabindex="0" aria-label="${y} 골든글러브 ${field?'수상 라인업':'후보 목록'}">${content}</div>
  </section>`;
}
Object.assign(A,{
  ggcYear(v){UI.ggcYear=+v;UI.ggcLg=0;UI.ggcField=false;render();},
  ggcLeague(v){UI.ggcLg=+v;render();},
  ggcPos(v){UI.ggcPos=GG_PK.includes(v)?v:'';render();},
  ggcMine(){UI.ggcMine=!UI.ggcMine;render();},
  ggcField(){UI.ggcField=!UI.ggcField;render();}
});
