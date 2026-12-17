/* School operations. Payroll is still the director's existing monthly ac entry.
   Schools without a director use the same roles, fee schedule and equipment credit.
   All previews are derived from the contract year and school, never the main RNG. */
const HSO_ROLES={p:'투수',b:'타격',d:'수비·주루'}, HSO_MGR={stat:'기록 분석',kit:'장비 관리',road:'원정 운영'};
const HSO_NAMES='예은 수현 예림 하린 아영 지수 민지 현서 세아 해원 다인 다은 유리 수민 지우 은서 연우 윤아 유나 수아 시은 윤서 서연 이현 서희 채원 하영 유진 민서 소희 다혜 서현 은하 소윤 혜원 가영 가윤 주은 나윤 주하 소연 슬기 채린 유정 예린 지연 도연 예나 은유 은채 나은 하늘 다영 봄 하람 서아 진아 시연 채은 혜린 이솔 다솔 서영 세린 지민 서윤 나경 정원 이수'.split(' ');
const HSO_FEE=.6, HSO_CAP=2, HSO_FACES=32;
const hsoRound=v=>Math.round(v*100)/100;
const hsoUs=s=>!!s&&hsDir()?.n===s.n;
const hsoOn=()=>amLocalOn()&&!!G.schools;
function hsoWhy(n){
  const w=hsqWhyDir();
  if(w)return w;
  return !hsoOn()||!G.unemp||hsDir().n!==n?'현재 맡고 있는 학교에서만 정할 수 있습니다.':'';
}
const hsoCash=s=>hsoUs(s)?hsDir().bud:s.acct??hsdSeed({...s,fund:0});
function hsoMoney(s,side,k,v){
  if(!v)return;
  if(hsoUs(s))hsdBook(side,k,v);
  else {
    if(s.acct==null)s.aidAcct=1;
    s.acct=hsoRound(hsoCash(s)+(side==='in'?1:-1)*hsoRound(v));
  }
}
function hsoName(key,names,taken){
  for(let i=0;i<96;i++){
    const n=surAt(hsqU('os',key,i))+names[Math.floor(hsqU('og',key,i)*names.length)];
    if(!BLOCK.has(n)&&!nameBad(n)&&!taken.has(n)){ taken.add(n);return n; }
  }
  return '김하늘';
}
function hsoLocalCoach(s,r,slot,taken){
  const id='hsoc'+rngHash(s.n,r,slot), nm=hsoName(id,GN,taken);
  return {id,nm,r,a:29+Math.floor(hsqU('oa',id)*23),dv:slot==='base'?45:43+Math.floor(hsqU('od',id)*23)+(hsoOn()?2*hsLineTier(s,hsPrestige(s.n)):0),y0:G.year};
}
function hsoCrew(s){
  if(s?.hso?.a)return s.hso.a;
  const used=new Set([s.coach?.name]), n=hsoUs(s)?hsDir().ast:2;
  return Object.keys(HSO_ROLES).slice(0,n).map(r=>hsoLocalCoach(s,r,'base',used));
}
const hsoManagers=s=>(s?.hso?.m||[]).filter(x=>x.gy>=G.year);
const hsoManager=(s,r)=>hsoManagers(s).find(x=>x.r===r);
const hsoGrade=x=>3+G.year-x.gy;
function hsoState(s){
  if(!s.hso)s.hso={a:hsoCrew(s),m:[],y:G.year};
  return s.hso;
}
function hsoBack(s,c,end=G.year){
  if(!c?.cp||c.a>=CP_AGE||cpList().some(x=>x.id===c.id))return;
  const x=c.cp;
  cpList().push({...x,a:c.a,y:G.year,dv:c.dv,src:'h',ch:cpChAdd(x.ch,[c.y0,Math.max(c.y0,end),'a',s.n,null])});
  cpTrim(); G.hsdCand=null;
}
function hsoClose(s){
  if(!s.hso)return;
  for(const c of s.hso.a)hsoBack(s,c,G.year-1);
  delete s.hso;
}
function hsoRoll(s){
  const o=hsoState(s), elapsed=G.year-o.y;
  if(elapsed<=0)return o;
  const grad=o.m.filter(m=>m.gy<G.year);
  o.m=hsoManagers(s);
  o.past=[...grad,...(o.past||[])].filter(m=>m.gy>=G.year-3).slice(0,4);
  for(const c of o.a)c.a+=elapsed;
  const out=o.a.filter(c=>c.a>=CP_AGE);
  o.a=o.a.filter(c=>c.a<CP_AGE);
  if(!hsoUs(s)&&(hsoPicks(s.n,G.year-1)||hsdTitles(s.n,1)))o.sal=Math.min(HSD_AST_MAX,(o.sal||HSD_AST0)+2);
  o.y=G.year;
  if(o.wv)o.wv=o.wv.filter(x=>x.y1>=G.year);
  delete o.hired; delete o.training; delete o.tried; delete o.comeback;
  if(o.refs)o.refs=o.refs.filter(r=>r.y>=G.year-2);
  if(o.contacts)for(const [tid,v] of Object.entries(o.contacts))if(G.day-v.d>HSR_RECALL)delete o.contacts[tid];
  if(hsoUs(s)){
    hsDir().ast=o.a.length;
    const lines=[];
    if(grad.length)lines.push(grad.map(m=>m.nm).join(' · ')+' 학생 매니저 졸업');
    if(out.length)lines.push(out.map(c=>c.nm).join(' · ')+' 코치 은퇴');
    if(lines.length){
      hsfLog(lines.join(' / ')); hsDir().log.push({y:G.year,t:lines.join(' / ')});
      mail(s.n,'새 학년 야구부 인사',lines.join('. ')+'. 내 학교 › 운영실에서 후임을 선발할 수 있습니다.',{kind:'경력',acts:[{l:'운영실 열기',a:'hsoGo',v:'man'}]});
    }
  }
  return o;
}
/* Forced resignations follow prolonged payroll arrears. */
function hsoResize(s,n){
  const o=hsoState(s), used=new Set([s.coach?.name,...o.a.map(x=>x.nm)]);
  while(o.a.length>n)hsoBack(s,o.a.pop());
  for(const r of Object.keys(HSO_ROLES))if(o.a.length<n&&!o.a.some(c=>c.r===r))o.a.push(hsoLocalCoach(s,r,'base',used));
  if(hsoUs(s))hsDir().ast=o.a.length;
}
const hsoSalary=s=>hsoUs(s)?hsDir().astSal||HSD_AST0:s.hso?.sal||HSD_AST0;
function hsoPoolRole(x){
  if(x.P||['pc','fp','bp','rs'].includes(x.r))return 'p';
  if(['dc','cc','fc','rc','r1','fd'].includes(x.r))return 'd';
  if(['bc','ab','fb','rb'].includes(x.r))return 'b';
  return Object.keys(HSO_ROLES)[rngHash('pos',x.id)%3];
}
function hsoCandidates(s){
  const o=s.hso, a=hsoCrew(s), used=new Set([s.coach?.name,...a.map(c=>c.nm)]), key=hsfMk();
  const local=Object.keys(HSO_ROLES).map(r=>hsoLocalCoach(s,r,key,used));
  const back=cpSchoolBackN(), pool=(G.cpool||[]).filter(x=>x.a>=26&&x.a<CP_AGE&&(!x.track||cpFarmDone(x.track))
    &&(x.src!=='p'||back<CP_SCH_BACK)&&!used.has(x.nm)&&!o?.tried?.includes(x.id)&&!a.some(c=>c.id===x.id))
    .map(x=>({id:x.id,nm:x.nm,r:hsoPoolRole(x),dv:x.dv,a:x.a,y0:G.year,tie:cpTie(x,s),cp:x}))
    .sort((a,b)=>b.tie-a.tie||b.dv-a.dv||String(a.id).localeCompare(String(b.id)));
  return local.concat(pool.slice(0,3)).filter(c=>!a.some(x=>x.id===c.id));
}
function hsoHireWhy(s,c){
  if(!c)return '현재 지원한 지도자가 아닙니다.';
  if(s.hso?.hired?.[c.r]===G.year)return '이 보직은 올해 이미 선임했습니다.';
  if(s.hso?.training?.r===c.r&&!s.hso.training.done)return '현재 연수 중입니다.';
  if(hsoCash(s)<hsoSalary(s)/4)return '코치 석 달 급여를 계좌에 확보해야 합니다.';
  return '';
}
function hsoHire(s,id){
  const c=hsoCandidates(s).find(x=>String(x.id)===String(id)), w=hsoHireWhy(s,c);
  if(w)return w;
  const o=hsoState(s), i=o.a.findIndex(x=>x.r===c.r);
  if(c.cp){
    const x=cpTake(c.id);
    if(!x)return '다른 팀에서 먼저 선임했습니다.';
    c.cp=x; G.hsdCand=null;
    if(x.src==='p')(o.comeback||(o.comeback={}))[x.id]=G.year;
  }
  if(i>=0){ hsoBack(s,o.a[i]);o.a[i]=c; } else o.a.push(c);
  (o.hired||(o.hired={}))[c.r]=G.year;
  (o.tried||(o.tried=[])).push(c.id);
  if(hsoUs(s)){
    hsDir().ast=o.a.length;
    const line=c.nm+' '+HSO_ROLES[c.r]+' 코치 '+(i>=0?'교체 선임':'영입');
    hsfLog(line,1); hsDir().log.push({y:G.year,t:line});
  }
  return '';
}
function hsoReleaseWhy(s,c){
  if(!c)return '현재 맡고 있는 코치가 아닙니다.';
  const t=s.hso?.training;
  return t?.cid===c.id&&!t.done?'연수를 마친 뒤에 계약을 정리할 수 있습니다.':'';
}
function hsoRelease(s,id){
  const c=hsoCrew(s).find(x=>String(x.id)===String(id)), w=hsoReleaseWhy(s,c);
  if(w)return w;
  const o=hsoState(s);
  hsoBack(s,c);o.a=o.a.filter(x=>x.id!==c.id);
  if(hsoUs(s)){
    hsDir().ast=o.a.length;
    const title=c.nm+' '+HSO_ROLES[c.r]+' 코치 계약 종료';
    hsfLog(title);hsDir().log.push({y:G.year,t:title});
  }
  return '';
}
/* Finance shortcuts use the named candidates and the same role, training
   and solvency checks as the office. Check the whole list before any change. */
