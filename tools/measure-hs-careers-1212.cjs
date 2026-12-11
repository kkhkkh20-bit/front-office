/* Run the real amateur calendar and automated draft for five seasons in three seeded worlds.
   Prior pro standings stay fixed and clubs make room for a new class each winter. */
const fs=require('node:fs'), path=require('node:path'), {performance}=require('node:perf_hooks');
const current=process.env.ENGINE||path.join(__dirname,'../dist/engine.js');
const make=file=>new Function('seed','report','now',fs.readFileSync(file,'utf8')+String.raw`
  FO_RNG=seededRand('hs4-measure:'+seed);
  DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
  while(G.fd&&!G.fd.done)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3); G.medSet=true;
  resignGM(); const name=hsDirOpenings()[0];
  if(!name||hsDirTake(name))throw Error('Could not appoint a school director');
  const first=G.year;
  const count=(rows,k)=>rows.filter(r=>r[2]===k).length;
  function candidateDraws(y){
    const live=G, saved=JSON.stringify(G), restore=FO_RNG;
    const probe=include=>{
      G=JSON.parse(saved); worldReset();
      if(!include){
        for(const e of Object.values(amPipe().L))if(e.hs4School)delete amPipe().L[e.id];
        if(G.hs4?.campus)G.hs4.campus={};
      }
      let calls=0; const random=seededRand('hs4-draw-audit:'+seed+':'+y);
      FO_RNG=()=>{calls++;return random();};
      makeDraftClass();
      return [calls,R()];
    };
    try{
      const control=probe(false), active=probe(true);
      if(control[0]!==active[0]||control[1]!==active[1])throw Error('Candidate RNG mismatch: '+control+' / '+active);
      return active[0];
    }finally{ G=live; FO_RNG=restore; worldReset(); }
  }
  for(let y=first;y<first+5;y++){
    G.year=y; G.day=dnum(y,1,1); G.stops=[];
    let classDraws=null,classMs=null;
    if(y>first){
      for(const t of G.teams)if(rosterN(t.id)>ROSTER_MAX-9)trimRoster(t.id,ROSTER_MAX-9);
      if(y===first+4)classDraws=candidateDraws(y);
      const started=now(); makeDraftClass(); classMs=now()-started;
    }
    amFillOpen(y);
    const started=now(), S=G.amL=amNewSeason(y,true);
    for(let d=G.day;d<=dnum(y,8,31);d++){ G.day=d; amPlayDay(S,d); }
    amSeasonEnd(S);
    const seasonMs=now()-started;
    const colleges=Object.values(amRosters(y)).filter(t=>t.lvl==='col');
    const maxCollegeRoster=Math.max(...colleges.map(t=>t.B.length+t.P.length));
    G.day=dnum(y,9,15);
    const alumni=draftBoardPool().filter(p=>p.hs4School).length;
    const startedDraft=now(); startDraft(); advanceDraft(false);
    const draftMs=now()-startedDraft;
    if(!G.draft.done||!G.hs4?.years[y])throw Error('Draft did not finish in '+y);
    const rows=Object.values(G.hs4.years[y]).flat(), picks=G.draft.picks.filter(k=>k.pid>0);
    const collegeCampus=Object.values(G.hs4.campus||{}).filter(e=>e.hs4Grad===y).length;
    report({seed,y,collegeCampus,games:S.tot.hs.g,collegeGames:S.tot.col.g,collegeTeams:colleges.length,maxCollegeRoster,seasonMs,classMs,draftMs,college:count(rows,'college'),indie:count(rows,'indie'),mil:count(rows,'mil'),
      retire:count(rows,'retire'),alumni,classDraws,picks:picks.length,collegePicks:picks.filter(k=>draftIsCol(G.players[k.pid])).length,alumniPicks:picks.filter(k=>G.players[k.pid]?.hs4School).length});
  }
`);
const run=make(current), base=process.env.BASE_ENGINE?make(process.env.BASE_ENGINE):null;
for(const [i,seed] of [11,22,33].entries()){
  const fixtures=base?(i%2?[['after',run],['before',base]]:[['before',base],['after',run]]):[['after',run]];
  for(const [engine,simulate] of fixtures)simulate(seed,row=>console.log(JSON.stringify({engine,...row})),()=>performance.now());
}
