/* Controlled full regular-season schedule, base vs situational infield in vs pull shift.
   Usage: node tools/measure-tactics-board-1211.cjs 11 [base|in|in-full|shift].
   The harness selects shapes for both clubs so it can isolate the physics from
   manager preferences. Matchups share per-game seeds and opening rosters. The
   fixture does not carry fatigue, transfers or injuries across games. */
const fs=require('node:fs');
const path=require('node:path');
const seed=Number(process.argv[2]||11);
const mode=process.argv[3]||'base';
if(!['base','in','in-full','shift'].includes(mode))throw Error('Expected base, in, in-full or shift');
const engine=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
const scenario=String.raw`
let state=seed;
FO_RNG=()=>{ state=(state+0x6D2B79F5)|0; let t=Math.imul(state^state>>>15,1|state); t^=t+Math.imul(t^t>>>7,61|t); return ((t^t>>>14)>>>0)/4294967296; };
DEMO.on=false;
buildWorld({lite:true}); claimTeam(6); wpsMigrate();
G.tut={done:true,step:99}; G.medSet=true;
G.day=G.cal.open; G.entryY=G.year;
for(const t of G.teams)setEntry(t.id);
roleSync(G.user);
const result={seed,mode,games:0,grounders:0,groundHits:0,pullGrounders:0,pullHits:0,r3Grounders:0,r3Hits:0,r3Scores:0};
const choose=(b,p,inn,outs,base,lead)=>{
  if(mode==='shift')return bipSide(b,p)==='R'?'right':'left';
  if(mode==='in-full')return 'in';
  if(mode==='in'&&inn>=7&&outs<2&&base[2]&&!(base[0]&&base[1])&&Math.abs(lead)<=1)return 'in';
  return 'base';
};
const count=(row,b,p,runner,sc,eligible)=>{
  const hit=['1B','2B','3B'].includes(row[3]);
  if(row[19]?.[2]!=='GB'||row[18]?.bunt)return;
  result.grounders++;
  if(hit)result.groundHits++;
  if(row[19][0]*(bipSide(b,p)==='R'?-1:1)>15){
    result.pullGrounders++;
    if(hit)result.pullHits++;
  }
  if(runner&&eligible){
    result.r3Grounders++;
    if(hit)result.r3Hits++;
    if(sc.some(q=>q.id===runner.id))result.r3Scores++;
  }
};
const gameSource=simGame0.toString();
const source=gameSource
  .replace('if(fieldBoard&&!fs.alU){','if(BPH&&!ps){ fs.gpPosition={pick:choose(b,p,inn,outs,base,-before)}; } else if(fieldBoard&&!fs.alU){')
  .replace('let chg=null,chgE=null','const eligible=inn>=7&&outs<2&&!(base[0]&&base[1])&&Math.abs(before)<=1; let chg=null,chgE=null')
  .replace('pbp.push(r);','pbp.push(r); count(r,b,p,b0[2],sc,eligible);');
if(!source.includes('count(r,b,p,b0[2],sc,eligible)')||!source.includes('pick:choose(b,p,inn,outs,base,-before)'))throw Error('Season measuring hook missing');
simGame0=eval('('+source+')');
for(let day=G.cal.open;day<=G.cal.end;day++){
  G.day=day;
  for(const [h,a] of G.cal.sched[day]||[]){
    try{
      withRng(rngHash('season1211',seed,day,h,a),()=>simGame(day,h,a,false,{pitchRecords:false}));
      result.games++;
    }catch(e){throw Error('Day '+day+' '+h+'-'+a+' after '+result.games+' games: '+e.message);}
  }
}
return result;`;
console.log(JSON.stringify(new Function('seed','mode',engine+scenario)(seed,mode)));
