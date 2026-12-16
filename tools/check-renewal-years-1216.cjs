'use strict';
// Reprice extensions in disposable January snapshots. Read no live save.
// node tools/check-renewal-years-1216.cjs long-40.json [long-41.json.gz ...]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const files=process.argv.slice(2);
assert.ok(files.length,'Pass January snapshots from perf-long-save-1204.cjs');
const engine=fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8');
const inspect=new Function('world','assert',engine+`
G=world;worldReset();
let draws=0;FO_RNG=()=>{draws++;throw Error('Quote consumed main RNG');};
const y=sponSeason(),raises=[5,50,100,300,500,900],clubs=new Set(),mine=G.user;
assert.ok(y===G.year&&preSeason(y),'Use a preseason snapshot');
let offers=0,players=0,teammates=0;
for(const p of apVals()){
  if(p.team==null||!p.mil||p.newSal!=null||p.hold||p.arbP||p.extNext||G.contract&&!G.contract.done&&G.contract.neg?.[p.id])continue;
  const t=p.team,fr=payFrac(p,y);
  if(fr>=1||!fr)continue;
  G.user=t;
  if(!canExtend(p)||salNext(p)!==p.sal)continue;
  const state=JSON.stringify([p,team(t).b3]),prior=p.sal,before=payYear(t,y);
  // Measure the payroll on a changed copy, with no salary override or cache.
  const expected=[];
  try{
    for(const extra of raises){
      p.sal=prior+extra;
      const delta=payYear0(t,y)-before;
      expected.push(delta);
      if(delta!==Math.round(p.sal*fr)-Math.round(prior*fr))teammates++;
    }
  }finally{p.sal=prior;}
  const check=()=>assert.deepEqual(raises.map(d=>b3RenewChange(p,prior+d,y)),expected,[y,t,p.id].join('/'));
  check();players++;clubs.add(t);offers+=raises.length;
  rosterMemoOn();try{check();}finally{rosterMemoOff();}
  assert.ok(viewMemoOn());try{check();check();}finally{viewMemoOff();}
  assert.equal(JSON.stringify([p,team(t).b3]),state);
}
G.user=mine;assert.equal(draws,0);
return {year:y,clubs:clubs.size,players,offers,teammates};
`);
let total=0;
for(const name of files){
  const raw=fs.readFileSync(name),body=name.endsWith('.gz')?zlib.gunzipSync(raw):raw;
  const result=inspect(JSON.parse(body),assert);
  total+=result.offers;
  console.log(JSON.stringify(result));
}
assert.ok(total,'No eligible player had a partially paid season');
console.log('PASS',total,'renewal quotes in',files.length,'snapshots');