function hsoCountPlan(s,n){
  if(!s||!Number.isInteger(n)||n<0||n>3)return {why:'코치는 0~3명입니다.'};
  const a=hsoCrew(s), add=n>a.length, delta=Math.abs(n-a.length);
  if(add&&hsoCash(s)<delta*hsoSalary(s)/4)return {why:'추가할 코치의 석 달 급여를 확보해야 합니다.'};
  const list=add?hsoCandidates(s).filter(c=>!c.cp&&!a.some(x=>x.r===c.r)&&!hsoHireWhy(s,c)).slice(0,delta):a.slice(n);
  if(list.length!==delta)return {why:'올해 선임할 수 있는 보직이 부족합니다. 코치·연수에서 확인하세요.'};
  for(const c of list)if(!add&&hsoReleaseWhy(s,c))return {why:hsoReleaseWhy(s,c)};
  return {why:'',add,list,key:rngHash('staff',s.n,G.day,n,...a.map(x=>x.id),...list.map(x=>x.id))};
}
function hsoSetCount(s,n,key){
  const plan=hsoCountPlan(s,n);
  if(plan.why)return plan.why;
  if(key!=null&&plan.key!==key)return '코치 명단이 달라졌습니다. 다시 확인하세요.';
  for(const c of plan.list){
    const w=plan.add?hsoHire(s,c.id):hsoRelease(s,c.id);
    if(w)return w;
  }
  return '';
}
/* The admission list is stable throughout the school year. Reserve last year's
   graduates' portraits and keep this year's selected candidates in their slots. */
