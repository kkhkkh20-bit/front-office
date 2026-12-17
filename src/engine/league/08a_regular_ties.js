/* The calendar may supply {name,teams,places} for each postseason pool.
   Today's domestic calendar uses one pool. Keep local rank separate from the national bracket's row indices. */
function regularTieGroups(ids){ return (typeof lg2TieGroups==='function'&&lg2TieGroups())||(G.cal.postseasonGroups?.length?G.cal.postseasonGroups:[{teams:ids,places:regularPlayoffPlaces(ids.length)}]); }
function regularTiePlan(order, groups=regularTieGroups(order.map(o=>o.tid))){
  const indices=new Map(order.map((o,i)=>[o.tid,i])), out=[];
  for(const group of groups){
    const ids=new Set(group.teams), rows=order.filter(o=>ids.has(o.tid));
    for(const place of [...new Set([1,group.places])]){
      const i=place-1, first=rows[i], second=rows[i+1];
      if(!Number.isInteger(place)||place<1||!tieOf(first,second)||!first.w&&!first.l||!second.w&&!second.l)continue;
      const a=indices.get(first.tid), b=indices.get(second.tid);
      out.push([a,first.tid,second.tid,{b,place,group:group.name||''}]);
    }
  }
  return out;
}
function regularPlayoffPlaces(n){
  return Math.min(n,clamp(Number.isInteger(G.cal.postseasonPlaces)?G.cal.postseasonPlaces:5,2,5));
}
function regularSeeds(order){
  const groups=G.cal.postseasonGroups;
  if(!groups?.length)return order.slice(0,regularPlayoffPlaces(order.length)).map(o=>o.tid);
  const qualifiers=new Set(groups.flatMap(g=>{
    const ids=new Set(g.teams);
    return order.filter(o=>ids.has(o.tid)).slice(0,g.places).map(o=>o.tid);
  }));
  return order.filter(o=>qualifiers.has(o.tid)).map(o=>o.tid);
}
/* Seeds per race from a final order (no tie game pending): single league [regularSeeds]; two leagues [league 0 seeds, league 1 seeds] (top 3, with divisions psDvSeeds) */
function regularSeedLists(order){
  if(typeof lg2Split==='function'&&lg2Split()){ const dv=lg2DivOn(); return [0,1].map(i=>dv?psDvSeeds(order,i):order.filter(o=>lg2Of(o.tid)===i).slice(0,3).map(o=>o.tid)); }
  return [regularSeeds(order)];
}
/* QC 12-17: the one rule for the tie games the scheduler plays and the odds simulate. Plays regularTiePlan's queue in order on a copy of the order,
   with the same home club (regularTieSeries: head-to-head edge) and the same swap as regularTieFinish. play(hi,lo,meta) returns the winner's tid.
   h2h(a,b): a's head-to-head win pct over b (default the season log). Returns {order,seeds:regularSeedLists(order)}. Pure: no RNG of its own. */
