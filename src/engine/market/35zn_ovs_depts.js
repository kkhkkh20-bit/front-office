/* ===== Overseas department staff (league parity stage 3, owner 12-19) =====
   The overseas desk hires the other departments the way a domestic club does: medical (md, at), front office heads,
   scouts after the first (the first is the 35x crew 'sc') and analysts, per the league's seats (96 clubParSeats).
   - Every seat has a default incumbent derived from hashes (96 clubParMedPerson / clubParFrontPerson / clubParScout /
     clubParAnalyst). Only a hire is stored: ovgmSlot(lg,c).dept[seat] = the person in the domestic shape plus sy/end.
   - Candidates come from the domestic generators (mkMedCand, mkFrtCand; scouts and analysts on the domestic 1-5 grade)
     with hashed keys per league, seat and year; pay is the domestic pay at the league staff rate (clubParPay).
   - A department budget per club (OVD.bud x the default payroll), separate from the coaching budget; replacing a person
     before the last contract year costs 25% of the remaining salary (as coaches); extension only in the last year;
     a hired person can be released (the seat returns to the default incumbent, buyout paid).
   - AI clubs use the same quote and sign functions in February, July and September (ovdAI); the user's club only by
     the desk. Contracts end with the year (ovdYear).
   - Effects are measured against the default incumbent, so a club that never hires plays as before:
     medical -> US injury days (ovusInjuries), analysts -> game preparation (ovgmMatchPlan), scouts -> scouting
     knowledge of the desk's club (ovgmKnowledge). Front-office heads are payroll and the club page only.
   RNG-free (rngHash keys), so old saves need no migration. */