function hsoApplicants(s){
  const y=G.year, existing=[...hsoManagers(s).filter(m=>m.y<y),...(s.hso?.past||[])];
  const used=new Set(existing.map(m=>m.nm)), reserved=new Set(existing.map(m=>m.pic));
  const faces=Array.from({length:HSO_FACES},(_,i)=>i).filter(i=>!reserved.has(i))
    .sort((a,b)=>hsqU('oph',s.n,y,a)-hsqU('oph',s.n,y,b)||a-b);
  const list=Array.from({length:6},(_,i)=>{
    const id='hsom'+rngHash(s.n,y,i), r=Object.keys(HSO_MGR)[i%3];
    return {id,r,nm:hsoName(id,HSO_NAMES,used),pic:faces[i],y,gy:y+(i<3?2:1),xp:(i<3?0:2)+Math.floor(hsqU('om',id)*3)};
  });
  return list.filter(x=>!hsoManagers(s).some(m=>m.id===x.id));
}
function hsoAdmitWhy(s,x){
  if(!x)return '올해 매니저 지원자가 아닙니다.';
  if(hsoManagers(s).length>=HSO_CAP)return '학생 매니저 정원이 찼습니다.';
  if(hsoManager(s,x.r))return '이미 이 일을 맡은 학생이 있습니다.';
  if(hsoCash(s)<HSO_FEE)return '야구부 계좌에 활동비가 부족합니다.';
  return '';
}
function hsoAdmit(s,id){
  const x=hsoApplicants(s).find(x=>x.id===id), w=hsoAdmitWhy(s,x);
  if(w)return w;
  hsoMoney(s,'out','mgr',HSO_FEE);
  hsoState(s).m.push(x);
  if(hsoUs(s))hsfLog(x.nm+' 학생 매니저 선발 · '+HSO_MGR[x.r],1);
  return '';
}
function hsoXp(s,r){
  const m=hsoManager(s,r);
  if(m)m.xp=Math.min(20,m.xp+1);
}
function hsoKitCost(s){
  const m=hsoManager(s,'kit');
  return hsoRound(HSD_EQ/12-(m ? .08+Math.min(10,m.xp)*.01 : 0));
}
function hsoFat(s,base){
  const m=hsoManager(s,'road');
  return Math.max(0,base-(m?1+Math.min(2,Math.floor(m.xp/5)):0));
}

