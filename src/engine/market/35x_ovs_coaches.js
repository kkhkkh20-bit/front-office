/* A club keeps its coaching contracts and payroll after a change of GM.
   Default incumbents are derived from the native/retired-player staff model.
   Only replacements and extensions need storage. Salary unit: USD 10,000. */
const OVGM_ROLES={
  mgr:['감독','기본 작전과 투수 교체, 선수 기용'],hc:['수석코치','타선과 투수진의 경기 준비'],
  pc:['투수코치','선발 구위와 제구'],bp:['불펜코치','구원 투수 구위와 제구'],
  bc:['타격코치','타격과 선구안'],dc:['수비코치','상대 인플레이 안타 억제'],
  cc:['배터리코치','투수 제구와 상대 도루 억제'],rc:['주루코치','도루와 추가 진루'],
  dev:['육성코치','유망주의 성장과 신인 육성'],sc:['스카우트','소속 리그 선수와 신인 후보 평가 정확도']
};
const OVGM_ROLE_KEYS=Object.keys(OVGM_ROLES);
const OVGM_MANAGER_STYLE={balanced:'균형',power:'장타',small:'작전',care:'투수 보호',youth:'육성'};
const OVGM_STAFF_RATE={MLB:52,AAA:7,NPB:18,CPBL:6};
const ovgmCoachPay=(lg,r,skill,grow)=>Math.max(1,Math.round(OVGM_STAFF_RATE[lg]*
  (r==='mgr'?4:r==='hc'?1.7:r==='dev'||r==='sc'?.8:1)*clamp(1+(skill-50)*.025+(grow-50)*.009,.45,2.3)));
