/* Pair the actual pre-settlement saves using their exact main RNG state. Raw output belongs outside git.
   node tools/report-cash-flat-1213.cjs CHECKPOINTS BEFORE_JSON OLD_ENGINE NEW_ENGINE OUT_JSON */
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,report,oldFile,newFile,out]=process.argv.slice(2);
const oldEngine=fs.readFileSync(oldFile,'utf8'),newEngine=fs.readFileSync(newFile,'utf8');
const before=JSON.parse(fs.readFileSync(report,'utf8'));
const src=String.raw`
G=sample.game;let calls=sample.calls,state=(seed+Math.imul(calls,0x6D2B79F5))|0;
FO_RNG=()=>{calls++;state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const managed=!G.unemp?G.user:null;settlement();
return {calls,rows:G.teams.map(t=>({tid:t.id,user:t.id===managed,...G.last.fins[t.id]}))};
`;
const rows=[];
for(const f of fs.readdirSync(dir).sort()){
 const m=/^seed-(\d+)-pre-cash-(\d+)\.json\.gz$/.exec(f);if(!m)continue;
 const seed=+m[1],year=+m[2];
 const input=zlib.gunzipSync(fs.readFileSync(path.join(dir,f))).toString();
 const a=new Function('sample','seed',oldEngine+src)(JSON.parse(input),seed);
 const b=new Function('sample','seed',newEngine+src)(JSON.parse(input),seed);
 const actual=before.runs.find(r=>r.seed===seed).rows.find(r=>r.year===year).extension.cash;
 for(const x of a.rows){
   const real=actual.find(r=>r.tid===x.tid);
   assert.equal(x.cash,real.cash,'baseline cash '+f+' '+x.tid);
   assert.deepEqual(x.inc,real.inc,'baseline income '+f+' '+x.tid);
   assert.deepEqual(x.exp,real.exp,'baseline expense '+f+' '+x.tid);
 }
 assert.equal(a.calls,b.calls,'settlement main RNG count '+f);
 for(const x of a.rows){
   const y=b.rows.find(y=>y.tid===x.tid);
   if(!x.user){
     assert.equal(y.cash,x.cash,'AI cash changed '+f+' '+x.tid);
     assert.deepEqual(y.inc,x.inc,'AI income changed '+f+' '+x.tid);
     assert.deepEqual(y.exp,x.exp,'AI expense changed '+f+' '+x.tid);
   }
 }
 rows.push({seed,year,calls:a.calls,old:a.rows,new:b.rows});
 console.log('PAIRED',seed,year,a.calls,a.rows.length);
}
assert.equal(rows.length,30,'complete 3 × 10 seasons');
fs.writeFileSync(out,JSON.stringify(rows,null,2)+'\n');
