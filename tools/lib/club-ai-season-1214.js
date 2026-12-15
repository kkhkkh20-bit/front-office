// Optional extension for measure-longrun-1212.cjs, never loaded by the game.
// With CLUB_AI_GROUP=odd or even, only that half uses the new policy. Run
// both assignments on the same seeds to compare each club with itself.
const clubAiGroup=process.env.CLUB_AI_GROUP||'all';
if(!['all','odd','even'].includes(clubAiGroup))throw Error('Invalid CLUB_AI_GROUP');
if(clubAiGroup!=='all'){
  const enabled=aiRecruitOn;
  // Keep the delegated human seat on the same policy in both assignments.
  aiRecruitOn=tid=>enabled(tid)&&(G.unemp||tid!==G.user)&&tid%2===(clubAiGroup==='odd'?1:0);
}
const clubSamples=new Map();
function clubSample(year=G.year){
  if(!clubSamples.has(year))clubSamples.set(year,{group:clubAiGroup,snap:[],moves:[],actions:[]});
  return clubSamples.get(year);
}
const clubDay=processDay, clubMove=mvLog;
processDay=function(...args){
  if(!WORLD_BUILD&&G.cal&&period()==='season'&&(G.day===G.cal.open||dobj(G.day).d===1)){
    const calls=H.calls(), round=v=>Math.round(v*10)/10;
    const player=(p,k)=>[p.id,pSlot(p),round(ovr(p)),round(slotGain(k,p)),p.foreign||null];
    clubSample().snap.push({day:G.day,user:ME(),soft:SOFT(),hard:HARD(),clubs:G.teams.filter(t=>t.id!==ME()).map(t=>{
      const tid=t.id,d=depth(tid);
      return {tid,pl:planOf(t),lv:aiWinLv(t),rating:round(teamRating(tid)),cap:capPay(tid),
        cash:Math.round(t.cash),toPayroll:t.b3?.fy===G.year?t.b3.mv||0:0,
        foreign:foreignOf(tid).map(p=>player(p,pSlot(p))),
        bat:Object.fromEntries(Object.entries(d.ln).map(([k,p])=>[k,player(p,k)])),
        sp:d.sp.map(p=>player(p,'SP')),rp:d.pen.slice(0,4).map(p=>player(p,'RP'))};
    })});
    if(H.calls()!==calls)throw Error('Club snapshot consumed main RNG');
  }
  return clubDay.apply(this,args);
};
mvLog=function(type,p,from,to,...args){
  if(!WORLD_BUILD&&p)clubSample().moves.push({day:G.day,id:p.id,from,to,type,user:ME(),
    slot:pSlot(p),o:Math.round(ovr(p)),age:p.age,sal:p.sal,foreign:p.foreign||null,
    ...(p.foreign?{injured:p.injOut>0,temporary:!!p.ftmp}:{})});
  if(!WORLD_BUILD&&p?.age<=25&&p.relT!=null&&(type==='무적 영입'||type==='웨이버 양수')){
    const claim=type==='웨이버 양수';
    clubAction(to,'young',p.id,{age:p.age,from:p.relT,claim,sal:p.sal,
      prospect:claim?clubProspects.get(p.id+'/'+to)===G.day:clubFreeWindow});
  }
  return clubMove.call(this,type,p,from,to,...args);
};
function measurementSeason(){ return clubSamples.get(G.year-1); }

