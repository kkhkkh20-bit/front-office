/* Manager's office. Reading the desk never creates it. Keep club cooldowns
   after a change of manager but do not transfer trust, opinions or promises.
   All dates are league days. Snapshots contain estimates, never true potential. */
const mgrOffice=(()=>{
  const manager=tid=>{
    const m=G.mgr?.[tid];
    return m&&!m.interim&&!staffPending(m)&&m.id!=null&&!(m.sisAway>G.day)?m:null;
  };
  const gm=tid=>tid===G.user&&!G.unemp?'me:'+(G.gmSince??''):team(tid)?.gm?.id??'board';
  const tenure=(d,m,tid)=>!!(m&&d&&d.gm===gm(tid)&&d.mid===m.id&&d.since===(m.hD??null));
  const desk=tid=>{
    const d=team(tid)?.mgrDesk;
    return tenure(d,manager(tid),tid)?d:null;
  };
  function write(tid){
    const t=team(tid),m=manager(tid);
    if(!tenure(t.mgrDesk,m,tid))t.mgrDesk={gm:gm(tid),mid:m.id,since:m.hD??null,n:0};
    return t.mgrDesk;
  }
  const withClub=(p,tid)=>!!(p&&p.team===tid&&!p.arch&&!p.prospect&&!p.fdPool&&!p.hold&&!(p.joinY>G.year));
  const here=(p,tid)=>withClub(p,tid)&&!isAway(p)&&!(p.fLeave>G.day)&&!(p.boy>G.day);
  const ready=(tid,mid)=>!WORLD_BUILD&&!!team(tid)&&manager(tid)?.id===mid&&mid!=null;
  const close=(tid,mid)=>ready(tid,mid)&&tid===ME()&&!G.unemp&&!(G.fd&&!G.fd.done);
  function progress(tid){
    const m=manager(tid),rel=m?.rel??60,n=desk(tid)?.n||0;
    return {n,rel,slots:rel>=65&&n>=2?2:1,days:rel>=80&&n>=4?5:7};
  }
  function keep(tid,event,done=true){
    const d=write(tid);
    if(done)d.n=(d.n||0)+1;
    d.recent=[{d:G.day,...event},...(d.recent||[])].slice(0,5);
  }
  function canWatch(p,tid,age=p?.age){
    return here(p,tid)&&!!p.r&&age<=26&&!p.foreign&&healthy(p);
  }
  const watches=tid=>(desk(tid)?.watch||[]).filter(a=>withClub(G.players[a.id],tid));
  const report=(p,tid)=>withClub(p,tid)&&!p.foreign&&(manager(tid)?.rel??0)>=30?
    desk(tid)?.reports?.find(a=>a.id===p.id&&a.y===G.year):null;
  function watchWhy(p,tid){
    if(!canWatch(p,tid))return '지금 함께 훈련할 수 있는 26세 이하 국내 선수를 골라 주세요.';
    if((manager(tid)?.rel??0)<30)return '지금은 속내를 얘기하기 어렵습니다. 팀 이야기부터 조금씩 나누시죠.';
    if(report(p,tid))return '올해는 이 선수의 관찰을 마쳤습니다.';
    const pending=watches(tid);
    if(pending.some(a=>a.id===p.id))return '이미 이 선수를 살펴보고 있습니다.';
    if(pending.length>=progress(tid).slots)return '먼저 맡은 관찰을 마치거나 취소해야 합니다.';
    return '';
  }
  function sample(p,year=G.year){
    const h=seasonTotalT(p,year,'1군',p.team)||{};
    const f=seasonTotalT(p,year,'퓨처스',p.team)||{};
    const k=p.isP?'outs':'pa';
    return {year,n:h[k]||0,f:f[k]||0};
  }
  function projection(p,tid,follow){
    const m=mgrAttr({...manager(tid)});
    const weight=follow?clamp(.18+(m.eye||50)/400+mgrKnow(m,p)*.15,.2,.5):0;
    const v=mgrPotentialRead(p,m,weight);
    return {fut:v.fut,sd:v.sd,eye:m.eye,line:v.line,cur:Math.round(ovr(p)),age:p.age};
  }
  function canFinish(p,tid,a){
    return a&&a.due<=G.day&&(manager(tid)?.rel??0)>=30&&withClub(p,tid)&&
      !p.foreign&&!!(a.summary||canWatch(p,tid,a.first.age));
  }
  function summary(p,tid,a){
    const games=sample(p),old=games.year===a.games.year?null:sample(p,a.games.year);
    const delta=k=>Math.max(0,(old||games)[k]-a.games[k])+(old?games[k]:0);
    return {id:p.id,d:G.day,y:G.year,first:a.first,start:a.d,read:projection(p,tid,true),
      n:delta('n'),f:delta('f')};
  }
  // Freeze the report on the first available day, including when simulating
  // several weeks in one go. Open it when convenient. No forced pause.
  function daily(){
    const tid=G.user;
    if(WORLD_BUILD||G._away||G.unemp||!team(tid)?.mgrDesk?.watch?.length)return;
    const m=manager(tid);
    if(!m)return;
    const rows=watches(tid);
    for(const a of rows){
      const p=G.players[a.id];
      if(a.summary||!canFinish(p,tid,a))continue;
      a.summary=summary(p,tid,a);
      mail('감독실',p.name+' 집중 관찰을 마쳤습니다',
        m.name+' 감독이 '+p.name+' 선수를 지켜본 뒤 첫 예상과 비교할 자료를 준비했습니다. 감독실에서 유망주 집중 관찰을 열면 보고를 들을 수 있습니다.',
        {kind:'감독',ref:p.id,acts:[{l:'관찰 보고 듣기',a:'meetOpen',v:'mgr|desk:inbox:'+p.id}]});
    }
  }
  function watch(tid,mid,id,action){
    if(!close(tid,mid))return null;
    const p=G.players[id],active=watches(tid),a=active.find(q=>q.id===id);
    if(action==='start'){
      if(watchWhy(p,tid))return null;
      const row={id,d:G.day,due:G.day+progress(tid).days,first:projection(p,tid,false),games:sample(p)};
      write(tid).watch=[...active,row];
      return row;
    }
    if(!a)return null;
    if(action==='cancel'){
      write(tid).watch=active.filter(q=>q!==a);return a;
    }
    if(action!=='finish'||!canFinish(p,tid,a)||report(p,tid))return null;
    const row=a.summary||summary(p,tid,a);
    const s=write(tid);
    s.watch=active.filter(q=>q!==a);
    s.reports=[row,...(s.reports||[]).filter(q=>q.y===G.year)];
    keep(tid,{k:'watch',id});
    return row;
  }

  // One visit or clubhouse talk per seven days. The same complaint cannot
  // be farmed. Existing demands, contracts and promise deadlines are binding.
  const limit=tid=>(team(tid)?.mgrCareD??-1000)+7;
  function complaint(p,tid){
    if(!here(p,tid))return null;
    const key=grvTop(p),sq=(p.sqD||0)>=1;
    if(!sq&&!key&&(p.mor??60)>=55&&!sqAskEv(p))return null;
    let block='';
    if(sqAskEv(p))block='선수가 단장 면담을 요청했습니다. 그 답은 직접 해 주셔야 합니다.';
    else if(p.sqTr||sqDemand(p)||p.listed||p.aiListed)block='거취가 걸린 문제입니다. 단장님이 진로부터 정해 주십시오.';
    else if(p.promise||p.sqUp||sqMgOn(p)||rpLive(p)&&!promKept(p,p.roleProm))block='먼저 선수와 한 약속을 확인해 주세요. 제 말로 그 약속을 대신할 수는 없습니다.';
    else if(key==='sal'||key==='prom')block=key==='sal'?'연봉 문제는 계약 협상에서 풀어야 합니다.':'지키지 못한 약속은 격려 한마디로 지울 수 없습니다.';
    else if(sq&&p.sqMt0&&G.day-p.sqMt0.d<28)block=`최근 출전 문제로 면담했습니다. ${dmd(p.sqMt0.d+28)}부터 다시 부탁할 수 있습니다.`;
    else if(p.mgrCare?.tid===tid&&G.day-p.mgrCare.d<28)block=`${dmd(p.mgrCare.d+28)}부터 다시 이 선수와 따로 이야기할 수 있습니다.`;
    return {key,why:GRV_L[key]||(sq?'출전 시간':'기분 저하'),sq,block};
  }
  function group(tid,focus){
    const cap=focus?55:70;
    return playersOf(tid).filter(p=>here(p,tid)&&healthy(p)&&(p.mor??60)<cap);
  }
  function lift(p,k,amt){
    const d=talkMoraleLimit(p,amt);
    if(!d)return 0;
    p.mor=clamp((p.mor??60)+d,0,100);
    morLog(p,k,d);
    return d;
  }
  function care(tid,mid,k,id,ai=false){
    if(!(ai?tid!==ME()&&ready(tid,mid):close(tid,mid))||limit(tid)>G.day)return null;
    const m=manager(tid),mm=sqMM({...m}),rapport=(m.rel??60)>=65;
    let result;
    if(k==='team'||k==='low'){
      const list=group(tid,k==='low');
      if(!list.length)return null;
      const amount=(k==='team'?1:3)+(mm>=.6||rapport?1:0);
      const ds=list.map(p=>lift(p,'mgrGather',amount));
      result={k,n:list.length,amount:Math.min(...ds),high:Math.max(...ds)};
    }else if(k==='listen'||k==='role'){
      const p=G.players[id],c=complaint(p,tid);
      if(!c||c.block)return null;
      const role=c.sq||c.key==='pt'||c.key==='up';
      const fit=k==='role'?role:!role||['crit','demo','dir'].includes(c.key);
      const chance=clamp(.24+mm*.45+(fit?.19:0)+(rapport?.08:0)-((p.pers?.temp??10)>=15?.08:0),.2,.95);
      const ok=sqU01('desk-visit',tid,p.id,Math.floor(G.day/7))<chance;
      const morale=lift(p,'mgrVisit',ok?(fit?4:3):1);
      const before=p.sqD||0,g=p.grv?.[c.key]||0;
      if(ok){
        if(c.sq)p.sqD=Math.max(0,Math.round((before-(k==='role'?1.4:.7))*100)/100);
        if(c.key)grvCut(p,fit?.65:.85,c.key);
      }
      // Share the usage meeting date with the existing weekly escalation
      // and playing-time screen. This conversation never promises more starts.
      if(c.sq)p.sqMt0={d:G.day,r:ok&&k==='role'&&p.sqD<SQ_MT?'ok':'stay',mid,office:true};
      p.mgrCare={d:G.day,tid};
      result={k,id,why:c.why,ok,morale,eased:(p.sqD||0)<before||(p.grv?.[c.key]||0)<g};
    }else return null;
    team(tid).mgrCareD=G.day;
    keep(tid,result,result.ok!==false);
    return result;
  }
  function aiCare(tid){
    if(WORLD_BUILD||tid===ME()||period()!=='season'||limit(tid)>G.day)return;
    const m=manager(tid);if(!m)return;
    const low=group(tid,true);
    if(low.length>=7)return care(tid,m.id,'low',null,true);
    const p=low.filter(p=>(p.sqD>=1||grvTop(p))&&!complaint(p,tid)?.block).sort((a,b)=>a.mor-b.mor)[0];
    if(p)return care(tid,m.id,p.sqD>=1?'role':'listen',p.id,true);
  }

  // A co-signature is for one eligible grant. It neither opens the FA
  // market nor pays for construction. Invalid requests never consume it.
  function active(tid){
    const deal=desk(tid)?.support;
    if(!deal||deal.until<G.day||deal.owner!==opOwnerId(tid)||team(tid).indie)return null;
    if(deal.k==='fa'&&faSupportTargetWhy(G.players[deal.pid],tid))return null;
    return deal;
  }
  function backing(tid,pur){
    if(!pur||!['fac','fa','keep'].includes(pur.k)||!team(tid)?.mgrDesk?.support)return null;
    const a=active(tid),k=pur.k==='keep'?'fa':pur.k; /* 12-18: an agreed own FA backs the 내부 FA 잔류 request too */
    return a?.k===k&&(a.k!=='fa'||a.pid===pur.pid)?a:null;
  }
  function bonus(tid,pur,p){
    const a=backing(tid,pur);
    return a?Math.max(p,Math.min(.92,p+a.points/100)):p;
  }
  function supportWhy(tid,k,pid){
    const t=team(tid),m=manager(tid);
    if(!m||!t||t.indie||!['fac','fa'].includes(k))return '모기업에 지원을 요청할 수 없는 상황입니다.';
    if(active(tid))return '이미 의견을 보탠 안건이 있습니다. 그 건부터 마무리하시죠.';
    if((m.rel??60)<45)return '아직 구단주 앞에서 한목소리를 내기엔 이릅니다. 먼저 팀 구상부터 맞추시죠.';
    const user=tid===G.user&&!G.unemp;
    const list=user?(G.grants||[]).filter(g=>g.by==='gm'&&(g.tid==null||g.tid===tid)):t.ownAsk;
    const gate=ownAskGate(list,sponSeason());
    if(gate)return gate==='gap'?'얼마 전에 자금 요청을 했습니다. 다음 요청이 가능해지면 함께 가시죠.':'이번 시즌 구단주 요청을 모두 썼습니다.';
    if(k==='fa'){
      const p=G.players[pid],why=faSupportTargetWhy(p,tid);
      if(why)return why;
      if(!faSupportCap(p,p.ask.annual,tid).ok)return '샐러리캡을 넘는 계약은 자금 지원으로 해결할 수 없습니다.';
    }
    return '';
  }
  function support(tid,mid,k,pid,ai=false){
    if(!(ai?tid!==ME()&&ready(tid,mid):close(tid,mid))||supportWhy(tid,k,pid))return null;
    const m=manager(tid),{n,rel}=progress(tid);
    const points=5+(rel>=65?2:0)+(n>=2?1:0)+((m.fame??50)>=65?2:0);
    const row={k,owner:opOwnerId(tid),d:G.day,until:k==='fa'?Math.min(G.day+20,grantFaEnd()):G.day+20,points};
    if(k==='fa')row.pid=pid;
    write(tid).support=row;
    return row;
  }
  function used(tid,pur,ok){
    const a=backing(tid,pur);
    if(!a)return;
    delete desk(tid).support;
    keep(tid,{k:'fund',why:a.k,id:a.pid,points:a.points,ok},ok);
    return a;
  }
  return {manager,desk,progress,daily,canFinish,canWatch,watches,watchWhy,report,watch,complaint,limit,group,care,aiCare,
    active,backing,bonus,supportWhy,support,used};
})();