/* A transfer carries completed months with the player. Specialist work is
   small, position-specific, and paid for on the first, not at winter rollover. */
function hsoCoachMonth(c){
  return Math.round(clamp((c.dv-32)/2000,.004,.022)*1000)/1000;
}
function hsoWork(s,y,m){
  const o=hsoState(s), key=y*12+m;
  if(o.work===key||y!==G.year)return;
  o.work=key;
  if(hsoManager(s,'kit'))hsoXp(s,'kit');
  const bonus={};
  for(const c of o.a)bonus[c.r]=hsoCoachMonth(c);
  if(s.cpAssist){
    const r=hsoPoolRole(s.cpAssist);
    bonus[r]=(bonus[r]||0)+.003;
  }
  const v=hsoDrill(s,y), history=s.drills;
  for(const year of Object.keys(history))if(+year<y-3)delete history[year];
  for(const r in bonus)v[r]=Math.round(((v[r]||0)+bonus[r])*1000)/1000;
  v.paid=(v.paid||0)+o.a.length;
  v.team=Math.round(v.paid*HSD_AST_G/12*10000)/10000;
  for(const x of hsoStudents(s.n)){
    if(x.k==='p'||hsqGr(x)>2)continue;
    if(hsqXOut(x)>G.day||hs3Injury(G.amL,{id:x.id,kind:x.k,src:x.o})>G.day){
      if(x.k==='f'){
        const a=hsoForPlayer(s,{id:x.id,kind:x.k}), skip=a.skip||(a.skip={});
        for(const r of hsqIsP(x)?['p']:['b','d'])if(bonus[r])skip[r]=Math.round(((skip[r]||0)+bonus[r])*1000)/1000;
      }
      continue;
    }
    if(x.k==='f')continue;
    const e=x.o, a=e.os?.y===y?e.os:(e.os={y});
    for(const r of e.P?['p']:['b','d'])if(bonus[r])a[r]=Math.round(((a[r]||0)+bonus[r])*1000)/1000;
  }
}
function hsoTilt(e,k,y){
  if(!e.os||e.os.y!==y-1||WORLD_BUILD||HSD_REPLAY||e.c)return 0;
  const r=e.P?(['ctl','stf'].includes(k)?'p':''):['con','pow','eye'].includes(k)?'b':['def','spd'].includes(k)?'d':'';
  return Math.max(0,(e.os[r]||0)-(e.os.skip?.[r]||0))+(e.os.practice||0)+(k===e.os.lesson?e.os.gain||0:0);
}
function hsoTake(s){
  const J=hsDir();
  if(!J||!hsoOn())return;
  const o=hsoRoll(s);
  J.ast=o.a.length; J.astSal=o.sal||HSD_AST0;
  Object.assign(J,{fee:schFeeOf(s),dis:o.dis??30,neg:o.neg||0,levy:o.levy||0,spm:o.spm||[],wv:o.wv||[]});
  if(o.wc?.y>=G.year-1)J.wc={...o.wc};
  if(o.routine?.y===G.year){
    J.tp={f:o.routine.f,h:o.routine.h,mk:-1};
    const ids=o.routine.ids||[];
    if(o.routine.m===dobj(G.day).m&&ids.length)J.tk={k:hsfMk(),n:ids.length,ids:ids.slice()};
  }
  if(s.drills?.[G.year]?.months)J.tpM={y:G.year,m:{...s.drills[G.year].months}};
  if(s.drills?.[G.year-1]?.months)J.tpMP={y:G.year-1,m:{...s.drills[G.year-1].months}};
  if(o.work===hsfMk())J.mk=o.work;
}
/* Fixed costs and receipts are identical at a school with or without a user.
   Calculate each row separately: a cent of the ledger is 10,000 won. */
