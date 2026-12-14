/* Club-scoped snapshots. Source records are never recalculated when an archived brief is opened. */
const TM_MINUTE_KINDS=new Set(['review','fa','draft']);
const TM_DRAFT_GROUP={C:'포수',IF:'내야',OF:'외야',SP:'선발',RP:'불펜'};
const tmWar=h=>Math.round(h*100)/100;

function tmReviewPositions(y){
  const teams=Object.fromEntries(teamMeetingTeams().map(tid=>[tid,{}]));
  for(const {h,isP} of y1Rows(y)){
    const slot=isP?((h.gs||0)*2>=(h.g||1)?'SP':'RP'):(ppTop(h.pp)||h.pos);
    const unit=isP?h.outs:h.pa;
    if(!teams[h.t]||!TEAM_MEETING_SLOTS[slot]||!unit)continue;
    const row=teams[h.t][slot]||(teams[h.t][slot]={slot,unit:0,war:0});
    row.unit+=unit;
    row.war+=warOf({...h,lvl:'1군'},{isP});
  }
  for(const slot of Object.keys(TEAM_MEETING_SLOTS)){
    const L=Object.values(teams).map(T=>T[slot]).filter(Boolean);
    L.sort((a,b)=>b.war-a.war);
    L.forEach((r,i)=>{r.rank=i&&r.war===L[i-1].war?L[i-1].rank:i+1;r.n=L.length;});
  }
  return teams;
}
function tmReviewBrief(tid,y,stand,positions){
  const positionsOrdered=Object.values(positions||{}).map(r=>({...r,war:tmWar(r.war)}))
    .sort((a,b)=>b.rank/b.n-a.rank/a.n||a.war-b.war);
  const list=playersOf(tid).filter(p=>!p.prospect&&(p.joinY??0)<=y), injured=[], changes=[];
  for(const p of list){
    const missed=promiseInjDays(p,G.cal?.open??dnum(y,3,25),Math.min(G.day+1,(G.cal?.end??G.day)+1));
    if(missed)injured.push({name:p.name,days:missed});
    const cur=seasonTotalT(p,y,'1군',tid), prev=seasonTotalT(p,y-1,'1군',tid);
    if(!cur||!prev||!(cur.outs||cur.pa)||!(prev.outs||prev.pa))continue;
    const war=warOf(cur,p), past=warOf(prev,p);
    changes.push({name:p.name,war:tmWar(war),past:tmWar(past),delta:tmWar(war-past),missed});
  }
  changes.sort((a,b)=>b.delta-a.delta);
  injured.sort((a,b)=>b.days-a.days);
  return {w:stand?.w??null,l:stand?.l??null,t:stand?.t??0,positions:positionsOrdered,
    up:changes.filter(x=>x.delta>0).slice(0,3),down:changes.filter(x=>x.delta<0).reverse().slice(0,3),
    injured:injured.slice(0,4),injuryDays:sum(injured.map(x=>x.days))};
}

/* Reuse the market's own valuation and its isolated quote context. The opening bid history stays private. */
function tmFaBrief(tid,y,wish,choice){
  const t=team(tid);
  const candidates=(G.fa?.pool||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.ask&&!p.foreign);
  const depth=teamMeetingDepth(tid);
  const rows=faMeetingRoll(rngHash('tmFaBrief',tid,y),()=>candidates.map(p=>{
    const slot=pSlot(p), own=p.faFrom===tid;
    const h=seasonTotalT(p,y,'1군',p.faFrom), mine=seasonTotal(p,y,'1군');
    const f=seasonTotalT(p,y,'퓨처스',tid), prev=seasonTotalT(p,y-1,'1군',tid);
    const war=h&&(h.pa||h.outs)?tmWar(warOf(h,p)):null;
    const form=f&&(f.pa||f.outs)?tmWar(warOf(f,p)):null;
    const past=prev&&(prev.pa||prev.outs)?tmWar(warOf(prev,p)):null;
    const amount=faWorthAll(t,p,p.ask.years), fit= /* review9 12-12: the same quote whether or not the user runs the club */teamMeetingMarketFit(p,choice);
    const score=(mine?warOf(mine,p):0)+fit+(slot===wish?4:0)+clamp(amount/Math.max(MIN_SAL,p.ask.annual),0,1.5);
    const miss=own?promiseInjDays(p,G.cal?.open??dnum(y,3,25),(G.cal?.end??G.day)+1):0;
    const active=depth.find(r=>r.slot===slot)?.active??0;
    const manager=amount>=p.ask.annual*.9&&(slot===wish||active<(p.isP?5:2)||(war??0)>=1.5)?'잔류 우선':(war!=null&&war>0)||active<2?'조건부 잔류':'대체 검토';
    const coach=war==null&&form==null?'출장 기록 부족':miss>=30?'부상 이력 검토':war!=null&&past!=null&&war<past-.75?'전년 대비 하락 · 조건부':war>=1||form>=1?'잔류 추천':'대체 검토';
    return {id:p.id,name:p.name,slot,own,war,form,past,miss,manager,coach,ask:p.ask.annual,years:p.ask.years,quote:amount,score};
  }));
  const order=(a,b)=>b.score-a.score||a.id-b.id;
  return {own:rows.filter(r=>r.own).sort(order),external:rows.filter(r=>!r.own).sort(order).slice(0,5)};
}

