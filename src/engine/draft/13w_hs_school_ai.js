/* All school coaches run the same season after the first live calendar tick.
   No simulated history, UI preview or migration may start a youth season. */
const hsoLive=()=>hsoOn()&&G.hsoSince!=null;
const hsoSchoolMode=()=>hsfOn()||hsoLive();
function hsoStart(day){
  if(!hsoOn()||day!==G.day||G.hsoSince!=null)return;
  G.hsoSince=day;
  _amRos=null;
}
/* Depth members keep their normal identities, default places, development
   streams and draft thresholds. The additional welfare record is keyed by
   the same ID the user sees, including after a transfer or promotion. */
function hsoStudents(n,T){
  const M=hsqMembers(n);
  if(!hsoLive())return M;
  const members=T?T.B.concat(T.P).filter(u=>u.kind==='f').map(u=>u.src):amFill(n,G.year,'hs',amLvOf(n));
  return M.concat(members.map(o=>({k:'f',id:o.id,n:o.n,o})));
}
function hsoAllStudents(R0){
  if(!hsoLive())return hsqMembersAll();
  return Object.fromEntries(hsqHs().map(n=>[n,hsoStudents(n,R0?.[n])]));
}
function hsoPlanOf(n){
  if(hsDir()?.n===n)return hsfPlan();
  const v=G.schools?.[n]?.hso?.routine;
  return v&&v.y===G.year&&HSF_TP[v.f]?v:{f:'bal',h:0};
}
function hsoTeamEffects(months){
  const T={};
  for(const x of HSF_FIT.concat(HSF_TECH))T[x]=0;
  for(const [f,h] of Object.values(months||{})){
    const mul=h?HSF_HARD:1;
    if(f==='fit'||f==='tech'){
      const on=f==='fit'?HSF_FIT:HSF_TECH, off=f==='fit'?HSF_TECH:HSF_FIT;
      for(const x of on)T[x]+=HSF_G*mul;
      for(const x of off)T[x]-=HSF_G*HSF_X*mul;
    }else if(f==='game')for(const x in T)T[x]-=HSF_GAME_G*mul;
  }
  for(const x in T)T[x]=Math.round(clamp(T[x],-HSF_TILT_MAX,HSF_TILT_MAX)*1000)/1000;
  return T;
}
function hsoRemember(s,y,m,f,h){
  if(!s||!hsoOn())return;
  const v=hsoDrill(s,y);
  (v.months||(v.months={}))[m]=[f,h];
  v.tilt=hsoTeamEffects(v.months);
}
function hsoHardInjuries(n,key,last,M){
  const hurt=[];
  if(!last?.[1])return hurt;
  const p=HSF_INJ*(last[0]==='fit'?.6:1);
  for(const x of M){
    if(hsfU('inj',n,x.id,key)>=p)continue;
    const days=21+Math.floor(hsfU('injD',n,x.id,key)*36);
    hsfSetOut(x,G.day+days);hurt.push(x.n+'('+days+'일)');
  }
  return hurt;
}
/* Decisions use current skills, playing time, recovery and academics. They
   never read potential, future rating paths, future results or hidden traits. */
