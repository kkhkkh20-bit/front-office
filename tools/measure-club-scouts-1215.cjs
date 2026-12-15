'use strict';
// Compare the ordinary scouting estimate with the office's cross-check
// on the very same unmodified January reports. All candidate grades are
// calculated before measuring their hidden ability. Repeat appearances
// on different boards are intentional. No roster or signing simulation.
// node tools/measure-club-scouts-1215.cjs CHECKPOINT_DIR [ENGINE]
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const assert=require('node:assert/strict');
const [dir,engine=path.join(__dirname,'../dist/engine.js')]=process.argv.slice(2);
assert(dir,'Expected measure-longrun January checkpoint directory');
const files=fs.readdirSync(dir).filter(s=>/^seed-\d+-\d+\.json\.gz$/.test(s)).sort();
assert(files.length,'No January checkpoints');
const grades=new Function('raw',fs.readFileSync(engine,'utf8')+String.raw`
  FO_RNG=()=>{throw Error('Scouting consumed main RNG');};
  DEMO.on=false;G=JSON.parse(raw);worldReset();syncMinSal();
  if(G.day!==KD(1,1)||!aiWinOn()||HARD())throw Error('Expected a normal January 1');
  const groups=[];
  for(const t of G.teams){
    if(!aiRecruitOn(t.id))continue;
    const group=[];
    for(const id of G.fmarket||[]){
      const p=G.players[id];
      if(!p||p.team!=null||p.fge||p.foreign!=='용병'||!fKnows(t.id,p)||foHeld(p))continue;
      const initial=fAiEst(t.id,p), review=aiImportGrade(t.id,p);
      if(!Number.isFinite(initial)||!Number.isFinite(review))throw Error('Nonfinite grade');
      group.push({id,initial,review,initialDisplay:dv(initial),reviewDisplay:dv(review)});
    }
    if(group.length)groups.push(group);
  }
  for(const group of groups)for(const row of group)row.actual=dv(ovr(G.players[row.id]));
  return groups;
`);
const groups=files.flatMap(file=>grades(zlib.gunzipSync(fs.readFileSync(path.join(dir,file))).toString()));
assert(groups.length,'No scouting reports');
const all=groups.flat();
const mean=(a,f)=>+(a.reduce((s,x)=>s+f(x),0)/a.length).toFixed(3);
function measure(field){
  const top=groups.flatMap(g=>g.slice().sort((a,b)=>b[field]-a[field]||a.id-b.id).slice(0,3));
  return {absoluteError:mean(all,x=>Math.abs(x[field+'Display']-x.actual)),
    topThree:{count:top.length,mean:mean(top,x=>x.actual),below55:top.filter(x=>x.actual<55).length,
      atLeast65:top.filter(x=>x.actual>=65).length,atLeast70:top.filter(x=>x.actual>=70).length}};
}
console.log(JSON.stringify({januaries:files.length,boards:groups.length,estimates:all.length,
  initial:measure('initial'),review:measure('review')},null,2));
