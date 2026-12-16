/* One service year is 172 credited days, including off days and time on
   the injury list. Prior saves have seasons and appearances, not daily
   transactions. Estimate only the missing opening balance once. */
const OVUS_YEAR=172,OVUS_MIN=78;
const ovusLive=()=>!!G?.ovgm&&G.ovgm.usYear===G.year&&ovgmLive();
const ovusBig=e=>r40Big(e)&&!e.fa&&!e.dfa&&e.ct?.y>0&&!e.ct.mi;
const ovusMin=()=>ovusLive()?OVUS_MIN:74;
function ovusPrior(e,y){
  if(e.ogDraft)return 0;
  const years=new Map();
  let first=y;
  for(const row of e.L||[]){
    if(!Number.isInteger(row.y)||row.y>=y)continue;
    first=Math.min(first,row.y);
    for(const h of ovsParts(row)){
      if(ovsPlateKey(h.lvl||h.l)!=='MLB'||!(h.g||h.pa||h.outs))continue;
      const games=h.g||Math.ceil((h.pa||0)/4+(h.outs||0)/3);
      years.set(row.y,(years.get(row.y)||0)+games);
    }
  }
  const history=sum([...years.values()].map(n=>Math.min(OVUS_YEAR,Math.ceil(n*(e.P?(e.ro==='SP'?6:3):1.2)))));
  // A first MLB call-up or overseas signing at age 30 is not six years of
  // service. Only estimate years preceding the oldest visible MLB record.
  if(e.lg!=='MLB'||!years.has(first)||!Number.isFinite(e.a))return history;
  const missing=clamp(e.a-(y-first)-24,0,12);
  return history+Math.round(history/years.size*missing);
}
function ovusInit(e,y=G.year){
  if(!e.us)e.us={s:ovusPrior(e,y)};
  const u=e.us;
  if(u.y!==y){
    u.y=y;u.d=0;u.minors=0;delete u.super;delete u.restored;
  }
  if(ovusBig(e))e.ct.amt=Math.max(OVUS_MIN,e.ct.amt||0);
  return u;
}
function ovusBegin(){
  if(!G.ovl?.MLB?.cur?.gm?.usCal||G.ovgm.usYear===G.year)return;
  G.ovgm.usYear=G.year;
  for(const e of r40People())if(ovusBig(e))ovusInit(e);
}
function ovusCredit(u,n=1){
  const inc=Math.min(OVUS_YEAR-u.d,n);
  u.d+=inc;u.s+=inc;
}
function ovusService(gm,y,d){
  if(!gm.usCal||!ovusLive()||gm.serviceDay>=d)return;
  const groups=ovsPlateGroups('MLB',y);
  const active=new Set();
  for(const [c,group] of groups.entries()){
    for(const p of ovgmSelect('MLB',c,group,d,y).active)if(p.k===0)active.add(p.id);
  }
  const start=ovusStart(y),offset=d-start;
  for(const e of r40People()){
    if(!ovusBig(e))continue;
    const u=ovusInit(e,y);
    if(e.lg==='AAA'){if(e.r40)u.minors++;continue;}
    const injured=e.ij?.y===y?offset-Math.round(e.ij.f*(OVUS_DAYS.length-1)):-1;
    if(active.has(e.i)||injured>=0&&injured<e.ij.d)ovusCredit(u);
  }
  gm.serviceDay=d;
  if(offset===OVUS_DAYS.length-1)ovusSuperTwo(r40People(),y);
}
function ovusSuperTwo(players,y){
  const pool=[];
  for(const e of players){
    const u=e.us;if(u?.y!==y)continue;
    // Short optional assignments are credited at season end.
    if(u.minors&&u.minors<20&&!u.restored){
      ovusCredit(u,u.minors);u.restored=1;
      if(e.opy?.includes(y))e.opy=e.opy.filter(k=>k!==y);
    }
    delete u.super;
    if(u.s>=344&&u.s<516&&u.d>=86&&ovusBig(e))pool.push(e);
  }
  pool.sort((a,b)=>b.us.s-a.us.s||a.i-b.i);
  const cutoff=pool[Math.round(pool.length*.22)-1]?.us.s;
  for(const e of pool)if(e.us.s>=cutoff)e.us.super=1;
}
function ovusRight(e){
  const u=e.us;
  if(!u)return '';
  if(u.s>=6*172)return 'FA';
  if(u.s>=3*172)return '연봉조정';
  return u.super?'슈퍼 2':'구단 보유';
}
function ovusLabel(e){
  const u=e.us;
  if(!u)return '';
  return Math.floor(u.s/172)+'년 '+u.s%172+'일 · '+(e.ct.y>1?'보장 계약':ovusRight(e)==='FA'?'만료 시 FA':ovusRight(e));
}
/* Automatic renewals and final-offer arbitration use the same valuation
   for every club. A tender instruction belongs to the current employer. */
