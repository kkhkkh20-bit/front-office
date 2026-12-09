/* Results are frozen at settlement, before winter roster changes. */
const WINTER_AWARDS=[
  ['league',11,24,()=>ASSOC.s+' 시상식'],
  ['grand',11,28,()=>'한빛 프로야구 대상'],
  ['ob',11,30,()=>'다이아몬드 은퇴선수의 날'],
  ['union',12,2,()=>KPA.name+' 선수상'],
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
/* owner 12-07: defense award (수비상) per fielding position, as the real league: managers' and coaches' votes 75% + defensive record 25%.
   Record = season defensive runs at that position from the tracked-ball ledger (dzSeason: 0.8 x outs above average + arm + caught stealing), read only
   through that function so its calibration stays in one place; seasons before tracking fall back to fielding percentage over chances.
   Eligibility: 720 innings at the position (team games x 15 outs). Coach votes: Gumbel noise from a hash, never the main RNG. Same rule for every club. */
const DEF_POS=['C','1B','2B','3B','SS','LF','CF','RF'];
function winterDefenseAwards(rows,y){ const defense=[], cand={}, voters=Math.max(1,(G.teams||[]).length)*3;
  for(const pos of DEF_POS){
    const C=rows.flatMap(x=>{ const f=x.h.fd?.[pos], chances=f?(f.po||0)+(f.a||0)+(f.e||0):0, tg=tgp(awTeamOf(x.p,x.h,y),y)||144;
      if(!f||(f.o||0)<tg*15||!chances)return [];
      let d=null; try{ const D=dzSeason(x.h); d=D&&D.rows.find(r=>r.pos===pos)||null; }catch(e){}
      const pct=1-(f.e||0)/chances, runs=d?d.runs:(pct-.975)*chances*.8;
      return [{id:x.p.id,name:x.p.name,t:awTeamOf(x.p,x.h,y),pos,runs:+runs.toFixed(1),oaa:d?Math.round(d.oaa):null,pct:+pct.toFixed(3),outs:f.o,dz:!!d,v:0}]; });
    if(!C.length)continue;
    for(let i=0;i<voters;i++){ let best=null,bs=-Infinity; for(const c of C){ const s=c.runs/3-Math.log(-Math.log(awU('def-vote',y,pos,i,c.id))); if(s>bs){bs=s;best=c;} } best.v++; }
    const lo=Math.min(...C.map(c=>c.runs)), hi=Math.max(...C.map(c=>c.runs));
    for(const c of C)c.pt=+(75*c.v/voters+25*(hi>lo?(c.runs-lo)/(hi-lo):1)).toFixed(1);
    C.sort((a,b)=>b.pt-a.pt||b.runs-a.runs||a.id-b.id);
    for(const c of C)c.line=(c.dz?'수비 기여 '+(c.runs>=0?'+':'')+c.runs.toFixed(1)+'점 · 아웃 기여 '+(c.oaa>=0?'+':'')+c.oaa:'수비율 '+c.pct.toFixed(3))+' · '+ipStr(c.outs)+'이닝';
    const w=C[0];
    cand[pos]=C.slice(0,5);
    defense.push({id:w.id,name:w.name,t:w.t,label:'수비상('+POSS[pos]+')',line:w.line+' · 감독·코치 '+w.v+'표 · '+w.pt+'점'});
  }
  return {defense,cand,voters}; }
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
  const {defense,cand:defCand,voters:defVoters}=winterDefenseAwards(rows,y);
  const listed={
    league:defense,
    grand:single('grand','한빛 프로야구 대상',x=>x.war+x.hr*.022+x.sv*.012),
    ob:single('ob','은퇴선수의 날 선수상',x=>x.war+x.rate*5,formerVoters),
    union:single('union','선수협 선수상',x=>x.war+x.rate*3,playerVoters),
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
    entries.push({key,day,winners:listed[key],...(key==='league'&&Object.keys(defCand).length?{cand:defCand,voters:defVoters}:{})});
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
    if(addAward(p,label,x.t)){ p.mor=clamp((p.mor??60)+2,0,100); awPopBoost(x.t,x.label); }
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
    const title=WINTER_AWARDS.find(x=>x[0]===E.key)[3]();
    const winners=E.winners.slice();
    if(E.key==='league'){
      for(const [label,x] of [['MVP',A.mvp],['신인왕',A.roy]])if(x)winners.push({...x,label});
      for(const t of G.titles?.[y]||[])t.ids.forEach((id,i)=>winners.push({id,name:t.names[i],t:t.tids[i],label:t.k,line:tfmt(t.stat,t.v)}));
    }
    E.winners.forEach(x=>winterAwardRecord(y,x));
    const line=x=>x.label+' '+x.name+(x.t!=null?' ('+tshort(x.t)+')':'')+(x.line?' · '+x.line:'');
    const mine=winners.filter(x=>x.id!=null&&x.t===ME()), own=E.winners.filter(x=>x.id!=null&&x.t===ME()).length;
    withRng(rngHash('winter-news',y,E.key),()=>news('기록',y+' '+title,winners.map(line).join(' / ')||'수상 자격을 충족한 후보가 없습니다.',Math.min(2,own),{outlet:title,...(own?{fanW:1}:{})}));
    const view=E.key==='league'&&E.cand?{acts:[{l:'시상식 보기',a:'cerOpen',v:y+':mvp'}]}:{};
    if(mine.length)mail('홍보팀',y+' '+title+' 수상 소식',mine.map(line).join(String.fromCharCode(10)),{kind:'기록',imp:true,...view});
    E.done=G.day;
  }
  awardCopySync(A,y);
}
