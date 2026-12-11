/* Three seeded official amateur calendars and AI drafts. The pro standings stay fixed. */
const fs=require('node:fs'),path=require('node:path');
const engine=fs.readFileSync(process.env.ENGINE||path.join(__dirname,'../dist/engine.js'),'utf8');
const run=new Function('seed','report',engine+String.raw`
  FO_RNG=seededRand('hs5-measure:'+seed);
  DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
  while(G.fd&&!G.fd.done)fdAdvance(true);
  hireMgr(G.mmarket[0].id,3); G.medSet=true;
  resignGM(); const school=hsDirOpenings()[0];
  if(!school||hsDirTake(school))throw Error('Could not appoint a school director');
  const first=G.year;
  let previous=null, firstTen=null, previousPrestige=null;
  const newNames=(a,b)=>b?a.filter(n=>!b.includes(n)).length:null;
  for(let y=first;y<first+10;y++){
    G.year=y; G.day=dnum(y,1,1); G.stops=[];
    if(y>first){
      for(const t of G.teams)if(rosterN(t.id)>ROSTER_MAX-9)trimRoster(t.id,ROSTER_MAX-9);
      makeDraftClass();
    }
    amFillOpen(y);
    const S=G.amL=amNewSeason(y,true);
    for(let d=G.day;d<=dnum(y,8,31);d++){ G.day=d; amPlayDay(S,d); }
    G.day=dnum(y,9,1); amSeasonEnd(S);
    const season=G.hs5?.years[y];
    if(!season?.mvp||season.rank.length<10)throw Error('Missing official season results '+y);
    const rank=season.rank.slice(0,10).map(r=>r[0]);
    const prestige=Object.entries(season.prestige).sort((a,b)=>b[1][0]-a[1][0]||(a[0]<b[0]?-1:1)).slice(0,10).map(r=>r[0]);
    firstTen ||= rank;
    const intake=Object.entries(season.intake).filter(([n])=>season.prestige[n]);
    const avg=(xs)=>xs.length?Math.round(sum(xs.map(([,v])=>v[1]))/xs.length*100)/100:null;
    G.day=dnum(y,9,15); startDraft(); advanceDraft(false);
    if(!G.draft.done||!G.hs4?.years[y])throw Error('Draft did not finish '+y);
    report({seed,season:y-first+1,year:y,schools:season.rank.length,games:S.tot.hs.g,rank,prestige,
      changes:newNames(rank,previous),sinceFirst:newNames(rank,firstTen),prestigeChanges:newNames(prestige,previousPrestige),
      intakeTop:avg(intake.filter(([n])=>prestige.includes(n))),intakeOthers:avg(intake.filter(([n])=>!prestige.includes(n))),
      mvp:{school:season.mvp.s,name:season.mvp.n}});
    G.day=dnum(y,11,1); schYear();
    G.day=dnum(y,12,31); hsdMs(); hsdMsDecide();
    previous=rank; previousPrestige=prestige;
  }`);
for(const seed of [11,22,33])run(seed,row=>console.log(JSON.stringify(row)));
