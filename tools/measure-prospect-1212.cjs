/* Run the regular daily engine for five seasons. Report observed career WAR,
   right-censored at the end of the fifth season (non-debut picks count as zero). */
const fs=require('node:fs'),path=require('node:path');
const guard=fs.readFileSync(path.join(__dirname,'check-same-output.cjs'),'utf8');
const marker='const RUNNER=String.raw'+String.fromCharCode(96);
const start=guard.indexOf(marker)+marker.length;
const setup=guard.slice(start,guard.indexOf("runTo('opening'",start));
const engine=fs.readFileSync(process.env.ENGINE||path.join(__dirname,'../dist/engine.js'),'utf8');
const simulate=new Function('SEED','HASH','NEW_GAME_ONLY','STRIP','report',engine+setup+String.raw`
const drafted=new Map();
const advanceDay=()=>{
  if(step())return true;
  const reason=blocker()||'';
  if(!reason.includes('전역해 로스터가'))return false;
  const overflow=rosterN(G.user,G.day+1)-ROSTER_MAX;
  if(overflow<=0)return false;
  trimRoster(G.user,rosterN(G.user)-overflow);
  return step();
};
const advanceSeason=(name,done)=>{
  for(let i=0;!done();i++){
    if(i>=650||!advanceDay())throw Error(name+' stuck at '+G.year+' '+dmd(G.day)+' '+String(blocker()||''));
    if(G.draft?.done)G.draft.picks.forEach((p,i)=>{if(p.pid>0&&!drafted.has(p.pid))drafted.set(p.pid,{rank:i+1,y:G.draft.y});});
  }
};
const median=L=>{const a=L.slice().sort((x,y)=>x-y),i=(a.length-1)/2;return a.length?(a[Math.floor(i)]+a[Math.ceil(i)])/2:null;};
for(let season=0;season<5;season++){
  const year=y0+season;
  advanceSeason('opening',()=>G.year===year&&period()==='season'&&G.day>=G.cal.open);
  const cohort=Object.values(G.players).filter(p=>p.team!=null&&!p.prospect&&p.age<=25&&!(p.joinY>year)).map(p=>[p.id,p.pot]);
  advanceSeason('year turn',()=>G.year>year);
  const delta=cohort.flatMap(([id,pot])=>G.players[id]?[G.players[id].pot-pot]:[]);
  const newBlooms=Object.values(G.players).filter(p=>p.prospectBloomY===year);
  const result={year,tracked:delta.length,down:delta.filter(v=>v<=-.5).length,stable:delta.filter(v=>Math.abs(v)<.5).length,
    up:delta.filter(v=>v>=.5).length,strong:delta.filter(v=>v>=3).length,median:median(delta),bloom:newBlooms.length,
    bloomAge:newBlooms.reduce((n,p)=>(n[p.age-1]=(n[p.age-1]||0)+1,n),{})};
  report({seed:SEED,...result});
}
const records=[...drafted].map(([id,{rank,y}])=>{
  const p=G.players[id]||(G.arch?.[id]&&archP(G.arch[id]));
  let war=0;
  if(p)for(let year=y+1;year<G.year;year++)war+=playerSeasonWar(p,year);
  return {rank,y,war};
});
const pearson=L=>{
  if(L.length<2)return null;
  const x=sum(L.map(r=>r.rank))/L.length,y=sum(L.map(r=>r.war))/L.length;
  const xx=sum(L.map(r=>(r.rank-x)**2)),yy=sum(L.map(r=>(r.war-y)**2));
  return xx&&yy?sum(L.map(r=>(r.rank-x)*(r.war-y)))/Math.sqrt(xx*yy):null;
};
const observed=records.filter(r=>r.y<y0+4), cohorts=[...new Set(observed.map(r=>r.y))].map(y=>{
  const L=observed.filter(r=>r.y===y);return {y,n:L.length,r:pearson(L)};
});
report({seed:SEED,summary:true,picks:observed.length,r:pearson(observed),cohorts,calls});
`);
for(const seed of (process.env.SEEDS||'11,22,33').split(',').map(Number))simulate(seed,()=>'',false,null,row=>console.log(JSON.stringify(row)));