function hsoTeamChoice(s,dt,M){
  const style=s.coach?.sty, fatigue=G.hsq?.s?.[s.n]?.fat||0, N=Math.max(1,M.length);
  const school=M.filter(x=>hsqPeek(x.id).ac<HSQ_AC_MIN+10).length;
  const rest=M.filter(x=>hsqXOut(x)>G.day||x.o.hsWork).length;
  let fit=0,tech=0;
  for(const x of M){
    const r=x.k==='p'?amSimR(x.o):x.o.r;
    if(hsqIsP(x)){fit+=r.sta;tech+=(r.stf+r.ctl)/2;}
    else {fit+=(r.pow+r.spd)/2;tech+=(r.con+r.eye+r.def)/3;}
  }
  const m=dt.m, roll=hsqU('season-choice',s.n,dt.y,m);
  if(m===6||m===12||school>=N*.23)return {f:'bal',h:0,why:'시험·학업 관리'};
  if(rest>=N*.16||fatigue>=30)return {f:'bal',h:0,why:'부상·피로 회복'};
  const push=style==='엄격형'?.6:style==='육성형'?.12:.32;
  if(m>=3&&m<=8&&roll<push)return {f:'game',h:0,why:'공식전 대비'};
  const winter=m<=2||m>=10, prior=s.hso?.routine||{};
  const physical=(tech-fit)/N+(winter?1.6:-1)+(roll-.5)*8+(prior.f==='fit'?-2:prior.f==='tech'?2:0);
  const f=physical>0?'fit':'tech';
  const hard=winter&&school===0&&rest<2&&!prior.h&&fatigue<10&&hsqU('winter',s.n,dt.y,m)<.32;
  return {f,h:hard?1:0,why:f==='fit'?'기초 체력 보완':'개인 기술 보완'};
}
function hsoMonthlyPlan(s,dt,M){
  const o=hsoState(s), key=dt.y*12+dt.m, us=hsoUs(s);
  if(!us){
    const older=s.drills?.[dt.y-(dt.m===1?1:0)]?.months;
    hsoHardInjuries(s.n,key,older?.[dt.m===1?12:dt.m-1],M);
  }
  const plan=us?{...hsfPlan(),why:'운영 이사 계획'}:hsoTeamChoice(s,dt,M);
  hsoRemember(s,dt.y,dt.m,plan.f,plan.h);
  return o.routine={...plan,y:dt.y,m:dt.m,tk:us&&hsDir().tk?.k===key?hsDir().tk.n:0};
}
function hsoIndividual(M,s,plan,role){
  const order=[], month=plan.m, beforeExam=[5,6,11,12].includes(month);
  const P=G.hsq?.s?.[s.n], pressure=(P?.fat||0)>32;
  for(const x of M){
    const a=hsqSt(x.id), recovering=hsfOut(x)>G.day||hs3Injury(G.amL,{id:x.id,kind:x.k,src:x.o})>G.day;
    const heavy=x.o.hsWork||hs3Fat(G.amL?.hsLoad?.[x.id],G.day)>42;
    if(a.ac<HSQ_AC_MIN+(beforeExam?18:10))a.fo='study';
    else if(recovering||heavy||a.md<35||pressure)a.fo='rest';
    else{
      a.fo='';
      if(beforeExam||plan.h||hsqGr(x)>2||a.ac<68||a.md<52||hsqXOut(x)>G.day)continue;
      const need=Number(role[x.id]!==1)*.45+Number(hsqGr(x)===1)*.20+hsqU('focus',s.n,x.id,plan.y,month);
      order.push([x.id,need]);
    }
  }
  const count=s.coach?.sty==='육성형'?4:2;
  for(const [id] of order.sort((a,b)=>b[1]-a[1]).slice(0,count))hsqSt(id).fo='int';
  const score=x=>{
    const a=hsqSt(x.id);
    return a.md+a.ly*.35-(role[x.id]===1?0:4)-(a.fo==='rest'?5:0);
  };
  const talk=M.slice().sort((a,b)=>score(a)-score(b)||String(a.id).localeCompare(String(b.id))).slice(0,HSQ_TALK);
  for(const x of talk)hsqTalkFx(hsqSt(x.id));
  plan.tk=talk.length;
  plan.ids=talk.map(x=>String(x.id));
}
function hsoPlanReport(M,plan){
  const counts={int:0,rest:0,study:0};
  for(const x of M){const f=hsqPeek(x.id).fo;if(Object.hasOwn(counts,f))counts[f]++;}
  Object.assign(plan,counts,{total:M.length});
}
/* An academic warning, injuries or a full competition calendar reduce the
   number of friendlies. The same monthly ceiling applies to all schedules. */
function hsoPracticeCount(n){
  const s=G.schools[n], v=s?.hso?.routine;
  if(!v||!hsoLive())return HSQ_AI_PG;
  if((G.hsq?.s?.[n]?.fat||0)>=30||hsoCash(s)<2||v.study>=v.total*.25)return 0;
  if(v.m===6||v.rest>=v.total*.18||v.h||hsoCash(s)<10)return 1;
  const left=Math.max(0,HSQ_AI_PG-hsoMonthCount(n,G.day));
  return left;
}

/* AI schools pay the same bills before making optional purchases. A weaker
   school can raise fees, but it must live with the resulting parent response
   and recruiting cost. Never manufacture a balancing grant. */
