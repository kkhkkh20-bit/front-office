'use strict';
// Compare the exported 기록 table with a fresh roster's re-export. Use
// perf-long-save-1204.cjs January JSON or measure-longrun-1212.cjs checkpoints.
// node tools/check-roster-stat-rows-1215.cjs long-1.json seed-11-2027.json.gz
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const files=process.argv.slice(2);
assert.ok(files.length,'Pass one or more January snapshots');
const engine=fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8');
const check=new Function('verify',engine+`
return world=>{
  G=world;worldReset();
  FO_RNG=()=>{throw Error('Roster history export or import consumed the game RNG');};
  const cols=rsStatCols(), last=G.year-1;
  const table=()=>rsStatRows(rsListed(),last).map(o=>exlRow(cols,o));
  const players=rsListed(), rows=table();
  verify.ok(rows.length&&players.length,'No regular roster history to test');
  // Keep identity and team information. Clear the destination histories so
  // missing rows cannot be masked by the original game. Use no player IDs.
  G={...world,startY:world.year,players:Object.fromEntries(players.map(p=>[p.id,{...p,hist:[]}]))};
  worldReset();
  const out=exlApplyStats(G,[exlHead(cols),...rows],G,null,true);
  verify.ok(!out.err,out.err);
  verify.deepEqual(out.errors.slice(0,5),[]);
  const after=table();
  verify.equal(after.length,rows.length,'Changed row count');
  // Order may change after a trade. Keep duplicate rows and distinguish
  // blank cells from zero in every column, including club and league.
  const comparable=arr=>arr.map(row=>JSON.stringify(row.map(v=>exlText(v)))).sort();
  const a=comparable(rows),b=comparable(after);
  for(let i=0;i<a.length;i++)verify.equal(b[i],a[i],'Changed season or career row '+(i+1));
  return {last,clubs:G.teams.length,players:players.length,rows:a.length};
};
`)(assert);
for(const file of files){
  const bytes=fs.readFileSync(file),data=file.endsWith('.gz')?zlib.gunzipSync(bytes):bytes;
  const info=check(JSON.parse(data));
  console.log('PASS',path.basename(file),JSON.stringify(info));
}
