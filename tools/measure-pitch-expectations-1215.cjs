'use strict';
/* Held-out game outcomes only. Use the end-of-season checkpoints produced
   by measure-longrun-1212.cjs. Pass at least two independent seeds, one with
   consecutive seasons. Returns no save data, player names or identifiers. */
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const source=fs.readFileSync(path.resolve(__dirname,'../dist/engine.js'),'utf8');
const open=new Function(source+`
return (save,year)=>{
  G=save;worldReset();
  FO_RNG=()=>{throw Error('Randomness used while reading saved seasons');};
  return pctPeers(false,year,(_,h)=>h?.ab>=250).map(([p,h])=>[p.id,h,bxStats(h,false)]);
};`)();
const seasons=new Map(), sum=xs=>xs.reduce((s,x)=>s+x,0);
const round=x=>Number(x.toFixed(6));
const metrics=['BA','SLG','wOBA'];
function read(file){
  const m=/^seed-(\d+)-(\d+)\.json\.gz$/.exec(path.basename(file));
  assert(m,'Invalid checkpoint '+file);
  const seed=Number(m[1]),year=Number(m[2]), key=seed+'-'+year;
  assert(!seasons.has(key),'Duplicate season '+key);
  const save=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  const league=save.bxLg[year]['1군'];
  assert.equal(league.hardMin,153,'Unexpected tracking version');
  assert.equal(league.g.length,256,'A full current-season grid is required');
  const batters=new Map();
  for(const [id,h,x] of open(save,year)){
    assert(!batters.has(String(id))&&id!=null&&h.qg&&x,'Missing or duplicate batter');
    const hits=h.h, tb=hits+h.d+2*h.tr+3*h.hr, w=.89*(hits-h.d-h.tr-h.hr)+1.27*h.d+1.62*h.tr+2.1*h.hr;
    const rates=[hits/h.ab,tb/h.ab,(w+.69*h.bb+.72*h.hbp)/(h.ab+h.bb+h.hbp+h.sf)];
    const expected=[x.xba,x.xslg,x.xwoba];
    assert([...rates,...expected].every(Number.isFinite));
    batters.set(String(id),{rates,expected});
  }
  assert(batters.size>0);
  seasons.set(key,{seed,year,grid:league.g,batters});
}
for(const file of process.argv.slice(2))read(file);
const samples=[...seasons.values()], seeds=[...new Set(samples.map(t=>t.seed))];
assert(seeds.length>1,'Supply independent seeds');
// Estimate the hit probability of a batted ball using every OTHER seed.
// Exclude all years in the test world. No player or team data in this fit.
const held={balls:0,unseen:0,reference:0,byCell:0};
for(const seed of seeds){
  const train=Array(256).fill(0);
  for(const s of samples)if(s.seed!==seed)s.grid.forEach((v,i)=>train[i]+=v);
  const total=i=>sum(train.filter((_,j)=>j%4===i));
  const base=total(1)/total(0);
  for(const s of samples)if(s.seed===seed)for(let i=0;i<256;i+=4){
    const n=s.grid[i],h=s.grid[i+1];
    if(!n)continue;
    assert(h>=0&&h<=n);
    const loss=p=>h*(1-p)**2+(n-h)*p**2;
    held.balls+=n;
    if(!train[i])held.unseen+=n;
    held.reference+=loss(base);
    held.byCell+=loss(train[i]?train[i+1]/train[i]:base);
  }
}
for(const k of ['reference','byCell'])held[k]=round(held[k]/held.balls);
// Compare the same hitter's next season with his current numbers. No
// replacement players, extrapolation from one season or future-year weights.
const pairs=[],transitions=[];
for(const s of samples){
  const next=seasons.get(s.seed+'-'+(s.year+1));
  if(!next)continue;
  const overlap=[];
  for(const [id,row] of s.batters)if(next.batters.has(id))overlap.push([row,next.batters.get(id)]);
  if(overlap.length)transitions.push({seed:s.seed,year:s.year,n:overlap.length,mae:mae(overlap)});
  pairs.push(...overlap);
}
assert(pairs.length,'Supply consecutive seasons with returning hitters');
function mae(observations){
  const result={};
  for(const [i,k] of metrics.entries()){
    result[k]={};
    for(const key of ['rates','expected']){
      const errors=observations.map(([prev,next])=>Math.abs(prev[key][i]-next.rates[i]));
      result[k][key]=round(sum(errors)/errors.length);
    }
  }
  return result;
}
console.log(JSON.stringify({seeds:seeds.length,seasons:samples.length,brier:held,
  minAB:250,pairs:pairs.length,mae:mae(pairs),transitions}));
