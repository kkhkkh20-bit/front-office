/* Official amateur calendars and drafts, plus the normal pro retirement and staff-market steps.
   Pro games and standings are held fixed to measure the personnel cycle in isolation. */
const fs = require('node:fs');
const path = require('node:path');
const engine = fs.readFileSync(process.env.ENGINE || path.join(__dirname, '../dist/engine.js'), 'utf8');

const seasons=Number(process.env.SEASONS||10);
if(!Number.isInteger(seasons)||seasons<1||seasons>40)throw Error('SEASONS must be 1..40');
const run = new Function('seed', 'report', 'seasons', engine + String.raw`
  FO_RNG=seededRand('staff-world:'+seed);
  DEMO.on=false;
  newGame(6);
  fdStart(); fdAdvance(false);
  while(G.fd&&!G.fd.done)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3);
  G.medSet=true;
  resignGM();
  const school=hsDirOpenings()[0];
  if(!school||hsDirTake(school))throw Error('Could not appoint a school director');
  const first=G.year;
  const intake=cpTrainee, year=cpYear, history=cpProHistory, market=cpToMarket;
  const schoolYear=cpSchoolYear, setSchool=schSetCoach, promotion=cpVacPromotion;
  let returned, hired, promoted, movedUp;
  const enteredPro=new Set(), enteredTop=new Set();
  const poolPick=cvacPick;
  cvacPick=function(tid,k,win){
    const extra=(G.cmarket||[]).filter(c=>cpMarketExtra(c)&&c.role===k);
    for(const c of extra){flow.opportunities++;if(cvacOk(c,tid,k,win))flow.eligible++;}
    const out=poolPick(tid,k,win);
    if(extra.length)flow.picks.push({k,extra:extra.map(c=>[c.sk,c.dv,cvacVal(c,tid),cvacOk(c,tid,k,win)]),picked:[out.sk,out.dv,cvacVal(out,tid)]});
    return out;
  };
  function schoolReturn(x,kind){if(x.src==='p'&&cpYrs(x.ch,'p')&&!returned.has(x.id)){returned.add(x.id);flow.schoolReturn++;flow[kind]++;}}
  cpSchoolYear=function(P){const old=new Set(Object.values(G.schools||{}).map(s=>s.cpAssist?.id));const out=schoolYear(P);for(const s of Object.values(G.schools||{}))if(s.cpAssist&&!old.has(s.cpAssist.id))schoolReturn(s.cpAssist,'returnAssist');return out;};
  schSetCoach=function(S,c,why){if(c.cp&&S.coach?.id!==c.id&&c.ch?.at(-1)?.[2]==='p')schoolReturn({...c,id:c.cp,src:'p'},'returnHead');return setSchool(S,c,why);};
  cpVacPromotion=function(tid,k,win){if(CROLE[k]?.g===1){flow.vacancies++;for(const [role,c] of Object.entries(G.coach[tid]||{}))if(c?.cpTrack&&PROMO[role]===k)flow.promoChecks.push([role,k,c.yrs,cpFarmDone(c.cpTrack),coachActiveNow(c),cvacVal(c,tid),Math.max(0,...(G.cmarket||[]).filter(x=>cvacOk(x,tid,k,win)).map(x=>cvacVal(x,tid)))]);}const out=promotion(tid,k,win);if(out&&!promoted.has(out.c.cp)){promoted.add(out.c.cp);flow.promotion++;}return out;};
  let flow;
  cpTrainee=function(p,retired){
    const yes=intake(p,retired);
    if(yes)flow[retired?'retired':'undrafted']++;
    return yes;
  };
  cpYear=function(prepared){
    const out=year(prepared);
    flow.graduated=out.tr;
    flow.departed=out.gone;
    return out;
  };
  cpToMarket=function(x){
    const c=market(x);
    if(x.track){flow.listed++;flow[cpYrs(x.ch,'p')?'returnListed':'freshListed']++;flow.listValues.push([c.sk,c.dv]);}
    return c;
  };
  cpProHistory=function(c,action,tid){
    const lastPro=(c.ch||[]).filter(e=>e[2]==='p').at(-1);
    const fromFarm=lastPro&&cpFarmRole(lastPro[4]);
    const firstPro=!enteredPro.has(c.cp)&&!cpYrs(c.ch,'p');
    const firstTop=!enteredTop.has(c.cp)&&!(c.ch||[]).some(e=>e[2]==='p'&&CROLE[e[4]]?.g===1);
    history(c,action,tid);
    if(!c.cpTrack||!(action==='영입'||action==='보직 승격'||action==='보직 이동'))return;
    enteredPro.add(c.cp);
    if(CROLE[c.role].g===1){
      if(fromFarm&&cpFarmDone(c.cpTrack)&&!movedUp.has(c.cp)){flow.up++;movedUp.add(c.cp);}
      flow.first++;if(firstTop&&cpFarmDone(c.cpTrack))flow.advance++;enteredTop.add(c.cp);}
    if(cpFarmRole(c.role)){flow.farm++;if(firstPro)flow.entry++;if(!hired.has(c.cp)){hired.add(c.cp);flow.farmPeople++;}}
  };
  for(let y=first;y<first+seasons;y++){
    returned=new Set();hired=new Set();promoted=new Set();movedUp=new Set();
    flow={undrafted:0,retired:0,graduated:0,schoolReturn:0,returnHead:0,returnAssist:0,listed:0,freshListed:0,returnListed:0,farm:0,entry:0,farmPeople:0,first:0,up:0,advance:0,promotion:0,vacancies:0,listValues:[],opportunities:0,eligible:0,picks:[],promoChecks:[]};
    G.year=y; G.day=dnum(y,1,1); G.stops=[];
    if(y>first){
      /* Advance the real season boundaries: January is not the previous year's offseason. */
      G.cal=withRng(rngHash('staff-world2-calendar',seed,y),()=>buildCalendar(y));
      for(const p of Object.values(G.players))if(p.team!=null&&p.joinY<y)p.age++;
      for(const t of G.teams)if(rosterN(t.id)>ROSTER_MAX-9)trimRoster(t.id,ROSTER_MAX-9);
      makeDraftClass();
    }
    amFillOpen(y);
    const S=G.amL=amNewSeason(y,true);
    for(let d=G.day;d<=dnum(y,8,31);d++){
      G.day=d;
      amPlayDay(S,d);
      if(dobj(d).d===1){coachMarketMonth(); cmAiMonthly();}
    }
    G.day=dnum(y,9,1); amSeasonEnd(S);
    const ranks=G.hs5?.years[y]?.rank;
    if(!ranks||ranks.length<10)throw Error('Missing official results '+y);
    G.day=dnum(y,9,15); startDraft(); advanceDraft(false);
    if(!G.draft.done)throw Error('Draft did not finish '+y);
    G.day=dnum(y,11,10); offseason(); offseasonMgr();
    G.day=dnum(y,12,1); cmAiMonthly();
    G.day=dnum(y,12,31); hsdMs(); hsdMsDecide();
    const active=Object.values(G.schools||{}).filter(s=>s.cpAssist).length;
    const waiting=G.cpool.length, training=G.cptr.length;
    if(waiting>CP_MAX||training>CP_TR_MAX||active>CP_SCH_N)throw Error('Staff capacity exceeded');
    const pro=Object.values(G.coach).flatMap(C=>Object.values(C)).filter(Boolean);
    const origin=pro.filter(c=>['draft','ret'].includes(c.cpTrack?.src)).length;
    report({origin,pro:pro.length,share:100*origin/pro.length,seed,year:y,season:y-first+1,waiting,training,active,schools:ranks.length,games:S.tot.hs.g,...flow});
  }
`);

for (const seed of (process.argv.length > 2 ? process.argv.slice(2).map(Number) : [11, 22, 33])) {
  run(seed, result => console.log(JSON.stringify(result)), seasons);
}
