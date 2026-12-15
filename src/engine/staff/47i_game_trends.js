/* The replay archive is deliberately short. Store only a compact numeric
   line for each completed game in the current season. No sim, prediction
   or causal attribution. Never infer a result from a highlight headline. */
/* One play index belongs to the first matching rule only. Same-trip home
   credit uses the same check as the regular play-by-play recap. */
function gpSitResults(s,rec,x){
  if(!rec||!x.plays?.length||!rec.pbp)return null;
  const k=x.r.k, plays=rec.pbp, T=s.gpTrace, box=rec.box[rec.home===s.tid?'h':'a'];
  const indexes=x.plays.filter(i=>plays[i]), list=indexes.map(i=>plays[i]);
  const home=(i,id)=>id!=null&&gpHomePlay(T,plays,[k,plays[i][0],i],id)!=null;
  const after=i=>plays.findIndex((r,j)=>j>i&&r[0]===plays[i][0]&&typeof r[1]==='number');
  const next=()=>indexes.map(after).filter(i=>i>=0);
  const result=(ok,n,runs=0,scene=indexes[0])=>({metric:[k,ok,n,runs],scene});
  if(k==='st'){
    const good=indexes.filter(i=>plays[i][1]==='SB'&&!plays[i][5]);
    return result(good.length,list.length,good.filter(i=>home(i,plays[i][2])).length);
  }
  if(k==='bu'){
    const sac=indexes.filter(i=>plays[i][3]==='SAC');
    return result(sac.length,list.length,sac.reduce((n,i)=>n+plays[i][5].filter(id=>id&&home(i,id)).length,0));
  }
  if(k==='ph')return result(list.filter(r=>['1B','2B','3B','HR','BB','HBP'].includes(r[3])).length,list.length,list.reduce((n,r)=>n+(r[6]||0),0));
  if(k==='pr')return result(indexes.filter(i=>home(i,box.changes.find(q=>q.at===i&&q.half===plays[i][0]&&q.runner)?.runner?.[2])).length,list.length);
  if(k==='ibb'){
    const pa=next();
    return result(pa.filter(i=>!plays[i][6]).length,pa.length,0,pa[0]??-1);
  }
  if(k==='hook'||k==='cl'){
    const arms=list.map(r=>r[1]==='PC'&&box.pit.find(p=>p.id===r[2])).filter(Boolean);
    return result(arms.filter(p=>p.r===0).length,arms.length,arms.reduce((n,p)=>n+p.r,0),next()[0]??-1);
  }
  if(k==='al'){
    const field=indexes.filter(i=>['1B','2B','3B','OUT','DP','SAC'].includes(plays[i][3]));
    return result(field.filter(i=>['1B','2B','3B'].includes(plays[i][3])).length,field.length,field.filter(i=>plays[i][3]==='DP').length,field[0]??-1);
  }
  return null;
}
function gpSitOutcome(metric){
  if(!metric||!metric[2])return '';
  const [k,n,total,runs]=metric, ratio=n+'/'+total;
  if(k==='al')return '인플레이 피안타 '+ratio+' · 병살 '+runs+'개';
  if(k==='hook'||k==='cl')return (k==='hook'?'첫 구원':'마무리')+' 무실점 '+ratio+' · '+runs+'실점';
  if(k==='ibb')return '다음 타석 무실점 '+ratio;
  if(k==='pr')return '홈인 '+ratio;
  return (k==='ph'?'출루 ':k==='bu'?'희생 성공 ':'성공 ')+ratio+' · '+(k==='ph'?'타석 중 ':'이후 ')+runs+'득점';
}
function gpSitReview(s,rec){
  return Object.values(s.gpSitu||{}).flat().map(x=>{
    const {r,n,used,first,skip}=x;
    const [h,margin,b]=first||[];
    const at=first?gpInning(h)+' '+(margin===0?'동점':Math.abs(margin)+'점 '+(margin>0?'리드':'열세'))+' · '+b+'번':'';
    const unit=r.k==='al'?'타석':'회';
    const result=!n?'해당 상황 없음':r.a==='ban'?`${n}회 금지 적용`:
      `조건 ${n}회 · ${r.k==='al'?'배치':r.k==='hook'?'교체':r.k==='cl'?'등판':'실행'} ${used}${unit}`;
    const outcome=gpSitResults(s,rec,x);
    return {label:gpSitLabel(r),n,used,ban:r.a==='ban',metric:outcome?.metric,scene:outcome?.scene,
      cue:GP_TAC[r.k][0]+' · '+GP_SIT_ACT[r.k][r.a],
      text:[result,gpSitOutcome(outcome?.metric),at&&'첫 상황 '+at,!used&&skip].filter(Boolean).join(' / ')};
  });
}
function gpGameFacts(rec,s,data){
  const {steals,sb,bunts,sacs,buntHits,pinch,sp,relievers,field,calls}=data;
  const T=s.gpTrace, plays=rec.pbp, events=k=>T.events.filter(e=>e[0]===k);
  const box=rec.box[rec.home===s.tid?'h':'a'];
  const stealRuns=steals.filter(e=>plays[e[2]][1]==='SB'&&gpHomePlay(T,plays,e,plays[e[2]][2])!=null).length;
  const buntRuns=sacs.reduce((n,e)=>n+plays[e[2]][5].filter(id=>id&&gpHomePlay(T,plays,e,id)!=null).length,0);
  const pr=events('pr').map(e=>[e,box.changes.find(q=>q.at===e[2]&&q.half===e[1]&&q.runner)?.runner?.[2]]).filter(([,id])=>id!=null);
  const ibb=events('ibb'), next=ibb.map(([,h,i])=>plays.slice(i+1).find(r=>r[0]===h&&typeof r[1]==='number')).filter(Boolean);
  const closer=relievers.find(p=>p.id===s.pen?.[0]?.id);
  const pen=k=>relievers.reduce((n,p)=>n+(p[k]||0),0), def=k=>field.reduce((n,[,x])=>n+(x[k]||0),0);
  const m={w:+(rec.res==='승'),l:+(rec.res==='패'),st:steals.length,sb,stR:stealRuns,
    bu:bunts.length,sac:sacs.length,bh:buntHits,buR:buntRuns,
    ph:pinch.length,phOn:pinch.filter(r=>['1B','2B','3B','HR','BB','HBP'].includes(r[3])).length,phR:pinch.reduce((n,r)=>n+(r[6]||0),0),
    pr:pr.length,prR:pr.filter(([e,id])=>gpHomePlay(T,plays,e,id)!=null).length,
    spPc:sp?.pc||0,spOut:sp?.outs||0,spR:sp?.r||0,
    penN:relievers.length,penPc:pen('pc'),penOut:pen('outs'),penR:pen('r'),
    cl:+!!closer,clZero:+!!(closer&&closer.r===0),sv:+(closer?.d==='세'),
    ibb:ibb.length,ibbNext:next.length,ibbZero:next.filter(r=>!r[6]).length,
    al:def('pa'),inPlay:def('inPlay'),hits:def('hits'),dp:def('dp')};
  return {m,tid:s.tid,y:G.year,name:T.name||'직접 설정',hand:T.hand,calls:calls.map(x=>[x.label,x.n,x.used,+x.ban,...(x.metric||[])])};
}
function gpRecordFacts(rec){
  const f=rec?.gpReview?.facts, tid=G.user, year=rec?.season??G.year;
  if(!f||!f.m||f.tid!==tid||f.y!==year||WORLD_BUILD||G.unemp||G._away||!Number.isInteger(rec.gid)||year!==G.year||![rec.home,rec.away].includes(tid))return;
  const previous=G.gpLedger, active=previous?.tid===tid&&previous.y===year;
  const games=active?previous.games:[], labels=active?[...previous.labels]:[];
  if(games.some(g=>g.id===rec.gid))return;
  const calls=f.calls.map(([label,...values])=>{
    let i=labels.indexOf(label);
    if(i<0)i=labels.push(label)-1;
    return [i,...values];
  });
  const game={id:rec.gid,d:rec.day,op:rec.home===tid?rec.away:rec.home,h:f.hand,name:f.name,sp:gpOppStarter(rec),m:{...f.m},calls};
  G.gpLedger={tid,y:year,labels,games:[game,...games]};
}
function gpTrends(limit=10,filter={},watch=null){
  const ledger=G.gpLedger;
  const all=!G.unemp&&ledger?.y===G.year&&ledger.tid===G.user?ledger.games:[];
  const visible=all.filter(g=>!watch||g.d<watch.day||g.d===watch.day&&watch.gid!=null&&g.id<watch.gid);
  const scope=visible.slice(0,limit===10||limit===30?limit:undefined);
  const games=scope.filter(g=>(!filter.name||g.name===filter.name)&&(filter.op==null||filter.op===g.op)&&(!filter.hand||g.h===filter.hand)&&(filter.sp==null||g.sp?.id===filter.sp));
  const result=gpTrendTotals(games,ledger);
  return {games,scope,available:visible.length,n:games.length,...result,advice:gpTrendAdvice(games.length,result.totals)};
}
function gpTrendTotals(games,ledger){
  const totals={}, styles=new Map(), rules=new Map();
  for(const g of games){
    for(const [k,n] of Object.entries(g.m))totals[k]=(totals[k]||0)+n;
    if(!styles.has(g.name))styles.set(g.name,{name:g.name,n:0,w:0,l:0,st:0,sb:0,penPc:0});
    const style=styles.get(g.name);
    style.n++;
    for(const k of ['w','l','st','sb','penPc'])style[k]+=g.m[k]||0;
    for(const [i,n,used,ban,key,num,den,runs] of g.calls){
      if(!rules.has(i))rules.set(i,{label:ledger.labels[i],n:0,used:0,ban,seen:0});
      const row=rules.get(i); row.seen++; row.n+=n; row.used+=used;
      if(key){
        const metric=row.metric??=[key,0,0,0];
        metric[1]+=num; metric[2]+=den; metric[3]+=runs;
      }
    }
  }
  return {totals,styles:[...styles.values()],rules:[...rules.values()].sort((a,b)=>b.n-a.n)};
}
function gpTrendAdvice(n,m){
  if(!n)return null;
  const say=(k,text,roles)=>{
    const who=gpSeat(roles,G.user);
    return {k,text,who:(who.person?who.person.name+' ':'')+who.role};
  };
  if(n<3)return say('st','아직 '+n+'경기입니다. 성공률을 단정하기 전에 상대 포수와 선발을 함께 확인합시다.',['rc','r1']);
  if(m.st>=5&&m.sb/m.st<.65)return say('st',`도루 ${m.st}번 중 ${m.st-m.sb}번 잡혔습니다. 3점 이상 뒤질 때는 주자를 남기고 타자에게 맡겨 봅시다.`,['rc','r1']);
  if(m.penPc/n>=62||m.penN/n>=4.5)return say('hook',`불펜이 경기당 ${(m.penPc/n).toFixed(1)}구를 던졌습니다. 큰 점수로 앞서면 선발을 더 길게 쓰고 개인 한도는 지킵시다.`,['pc','bp','ap']);
  if(m.bu>=4&&m.buR<=1)return say('bu',`희생번트 ${m.bu}번 시도 후 진루 주자 득점은 ${m.buR}점입니다. 중심 타선에선 강공을 권합니다.`,['bc','ab']);
  if(m.ph>=6&&m.phOn/m.ph<.25)return say('ph',`대타 ${m.ph}타석에서 ${m.phOn}번 출루했습니다. 상대 투수 손과 득점권 여부를 함께 보죠.`,['bc','ab']);
  if(m.st>=5&&m.sb/m.st>=.8)return say('st',`도루 ${m.st}번 중 ${m.sb}번 성공했습니다. 다음 상대의 견제와 포수 송구가 약할 때도 한 점 승부에서 노려 봅시다.`,['rc','r1']);
  return say('cl',`선발이 경기당 ${(m.spPc/n).toFixed(1)}구를 던졌습니다. 다음 경기엔 마무리 휴식과 상대 중심 타선이 만나는 시점을 살펴봅시다.`,['pc','bp','ap']);
}
