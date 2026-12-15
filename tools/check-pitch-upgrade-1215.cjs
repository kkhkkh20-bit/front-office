'use strict';
// Resume a real pre-update season, retaining its 152 km/h rule, archived
// box scores and both pitch ledgers. Only in-memory worlds are used.
// BASE_ENGINE=/path/to/1e6faf1d7/dist/engine.js node tools/check-pitch-upgrade-1215.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(p,'utf8');
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
if(!process.env.BASE_ENGINE)throw Error('Specify a pre-update engine in BASE_ENGINE');
const legacy=read(process.env.BASE_ENGINE),updated=read(path.resolve(__dirname,'../dist/engine.js'));
const code=String.raw`
return (()=>{
DEMO.on=false;
let calls=0;
const mark=()=>hash({
  bat:G.batPY,arm:G.pitchY,league:G.bxLg,box:G.games,
  lines:Object.values(G.players).map(p=>[p.id,p.hist?.filter(h=>h.y===G.year&&h.lvl==='1군').map(h=>[h.pa,h.ab,h.h,h.qb,h.qp,h.qg,h.qh,h.spr])])
});
const migrate=()=>{
  const keep=mark();
  FO_RNG=()=>{calls++;throw Error('RNG used during migration');};
  migrateDraft();
  assert.equal(mark(),keep,'Old tracked results or archived games changed');
  migrateDraft();
  assert.equal(mark(),keep,'Repeated migration changed old tracked results');
  assert.equal(calls,0,'RNG consumed while upgrading');
};
if(!json){
 FO_RNG=FrontOfficeCore.createSeededRandom(1213);
 newGame(6);
 fdStart();fdAdvance(false);
 let n=0;
 while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
 if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
 G.tut={done:true,step:99};G.medSet=true;G.entryY=G.year;
 for(const t of G.teams)setEntry(t.id);
}else{
 G=JSON.parse(json);worldReset();migrate();
 assert(peOn());
 assert.equal(bxHardMin(G.year),152);assert.equal(bxHardMin(G.year+1),153);
 FO_RNG=FrontOfficeCore.createSeededRandom(1215);
}
const dates=Object.keys(G.cal.sched).map(Number).filter(d=>d>=G.cal.open);
const ledger=(rows,k)=>Object.values(rows||{}).reduce((n,r)=>n+(r[k]||0),0);
const totals=()=>[ledger(G.pitchY?.[G.year],'n'),ledger(G.batPY?.[G.year],'n'),ledger(G.batPY?.[G.year],'fouls'),ledger(G.batPY?.[G.year],'foulOuts')];
const before=totals(), past=JSON.parse(JSON.stringify(G.games));
const start=json?7:0,end=json?14:7;
let pa=0,n=0,fo=0,games=0,pit=0,bat=0,fouls=0;
for(const d of dates.slice(start,end)){
 G.day=d;
 for(const [h,a] of G.cal.sched[d]){
  const g=simGame(d,h,a,false);
  games++;
  for(const r of g.pbp){
   if(typeof r[1]!=='number'||r[18]?.ibb||r[18]?.bunt||r[3]==='SAC')continue;
   pa++;n+=r[22]?.n||0;fo+=+!!r[18]?.foulOut;
   if(json)assert(r[22]?.n>0,'New ordinary PA is missing its count');
  }
  pit+=ledger(g.pitchStats,'n');bat+=ledger(g.batPitch,'n');fouls+=ledger(g.batPitch,'fouls');
  applyGame(d,h,a,g,false);
  if(h===G.user||a===G.user)keepGame(gameRecord(d,h,a,g,'정규시즌'));
 }
}
const after=totals();
assert.equal(games,35,'Seven full match dates');
assert.equal(pit,bat);assert.ok(pit>0);
if(!json)assert(pit<n,'Expected a partial old-season ledger');
assert.deepEqual(after.map((v,i)=>v-before[i]),[pit,bat,fouls,fo]);
// keepGame retains the last 25 box scores and only the last 8 play-by-play logs.
const added=G.games.length-past.length;
assert(added>=1&&added<=7);
for(const [index,v] of past.entries()){
  if(index+added>=8)delete v.pbp;
  assert.equal(hash(G.games[index+added]),hash(v),'Old game box or retained playback changed');
}
if(json){
 assert.equal(pit,n);
 assert.equal(bxHardMin(G.year),152);
 assert.equal(bxHardMin(G.year+1),153);
 G=JSON.parse(JSON.stringify(G));worldReset();migrate();
 assert.deepEqual(totals(),after);
}
return {state:json?null:JSON.stringify(G),stats:{games,pa,n,pit,bat,fouls,fo,before,after,calls,past:past.length}};
})();
`;
const run=(source,state)=>new Function('json','hash','assert',source+code)(state,hash,assert);
const old=run(legacy,null);
console.log('old',JSON.stringify(old.stats));
const next=run(updated,old.state);
assert.deepEqual(next.stats.before,old.stats.after);
assert(next.stats.fo>0&&next.stats.past===7);
console.log('PASS old season upgraded and resumed',JSON.stringify(next.stats));