function hsoPicks(n,y){
  let count=0;
  for(const k of G.dlog?.[y]||[]){
    const r=k.schoolRoute, p=G.players[k.id];
    if(r?r.hs===n:(p?.hs4School||p?.school)===n)count++;
  }
  return count;
}
const hsoWinterGoal=s=>s.lv>=65||hsdTitles(s.n,3)>0||s.coach?.sty==='엄격형'&&s.lv>=55;
function hsoDues(s,o,dt,sq,wv,alu){
  const fee=schFeeOf(s), cash=hsoCash(s), saving=hsoWinterGoal(s);
  const cap=o.dis>=73?55:cash<10?70:o.dis>=57&&!saving?60:65;
  if(o.fee&&dt.m%3!==1&&cash>=8)return fee;
  const bills=sum(Object.values(hsoBills(s,sq)));
  const goal=saving?Math.round(HSD_CAMPS.dom.c*sq)+24:18+Math.min(24,hsdTitles(s.n,3)*6)+Math.round(18*hsqU('cash',s.n));
  const reserve=clamp((goal-cash)/(saving?32:18),-1.5,saving?3:1.4);
  const net=bills-HSD_EDU/12-alu+(o.dis>=55?.15:.65)+reserve;
  const target=HSD_FEES.find(v=>v*(sq-wv*.5)/100>=net)||70;
  const step=cash<8?10:5;
  return clamp(fee+clamp(target-fee,-5,step),30,cap);
}
function hsoSchoolMonth(s,o,dt,prestige,alum){
  const {y,m}=dt, key=y*12+m;
  if(o.work===key)return;
  const sq=hsdSquad(s.n), wv=hsdWaived({wv:o.wv,n:s.n});
  const alu=hsdAlumN(s,prestige,alum)/100;
  o.fee=hsoDues(s,o,dt,sq,wv,alu);
  if(m>=9){
    if(o.fall?.y!==y)o.fall={y,m:{}};
    o.fall.m[m]=o.fee;
  }
  hsoLedger(s,o,dt,sq,o.fee,wv,alu);
  hsoWork(s,y,m);
  hsoParents(o,o.fee,hsoCash(s),hsdTitles(s.n,0),hsoPicks(s.n,y-(m<10?1:0)));
  if(hsoCash(s)<0){
    o.neg=(o.neg||0)+1;
    if(o.neg>=4&&o.neg%2===0&&o.a.length)hsoResize(s,o.a.length-1);
    if(o.neg>=6){
      o.neg=3;
      withRng(rngHash('hs-int',s.n,y,m),()=>hsdInterim(s,'급여 체불로 사임'));
    }
  }else o.neg=0;
  if(m===3||m===9)hsoPlanTerm(s,o,key,m);
  if(m===12&&hsoCash(s)>=Math.round(HSD_CAMPS.dom.c*sq)+24)hsoCamp(s,'dom','bud');
}
function hsoPlanTerm(s,o,key,m){
  const M=hsoStudents(s.n), help=M.filter(x=>hsqPeek(x.id).ac<HSQ_AC_MIN+12).length;
  const budget=()=>hsoCash(s);
  const trips=(G.hsq?.s?.[s.n]?.pg||[]).filter(g=>g.far).length;
  const k=help>=Math.max(3,M.length*.18)?'study':(s.eqc||0)>=3||trips>=2||budget()<28?'meal':'kit';
  hsoFamily(s,k);
  if(m===3&&(s.eqc||0)<10)hsoGift(s,'supplier');
  if(budget()<35||m===9&&budget()<75)hsoGift(s,'alumni');
  // Fill the most useful posts first. Empty posts are a recurring expense.
  if(budget()>=24){
    const roles=Object.keys(HSO_ROLES), pitchers=M.filter(x=>hsqIsP(x)).length;
    const bias={p:pitchers*2<M.length?3:1,b:pitchers*2>=M.length?3:1,d:2};
    const value=x=>{
      const current=o.a.find(a=>a.r===x.r);
      if(!current&&budget()<18+hsoSalary(s))return -1;
      if(!current&&o.a.length>=2&&(o.dis>=50||hsoWinterGoal(s)&&budget()<150))return -1;
      return current?x.dv-current.dv+Number(!!x.tie):x.dv-22+bias[x.r];
    };
    if(o.a.length<roles.length||hsqU('office',s.n,key)<.25){
      const c=hsoCandidates(s).filter(x=>!hsoHireWhy(s,x)&&(!x.cp||x.tie))
        .sort((a,b)=>value(b)-value(a))[0];
      if(c&&value(c)>5)hsoHire(s,c.id);
    }
  }
  const study=s.coach?.sty==='육성형'||s.coach?.sty==='데이터형'||o.a.some(c=>c.dv<45)||hsqU('study',s.n,G.year)<.46;
  if(m===3&&study&&o.a.length&&budget()>=18){
    const c=o.a.slice().sort((a,b)=>a.dv-b.dv)[0];
    const host=budget()>45&&hsqU('farm',s.n,key)<.5?'farm':'college';
    if(hsoStudy(s,c.id,host)&&host==='farm')hsoStudy(s,c.id,'college');
  }
  const need={kit:budget()<30?9:2,stat:s.coach?.sty==='육성형'?6:3,road:(G.hsq?.s?.[s.n]?.fat||0)>10?7:3};
  const wanted=budget()<5?0:budget()<30||o.dis>=52||M.length<26&&trips<2?1:HSO_CAP;
  const score=x=>need[x.r]+x.xp+hsqU('mgr',s.n,x.id)*2;
  for(const x of hsoApplicants(s).sort((a,b)=>score(b)-score(a))){
    if(o.m.length>=wanted)break;
    if(!hsoAdmitWhy(s,x))hsoAdmit(s,x.id);
  }
}