// Keep the event log outside G. Auction years match the original market, so
// a December raise and its January contract count in the same winter.
function clubAction(tid,kind,id,data={},year=G.year){
  if(!WORLD_BUILD&&tid!=null&&(G.unemp||tid!==G.user))
    clubSample(year).actions.push({tid,kind,id,day:G.day,...data});
}
const clubOffer=faRzOfferSet, clubInquiry=ovsInquire, clubClaim=wvWants;
// Only the new office has these budget decisions. Inspect the actual
// ledger after commitment. A quote that lost the auction is never counted.
if(typeof aiPayrollPrepare==='function'){
  const prepare=aiPayrollPrepare, keep=aiSpringKeep, bonus=aiFaBonus;
  aiPayrollPrepare=function(t){
    const start=H.calls(), cash=t.cash, before=t.b3?.mv||0;
    const moved=prepare.apply(this,arguments);
    if(moved){
      if(t.cash!==cash||t.b3.mv-before!==moved||!G.unemp&&t.id===G.user)
        console.error('Invalid salary allocation',t.id);
      clubAction(t.id,'allocate',null,{moved});
    }
    if(H.calls()!==start)console.error('Salary allocation used main RNG',t.id);
    return moved;
  };
  aiSpringKeep=function(t){
    const start=H.calls(), cash=t.cash, wallet=t.b3?.uS;
    const signed=keep.apply(this,arguments);
    if(signed)observe(()=>{
      if(t.cash!==cash||t.b3?.uS!==wallet||!G.unemp&&t.id===G.user||capPayNext(t.id)>capOf(G.year))
        console.error('Invalid preseason extension',t.id);
      clubAction(t.id,'spring',null,{signed});
    });
    if(H.calls()!==start)console.error('Preseason extension used main RNG',t.id);
    return signed;
  };
  aiFaBonus=function(p,best,payment){
    if(!payment||!aiRecruitOn(p.team))return bonus.apply(this,arguments);
    const tid=p.team, due=team(tid).faBDue||0, start=H.calls();
    const fixed=aiFaSplit(p,best), result=bonus.apply(this,arguments);
    if((team(tid).faBDue||0)-due!==payment.bonus||
       p.sal*best.years+payment.bonus!==best.annual*best.years||H.calls()!==start)
      console.error('Invalid FA payment',tid,p.id);
    clubAction(tid,'paid',p.id,{annual:p.sal,years:best.years,bonus:payment.bonus,
      shift:fixed.bonus-payment.bonus,own:tid===p.faFrom},G.fa.y0);
    return result;
  };
}
const clubProspects=new Map();
let clubFreeWindow=false;
// Classify both engines with the same evidence. Count the entire opening
// pool too, so a winter without an elite free agent has a visible denominator.
function clubClass(p){
  const o=ovr(p), expected=faExpWar(p), elite=o>=62||o>=54&&expected>=3;
  const impact=elite||o>=60&&expected>=2||o>=54&&expected>=2.25&&seasonWar(p,G.fa.y0)>=3.5;
  return {elite,impact};
}
const clubMarketDay=faDay;
faDay=function(day){
  if(!WORLD_BUILD&&faRzOn()&&!clubSample(G.fa.y0).pool)observe(()=>{
    const F=G.fa;
    clubSample(F.y0).pool=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&!p.foreign)
      .map(p=>({id:p.id,...clubClass(p)}));
    // Optional real opening-day inputs for isolated market comparisons.
    // Keep them separate from the seed-N-YYYY annual checkpoints.
    if(process.env.CLUB_AI_WINDOWS==='1')H.checkpoint('fa-'+F.y0,JSON.stringify(G));
  });
  return clubMarketDay.apply(this,arguments);
};
function clubRaise(p,tid,planned,before,via){
  const bid=G.fa.ai[p.id]?.[tid];
  if(!bid||offScore(bid)<=before)return;
  clubAction(tid,'raise',p.id,{via,annual:bid.annual,years:bid.years,...clubClass(p),
    longer:planned!=null&&bid.years>planned,again:before>0},G.fa.y0);
}
let clubReporting=false;
faRzOfferSet=function(p,t,a,y,day,kind){
  const prev=G.fa.ai[p.id]?.[t.id], before=prev?offScore(prev):0;
  const planned=prev?.years??G.fa.rz?.it?.[p.id]?.[t.id]?.y;
  const made=clubOffer.apply(this,arguments);
  if(made&&!WORLD_BUILD&&!clubReporting&&kind==='raise')observe(()=>clubRaise(p,t.id,planned,before,'daily'));
  return made;
};
// The baseline agent report and the explicit final round update bids in
// place. Compare the standing bids and suppress nested daily entries.
function clubOtherRaises(fn,via){
  return function(p){
    if(WORLD_BUILD||!faRzOn()||p.foreign)return fn.apply(this,arguments);
    const before=Object.entries(G.fa.ai[p.id]||{}).filter(([,o])=>o)
      .map(([tid,o])=>[+tid,o.years,offScore(o)]);
    const reporting=clubReporting;
    let result;
    clubReporting=true;
    try{result=fn.apply(this,arguments);}finally{clubReporting=reporting;}
    if(before.length)observe(()=>{
      for(const [tid,years,score] of before)clubRaise(p,tid,years,score,via);
    });
    return result;
  };
}
agShopTick0=clubOtherRaises(agShopTick0,'report');
faBidUp=clubOtherRaises(faBidUp,'final');
ovsInquire=function(tid,id){
  const result=clubInquiry.apply(this,arguments);
  if(!WORLD_BUILD&&result.p?.inq?.tid===tid&&result.p.inq.d===G.day&&!result.why)
    observe(()=>clubAction(tid,'inquiry',result.p.id,{full:result.p.foreign==='용병'&&
      fStayOf(tid).filter(p=>p.foreign==='용병').length>=fMaxYB(tid)}));
  return result;
};
wvWants=function(tid,p,w){
  const yes=clubClaim.apply(this,arguments);
  if(yes&&!WORLD_BUILD&&p.age<=25)observe(()=>{
    if(ovr(p)<wvBar(tid))clubProspects.set(p.id+'/'+tid,G.day);
  });
  return yes;
};
if(typeof aiReleasedWeek==='function'){
  const fn=aiReleasedWeek;
  aiReleasedWeek=function(){
    clubFreeWindow=true;
    try{return fn.apply(this,arguments);}finally{clubFreeWindow=false;}
  };
}
if(typeof aiPreFaKeep==='function'){
  const fn=aiPreFaKeep;
  aiPreFaKeep=function(t){
    const before=t.aiKeepMid;
    const signed=fn.apply(this,arguments);
    if(t.aiKeepMid!==before)observe(()=>{
      const p=G.players[t.aiKeepMid.ids.at(-1)];
      clubAction(t.id,'retain',p.id,{age:p.age,war:seasonWar(p,G.year),left:faLeft(p),
        signed:!!signed,annual:p.extNext?.annual,years:p.extNext?.years});
      if(signed&&(!p.extNext||p.extNext.years<2||faLeft(p)!==1))throw Error('Invalid early extension');
    });
    return signed;
  };
}
if(typeof aiImportPursue==='function'){
  const fn=aiImportPursue, choose=aiImportOpportunity;
  let search=null;
  aiImportOpportunity=function(tid,list,negotiating){
    const offer=choose.apply(this,arguments);
    if(search&&tid===search.tid&&!negotiating&&offer)search.target=offer;
    return offer;
  };
  aiImportPursue=function(tid){
    const prior=search;
    search={tid};
    try{
      const result=fn.apply(this,arguments), pick=search.target;
      if(pick)observe(()=>clubAction(tid,'upgrade',pick.q.id,{out:pick.old.id,
        signed:pick.q.team===tid,season:period()==='season',gain:ovr(pick.q)-ovr(pick.old)}));
      return result;
    }finally{search=prior;}
  };
}
