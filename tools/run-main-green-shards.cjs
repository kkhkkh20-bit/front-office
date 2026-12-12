/* Run every requested shard serially; keep raw output outside git and retain exact coverage. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RULE_RUN_DIR||'/tmp/main-green-1212'),summaryFile=path.join(out,'summary.json');
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const fingerprint={engine:hash('dist/engine.js'),rules:hash('tools/check-logic.js')};
require('./check-rule-harness.cjs')(root);fs.mkdirSync(out,{recursive:true});
let summary={base:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim(),fingerprint,started:new Date().toISOString(),shards:[]};
if(process.argv.includes('--resume')&&fs.existsSync(summaryFile)){summary=JSON.parse(fs.readFileSync(summaryFile));if(JSON.stringify(summary.fingerprint)!==JSON.stringify(fingerprint))throw Error('source changed; use a new RULE_RUN_DIR to preserve earlier results');}
const save=()=>fs.writeFileSync(summaryFile,JSON.stringify(summary,null,2));save();
const listing=spawnSync(process.execPath,['tools/check-logic.js'],{cwd:root,env:{...process.env,ONLY:'',RULE_SHARD:'1/1',RULE_SHARD_LIST:'1'},encoding:'utf8',maxBuffer:16*1024*1024});
if(listing.status!==0)throw Error('could not list all rules: '+listing.stderr+listing.stdout);
const expected=listing.stdout.trim().split(/\r?\n/).filter(Boolean);fs.writeFileSync(path.join(out,'all-tests.json'),JSON.stringify(expected,null,2));
for(let i=1;i<=32;i++){
 if(summary.shards.some(s=>s.shard===i&&s.finished))continue;
 if(hash('dist/engine.js')!==fingerprint.engine||hash('tools/check-logic.js')!==fingerprint.rules)throw Error('source changed during the run');
 const log=path.join(out,'shard-'+String(i).padStart(2,'0')+'.log'),fd=fs.openSync(log,'w'),start=Date.now();
 summary.running={shard:i,started:new Date().toISOString(),log};save();console.log('START '+i+'/32 '+log);
 const run=spawnSync(process.execPath,['tools/check-logic.js'],{cwd:root,env:{...process.env,ONLY:'',RULE_SHARD:i+'/32',RULE_SHARD_LIST:'',STK:'1'},stdio:['ignore',fd,fd]});fs.closeSync(fd);
 const text=fs.readFileSync(log,'utf8'),cases=[...text.matchAll(/^(통과|실패)  (.+)$/gm)].map(m=>({name:m[2],pass:m[1]==='통과'}));
 const row={shard:i,exit:run.status,signal:run.signal,error:run.error?.message,seconds:Math.round((Date.now()-start)/1000),finished:new Date().toISOString(),cases,log};summary.shards.push(row);delete summary.running;save();
 console.log('END '+i+'/32 '+cases.filter(c=>c.pass).length+'/'+cases.length+' exit='+run.status+' '+row.seconds+'s');
 if(run.error||run.signal||run.status==null)throw Error('shard interrupted; inspect the log before resuming');
}
const actual=summary.shards.flatMap(s=>s.cases.map(c=>c.name)),bag=L=>{const m=new Map();for(const n of L)m.set(n,(m.get(n)||0)+1);return m;},E=bag(expected),A=bag(actual);
summary.coverage={expected:expected.length,executed:actual.length,missing:[...E].filter(([n,c])=>A.get(n)!==c),unexpected:[...A].filter(([n])=>!E.has(n))};summary.finished=new Date().toISOString();save();
if(summary.coverage.missing.length||summary.coverage.unexpected.length)throw Error('rule coverage mismatch');
const failed=summary.shards.flatMap(s=>s.cases.filter(c=>!c.pass).map(c=>({shard:s.shard,name:c.name})));console.log(JSON.stringify({coverage:summary.coverage,failed},null,2));process.exitCode=failed.length?1:0;
