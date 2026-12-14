/* Results are frozen at settlement, before winter roster changes. */
const WINTER_AWARDS=[
  ['league',11,24,()=>ASSOC.s+' 시상식'],
  ['grand',11,28,()=>'한빛 프로야구 대상'],
  ['ob',11,30,()=>'다이아몬드 은퇴선수의 날'],
  /* 12-11: '·글러브' only when that ceremony's stored winners hold gloves (old saves stored none) */
  ['union',12,2,E=>KPA.name+' 선수상'+((E?.winners||[]).some(x=>/글러브\(/.test(x.label||''))?'·글러브':'')],
  ['press',12,4,()=>'새벽스포츠 올해의 선수'],
  ['people',12,7,()=>'야구인의 밤']
];
function winterBallot(rows,y,key,voters,metric){
  const votes=new Map();
  for(const voter of voters){
    let best=null, score=-Infinity;
    for(const x of rows){
      const s=metric(x)+withRng(rngHash('winter-award',y,key,voter,x.id),()=>R()*.7);
      if(s>score){score=s;best=x;}
    }
    if(best)votes.set(best,(votes.get(best)||0)+1);
  }
  const top=[...votes.entries()].sort((a,b)=>b[1]-a[1]||metric(b[0])-metric(a[0])||a[0].id-b[0].id)[0];
  return top?{...top[0],votes:top[1]}:null;
}
/* Players' association glove (12-11): players vote by position on the golden-glove candidate lists. Each voter weighs WAR, record and
   milestones with his own hashed taste (players lean on WAR more than reporters) and never votes for himself. Hashed u01 only, no main RNG. */
function winterGloveVote(C,voters,seats,y,pos){
  const votes=new Map(C.map(c=>[c.id,0]));
  for(const v of voters){
    const key='kpaGlove'+y+':'+v, warW=.8+u01(key,'war')*.6, recordW=.4+u01(key,'record')*.6, mileW=.3+u01(key,'mile')*.5;
    const scored=C.filter(c=>c.id!==v).map(c=>{const m=c.merit||{war:c.s,record:0,milestone:0};
      const u=clamp(u01(key,pos+':'+c.id),.00001,.99999);return {c,s:m.war*warW+m.record*recordW+m.milestone*mileW-Math.log(-Math.log(u))*.85};});
    scored.sort((a,b)=>b.s-a.s||a.c.id-b.c.id);
    for(const x of scored.slice(0,seats))votes.set(x.c.id,votes.get(x.c.id)+1);
  }
  return C.filter(c=>votes.get(c.id)>0).sort((a,b)=>votes.get(b.id)-votes.get(a.id)||b.s-a.s||a.id-b.id).slice(0,seats).map(c=>({...c,votes:votes.get(c.id)}));
}
const WINTER_GLOVE_POS=['P','C','1B','2B','3B','SS','OF','DH'];
const winterGlovePos=pos=>pos==='P'?'투수':pos==='OF'?'외야수':POSS[pos]||pos;
/* Winter award labels (not MVP/golden glove/titles, which already have their own rewards). */
const WINTER_AWARD_RE=/^\d{4} (수비상\(|한빛 프로야구 대상$|은퇴선수의 날 선수상$|선수협 (선수상$|글러브\()|새벽스포츠 올해의 선수$|올해의 재기 선수$)/;
/* Contract demand (12-11): each winter award of the season just played raises a player's market ask by 1%, up to 4%.
   Read from received labels only, so it starts on the ceremony day and is the same for every club (FA pool, salary cap check). */
function winterAwardAskMul(p){
  if(WORLD_BUILD||!p||!p.aw||p.foreign)return 1;
  const o=dobj(G.day), y=o.m<=2?G.year-1:G.year;
  const n=p.aw.filter(l=>String(l).startsWith(y+' ')&&WINTER_AWARD_RE.test(l)).length;
  return 1+Math.min(.04,n*.01);
}
/* The FA market works from the stored ask (weekly updates only move it halfway, and never up without an offer), so on the award day the
   newly added premium (multiplier after / before that ceremony's labels) is applied once to a free agent's stored ask. Labels already held
   add nothing, so it is idempotent. Rounded up to 5 so a small ask keeps its premium; never above the faAsk caps. */
function winterAwardAskBump(p,m0){
  if(p.team!=null||p.foreign||!p.ask?.annual||!G.fa?.pool?.includes(p.id))return;
  const r=winterAwardAskMul(p)/m0; if(!(r>1))return;
  const cap=Math.min(salCeil(),vetValue(p,p.ask.years)), up=a=>Math.max(a,Math.min(cap,Math.ceil(a*r/5-1e-9)*5));
  p.ask={...p.ask,annual:up(p.ask.annual)}; if(p.ask0)p.ask0=up(p.ask0);
}
function winterAwardsPrepare(A,rows,order,ps){
  if(WORLD_BUILD||A.winter)return;
  const y=A.y, entries=[], games=h=>h?.g||0;
  const pool=rows.filter(x=>x.w>0&&(x.h.pa>=100||x.h.outs>=90)).map(x=>{
    const t=awTeamOf(x.p,x.h,y), prior=seasonTotal(x.p,y-1,'1군');
    return {id:x.p.id,name:x.p.name,t,war:x.w,rate:x.w/Math.max(1,games(x.h)),
      hr:x.h.hr||0,sv:x.h.sv||0,prior:prior?warOf(prior,x.p):null,
      priorGames:games(prior),games:games(x.h),domestic:!x.p.foreign};
  });
  const ballots=Array.from({length:31},(_,i)=>i);
  const playerVoters=[...new Set(rows.filter(x=>!x.p.foreign).map(x=>x.p.id))];
  const formerVoters=(G.ob||[]).map((x,i)=>x.pid??x.fid??i);
  const single=(key,label,metric,voters=ballots,list=pool)=>{
    const w=winterBallot(list,y,key,voters,metric);
    return w?[{id:w.id,name:w.name,t:w.t,label,line:'WAR '+w.war.toFixed(2)+' · '+w.votes+'표'}]:[];
  };
  const defense=[];
  for(const pos of ['C','1B','2B','3B','SS','LF','CF','RF']){
    const candidates=rows.flatMap(x=>{
      const f=x.h.fd?.[pos], chances=f&&(f.po||0)+(f.a||0)+(f.e||0);
      if(!f||!chances)return [];
      const t=awTeamOf(x.p,x.h,y);
      return [{id:x.p.id,name:x.p.name,t,pct:1-(f.e||0)/chances,outs:f.o,war:x.w,need:(tgp(t,y)||144)*15}];
    }).sort((a,b)=>b.pct-a.pct||b.outs-a.outs||b.war-a.war||a.id-b.id);
    /* 12-11: real rule, 720 innings (team games x 5) at that position; if nobody reaches it, the busiest fielder with 60% of it. */
    const most=Math.max(0,...candidates.map(c=>c.outs));
    const w=candidates.find(c=>c.outs>=c.need)||candidates.find(c=>c.outs===most&&c.outs>=c.need*.6);
    if(w)defense.push({id:w.id,name:w.name,t:w.t,label:'수비상('+POSS[pos]+')',line:'수비율 '+w.pct.toFixed(3)+' · '+ipStr(w.outs)+'이닝'});
  }
  const listed={
    league:defense,
    grand:single('grand','한빛 프로야구 대상',x=>x.war+x.hr*.022+x.sv*.012),
    ob:single('ob','은퇴선수의 날 선수상',x=>x.war+x.rate*5,formerVoters),
    union:single('union','선수협 선수상',x=>x.war+x.rate*3,playerVoters).concat(WINTER_GLOVE_POS.flatMap(pos=>{
      const C=A.cand?.gg?.[pos]; if(!C?.length)return [];
      return winterGloveVote(C,playerVoters,pos==='OF'?3:1,y,pos).map(c=>({id:c.id,name:c.name,t:c.t,label:KPA.s+' 글러브('+winterGlovePos(pos)+')',line:c.votes+'표'}));
    })),
    press:single('press','새벽스포츠 올해의 선수',x=>x.war+x.hr*.038+x.sv*.025),
    people:single('people','올해의 재기 선수',x=>x.war-x.prior,ballots,
      pool.filter(x=>x.prior!=null&&x.war>x.prior+1&&x.games>x.priorGames))
  };
  const champion=ps.champ;
  const coach=champion!=null&&coachesOf(champion).hc;
  if(coach?.name)listed.people.push({staff:coach.id,name:coach.name,t:champion,label:'올해의 코치',line:'한국시리즈 우승'});
  const front=[...order].filter(o=>G.proj?.includes(o.tid)).sort((a,b)=>
    (G.proj.indexOf(b.tid)-order.indexOf(b))-(G.proj.indexOf(a.tid)-order.indexOf(a))||order.indexOf(a)-order.indexOf(b))[0];
  const gm=front&&(front.tid===ME()?meName():team(front.tid).gm?.name);
  if(gm)listed.people.push({name:gm,t:front.tid,label:'올해의 프런트',line:
    '예상 '+(G.proj.indexOf(front.tid)+1)+'위 · 정규시즌 '+(order.indexOf(front)+1)+'위'});
  let prev=A.days.mvp-1;
  for(const [key,m,d] of WINTER_AWARDS){
    const day=Math.max(dnum(y,m,d),prev+1);
    entries.push({key,day,winners:listed[key]});
    prev=day;
  }
  A.winter=entries;
  A.days.gg=Math.max(A.days.gg,prev+1);
}
function winterAwardRecord(y,x){
  if(x.id==null){
    chron('award',x.name+' '+y+' '+x.label,null,x.t,{source:'winter-staff:'+y+':'+x.label});
    const current=Object.values(coachesOf(x.t)).find(c=>c?.id===x.staff);
    const coach=x.staff==null?null:current||Object.values(G.coach||{}).flatMap(C=>Object.values(C)).concat(G.coachX||[],G.cmarket||[]).find(c=>c?.id===x.staff);
    if(coach&&!(coach.aw||[]).includes(y+' '+x.label)){
      (coach.aw=coach.aw||[]).push(y+' '+x.label);
      if(current)withRng(rngHash('winter-coach',y,x.staff),()=>staffRelAdd(coach,'coach',x.t,'mgr',2));
    }
    return;
  }
  const label=y+' '+x.label, p=G.players[x.id];
  if(p){
    if(addAward(p,label,x.t))p.mor=clamp((p.mor??60)+2,0,100);
    return;
  }
  const abroad=awAbroad(x.id,label,x.t);
  for(const r of [!abroad&&G.arch?.[x.id],(G.legends||[]).find(z=>(z.pid??z.id)===x.id)]){
    if(r&&!(r.aw||[]).includes(label))(r.aw=r.aw||[]).push(label);
  }
}
function winterAwardsDaily(A,y){
  if(WORLD_BUILD||!A.winter||A.pend?.mvp)return;
  for(const E of A.winter){
    if(E.done||G.day<E.day)continue;
    const title=WINTER_AWARDS.find(x=>x[0]===E.key)[3](E);
    const winners=E.winners.slice();
    if(E.key==='league'){
      for(const B of awSets(A))for(const [label,x] of [['MVP',B.mvp],['신인왕',B.roy]])if(x)winners.push({...x,label:awLgTag(A,B)+label});
      for(const t of G.titles?.[y]||[])t.ids.forEach((id,i)=>winners.push({id,name:t.names[i],t:t.tids[i],label:t.k,line:tfmt(t.stat,t.v)}));
    }
    const m0=new Map(); for(const x of E.winners){ const p=x.id!=null&&G.players[x.id]; if(p&&!m0.has(p))m0.set(p,winterAwardAskMul(p)); }
    E.winners.forEach(x=>winterAwardRecord(y,x));
    m0.forEach((m,p)=>winterAwardAskBump(p,m));
    const line=x=>x.label+' '+x.name+(x.t!=null?' ('+tshort(x.t)+')':'')+(x.line?' · '+x.line:'');
    withRng(rngHash('winter-news',y,E.key),()=>news('기록',y+' '+title,winners.map(line).join(' / ')||'수상 자격을 충족한 후보가 없습니다.',0,{outlet:title}));
    const mine=winners.filter(x=>x.id!=null&&x.t===ME());
    if(mine.length)mail('홍보팀',y+' '+title+' 수상 소식',mine.map(line).join(String.fromCharCode(10)),{kind:'기록',imp:true});
    E.done=G.day;
    if(E.key==='union')kpaWinterAward(y,E);
  }
  awardCopySync(A,y);
}
