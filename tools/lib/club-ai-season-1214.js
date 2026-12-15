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
// Set CLUB_AI_HARD=1 before both runs for a hard league. Apply the setting
// after generation, the same point at which a new career chooses difficulty.
if(process.env.CLUB_AI_HARD==='1'){
  const initial=newGame;
  newGame=function(...args){
    const result=initial.apply(this,args);
    G.cfg={...G.cfg,hard:true,soft:false};
    if(!HARD()||SOFT())throw Error('Hard difficulty not set');
    return result;
  };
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
        ...(G.day===G.cal.open?{
          network:{us:intlLv('us',tid),la:intlLv('la',tid),cost:scNetSeasonCost(tid,G.year),
            added:scNetRecord(tid,G.year)?.marketReview||0},
          imports:foreignOf(tid).filter(clubRegularImport).map(p=>({
            id:p.id,score:dv(ovr(p)),joined:p.fjD,slot:pSlot(p)
          }))
        }:{}),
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
function measurementSeason(){
  const r=clubSamples.get(G.year-1);
  if(r)r.through=G.day-1;
  return r;
}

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
    observe(()=>clubAction(tid,'inquiry',result.p.id,{foreign:result.p.foreign,
      score:dv(ovr(result.p)),full:result.p.foreign==='용병'&&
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

// Read the same pre-signing report in both builds, then record the medical
// result, the source of the lead and any actual competitive offers. Never
// expose the observed ability to the decision code.
function clubRegularImport(p){ return p?.foreign==='용병'&&!p.ftmp; }
const clubSignImport=signForeign, clubFindImports=scoutFindWeek, clubWatchImports=fwAiWeek;
const clubContest=foAiContest, clubBidders=foRivals, clubEnd=seasonEnd;
let clubAuction=null;
foAiContest=function(tid,q){
  const previous=clubAuction;
  clubAuction={id:q.id,bids:[]};
  try{return clubContest.apply(this,arguments);}
  finally{clubAuction=previous;}
};
foRivals=function(q){
  const bids=clubBidders.apply(this,arguments);
  if(q&&clubAuction?.id===q.id)clubAuction.bids=bids.map(b=>b.tid);
  return bids;
};
signForeign=function(tid,id){
  const p=G.players[id];
  if(WORLD_BUILD||tid===ME()||!clubRegularImport(p)||p.team!=null)
    return clubSignImport.apply(this,arguments);
  const record=observe(()=>{
    const watch=fwatchTeam(tid).find(w=>w.id===id);
    const own=p.fsrc==='scout'&&p.fknow?.[0]===tid;
    return {source:p.fsrc||'other',own,private:own&&G.day<p.fpub,
      ...(p.fRegional?{regional:true}:{}),
      watched:!!watch,knowledge:watch?.k||0,bids:clubAuction?.id===id?clubAuction.bids:[],
      estimate:dv(fAiEst(tid,p)),before:dv(ovr(p)),season:period()==='season'};
  });
  const result=clubSignImport.apply(this,arguments);
  if(!result&&p.team===tid&&clubRegularImport(p))observe(()=>{
    clubAction(tid,'import',id,{...record,score:dv(ovr(p)),slot:pSlot(p),salary:p.sal});
  });
  return result;
};
scoutFindWeek=function(){
  const before=new Set(G.fmarket||[]);
  const result=clubFindImports.apply(this,arguments);
  if(!WORLD_BUILD)observe(()=>{
    for(const id of G.fmarket||[]){
      if(before.has(id))continue;
      const p=G.players[id];
      if(clubRegularImport(p)&&p.fsrc==='scout')
        clubAction(p.fknow?.[0],'find',id,{score:dv(ovr(p)),until:p.fpub,
          ...(p.fRegional?{regional:true}:{})});
    }
  });
  return result;
};
fwAiWeek=function(){
  const result=clubWatchImports.apply(this,arguments);
  if(!WORLD_BUILD)observe(()=>{
    for(const t of G.teams)for(const w of G.fwAI?.[t.id]||[]){
      const p=G.players[w.id];
      if(!clubRegularImport(p))continue;
      const log=clubSample().watch??={};
      const k=t.id+'/'+w.id+'/'+w.since;
      const row=log[k]??={tid:t.id,id:w.id,day:w.since,k:0,weeks:0};
      row.k=Math.max(row.k,w.k);
      row.weeks++;
    }
  });
  return result;
};
// Follow the opening occupants through the end of the regular season.
// Include players who left, using only the work done for their opening team.
seasonEnd=function(){
  const result=clubEnd.apply(this,arguments);
  if(!WORLD_BUILD)observe(()=>{
    for(const c of clubSample().snap[0]?.clubs||[])for(const x of c.imports||[]){
      const p=G.players[x.id]||(G.arch?.[x.id]&&archP(G.arch[x.id]))||
        retired.get(G.year)?.find(r=>r.id===x.id)?.player;
      const h=p&&seasonTotalT(p,G.year,'1군',c.tid);
      x.war=p?warOf(h,p):null;
      x.games=h?.g||0;
    }
  });
  return result;
};

// Optional 12-15 winter audit. Observe calendar dates and the league trade
// archive in addition to regular-season acquisitions. One search can inspect
// many packages. It can also fail before a seller sees a proposal.
if(process.env.CLUB_AI_OFFICE==='1'){
  const market=aiTradeTry, final=aiTradeFinal, review=aiDevDaily, observed=measurementSeason;
  const enter=processDay, employers=new Map();
  processDay=function(){
    if(!WORLD_BUILD)employers.set(G.day,G.unemp?null:G.user);
    return enter.apply(this,arguments);
  };
  const office=()=>clubSample().office??={searches:0,swaps:0,agreed:0,checks:0,approved:0,dates:[]};
  const human=tid=>!G.unemp&&tid===G.user;
  aiTradeTry=function(tid,o){
    if(WORLD_BUILD||human(tid)||human(o?.partner))return market.apply(this,arguments);
    const w=office();
    w.searches++;
    if(o?.swap)w.swaps++;
    const result=market.apply(this,arguments);
    if(result===true)w.agreed++;
    return result;
  };
  aiTradeFinal=function(a,b){
    const result=final.apply(this,arguments);
    if(!WORLD_BUILD&&!human(a.id)&&!human(b.id)){
      const w=office();
      w.checks++;
      if(result.ok)w.approved++;
    }
    return result;
  };
  function status(t){
    const id=t.id, b=t.b3, r=t.devPlan?.y===G.year?t.devPlan:null;
    const paid=G.ovsAi?.y===G.year?G.ovsAi:null;
    return {id,cash:Math.floor(t.cash),operations:b?Math.floor(opsFunds(id)):null,
      authority:b?Math.floor(b3Left(id,'o')):null,signing:b?Math.floor(signFunds(id)):null,
      remaining:Math.floor(spendable(id)),reserve:Math.floor(aiDevReserve(t)),buffer:aiBuffer(t),
      limit:r?.limit||0,used:r?.spent||0,booked:OVSK.reduce((n,k)=>n+(paid?.[k]?.[id]?.length||0),0),
      fall:fallDecision(id)?.k||null,academy:acadLv(id),
      eligible:domestic(id).filter(p=>ovsElig(p)).length,
      seats:OVSK.reduce((n,k)=>n+ovsLim(OVS[k],id),0)};
  }
  aiDevDaily=function(){
    if(WORLD_BUILD)return review.apply(this,arguments);
    const d=dobj(G.day), m=d.m*100+d.d;
    if(![901,1001,1010,1101,1110,1120,1130,1201,1210].includes(m))return review.apply(this,arguments);
    const clubs=G.teams.filter(t=>!human(t.id)), before=observe(()=>clubs.map(status));
    const result=review.apply(this,arguments);
    observe(()=>office().dates.push({m,before,after:clubs.map(status)}));
    return result;
  };
  measurementSeason=function(){
    const x=observed.apply(this,arguments),y=G.year-1;
    if(!x)return x;
    observe(()=>{
      const w=x.office??={dates:[]};
      const moves=(G.lgTrades||[]).filter(t=>t.y===y);
      w.trades=moves.map(t=>({a:t.a,b:t.b,d:t.d,swap:!!t.sw,players:(t.ag||[]).length+(t.bg||[]).length,
        user:employers.has(t.d)?employers.get(t.d):G.unemp?null:G.user}));
      const A=G.ovsAi?.y===y?G.ovsAi:null;
      const league=G.campA?.y===y?G.campA.league?.results:null;
      w.clubs=G.teams.filter(t=>!human(t.id)).map(t=>{
        const id=t.id, lists=OVSK.map(k=>A?.[k]?.[id]||[]), ids=lists.flat();
        const members=lists.map(list=>list.filter(i=>G.players[i]?.team===id).length);
        const seats=OVSK.map(k=>ovsLim(OVS[k],id));
        const staff=FRT_K.map(d=>frtSeat(id,d,'s')).filter(Boolean);
        const billed=t.devPlan?.y===y?t.devPlan.actions.filter(a=>a.k==='overseas'):[];
        return {id,seats,members,nominal:ids.length,repeats:ids.length-new Set(ids).size,
          registrations:billed.length,committed:billed.reduce((s,a)=>s+a.c,0),fall:league?.[id]?.n||0,
          heads:FRT_K.filter(d=>frtSeat(id,d,'h')).length,staff:staff.length,
          wages:staff.reduce((s,c)=>s+c.sal,0),front:frtSal(id)};
      });
    });
    return x;
  };
}
