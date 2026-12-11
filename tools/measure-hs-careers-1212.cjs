/* Run the real amateur calendar and automated draft for five seasons in three seeded worlds.
   Prior pro standings stay fixed and clubs make room for a new class each winter. */
const fs=require('node:fs'), path=require('node:path');
const engine=fs.readFileSync(process.env.ENGINE||path.join(__dirname,'../dist/engine.js'),'utf8');
const run=new Function('seed','report',engine+String.raw`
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
      if(!include)for(const e of Object.values(amPipe().L))if(e.hs4School)delete amPipe().L[e.id];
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
    let classDraws=null;
    if(y>first){
      for(const t of G.teams)if(rosterN(t.id)>ROSTER_MAX-9)trimRoster(t.id,ROSTER_MAX-9);
      if(y===first+4)classDraws=candidateDraws(y);
      makeDraftClass();
    }
    amFillOpen(y);
    const S=G.amL=amNewSeason(y,true);
    for(let d=G.day;d<=dnum(y,8,31);d++){ G.day=d; amPlayDay(S,d); }
    amSeasonEnd(S); G.day=dnum(y,9,15);
    const alumni=draftBoardPool().filter(p=>p.hs4School).length;
    startDraft(); advanceDraft(false);
    if(!G.draft.done||!G.hs4?.years[y])throw Error('Draft did not finish in '+y);
    const rows=Object.values(G.hs4.years[y]).flat(), picks=G.draft.picks.filter(k=>k.pid>0);
    report({seed,y,games:S.tot.hs.g,college:count(rows,'college'),indie:count(rows,'indie'),mil:count(rows,'mil'),
      retire:count(rows,'retire'),alumni,classDraws,picks:picks.length,alumniPicks:picks.filter(k=>G.players[k.pid]?.hs4School).length});
  }
`);
for(const seed of [11,22,33])run(seed,row=>console.log(JSON.stringify(row)));