function hsoBills(s,sq){
  const head=s.coach?s.coach.sal||hsdCoachSal(s.coach.rep||50):0;
  const coaches=hsoUs(s)?hsDir().ast:hsoCrew(s).length;
  return {hc:head/12,ac:coaches*hsoSalary(s)/12,ops:sq*HSD_OPS*(schFacHas(s,'bus')?.85:1),eq:hsoKitCost(s),up:schFacUp(s)/12};
}
function hsoLedger(s,account,dt,sq,fee,wv,alumni){
  const key=dt.y*12+dt.m, bills=hsoBills(s,sq);
  const income={fee:fee*(sq-wv*.5)/100,edu:HSD_EDU/12,alu:alumni};
  account.spm=(account.spm||[]).filter(x=>x.k1>=key);
  for(const x of account.spm)if((x.k0??x.k1-12)<key)hsoMoney(s,'in','spo',x.mo);
  if(u01('hsdAg',s.n+':'+key)<.08)income.don=10;
  income.family=hsoMeals(s,bills.ops);
  income.ls=Math.min(s.eqc||0,bills.eq);
  if(income.ls)s.eqc=hsoRound(s.eqc-income.ls);
  for(const [k,v] of Object.entries(income))hsoMoney(s,'in',k,v);
  for(const [k,v] of Object.entries(bills))hsoMoney(s,'out',k,v);
}
function hsoParents(o,fee,cash,wins,picks){
  const target=25+(fee-45)*1.8+(o.levy||0)+(cash<0?12:0)-wins*5-Math.min(3,Math.max(0,picks))*2;
  o.levy=Math.round((o.levy||0)*.6*10)/10;
  o.dis=Math.round(clamp((o.dis??30)+(target-(o.dis??30))*.35,0,100));
}
function hsoHandoff(s,J){
  const o=hsoState(s);
  s.aidAcct=1;
  Object.assign(o,{sal:J.astSal,fee:J.fee,dis:J.dis,neg:J.neg||0,levy:J.levy||0,spm:J.spm,wv:J.wv});
  if(J.wc)o.wc={...J.wc};
  if(J.tk?.k===hsfMk()&&o.routine?.y===G.year&&o.routine.m===dobj(G.day).m){
    o.routine.tk=J.tk.n; o.routine.ids=J.tk.ids.slice();
  }
}
function hsoCamp(s,k,pay){
  if(!Object.hasOwn(HSD_CAMPS,k))return '없는 전지훈련입니다.';
  if(dobj(G.day).m<9)return '동계 전지훈련은 9월부터 그해 겨울 것을 정합니다.';
  const C=HSD_CAMPS[k], o=hsoState(s), J=hsoUs(s)?hsDir():null;
  if(o.wc?.y===G.year||J?.wc?.y===G.year)return '올겨울 전지훈련은 이미 정했습니다.';
  const cost=Math.round(C.c*hsdSquad(s.n));
  if(pay==='bud'){
    if(hsoCash(s)<cost)return '계좌 잔액이 모자랍니다('+money(cost)+' 필요).';
  }else if(pay==='lev'&&J){
    hsoMoney(s,'in','lev',cost);
    J.dis=Math.min(100,(J.dis??30)+C.dis); J.levy=(J.levy||0)+C.dis;
  }else return '전지훈련 비용 부담 방식을 확인하세요.';
  hsoMoney(s,'out','camp',cost);
  o.wc={y:G.year,k,pay};
  hsoDrill(s).camp=C.g;
  if(J){
    J.wc={...o.wc};
    J.log.push({y:G.year,t:C.n+' 전지훈련('+(pay==='bud'?'학교 부담':'학부모 분담')+')'});
  }
  return '';
}
function hsoMonthAll(dt){
  if(dt?.d!==1||!hsoOn()||G.hsoMk===dt.y*12+dt.m)return;
  const strengths=hsPrestigeAll(), al=amAlumCounts();
  for(const s of Object.values(G.schools)){
    if(hsoUs(s))continue;
    hsoSchoolMonth(s,hsoRoll(s),dt,strengths[s.n]||0,al[s.n]||0);
  }
  G.hsoMk=dt.y*12+dt.m;
}