function ovgmCoachTraits(lg,r,id,acting=false){
  const h=k=>rngHash('og-coach',id,k),skill=acting?38:39+h('sk')%32,grow=acting?40:38+h('dv')%35;
  const style=Object.keys(OVGM_MANAGER_STYLE)[h('style')%5];
  return {skill,grow,style,sal:acting?1:ovgmCoachPay(lg,r,skill,grow)};
}
function ovgmCoach(lg,c,r,y=G.year){
  if(!ovgmValid(lg,c)||!Object.hasOwn(OVGM_ROLES,r))return null;
  if(y<G.year){
    const saved=ovgmOffice(lg,c,y)?.staff?.[r];
    if(saved)return saved;
  }
  const active=y===G.year&&ovgmLive(),hired=active&&ovgmSlot(lg,c)?.crew?.[r];
  if(hired&&hired.end>=y)return {...hired,a:y-hired.by};
  const f=active&&fobAt(lg,c,r);
  const base=f?{n:f.n,a:f.a,sy:f.j.y,fo:f.i}:ovsNative(lg,c,r,y);
  const id=f?f.i:['local',lg,c,r,base.sy].join('-');
  const end=f?Math.max(y,f.j.y+2):base.sy+2+Math.floor(fobU('T',lg,c,r)*4);
  return {...base,id,by:y-base.a,end,...ovgmCoachTraits(lg,r,id)};
}
function ovgmStaff(lg,c,y=G.year){
  return Object.fromEntries(OVGM_ROLE_KEYS.map(r=>[r,ovgmCoach(lg,c,r,y)]));
}
function ovgmCoachName(lg,r,id){
  const rnd=seededRand(id),nats=OVS_STF_NAT[lg],nat=nats[Math.floor(rnd()*nats.length)],pool=fnAll(nat);
  const first=pool.f[Math.floor(rnd()*pool.f.length)],last=pool.l[Math.floor(rnd()*pool.l.length)];
  const n=FN[nat].rev?last+' '+first:first+' '+last;
  return {n,by:G.year-(r==='mgr'?43:34)-Math.floor(rnd()*20)};
}
function ovgmCoachMarket(lg,c,r){
  if(!ovgmValid(lg,c)||!Object.hasOwn(OVGM_ROLES,r))return [];
  const clubs=G.ovgm?.clubs[lg]||[],count=OVL_C[lg].length+8;
  const hired=new Set(clubs.map(o=>o.crew?.[r]).filter(q=>q&&q.end>=G.year).map(q=>q.id));
  const list=[],seed=rngHash('staff-pool',G.startY,G.teams?.[0]?.scoutSd,lg,r,G.year);
  for(let i=0;i<count&&list.length<6;i++){
    const id='job-'+seed+'-'+((i+3*c)%count);
    if(hired.has(id))continue;
    const person=ovgmCoachName(lg,r,id);
    list.push({...person,id,a:G.year-person.by,...ovgmCoachTraits(lg,r,id)});
  }
  return list;
}
function ovgmCrewFinance(lg,c,staff=ovgmStaff(lg,c)){
  const o=ovgmSlot(lg,c),budget=OVGM_STAFF_RATE[lg]*24;
  const pay=Object.values(staff).reduce((n,p)=>n+p.sal,0);
  const fees=o?.fees?.y===G.year?o.fees.amt:0;
  return {budget,pay,fees,free:budget-pay-fees};
}
function ovgmCoachQuote(lg,c,r,id,years,staff=ovgmStaff(lg,c)){
  if(!ovgmValid(lg,c)||!Object.hasOwn(OVGM_ROLES,r)||![1,2,3].includes(years))return null;
  const old=staff[r],extend=id===old.id,fire=id==='release',y=ovgmFirstYear(lg);
  if(extend&&(old.acting||old.end>y||old.a>=68)||fire&&old.acting)return null;
  let next;
  if(extend)next={...old,sal:Math.ceil(old.sal*1.05),end:Math.max(old.end,y-1)+years};
  else if(fire){
    const key=['acting',lg,c,r,G.day].join('-');
    next={id:key,...ovgmCoachName(lg,r,key),...ovgmCoachTraits(lg,r,key,true),acting:1,sy:G.year,end:G.year};
  }else{
    const candidate=ovgmCoachMarket(lg,c,r).find(q=>q.id===id);
    if(!candidate)return null;
    next={...candidate,sy:G.year,end:y+years-1};
  }
  const fee=extend||old.acting?0:Math.ceil(old.sal*Math.max(0,old.end-y+1)*.25);
  const fin=ovgmCrewFinance(lg,c,staff),left=fin.free+old.sal-next.sal-fee;
  return {old,next,fee,left,extend,fire,ok:left>=0||left>=fin.free};
}
function ovgmCoachSign(lg,c,r,id,years,ai=false,expected=null){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단에서만 선임할 수 있습니다.';
  const q=ovgmCoachQuote(lg,c,r,id,years);
  if(!q||expected&&expected!==q.old.id)return '후보의 소속이나 현직 계약이 달라졌습니다.';
  if(!q.ok)return '지도자 인건비 예산이 부족합니다.';
  const o=ovgmSlot(lg,c),{old,next,fee,extend,fire}=q;
  if(old.fo&&!extend){
    // A former domestic player has a single real staff job, including after dismissal.
    const f=fobAt(lg,c,r);
    if(f&&f.i===old.fo){
      fobLog(f,ovlNm(lg,c)+' 퇴임');
      if(!fobPlace(f,r,lg,-1,c))fobPlace(f,'agc',lg);
      fobLog(f,fobJobTxt(f.j));
      const ob=fobOb(f);if(ob?.alt?.k==='abroad')ob.alt.t=fobJobTxt(f.j);
    }
  }
  if(o.fees?.y!==G.year)o.fees={y:G.year,amt:0};
  o.fees.amt+=fee;
  if(CLUB_PAR_MAP[r]&&!next.ab)next.ab=clubParAb(CLUB_PAR_MAP[r],next); /* 12-18 league parity: same ability map as domestic coaches (hash-only) */
  (o.crew??={})[r]=next;
  ovgmLog(o,OVGM_ROLES[r][0]+' · '+(extend?old.n+' 재계약':old.n+' 퇴임, '+next.n+(fire?' 대행':' 선임'))+' · '+next.end+'년까지');
  ovgmInvalidate();return '';
}
function ovgmCoachLocked(lg,c,r){
  return !!G?.ovgm&&ovgmLive()&&ovgmSlot(lg,c)?.crew?.[r]?.end>=G.year;
}

