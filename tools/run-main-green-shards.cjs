/* Serial, resumable rule verification. Keep every attempt and prove coverage before declaring green. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RULE_RUN_DIR||'/tmp/main-green-1212'),summaryFile=path.join(out,'summary.json');
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const libs=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?libs(dir+'/'+e.name):/\.(cjs|mjs|js|json)$/.test(e.name)?[dir+'/'+e.name]:[]).sort();
const digestLibs=()=>crypto.createHash('sha256').update(libs('tools/lib').map(f=>f+':'+hash(f)).join('\n')).digest('hex');
const fingerprint={engine:hash('dist/engine.js'),rules:hash('tools/check-logic.js'),helpers:digestLibs(),timings:hash('tools/data/rule-test-seconds.json')};
// A real file descriptor is synchronous: console.log followed by process.exit can truncate a large pipe listing.
const listing=(shard='1/1')=>{const file=path.join(out,'list-'+shard.replace('/','-')+'.txt');fs.mkdirSync(out,{recursive:true});const fd=fs.openSync(file,'w');let r;try{r=spawnSync(process.execPath,['tools/check-logic.js'],{cwd:root,env:{...process.env,ONLY:'',RULE_SHARD:shard,RULE_SHARD_LIST:'1'},stdio:['ignore',fd,fd]});}finally{fs.closeSync(fd);}const value=fs.readFileSync(file,'utf8');if(r.status!==0)throw Error('could not list rules: '+value);return value.trim().split(/\r?\n/).filter(Boolean);};
require('./check-rule-harness.cjs')(root);fs.mkdirSync(out,{recursive:true});
const expected=listing();let summary={base:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim(),fingerprint,started:new Date().toISOString(),shards:[],revisions:[]};
if(process.argv.includes('--resume')&&fs.existsSync(summaryFile)){
 summary=JSON.parse(fs.readFileSync(summaryFile));for(const row of summary.shards)if(!row.fingerprint)row.fingerprint=summary.fingerprint;if(summary.running)throw Error('a shard is still marked running; inspect its process and log first');
 const oldNames=JSON.parse(fs.readFileSync(path.join(out,'all-tests.json')));
 if(JSON.stringify(oldNames)!==JSON.stringify(expected)){
  const prefix=oldNames.length<expected.length&&oldNames.slice(0,-1).every((n,i)=>n===expected[i])&&expected[oldNames.length-1].startsWith(oldNames.at(-1).replace(/\uFFFD.*$/,''));
  if(!process.argv.includes('--repair-truncated-listing')||!prefix||JSON.stringify(summary.fingerprint)!==JSON.stringify(fingerprint))throw Error('rule universe/order changed; existing shard coverage cannot be reused');
  // Reuse a completed shard only after comparing its entire executed order to a fresh, complete native shard listing.
  for(const row of summary.shards)if(row.exit===0){const names=listing(row.shard+'/32');if(JSON.stringify(names)!==JSON.stringify(row.cases.map(c=>c.name)))throw Error('completed shard does not match complete listing: '+row.shard);}
  fs.writeFileSync(path.join(out,'all-tests-truncated.json'),JSON.stringify(oldNames,null,2));
  (summary.listingRepairs||=[]).push({at:new Date().toISOString(),oldCount:oldNames.length,newCount:expected.length,reason:'synchronous file capture replaces truncated pipe; code and native shard lists unchanged'});
 }
 if(JSON.stringify(summary.fingerprint)!==JSON.stringify(fingerprint)){
  if(!process.argv.includes('--accept-fixture-updates'))throw Error('source changed; review the repair then explicitly accept fixture updates');
  if(summary.fingerprint.engine!==fingerprint.engine)throw Error('engine changed; fixture-only continuation is not permitted');
  if(summary.fingerprint.timings&&summary.fingerprint.timings!==fingerprint.timings)throw Error('shard assignment timings changed');
  (summary.revisions||=[]).push({at:new Date().toISOString(),from:summary.fingerprint,to:fingerprint,reason:'reviewed fixture repair; engine and rule universe unchanged'});
  summary.fingerprint=fingerprint;
 }
}else if(fs.existsSync(summaryFile))throw Error('run exists; use --resume or a new RULE_RUN_DIR');
const save=()=>{fs.writeFileSync(summaryFile+'.tmp',JSON.stringify(summary,null,2));fs.renameSync(summaryFile+'.tmp',summaryFile);};
fs.writeFileSync(path.join(out,'all-tests.json'),JSON.stringify(expected,null,2));save();
if(process.argv.includes('--verify-manifest-only')){console.log('PASS complete rule manifest: '+expected.length+' tests');process.exit(0);}
const valid=s=>s.exit===0&&s.cases?.length>0&&s.cases.every(c=>c.pass);
// Discovery only: preserve completed failures as red while collecting untouched shards; final validity/coverage and exit status stay strict.
const collectedFailure=s=>process.argv.includes('--collect-remaining')&&s.exit===1&&!s.signal&&!s.error&&s.cases?.length>0&&/^규칙 점검: \d+개 중 \d+개 실패$/m.test(fs.readFileSync(s.log,'utf8'));
for(let i=1;i<=32;i++){
 const old=summary.shards.find(s=>s.shard===i);if(old&&(valid(old)||collectedFailure(old)))continue;
 if(hash('dist/engine.js')!==fingerprint.engine||hash('tools/check-logic.js')!==fingerprint.rules||digestLibs()!==fingerprint.helpers||hash('tools/data/rule-test-seconds.json')!==fingerprint.timings)throw Error('source changed during the run');
 const history=old?[...(old.attempts||[]),Object.fromEntries(Object.entries(old).filter(([k])=>k!=='attempts'))]:[];
 const attempt=history.length+1,log=path.join(out,'shard-'+String(i).padStart(2,'0')+'-attempt-'+String(attempt).padStart(2,'0')+'.log');
 const fd=fs.openSync(log,'w'),start=Date.now();summary.running={shard:i,attempt,started:new Date().toISOString(),log};save();console.log('START '+i+'/32 attempt='+attempt+' '+log);
 const run=spawnSync(process.execPath,['tools/check-logic.js'],{cwd:root,env:{...process.env,ONLY:'',RULE_SHARD:i+'/32',RULE_SHARD_LIST:'',STK:'1'},stdio:['ignore',fd,fd]});fs.closeSync(fd);
 const text=fs.readFileSync(log,'utf8'),cases=[...text.matchAll(/^(통과|실패)  (.+)$/gm)].map(m=>({name:m[2],pass:m[1]==='통과'}));
 const row={shard:i,exit:run.status,signal:run.signal,error:run.error?.message,seconds:Math.round((Date.now()-start)/1000),finished:new Date().toISOString(),fingerprint,cases,log,attempts:history};
 summary.shards=summary.shards.filter(s=>s.shard!==i).concat(row).sort((a,b)=>a.shard-b.shard);delete summary.running;save();console.log('END '+i+'/32 '+cases.filter(c=>c.pass).length+'/'+cases.length+' exit='+run.status+' '+row.seconds+'s');
 if(run.error||run.signal||run.status==null)throw Error('shard interrupted; inspect the log before resuming');
 if(!valid(row)&&process.argv.includes('--stop-on-failure')){console.log('PAUSED for repair after shard '+i);process.exit(1);}
}
const actual=summary.shards.flatMap(s=>s.cases.map(c=>c.name)),bag=L=>{const m=new Map();for(const n of L)m.set(n,(m.get(n)||0)+1);return m;},E=bag(expected),A=bag(actual);
summary.coverage={expected:expected.length,executed:actual.length,missing:[...E].filter(([n,c])=>A.get(n)!==c),unexpected:[...A].filter(([n])=>!E.has(n))};summary.finished=new Date().toISOString();save();
if(summary.shards.length!==32||summary.coverage.missing.length||summary.coverage.unexpected.length)throw Error('rule coverage mismatch');
const failed=summary.shards.flatMap(s=>s.cases.filter(c=>!c.pass).map(c=>({shard:s.shard,name:c.name})));console.log(JSON.stringify({coverage:summary.coverage,failed},null,2));process.exitCode=summary.shards.some(s=>!valid(s))?1:0;