/* Three future settlements at the current headcount and rates. Include only
   signed commitments and remaining in-kind support, never a future gift roll. */
function hsoForecast(s,extra=0){
  if(!hsoUs(s))return null;
  const J=hsDir(), sq=hsdSquad(s.n), wv=hsdWaived(), now=hsfMk();
  const recurring=[J.fee*(sq-wv*.5)/100,HSD_EDU/12,hsdAlumY(s)/12].map(hsoRound);
  const bills=hsoBills(s,sq), kit=hsoManager(s,'kit'), rows=[];
  let cash=J.bud, eq=s.eqc||0, meals=s.hso?.meals||0;
  for(let i=1;i<=3;i++){
    const key=now+i, m=(key-1)%12+1, y=(key-m)/12;
    const sponsor=(J.spm||[]).filter(x=>key>(x.k0??x.k1-12)&&key<=x.k1);
    const gear=kit&&kit.gy>=y?hsoRound(HSD_EQ/12-.08-Math.min(10,kit.xp+i-1)*.01):HSD_EQ/12;
    const supplies=Math.min(gear,eq), lunch=Math.min(hsoRound(bills.ops),meals);
    eq=hsoRound(eq-supplies); meals=hsoRound(meals-lunch);
    const income=hsoRound(sum(recurring)+sum(sponsor.map(x=>hsoRound(x.mo)))+supplies+lunch);
    const expenses=hsoRound(sum([bills.hc,(J.ast+extra)*hsoSalary(s)/12,bills.ops,gear,bills.up].map(hsoRound)));
    const net=hsoRound(income-expenses);
    cash=hsoRound(cash+net);
    rows.push({y,m,income,expenses,net,cash});
  }
  return rows;
}
