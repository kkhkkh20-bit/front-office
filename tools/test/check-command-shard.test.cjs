const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {parseShard,commandKey,assignment,run}=require('../lib/check-command-shard.cjs');
const root=path.resolve(__dirname,'../..');
function commands(extra={}){
 const source=fs.readFileSync(path.join(root,'tools/check.sh'),'utf8');
 assert.equal(source.split('bash build.sh || exit 1').length,2,'Keep the production build mandatory');
 const capture=source.replace('cd "$(dirname "$0")/.."',': # capture already runs at repository root').replace('bash build.sh || exit 1',': # test-only in-memory build stub');
 const stub=String.raw`node(){ printf '%s\0' "$@" >&3; printf '__END__\0' >&3; }`;
 const env={...process.env,...extra};delete env.CHECK_BROWSER_SHARD;
 const result=cp.spawnSync('bash',['-c',stub+'\n'+capture],{cwd:root,env,stdio:['ignore','ignore','pipe','pipe']});
 assert.equal(result.status,0,result.stderr?.toString());
 const tokens=result.output[3].toString().split('\0');assert.equal(tokens.pop(),'');const rows=[];let row=[];for(const token of tokens){if(token==='__END__'){rows.push(row);row=[];}else row.push(token);}assert.deepEqual(row,[]);return rows;
}
test('shard configuration is eager, strict, and cannot silently skip checks',()=>{
 for(const value of [undefined,'','0/6','7/6','1/0','1/5','1/06','1/6x',' 1/6']){assert.throws(()=>parseShard(value),/CHECK_BROWSER_SHARD/);assert.throws(()=>run(['-e','0'],{env:{CHECK_BROWSER_SHARD:value},spawn:()=>assert.fail('invalid shard spawned'),log:()=>{}}),/CHECK_BROWSER_SHARD/);}
 assert.deepEqual(parseShard('6/6'),{index:6,total:6});
});
test('the actual shell command list, including every dynamic loop, is covered exactly once',()=>{
 for(const settings of [{QUICK:'1',SKIP_RULE_CHECK:'1',LONG_PLAY:'0'},{QUICK:'0',SKIP_RULE_CHECK:'0',LONG_PLAY:'1'}]){
  const rows=commands(settings);assert.ok(rows.length>100);
  for(const name of ['tools/check-face21-photo-recolor-1124.cjs','tools/check-face21-photo-resolver-1124.cjs','tools/check-face21-photo-ui-1124.cjs','tools/check-audit-promises.cjs','tools/check-club-records.cjs','tools/check-ownership-ui.cjs','tools/check-manager-promises-conditions.cjs','tools/check-feedback-coach-layout-6395.cjs','tools/check-feedback-links-96125.cjs'])assert.ok(rows.some(args=>args[0]===name),name);
  for(const name of ['tools/check-face21-photo-recolor-1124.cjs','tools/check-face21-photo-resolver-1124.cjs','tools/check-face21-photo-ui-1124.cjs'])assert.equal(rows.filter(args=>args[0]===name).length,1,name);
  for(const args of rows){assert.ok(!args.some(arg=>arg.includes('${audit}')),'loop variables must be expanded');const selected=[1,2,3,4,5,6].filter(index=>assignment(args,parseShard(index+'/6')).selected);assert.equal(selected.length,commandKey(args)?1:6,args.join(' '));}
  assert.equal(rows.filter(args=>args[0]==='tools/check-sim.js').length,settings.QUICK==='1'?1:3);
  assert.equal(rows.filter(args=>args[0]==='tools/check-ui.js').length,2,'Both desktop and mobile invocations remain');
  if(settings.LONG_PLAY==='1')assert.ok(rows.some(args=>args[0]==='tools/check-season-playthrough.cjs'));
 }
});
test('entry script owns all its arguments; inline and unknown Node commands always run',()=>{
 const a=assignment(['tools/check-sim.js','2027'],parseShard('1/6'));
 assert.equal(a.owner,assignment(['tools/check-sim.js','2029'],parseShard('1/6')).owner);
 for(const args of [['-e','throw Error()'],['--unknown','x'],['unknown.cjs'],[]])for(let i=1;i<=6;i++)assert.equal(assignment(args,parseShard(i+'/6')).selected,true);
 const tests=commands({QUICK:'1',SKIP_RULE_CHECK:'1',LONG_PLAY:'0'}).find(args=>args[0]==='--test');assert.ok(tests.length>2);assert.equal([1,2,3,4,5,6].filter(index=>assignment(tests,parseShard(index+'/6')).selected).length,1);
});
test('selected children receive exact args/env and propagate nonzero status; skipped ones never spawn',()=>{
 const args=['tools/check-ui.js','--example','spaces stay together'],owner=assignment(args,parseShard('1/6')).owner,env={CHECK_BROWSER_SHARD:owner+'/6',W:'390',QUICK:'1',STRICT:'1'};let called=0;
 assert.equal(run(args,{env,spawn:(exe,actual,options)=>{called++;assert.equal(exe,process.execPath);assert.deepEqual(actual,args);assert.equal(options.env,env);assert.equal(options.stdio,'inherit');return {status:17};},log:()=>{}}),17);assert.equal(called,1);
 assert.equal(run(args,{env:{...env,CHECK_BROWSER_SHARD:(owner%6+1)+'/6'},spawn:()=>assert.fail('skipped child spawned'),log:()=>{}}),0);
 assert.throws(()=>run(args,{env,spawn:()=>({error:Error('spawn failed')}),log:()=>{}}),/spawn failed/);
});
function selectRules(context){
 const source=fs.readFileSync(path.join(root,'tools/check-logic.js'),'utf8');
 const begin=source.indexOf('const shard=process.env.RULE_SHARD;'),end=source.indexOf('let fail=0;',begin);
 assert.ok(begin>=0&&end>begin);
 // Same function boundary as main(). A list-only request must return before running tests.
 return require('node:vm').runInNewContext('(()=>{'+source.slice(begin,end)+';return "execute";})()',context);
}
test('listing a long rule shard returns normally so piped output can drain',()=>{
 const names=Array.from({length:4800},(_,i)=>'규칙 '+i+' '+('가나다라마바사'.repeat(8)));
 const output=[];
 const next=selectRules({
   results:names.map(name=>({name})),
   process:{env:{RULE_SHARD:'1/1',RULE_SHARD_LIST:'1'},exit:()=>assert.fail('forced exit can truncate a pending stdout write')},
   console:{log:line=>output.push(line)}
 });
 assert.equal(next,undefined,'list-only mode must stop before rule execution');
 assert.equal(output.length,1);
 assert.equal(output[0],names.join('\n'));
});
// 93e470552: hosted CI matrix → local shell + rule runner, with the same 6/32 shard coverage.
test('local full checks propagate failures and rule shards cover the entire list exactly once',()=>{
 const shell=fs.readFileSync(path.join(root,'tools/check.sh'),'utf8');
 assert.match(shell,/node tools\/check-logic\.js \|\| fail=1/);
 assert.match(shell,/exit \$fail\s*$/);
 assert.equal(commands({SKIP_RULE_CHECK:'0'}).filter(args=>args[0]==='tools/check-logic.js').length,1);
 assert.equal(commands({SKIP_RULE_CHECK:'1'}).filter(args=>args[0]==='tools/check-logic.js').length,0);
 const matrix=Array.from({length:32},(_,i)=>i+1);
 // Execute the actual rule selector, including an uneven final group, rather
 // than reproducing its arithmetic in the test. All inputs must run once.
 const selected=[];
 for(const shard of matrix){const context={results:Array.from({length:2049},(_,i)=>i),process:{env:{RULE_SHARD:shard+'/32'},exit:()=>assert.fail('valid rule shard rejected')},console:{log:()=>{}}};assert.equal(selectRules(context),'execute');selected.push(...context.results);}
 assert.deepEqual(selected.sort((a,b)=>a-b),Array.from({length:2049},(_,i)=>i));
});

test('the complete rule runner parses before selecting a shard',()=>{
 // A partial selector check missed a scenario and a second template terminator pasted into the serial runner.
 const filename=path.join(root,'tools/check-logic.js');
 const source=fs.readFileSync(filename,'utf8');
 const {Script,compileFunction}=require('node:vm');
 new Script(source,{filename});
 const cases=source.search(/^const\s+scenarios\s*=/m),main=source.search(/^async\s+function\s+main\s*\(/m);
 assert.ok(cases>=0&&main>cases,'missing scenario template or runner');
 assert.doesNotMatch(source.slice(main),/^\s*T\s*\(\s*['"]/m,'place new rules inside the scenarios template, above main');
 // node --check sees the rule bodies as a string. Decode the template and compile the
 // same function body as main(), without loading a build artifact or running a game.
 const lineOffset=source.slice(0,cases).split('\n').length-1;
 const body=new Script(source.slice(cases,main)+'\nscenarios;',{filename,lineOffset}).runInNewContext();
 assert.equal(typeof body,'string');
 compileFunction(body,['T','ruleWorld'],{filename,lineOffset});
});