function ovgmCoachYear(lg,c,o){
  // Contracts are club commitments. A new GM can never erase a buyout.
  const expired=[];
  for(const [r,p] of Object.entries(o.crew||{})){
    if(p.end>=G.year)continue;
    delete o.crew[r];expired.push(OVGM_ROLES[r][0]+' '+p.n);
  }
  if(expired.length){
    ovgmLog(o,'계약 종료 · '+expired.join(', '));
    if(ovgmOwn(lg,c))ovgmNote(lg,c,'지도자 계약 종료',expired.join(', ')+'의 계약이 끝났습니다. 구단이 기본 인선을 마쳤습니다. 단장실의 감독·코치에서 교체할 수 있습니다.');
  }
}
function ovgmCoachAI(lg,c,o,row,date){
  if(o.user||date.m!==2&&date.m!==7&&date.m!==9)return;
  const staff=ovgmStaff(lg,c),grow=o.policy==='youth'?.65:o.policy==='win'?.15:.35;
  const value=p=>p.skill*(1-grow)+p.grow*grow+(o.policy==='youth'&&p.style==='youth'?2:0);
  const expiring=date.m===9;
  const priority=r=>value(staff[r])-(r==='mgr'&&row.w+row.l>40&&row.w<(row.w+row.l)*.44?10:0);
  const role=OVGM_ROLE_KEYS.filter(r=>expiring?staff[r].end<=G.year:staff[r].acting||priority(r)<47)
    .sort((r,s)=>priority(r)-priority(s))[0];
  if(!role)return;
  const old=staff[role],years=role==='mgr'?3:2;
  if(expiring&&value(old)>=58&&!ovgmCoachSign(lg,c,role,old.id,years,true))return;
  const best=ovgmCoachMarket(lg,c,role).filter(p=>value(p)>priority(role)+3)
    .sort((a,b)=>value(b)-value(a)||a.sal-b.sal)
    .find(p=>ovgmCoachQuote(lg,c,role,p.id,years,staff)?.ok);
  if(best)ovgmCoachSign(lg,c,role,best.id,years,true);
}
function ovgmDevelop(e){
  if(!G.ovgm||!ovgmLive()||!ovgmValid(e.lg,e.c)||e.a>25||e.ret||e.out||e.fa)return;
  const get=r=>ovgmCoach(e.lg,e.c,r).grow;
  const coach=get(e.P?e.ro==='SP'?'pc':'bp':'bc');
  const score=(get('dev')*2+get('mgr')+coach)/4;
  const growth=clamp((score-43)*.018,0,.5);
  for(const k of (e.P?['stf','ctl']:['con','pow','eye'])){
    if(!Number.isFinite(e.r[k])||e.r[k]>=(e.pt||0))continue;
    e.r[k]=Math.round(Math.min(e.r[k]+growth,e.pt,80)*10)/10;
  }
}

/* An overseas appointment has no access to the former domestic club's
   private reports. Use one reproducible estimate per scout, year and person.
   Reports contain only estimated tools and ranges, even for the home club. */
function ovgmKnowledge(lg,c,j=ovgmJob()){
  if(!j||ovgmDraftLeague(j.lg)!==ovgmDraftLeague(lg))return 0;
  const sc=ovgmCoach(j.lg,j.c,'sc');
  return clamp(Math.round((c===j.c?72:lg===j.lg?47:40)+sc.skill*.41),45,99);
}
function ovgmScoutView(e,j=ovgmJob()){
  if(!j)return null;
  const K=ovgmKnowledge(e.lg,e.c,j);
  const keys=e.P?['stf','ctl','sta']:['con','pow','eye','spd','def'];
  if(!K||e.ret||e.out||!keys.every(k=>Number.isFinite(e.r?.[k])))return {K:0,s:'stat',og:1};
  const own=e.c===j.c,staff=ovgmCoach(j.lg,j.c,'sc');
  const sd=Math.max(1.65,(101-K)*.17);
  const rnd=seededRand([G.year,staff.id,e.i,'ovgm-tools'].join(':'));
  const cur=Object.fromEntries(keys.map(k=>[k,clamp(r5(e.r[k]+(rnd()+rnd()-1)*sd*1.7),20,80)]));
  const value=ovr({isP:!!e.P,r:cur});
  return {...wkRange(K,value,sd,own?3:1,0),og:1,model:{sd,cur}};
}