function ovusVal(e){
  return Math.max(OVUS_MIN,Math.round(100+(wpsOvr(e)-60)*230));
}
function ovusArb(e){
  const base=e.ct.amt,stage=Math.floor(e.us.s/172),rate=clamp(.4+(stage-3)*.2,.35,.8);
  const floor=Math.max(OVUS_MIN,Math.ceil(base*.8),Math.ceil((e.us.prior||0)*.7));
  const mid=Math.max(floor,Math.round(base*.6+ovusVal(e)*rate*.65));
  const club=Math.max(floor,Math.round(mid*.92)),ask=Math.max(club,Math.round(mid*1.1));
  return {club,ask,mid};
}
function ovusControlled(e,c){
  return ovusLive()&&ovusBig(e)&&e.c===c&&e.us?.y===G.year&&e.ct.y===1&&
    G.ovr.y<G.year&&!ovgmDomesticHold(e)&&ovusRight(e)!=='FA'&&ovgmMovable(e);
}
function ovusTender(c,id,mode){
  const e=wpsGet(id);
  if(!ovgmAllowed('MLB',c,false)||!ovusControlled(e,c)||!['auto','settle','file','cut'].includes(mode))return '계약 상태와 소속 구단을 확인해 주세요.';
  if(mode!=='auto'&&mode!=='cut'&&ovusRight(e)==='구단 보유')return '연봉조정 자격을 얻지 못했습니다.';
  e.us.choice={mode,c,y:G.year};
  ovgmLog(ovgmSlot('MLB',c),e.n+' · '+({auto:'자동 결정',settle:'조정 전 합의',file:'연봉조정 신청',cut:'논텐더 예정'})[mode]);
  return '';
}
function ovusRoll(e){
  if(!ovusLive()||!ovusBig(e)||ovgmDomesticHold(e))return false;
  const u=ovusInit(e),prior=e.ct.amt;
  if(u.rolled===G.year)return true;
  u.rolled=G.year;
  if(--e.ct.y>0){
    if(e.ct.next){e.ct.amt=e.ct.next;delete e.ct.next;}
    delete u.choice;
    u.prior=prior;return true;
  }
  const choice=u.choice;
  delete u.choice;
  const mode=choice?.c===e.c&&choice.y===G.year?choice.mode:'auto';
  const right=ovusRight(e),market=ovusVal(e);
  let amt,reason=right;
  if(right==='FA'||mode==='cut'){
    // Keep an incumbent standing offer until the shared bidding round
    // settles. A non-tender explicitly removes that offer.
    const y=e.a>=34?1:e.a>=31?2:market>=1300?5:3;
    amt=Math.max(OVUS_MIN,Math.round((market*2+prior)/3));
    e.ct={y,amt};
    u.free=G.year;u.cut=mode==='cut'&&right!=='FA';
    reason=u.cut?'논텐더 · FA':'FA 협상';
  }else{
    if(right==='구단 보유')amt=Math.max(OVUS_MIN,Math.ceil(prior*.8),Math.ceil((u.prior||0)*.7),Math.min(prior+3,95));
    else{
      const q=ovusArb(e),file=mode==='file'||mode==='auto'&&rngHash('file',G.year,e.i)%4===0;
      const fair=q.mid*(.93+r40H('ruling',G.year,e.i)*.14);
      amt=file?(fair*2>=q.club+q.ask?q.ask:q.club):q.mid;
      reason+=' · '+(file?(amt===q.ask?'선수 승':'구단 승'):'합의');
      u.award={y:G.year,club:q.club,ask:q.ask,amt,reason};
    }
    e.ct={y:1,amt};
  }
  u.prior=prior;
  const o=ovgmSlot('MLB',e.c);
  if(o?.user)ovgmLog(o,e.n+' '+reason+' · 연 '+amt+'만 달러');
  return true;
}
