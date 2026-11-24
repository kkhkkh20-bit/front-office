const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const {MARKER,JOBS,mergeSnapshot,prMarker,proveMainReuse}=require('../lib/main-ci-reuse.cjs');
const {terminalPass,execute}=require('../check-ui-ci-scope.cjs');
const sha=n=>String(n).repeat(40),copy=x=>structuredClone(x);
function fixture(){
 const repo='owner/game',repoId=7,merge=sha(1),before=sha(2),head=sha(3),tree=sha(4),tested=sha(5);
 const repository={id:repoId,full_name:repo},pr=8;
 const run={id:90,run_number:12,run_attempt:1,workflow_id:400,path:'.github/workflows/check.yml',event:'pull_request',head_sha:head,status:'completed',conclusion:'success',repository,head_repository:repository,pull_requests:[{number:pr,head:{sha:head}}]};
 const f={repo,repoId,merge,before,head,tree,tested,pr,run,calls:[],parents:before+' '+head,headTree:tree,checkout:merge};
 f.pulls=[{number:pr,state:'closed',merged_at:'2026-11-24T10:00:00Z',merge_commit_sha:merge,base:{ref:'main',repo:repository},head:{sha:head,repo:repository}}];
 f.runs={total_count:1,workflow_runs:[run]};
 f.jobs={total_count:JOBS.length,jobs:JOBS.map((name,i)=>({name,id:100+i,run_id:run.id,run_attempt:1,status:'completed',conclusion:'success'}))};
 f.proof={schema:1,event:'pull_request',mode:'full',repository:repo,repositoryId:repoId,pr,ref:'refs/pull/'+pr+'/merge',headSha:head,testedCommit:tested,testedTree:tree,runId:run.id,runAttempt:1};
 f.event={before,after:merge,forced:false,deleted:false,repository};
 f.redirect='https://logs.blob.core.windows.net/result?sig=PRIVATE_DOWNLOAD';
 f.git=args=>{
  const k=args.join(' ');
  if(k==='rev-parse HEAD')return f.checkout;
  if(k==='show -s --format=%P '+merge)return f.parents;
  if(k==='rev-parse '+merge+'^{tree}'||k==='rev-parse HEAD^{tree}')return tree;
  if(k==='rev-parse '+head+'^{tree}')return f.headTree;
  throw Error('unexpected git '+k);
 };
 let lists=0;
 f.fetchImpl=async(url,options)=>{
  f.calls.push({url,options});if(f.response)return f.response(url,options);
  const u=new URL(url);
  const json=data=>new Response(JSON.stringify(data),{status:200});
  if(u.hostname==='logs.blob.core.windows.net')return new Response(f.log??('2026-11-24T10:00:00.000Z '+MARKER+JSON.stringify(f.proof)+'\n'));
  if(u.pathname.endsWith('/pulls'))return json(f.pulls);
  if(u.pathname.endsWith('/runs'))return json(lists++&&f.recheck?f.recheck:f.runs);
  if(u.pathname.endsWith('/jobs'))return json(f.jobs);
  if(u.pathname.endsWith('/logs'))return new Response(null,{status:f.logStatus||302,headers:{location:f.redirect}});
  throw Error('unexpected URL');
 };
 f.options=()=>({root:'/repo',eventName:'push',ref:'refs/heads/main',sha:merge,event:f.event,repo,repoId,token:'PRIVATE_BEARER',git:f.git,fetchImpl:f.fetchImpl});
 return f;
}
async function rejected(f,change){
 const options=f.options();if(change)change(f,options);
 const result=await proveMainReuse(options);
 assert.equal(result.mode,'full',JSON.stringify(result));
 assert.ok(!JSON.stringify(result).includes('PRIVATE_'));
 assert.ok(f.calls.length<=6);
 return result;
}
test('only a fully attested normal merge reuses; six bounded GETs and redirect token stripping',async()=>{
 const f=fixture(),r=await proveMainReuse(f.options());
 assert.equal(r.mode,'reused');assert.equal(r.proof.tree,f.tree);assert.equal(r.proof.merge,f.merge);assert.equal(r.proof.runId,f.run.id);
 assert.equal(f.calls.length,6);
 for(const c of f.calls){assert.equal(c.options.method,'GET');assert.equal(c.options.redirect,'manual');assert.equal(c.options.body,undefined);}
 const api=f.calls.filter(c=>new URL(c.url).hostname==='api.github.com');assert.equal(api.length,5);
 assert.ok(api.every(c=>c.options.headers.authorization==='Bearer PRIVATE_BEARER'));
 assert.deepEqual(f.calls.find(c=>new URL(c.url).hostname==='logs.blob.core.windows.net').options.headers,{});
 assert.ok(!JSON.stringify(r).includes('PRIVATE_'));
});
test('unsupported events, refs, absent token and repository mismatch cannot request proof',async()=>{
 for(const change of [
  (f,o)=>o.eventName='pull_request',(f,o)=>o.eventName='workflow_dispatch',(f,o)=>o.ref='refs/heads/topic',
  (f,o)=>o.token='',(f,o)=>o.repoId=8,(f,o)=>{o.repo='../bad';f.event.repository.full_name=o.repo;},(f,o)=>o.event=null
 ]){const f=fixture();await rejected(f,change);assert.equal(f.calls.length,0);}
});
test('forced, deleted, multi-commit, squash, octopus, missing SHA and wrong checkout reject before API',async()=>{
 for(const change of [
  f=>f.event.forced=true,f=>delete f.event.forced,f=>f.event.deleted=true,f=>delete f.event.deleted,
  f=>f.event.before=sha(9),f=>f.event.after=sha(9),f=>f.event.before='main',f=>f.parents=f.before,
  f=>f.parents+=' '+sha(7),f=>f.checkout=sha(9),f=>f.headTree=sha(9)
 ]){const f=fixture();await rejected(f,change);assert.equal(f.calls.length,0);}
});
test('an actual tiny Git normal merge proves parent order and exact source tree',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'main-ci-merge-'));
 const git=args=>cp.execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{
  git(['init','-b','main']);git(['config','user.email','ci@example.invalid']);git(['config','user.name','CI fixture']);
  fs.writeFileSync(path.join(dir,'source'),'base');git(['add','source']);git(['commit','-m','base']);const before=git(['rev-parse','HEAD']);
  git(['checkout','-b','feature']);fs.writeFileSync(path.join(dir,'source'),'tested source');git(['commit','-am','source']);const head=git(['rev-parse','HEAD']);
  git(['checkout','main']);git(['merge','--no-ff','feature','-m','normal merge']);const merge=git(['rev-parse','HEAD']);
  const r=mergeSnapshot({root:dir,sha:merge,event:{before,after:merge,forced:false,deleted:false}});
  assert.equal(r.head,head);assert.equal(r.tree,git(['rev-parse',head+'^{tree}']));
  assert.throws(()=>mergeSnapshot({root:dir,sha:merge,event:{before:head,after:merge,forced:false,deleted:false}}));
  git(['checkout','-b','main-with-new-ci',before]);fs.mkdirSync(path.join(dir,'.github/workflows'),{recursive:true});fs.writeFileSync(path.join(dir,'.github/workflows/check.yml'),'new CI policy');git(['add','.github/workflows/check.yml']);git(['commit','-m','main CI policy']);
  const policyBase=git(['rev-parse','HEAD']);git(['merge','--no-ff','feature','-m','merge old source after CI policy']);const policyMerge=git(['rev-parse','HEAD']);
  assert.throws(()=>mergeSnapshot({root:dir,sha:policyMerge,event:{before:policyBase,after:policyMerge,forced:false,deleted:false}}),/source-tree/,'CI-only files are part of exact tree equality');

 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('unmerged, ambiguous, mismatched or fork PR metadata cannot attest a normal merge',async()=>{
 for(const change of [
  f=>f.pulls=[],f=>f.pulls.push(copy(f.pulls[0])),f=>f.pulls[0].merged_at=null,f=>f.pulls[0].merged_at='unknown',
  f=>f.pulls[0].state='open',f=>f.pulls[0].merge_commit_sha=sha(9),f=>f.pulls[0].base.ref='develop',
  f=>f.pulls[0].base.repo={id:8,full_name:f.repo},f=>f.pulls[0].head.sha=sha(9),
  f=>f.pulls[0].head.repo={id:8,full_name:'fork/game'},f=>delete f.pulls[0].head.repo
 ])await rejected(fixture(),change);
});
test('latest failure or unfinished attempt never selects an older successful run',async()=>{
 for(const [status,conclusion]of [['in_progress',null],['queued',null],['completed','failure'],['completed','cancelled'],['completed','neutral'],['completed','timed_out']]){
  const f=fixture();f.runs.workflow_runs.push({...copy(f.run),id:91,run_number:13,status,conclusion});f.runs.total_count++;
  await rejected(f);
 }
});
test('a later successful retry is eligible while malformed or incomplete run metadata is not',async()=>{
 const f=fixture();f.runs.workflow_runs.push({...copy(f.run),id:89,run_number:11,conclusion:'failure'});f.runs.total_count++;
 assert.equal((await proveMainReuse(f.options())).mode,'reused');
 for(const change of [
  f=>f.runs.total_count++,f=>{f.runs.workflow_runs.push(copy(f.run));f.runs.total_count++;},f=>f.runs.workflow_runs=[],f=>f.run.head_sha=sha(9),f=>f.run.event='push',
  f=>f.run.path='.github/workflows/same-name.yml',f=>f.run.head_repository={id:8},f=>f.run.repository={id:8},
  f=>f.run.pull_requests=[],f=>f.run.pull_requests[0].head.sha=sha(9),f=>delete f.run.run_attempt,
  f=>f.run.workflow_id=0,f=>f.run.run_number=null
 ])await rejected(fixture(),change);
});
test('all 32 rule jobs, six browser jobs, scope and final gate must have succeeded on the exact attempt',async()=>{
 for(let i=0;i<JOBS.length;i++){
  const f=fixture();f.jobs.jobs[i].conclusion='skipped';await rejected(f);
 }
 for(const change of [
  f=>{f.jobs.jobs.pop();f.jobs.total_count--;},f=>{f.jobs.jobs.push(copy(f.jobs.jobs[0]));f.jobs.total_count++;},
  f=>f.jobs.jobs[1].name='unknown',f=>f.jobs.jobs[1].name='scope',f=>f.jobs.jobs[1].run_attempt=2,f=>f.jobs.jobs[1].run_id=91,
  f=>f.jobs.jobs[1].status='in_progress',f=>f.jobs.jobs[1].id=0,f=>f.jobs.total_count++
 ])await rejected(fixture(),change);
});
test('old run without marker, UI mode, wrong tested tree or malformed proof always falls back',async()=>{
 for(const change of [
  f=>f.log='old full run without a marker',f=>f.log=MARKER+'not JSON',
  f=>f.log=MARKER+JSON.stringify(f.proof)+'\n'+MARKER+JSON.stringify(f.proof),
  f=>f.proof.schema=2,f=>f.proof.mode='ui',f=>f.proof.event='push',f=>f.proof.repository='other/game',
  f=>f.proof.repositoryId=8,f=>f.proof.pr=9,f=>f.proof.ref='refs/heads/main',
  f=>f.proof.headSha=sha(9),f=>f.proof.testedTree=sha(9),f=>f.proof.testedCommit='unknown',
  f=>f.proof.runId=91,f=>f.proof.runAttempt=2
 ])await rejected(fixture(),change);
});
test('a changed attempt, new run or failed latest run during collection invalidates the proof',async()=>{
 for(const change of [
  r=>r.run_attempt++,r=>{r.id++;r.run_number++;},r=>r.conclusion='failure',r=>r.status='in_progress',
  r=>r.workflow_id++,r=>r.run_number++,r=>r.pull_requests=[]
 ]){const f=fixture();const r=copy(f.run);change(r);f.recheck={total_count:1,workflow_runs:[r]};await rejected(f);}
});
test('API errors, pagination and response caps retain full CI without leaking error text',async()=>{
 for(const status of [401,403,404,429,500]){const f=fixture();f.response=()=>new Response('PRIVATE_ERROR',{status});await rejected(f);}
 for(const response of [
  ()=>new Response('[]',{headers:{link:'<https://api.github.com/page2>; rel="next"'}}),
  ()=>new Response('[]',{headers:{'content-length':String(2*1024*1024+1)}}),
  ()=>new Response('x'.repeat(2*1024*1024+1)),
  ()=>new Response('not JSON'),
  ()=>{throw Error('PRIVATE_BEARER https://logs.invalid/?sig=PRIVATE_DOWNLOAD');}
 ]){const f=fixture();f.response=response;await rejected(f);}
});
test('unsafe redirects, download errors and oversized logs retain full CI',async()=>{
 for(const redirect of ['http://logs.blob.core.windows.net/x','https://user:pass@logs.blob.core.windows.net/x','https://logs.blob.core.windows.net/x#fragment','https://untrusted.example/x']){
  const f=fixture();f.redirect=redirect;await rejected(f);
 }
 const f=fixture();f.log='x'.repeat(128*1024+1);await rejected(f);
 const g=fixture();g.logStatus=403;await rejected(g);
 const h=fixture(),fetch=h.fetchImpl;h.fetchImpl=(url,o)=>new URL(url).hostname==='logs.blob.core.windows.net'?new Response(null,{status:302,headers:{location:'https://logs.blob.core.windows.net/again'}}):fetch(url,o);await rejected(h);
});
test('read-only request count and total deadline are bounded',async()=>{
 const f=fixture(),o=f.options();o.maxRequests=4;assert.equal((await proveMainReuse(o)).mode,'full');assert.equal(f.calls.length,4);
 const g=fixture(),p=g.options();p.deadlineMs=5;p.fetchImpl=(_,opts)=>new Promise((resolve,reject)=>{
  const keep=setTimeout(()=>reject(Error('deadline not enforced')),1000);
  opts.signal.addEventListener('abort',()=>{clearTimeout(keep);reject(Error('PRIVATE_ABORT_URL'));},{once:true});
 });
 assert.equal((await proveMainReuse(p)).mode,'full');
 for(const v of [{deadlineMs:15001},{maxRequests:7}])assert.equal((await proveMainReuse({...fixture().options(),...v})).mode,'full');
});
test('only a full PR scope emits an actual checkout-tree marker; metadata cannot supply its tree',()=>{
 const f=fixture(),event={number:f.pr,repository:{id:f.repoId},pull_request:{head:{sha:f.head}}};
 const o={eventName:'pull_request',ref:'refs/pull/8/merge',event,repo:f.repo,repoId:f.repoId,runId:90,runAttempt:1,mode:'full',git:f.git};
 const proof=prMarker(o);assert.equal(proof.testedCommit,f.merge);assert.equal(proof.testedTree,f.tree);assert.equal(proof.headSha,f.head);
 for(const changes of [{mode:'ui'},{eventName:'push'},{runAttempt:0},{ref:'refs/heads/main'},{event:null},{git:()=>{throw Error('missing checkout');}}])assert.equal(prMarker({...o,...changes}),null);
});
test('final gate accepts reuse only on this exact main push with both heavy groups skipped',()=>{
 const r={scope:'success',mode:'reused',rules:'skipped',browser:'skipped',event:'push',ref:'refs/heads/main',tree:sha(4),commit:sha(1),sha:sha(1),reusedTree:sha(4),reusedCommit:sha(1),reusedRunId:'90',reusedRunAttempt:'1'};
 assert.equal(terminalPass(r),true);
 for(const change of [{event:'pull_request'},{ref:'refs/heads/topic'},{scope:'failure'},{rules:'success'},{browser:'success'},{reusedTree:sha(9)},{reusedCommit:sha(9)},{sha:sha(9)},{reusedRunId:''},{reusedRunId:'9999999999999999999999'},{reusedRunAttempt:'0'},{tree:''}])assert.equal(terminalPass({...r,...change}),false,JSON.stringify(change));
 assert.equal(terminalPass({scope:'success',mode:'full',rules:'success',browser:'success'}),true);
 assert.equal(terminalPass({scope:'success',mode:'ui',rules:'skipped',browser:'success'}),true);
});
test('router end-to-end emits full-PR checkout proof and exports only a fully verified main reuse',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'main-ci-router-'));
 const git=args=>cp.execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const previousEnv={...process.env},previousFetch=globalThis.fetch,previousLog=console.log,logs=[];
 try{
  git(['init','-b','main']);git(['config','user.email','ci@example.invalid']);git(['config','user.name','CI fixture']);
  fs.writeFileSync(path.join(dir,'source'),'base');git(['add','source']);git(['commit','-m','base']);const before=git(['rev-parse','HEAD']);
  git(['checkout','-b','feature']);fs.writeFileSync(path.join(dir,'source'),'new source');git(['commit','-am','source']);const head=git(['rev-parse','HEAD']);
  git(['checkout','main']);git(['merge','--no-ff','feature','-m','normal merge']);const merge=git(['rev-parse','HEAD']),tree=git(['rev-parse','HEAD^{tree}']);
  const f=fixture(),eventFile=path.join(dir,'event.json'),output=path.join(dir,'output'),summary=path.join(dir,'summary');
  const prEvent={number:8,repository:{id:f.repoId},pull_request:{head:{sha:head}}};fs.writeFileSync(eventFile,JSON.stringify(prEvent));
  Object.assign(process.env,{GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/8/merge',GITHUB_EVENT_PATH:eventFile,GITHUB_REPOSITORY:f.repo,GITHUB_REPOSITORY_ID:String(f.repoId),GITHUB_RUN_ID:'90',GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:merge,BASE_SHA:before,HEAD_SHA:merge,GITHUB_OUTPUT:output,GITHUB_STEP_SUMMARY:summary,CI_READ_TOKEN:'PRIVATE_BEARER'});
  console.log=s=>logs.push(s);globalThis.fetch=()=>assert.fail('PR routes must not query reuse evidence');
  assert.equal((await execute(dir)).mode,'full');
  const recorded=JSON.parse(logs.find(l=>l.startsWith(MARKER)).slice(MARKER.length));
  assert.equal(recorded.testedCommit,merge);assert.equal(recorded.testedTree,tree);assert.equal(recorded.headSha,head);
  f.event={before,after:merge,forced:false,deleted:false,repository:{id:f.repoId,full_name:f.repo}};
  f.pulls[0].merge_commit_sha=merge;f.pulls[0].head.sha=head;f.run.head_sha=head;f.run.pull_requests[0].head.sha=head;f.proof=recorded;
  fs.writeFileSync(eventFile,JSON.stringify(f.event));fs.writeFileSync(output,'');fs.writeFileSync(summary,'');logs.length=0;
  Object.assign(process.env,{GITHUB_EVENT_NAME:'push',GITHUB_REF:'refs/heads/main'});globalThis.fetch=f.fetchImpl;
  const result=await execute(dir);assert.equal(result.mode,'reused');
  const outputs=fs.readFileSync(output,'utf8');assert.ok(outputs.includes('mode=reused\n'));assert.ok(outputs.includes('reused_tree='+tree));assert.ok(outputs.includes('reused_commit='+merge));assert.ok(outputs.includes('reused_run_id=90'));assert.ok(outputs.includes('reused_run_attempt=1'));
  assert.ok(!logs.some(l=>l.startsWith(MARKER)));assert.ok(!JSON.stringify(logs).includes('PRIVATE_'));assert.ok(!fs.readFileSync(summary,'utf8').includes('PRIVATE_'));
 }finally{
  console.log=previousLog;globalThis.fetch=previousFetch;
  for(const key of Object.keys(process.env))if(!(key in previousEnv))delete process.env[key];Object.assign(process.env,previousEnv);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
test('workflow gates only proven main reuse, keeps PR matrices and exposes read-only API permissions',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../../.github/workflows/check.yml'),'utf8');
 assert.match(text,/scope:\n    permissions:\n      contents: read\n      actions: read\n      pull-requests: read/);
 assert.match(text,/browser-and-sim:\n    needs: scope\n    if: needs\.scope\.outputs\.mode != 'reused'/);
 assert.match(text,/if: needs\.scope\.outputs\.mode == 'full'/);
 for(const output of ['reused_tree','reused_commit','reused_run_id','reused_run_attempt'])assert.ok(text.includes('needs.scope.outputs.'+output));
 assert.match(text,/CI_READ_TOKEN: \$\{\{ github\.token \}\}/);
 assert.match(text,/shard: \[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32\]/);
 assert.match(text,/cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
 assert.ok(!text.includes('checks: write')&&!text.includes('statuses: write')&&!text.includes('actions: write'));
});
