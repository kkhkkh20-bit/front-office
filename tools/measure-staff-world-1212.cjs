/* Official amateur calendars and drafts, plus the normal pro retirement and staff-market steps.
   Pro games and standings are held fixed to measure the personnel cycle in isolation. */
const fs = require('node:fs');
const path = require('node:path');
const engine = fs.readFileSync(process.env.ENGINE || path.join(__dirname, '../dist/engine.js'), 'utf8');

const run = new Function('seed', 'report', engine + String.raw`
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
  let flow;
  cpTrainee=function(p,retired){
    const yes=intake(p,retired);
    if(yes)flow[retired?'retired':'undrafted']++;
    return yes;
  };
  cpYear=function(prepared){
    const out=year(prepared);
    flow.graduated=out.tr;
    flow.schoolReturn=Object.values(G.schools||{}).filter(s=>s.cpAssist&&s.cpAssist.ch.some(e=>e[2]==='p')).length;
    return out;
  };
  cpToMarket=function(x){
    const c=market(x);
    if(x.track)flow.listed++;
    return c;
  };
  cpProHistory=function(c,action,tid){
    history(c,action,tid);
    if(!c.cpTrack||!(action==='영입'||action==='보직 승격'||action==='보직 이동'))return;
    if(CROLE[c.role].g===1)flow.first++;
    if(cpFarmRole(c.role))flow.farm++;
  };
  for(let y=first;y<first+10;y++){
    flow={undrafted:0,retired:0,graduated:0,schoolReturn:0,listed:0,farm:0,first:0};
    G.year=y; G.day=dnum(y,1,1); G.stops=[];
    if(y>first){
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
    report({seed,year:y,season:y-first+1,waiting,training,active,schools:ranks.length,games:S.tot.hs.g,...flow});
  }
`);

for (const seed of (process.argv.length > 2 ? process.argv.slice(2).map(Number) : [11, 22, 33])) {
  run(seed, result => console.log(JSON.stringify(result)));
}