function regularTieResolve(order,play,h2h=h2hPct,groups){
  const o=order.slice();
  for(const q of regularTiePlan(o,groups)){
    const i=q[0], j=q[3].b, first=o[i].tid, second=o[j].tid;
    const [hi,lo]=h2h(first,second)<.5?[second,first]:[first,second];
    const win=play(hi,lo,q[3]);
    if(win!==first)[o[i],o[j]]=[o[j],o[i]];
  }
  return {order:o,seeds:regularSeedLists(o)};
}
function regularTieName(meta){ return `${meta.group?meta.group+' ':''}${meta.place}위 결정전`; }
function regularTieSeries(order,q,day){
  const [a,,,meta]=q, first=order[a].tid, second=order[meta.b].tid;
  const [hi,lo]=h2hPct(first,second)<.5?[second,first]:[first,second];
  return {...mkSeries('tb',hi,lo,day),regularTie:meta};
}
function regularTieNotice(order,queue,day){
  if(!queue.length||G.sea.regularTieNotice===G.year)return;
  G.sea.regularTieNotice=G.year;
  for(const q of queue){
    const s=regularTieSeries(order,q,day), name=regularTieName(s.regularTie);
    const title=`${name} 편성 · ${tshort(s.hi)}–${tshort(s.lo)}`;
    const body=`${dmd(day)}부터 정규시즌 순위를 정하는 단판을 치릅니다. ${tname(s.hi)} 홈입니다. 경기 기록은 정규시즌에 합산합니다.`;
    withRng(rngHash('regular-tie-notice',G.year,day,s.hi,s.lo),()=>news('경기',title,body,1,{tid:s.hi}));
    if(!G.unemp&&[s.hi,s.lo].includes(G.user))mail('리그 사무국',title,body,{kind:'일정',imp:true});
  }
}
function regularTieUpcoming(d,tid=G.user){
  if(WORLD_BUILD||(tid===G.user&&G.unemp))return null;
  const P=G.ps, owns=s=>[s.hi,s.lo].includes(tid);
  if(P?.cur?.regularTie){
    if(owns(P.cur))return null; // The active match is handled by psOursAt.
    let day=P.cur.days[P.cur.gi], played=new Set([P.cur.hi,P.cur.lo]);
    for(const q of P.tbq||[]){
      const s=regularTieSeries(P.order,q,day);
      if(played.has(s.hi)||played.has(s.lo)){ day++; played.clear(); }
      if(day===d&&owns(s))return s;
      played.add(s.hi); played.add(s.lo);
    }
  }else if(!P&&G.day===G.cal.end&&d===G.cal.end+1&&!(G.last?.y>=G.year)){
    const order=standingsNow();
    for(const q of regularTiePlan(order)){
      const s=regularTieSeries(order,q,d);
      if(owns(s))return s;
    }
  }
  return null;
}
function regularStartPlayoffs(P,start,first=false){
  const S=P.seeds;
  const [round,hi,lo]=S.length>=5?['wc',S[3],S[4]]:S.length===4?['spo',S[2],S[3]]:S.length===3?['po',S[1],S[2]]:['ks',S[0],S[1]];
  P.round=round;
  P.cur=mkSeries(round,hi,lo,start);
  try{ psSeriesEntry(P,P.cur,first); }catch(e){ console.error(e); }
  try{ psSeedNews(); }catch(e){ console.error(e); }
}
function regularTieFinish(P,day,s,g,ownRec){
  const [win,los]=psSeriesWinner(s), i=P.tbPos, j=s.regularTie.b;
  const swapped=P.order[i].tid!==win;
  if(swapped)[P.order[i],P.order[j]]=[P.order[j],P.order[i]];
  for(const k of [i,j]){
    const row=P.order[k], r=G.sea.rec[row.tid];
    Object.assign(row,{w:r.w,l:r.l,t:r.t||0});
  }
  const {place,group}=s.regularTie, name=regularTieName(s.regularTie), p=s.pts?.[0]||null;
  (P.tbRes=P.tbRes||[]).push({pos:place,h:s.hi,w:win,l:los,d:day,p,regular:true,rows:[i,j],swapped,...(group?{group}:{})});
  (P.days=P.days||{})['tb'+i]={d:[day],h:[s.hi],...(p?{p:[p]}:{})};
  P.seeds=P.lg2Pend?[]:regularSeeds(P.order); /* two leagues (plan stage 5): no overall top-5 seeds while league tie games are pending; psLg2Start sets the league seeds */
  const score=p?` (${p[0]}–${p[1]})`:'';
  const title=`${name} · ${tshort(win)} 승리`;
  const body=`${tname(win)}이(가) ${tname(los)}에 승리해 ${place}위를 확정했습니다${score}.`;
  news('경기',title,body,1,{tid:win});
  if(!G.unemp&&[win,los].includes(G.user)){
    const m=mail('리그 사무국',title,body,{kind:'경기',imp:true});
    if(ownRec)m.sgid=ownRec.gid;
  }
  (P.regularTiePlayed=P.regularTiePlayed||={})[s.hi]=day;
  P.regularTiePlayed[s.lo]=day;
  if(P.tbq.length){
    const q=P.tbq.shift(), next=regularTieSeries(P.order,q,day);
    if([next.hi,next.lo].some(t=>P.regularTiePlayed[t]===day))next.days[0]++;
    P.tbPos=q[0]; P.cur=next;
    return;
  }
  updateLg(P.y);
  warFreeze(P.y);
  G.sea.fanRegular=fanAttendanceRows();
  if(P.lg2Pend){ teamMeetingReview(P.y,P.order); psLg2Start(P.order,P,day); return; } /* two leagues: the climax series start once each league's ties are played */
  P.upg=P.seeds.slice();
  teamMeetingReview(P.y,P.order);
  histManagerFinish(G.teams.filter(t=>!P.seeds.includes(t.id)).map(t=>t.id),day,P.y);
  regularStartPlayoffs(P,day+2);
}

function regularPostseasonStart(order,queue){
  const day=Math.max(G.day,G.cal.end+1), pending=queue.length>0;
  regularTieNotice(order,queue,day);
  stop('일정',pending?'정규 일정이 끝났습니다. 결정전을 치른 뒤 포스트시즌 대진을 확정합니다.':`정규시즌이 끝났습니다. 1위 ${tname(order[0].tid)}.`);
  if(!pending)teamMeetingReview(G.year,order);
  const seeds=regularSeeds(order);
  const upg=[...new Set([...seeds,...queue.flatMap(q=>[q[1],q[2]])])];
  const P=G.ps={y:G.year,names:psNameSnapshot(G.year),seeds,order,res:{},done:false,upg,tbq:queue.slice(),regularTieOrder:true};
  for(const tid of upg)try{ entryUpgrade(tid,playersOf(tid).filter(canUp),'포스트시즌 최정예'); }catch(e){}
  for(const t of G.teams)try{ entryManage(t.id,false,true); }catch(e){}
  histManagerFinish(G.teams.filter(t=>!upg.includes(t.id)).map(t=>t.id),G.day,G.year);
  if(pending){
    const q=P.tbq.shift();
    P.round='tb'; P.tbPos=q[0]; P.cur=regularTieSeries(order,q,day);
  }else{
    regularStartPlayoffs(P,G.day+2,true);
  }
}