const OVD={v:1,bud:1.15,fee:.25,low:48,gain:3,n:5};
const OVD_KIND={med:'의무·트레이닝',front:'프런트',scout:'스카우트팀',ana:'전력분석팀'};
function ovdSeats(lg){
  if(!ovgmLeague(lg))return [];
  const S=clubParSeats(lg),L=[];
  for(const k of S.med)L.push({k:'med:'+k,kind:'med',role:k,l:MEDROLE[k]?.l||k});
  for(const d of S.front)L.push({k:'front:'+d,kind:'front',role:d,l:FRT_D[d]?.h||d});
  for(let i=1;i<(S.scouts||0);i++)L.push({k:'scout:'+i,kind:'scout',role:i,l:'스카우트 '+(i+1)});
  for(let i=0;i<(S.analysts||0);i++)L.push({k:'ana:'+i,kind:'ana',role:i,l:(AROLE[Object.keys(AROLE)[i%Object.keys(AROLE).length]]?.l||'분석원')});
  return L;
}
const ovdSeat=(lg,k)=>ovdSeats(lg).find(s=>s.k===k)||null;
/* one 20-80 value for every department (domestic medical domain, front-office fit, 1-5 grades) */
function ovdValue(s,p){
  if(!p)return 0;
  if(s.kind==='med')return medDom(p);
  if(s.kind==='front')return frtAbOf(p,s.role);
  return 30+(p.skill||1)*10;
}
function ovdDefault(lg,c,s,y=G.year){
  const p=s.kind==='med'?clubParMedPerson(lg,c,s.role,y):s.kind==='front'?clubParFrontPerson(lg,c,s.role,y)
    :s.kind==='scout'?clubParScout(lg,c,s.role,y,null):clubParAnalyst(lg,c,s.role,y);
  return {...p,end:y+Math.max(1,p.yrs||1)-1,def:1};
}
function ovdPerson(lg,c,k,y=G.year){
  const s=ovdSeat(lg,k);if(!s)return null;
  const h=ovgmSlot(lg,c)?.dept?.[k];
  if(h&&h.sy<=y&&h.end>=y)return {...h,yrs:h.end-y+1};
  return ovdDefault(lg,c,s,y);
}
function ovdBudget(lg,c,y=G.year){
  return Math.ceil(ovdSeats(lg).reduce((n,s)=>n+(ovdDefault(lg,c,s,y).sal||0),0)*OVD.bud);
}
function ovdFinance(lg,c){
  const o=ovgmSlot(lg,c),budget=ovdBudget(lg,c);
  const pay=ovdSeats(lg).reduce((n,s)=>n+(ovdPerson(lg,c,s.k)?.sal||0),0);
  const fees=o?.dfees?.y===G.year?o.dfees.amt:0;
  return {budget,pay,fees,free:budget-pay-fees};
}
function ovdCandidate(lg,s,key){
  const nm=ovgmCoachName(lg,'sc',key);
  if(s.kind==='med'){const m=mkMedCand(s.role,key);return {...m,id:'ovd-'+key,name:nm.n,sal:clubParPay(lg,m.sal),hist:undefined};}
  if(s.kind==='front'){const f=mkFrtCand(key);return {...f,id:'ovd-'+key,name:nm.n,sal:clubParPay(lg,frtSalOf(frtAbOf(f,s.role),'h'))};}
  const u=t=>rngHash('ovd-sk',key,t)/4294967296,x=u('tier'),sk=x<.08?5:x<.3?4:x<.7?3:x<.92?2:1;
  const base={id:'ovd-'+key,name:nm.n,age:Math.max(27,G.year-nm.by-(s.kind==='ana'?8:0)),skill:sk};
  if(s.kind==='scout')return {...base,region:null,role:'pro',since:-999,spec:null,car:'구단 스카우트',sal:clubParPay(lg,SCOUT_SAL[sk])};
  const roles=Object.keys(AROLE),role=roles[s.role%roles.length];
  return {...base,role,since:null,car:ANA_CAR[role][Math.floor(u('car')*ANA_CAR[role].length)],sal:clubParPay(lg,ANA_SAL[sk])};
}
function ovdMarket(lg,c,k){
  const s=ovdSeat(lg,k);if(!s||!ovgmValid(lg,c))return [];
  const taken=new Set((G.ovgm?.clubs?.[lg]||[]).flatMap(o=>Object.values(o.dept||{}).map(p=>p.id)));
  const seed=rngHash('ovd-pool',G.startY,lg,k,G.year),L=[];
  for(let i=0;i<OVL_C[lg].length+OVD.n&&L.length<OVD.n;i++){
    const key=[seed,(i+3*c)%(OVL_C[lg].length+OVD.n)].join('-'),p=ovdCandidate(lg,s,key);
    if(!taken.has(p.id))L.push(p);
  }
  return L;
}
function ovdQuote(lg,c,k,id,years){
  const s=ovdSeat(lg,k);if(!s||!ovgmValid(lg,c)||![1,2,3].includes(years))return null;
  const old=ovdPerson(lg,c,k),y=ovgmFirstYear(lg),extend=id===old.id,fire=id==='release';
  if(extend&&old.end>y||fire&&old.def)return null;
  let next;
  if(extend)next={...old,sal:Math.ceil(old.sal*1.05),end:Math.max(old.end,y-1)+years};
  else if(fire)next=null;
  else{const p=ovdMarket(lg,c,k).find(q=>q.id===id);if(!p)return null;next={...p,sy:G.year,end:y+years-1};}
  const fee=extend?0:Math.ceil(old.sal*Math.max(0,old.end-y+1)*OVD.fee);
  const back=fire?ovdDefault(lg,c,s):null,fin=ovdFinance(lg,c),left=fin.free+old.sal-(next||back).sal-fee;
  return {s,old,next,back,fee,left,extend,fire,ok:left>=0||left>=fin.free};
}
function ovdSign(lg,c,k,id,years,ai=false,expected=null){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단에서만 선임할 수 있습니다.';
  const q=ovdQuote(lg,c,k,id,years);
  if(!q||expected&&expected!==q.old.id)return '후보의 소속이나 현직 계약이 달라졌습니다.';
  if(!q.ok)return '부서 인건비 예산이 부족합니다.';
  const o=ovgmSlot(lg,c),{s,old,next,fee,extend,fire}=q;
  if(o.dfees?.y!==G.year)o.dfees={y:G.year,amt:0};
  o.dfees.amt+=fee;
  o.dept??={};
  if(fire)delete o.dept[k];else{const p={...next};delete p.def;delete p.yrs;delete p.hist;o.dept[k]=p;}
  ovgmLog(o,s.l+' · '+(extend?old.name+' 재계약 · '+next.end+'년까지':fire?old.name+' 해임 · 기본 인선 복귀':old.name+' 퇴임, '+next.name+' 선임 · '+next.end+'년까지'));
  OVD_FX=null;ovgmInvalidate();return '';
}
function ovdYear(lg,c,o){
  const gone=[];
  for(const [k,p] of Object.entries(o.dept||{})){
    if(p.end>=G.year)continue;
    delete o.dept[k];gone.push((ovdSeat(lg,k)?.l||k)+' '+p.name);
  }
  if(gone.length){
    OVD_FX=null;ovgmLog(o,'부서 계약 종료 · '+gone.join(', '));
    if(ovgmOwn(lg,c))ovgmNote(lg,c,'부서 계약 종료',gone.join(', ')+'의 계약이 끝났습니다. 구단이 기본 인선을 마쳤습니다. 단장실의 감독·코치 아래 부서 인사에서 교체할 수 있습니다.');
  }
}
function ovdAI(lg,c,o,date){
  if(o.user||date.m!==2&&date.m!==7&&date.m!==9)return '';
  const seats=ovdSeats(lg),cur=s=>ovdPerson(lg,c,s.k),expiring=date.m===9;
  const s=seats.filter(s=>{const p=cur(s);return expiring?!p.def&&p.end<=G.year:ovdValue(s,p)<OVD.low;})
    .sort((a,b)=>ovdValue(a,cur(a))-ovdValue(b,cur(b))||(a.k<b.k?-1:1))[0];
  if(!s)return '';
  const old=cur(s),v=ovdValue(s,old);
  if(expiring&&v>=55)return ovdSign(lg,c,s.k,old.id,2,true)?'':s.k;
  const best=ovdMarket(lg,c,s.k).filter(p=>ovdValue(s,p)>=v+OVD.gain)
    .sort((a,b)=>ovdValue(s,b)-ovdValue(s,a)||a.sal-b.sal||(a.id<b.id?-1:1))
    .find(p=>ovdQuote(lg,c,s.k,p.id,2)?.ok);
  return best&&!ovdSign(lg,c,s.k,best.id,2,true)?s.k:'';
}
/* effects: the hired people against the default incumbents, per kind (value points); cached per day */
let OVD_FX=null;
function ovdEdge(lg,c,kind){
  if(!G?.ovgm||!ovgmLive()||!ovgmValid(lg,c))return 0;
  const key=[G.year,G.day].join(':');
  if(OVD_FX?.key!==key)OVD_FX={key,m:new Map()};
  const id=lg+':'+c+':'+kind;
  if(OVD_FX.m.has(id))return OVD_FX.m.get(id);
  const D=ovgmSlot(lg,c)?.dept||{},L=ovdSeats(lg).filter(s=>s.kind===kind);
  let n=0;
  for(const s of L){const h=D[s.k];if(h&&h.sy<=G.year&&h.end>=G.year)n+=ovdValue(s,h)-ovdValue(s,ovdDefault(lg,c,s));}
  const v=L.length?n/L.length:0;
  OVD_FX.m.set(id,v);return v;
}
const ovdInjF=(lg,c)=>clamp(1-ovdEdge(lg,c,'med')*.012,.8,1.2); /* +10 medical points: 12% shorter injuries */
const ovdPrep=(lg,c)=>clamp(ovdEdge(lg,c,'ana')/40,-.25,.25);   /* added to the match plan's lead grade */
const ovdScoutK=(lg,c)=>Math.round(clamp(ovdEdge(lg,c,'scout')*.25,-4,6));