function tmDraftBrief(tid,y,staff){
  const need=draftNeed(tid), positions=Object.entries(need).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const scouts=clubAmScouts(tid).slice().sort((a,b)=>effSkill(b)-effSkill(a)||String(a.id).localeCompare(String(b.id)));
  const rows=draftBoardPool().map(p=>{
    const group=dGrp(p), estimate=aiDraftEst(tid,p,true), weight=staff==='need'?(need[group]||0)*TEAM_MEETING_DRAFT_K:0;
    const assigned=scouts.find(s=>s.region===p.region)||scouts[0];
    const panel=[assigned,scouts.find(s=>s!==assigned)].filter(Boolean);
    const opinions=panel.map(s=>{
      const skill=effSkill(s), pet=scoutPet(s,p.isP);
      const tilt=clubLean(s,p,k=>p.r?.[k]??0);
      const uncertainty=clamp((100-skill)/20,1,4);
      return {name:s.name,pet,score:Math.round(estimate.v+tilt+hn('tmDraft:'+y+':'+tid+':'+s.id,p.id)*uncertainty)};
    });
    const consensus=opinions.length?sum(opinions.map(o=>o.score))/opinions.length:estimate.v;
    return {id:p.id,name:p.name,school:p.school||null,group,slot:pSlot(p),need:need[group]||0,opinions,
      score:consensus+amDraftAdj(p)+weight};
  });
  rows.sort((a,b)=>b.score-a.score||a.id-b.id);
  return {positions,rows:rows.slice(0,5)};
}

const TM_MINUTES_MAX=24;
function tmKeepMinutes(m){
  const L=G.teamMinutes||(G.teamMinutes=[]);
  const i=L.findIndex(x=>x.id===m.id);
  if(i>=0){ L[i]=m; return; }
  L.unshift(m);
  L.sort((a,b)=>b.day-a.day||(+(String(b.id).slice(1))||0)-(+(String(a.id).slice(1))||0));
  if(L.length>TM_MINUTES_MAX)L.length=TM_MINUTES_MAX;
}
function tmChoiceLabel(M,key){
  if(M.kind==='review')return (M.dev||[]).find(r=>String(r.id)===String(key))?.name||'집중 육성 대상 없음';
  return (M.kind==='draft'?TEAM_DRAFT_DIRECTIONS:TEAM_MARKET_DIRECTIONS)[key]||'별도 방향 없음';
}
function tmMinutesBody(M){
  const B=M.brief, names=L=>L.map(x=>x.name).join(', '), lines=[];
  if(M.kind==='review'&&B){
    lines.push('감독 · 정규시즌 '+(M.rank?M.rank+'위':'미확정')+(B.w!=null?' · '+B.w+'승 '+B.l+'패'+(B.t?' '+B.t+'무':''):''));
    if(B.positions.length)lines.push('스카우트 · 보강 우선 '+B.positions.slice(0,3).map(x=>TEAM_MEETING_SLOTS[x.slot]+' WAR '+x.war.toFixed(2)+' ('+x.rank+'/'+x.n+'위)').join(', '));
    lines.push('코치 · 현재 선수단 부상 '+B.injuryDays+'일'+(B.up.length?' · 성장 '+names(B.up):'')+(B.down.length?' · 하락 '+names(B.down):''));
  }else if(M.kind==='fa'&&B){
    lines.push('감독·코치 잔류 의견 · '+(B.own.map(x=>x.name+' '+x.manager+' / '+x.coach+' · 요구 연 '+money(x.ask)).join(', ')||'내부 FA 없음'));
    lines.push('스카우트 추천 · '+(B.external.map(x=>x.name+' · '+TEAM_MEETING_SLOTS[x.slot]+' · 회의 견적 연 '+money(x.quote)).join(', ')||'외부 후보 없음'));
  }else if(M.kind==='draft'&&B){
    lines.push('보강 필요 · '+(B.positions.map(([g])=>TM_DRAFT_GROUP[g]).join(', ')||'뚜렷한 포지션 없음'));
    lines.push('스카우트 추천 · '+(B.rows.map(x=>x.name+' ('+TM_DRAFT_GROUP[x.group]+')').join(', ')||'공개 후보 없음'));
  }
  lines.push((M.choice==null?'스태프 기본안으로 진행 · ':'단장 결정으로 진행 · ')+tmChoiceLabel(M,teamMeetingDecision(M)));
  return lines.join('\n\n');
}
function tmWriteMinutes(M){
  for(const m of new Set([...(G.mail||[]),...(G.teamMinutes||[])])){
    if(m.kind==='회의록'&&m.acts?.some(a=>a.a==='teamMeetingOpen'&&a.v===M.id)){
      if(M.brief)m.body=tmMinutesBody(M);
      else m.body=m.body.split('\n\n[회의 결정]')[0]+'\n\n[회의 결정] '+tmChoiceLabel(M,teamMeetingDecision(M));
    }
  }
}
function teamMeetingMigrate(){
  if(WORLD_BUILD)return;
  for(const m of G.mail||[]){
    if(m.kind!=='회의'&&m.kind!=='회의록')continue;
    const id=m.acts?.find(a=>a.a==='teamMeetingOpen')?.v, M=G.teamMeetings?.[id];
    if(m.kind==='회의'&&M&&TM_MINUTE_KINDS.has(M.kind))m.kind='회의록';
    if(m.kind==='회의록')tmKeepMinutes(m);
  }
}
