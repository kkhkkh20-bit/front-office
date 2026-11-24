/* Reuse only a successful, exactly matching full PR run. Every uncertainty retains full CI. */
const cp=require('node:child_process');
const SHA=/^[a-f0-9]{40}$/;
const WORKFLOW='.github/workflows/check.yml';
const MARKER='FRONTTIME_FULL_CI_PROOF ';
const JOBS=['scope','check',...Array.from({length:32},(_,i)=>'rules ('+(i+1)+')'),...Array.from({length:6},(_,i)=>'browser-and-sim ('+(i+1)+')')];
const positive=n=>Number.isSafeInteger(n)&&n>0;
const validRepo=s=>typeof s==='string'&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s)&&s.split('/').every(p=>p!=='.'&&p!=='..');
class ProofError extends Error{constructor(code){super(code);this.proofCode=code;}}
function deny(code){throw new ProofError(code);}
function requireProof(condition,code){if(!condition)deny(code);}
function full(code){return {mode:'full',reason:'Main reuse proof unavailable ('+code+'); keeping all checks.'};}
function gitAt(root,args){return cp.execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();}
function mergeSnapshot({root,sha,event,git=args=>gitAt(root,args)}){
 requireProof(SHA.test(sha||'')&&event&&event.after===sha&&SHA.test(event.before||'')&&event.forced===false&&event.deleted===false,'push-event');
 requireProof(git(['rev-parse','HEAD'])===sha,'checkout');
 const parents=git(['show','-s','--format=%P',sha]).split(/\s+/);
 requireProof(parents.length===2&&parents.every(s=>SHA.test(s))&&parents[0]===event.before,'normal-merge');
 const tree=git(['rev-parse',sha+'^{tree}']),headTree=git(['rev-parse',parents[1]+'^{tree}']);
 requireProof(SHA.test(tree)&&tree===headTree,'source-tree');
 return {merge:sha,head:parents[1],tree};
}
async function readBounded(response,limit){
 const length=response.headers.get('content-length');
 if(length!==null)requireProof(/^\d+$/.test(length)&&Number(length)<=limit,'response-size');
 requireProof(response.body&&response.body[Symbol.asyncIterator],'response-body');
 const chunks=[];let bytes=0;
 for await(const chunk of response.body){bytes+=chunk.byteLength;requireProof(bytes<=limit,'response-size');chunks.push(Buffer.from(chunk));}
 return Buffer.concat(chunks).toString('utf8');
}
function createReader({repo,token,fetchImpl=globalThis.fetch,deadlineMs=15000,maxRequests=6}){
 requireProof(positive(deadlineMs)&&deadlineMs<=15000&&positive(maxRequests)&&maxRequests<=6,'request-limits');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),deadlineMs);
 timer.unref?.();let requests=0;
 async function request(url,auth){
  requireProof(!controller.signal.aborted,'deadline');
  requireProof(++requests<=maxRequests,'request-budget');
  return fetchImpl(url,{method:'GET',redirect:'manual',signal:controller.signal,headers:auth?{authorization:'Bearer '+token,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28'}:{}});
 }
 const prefix='https://api.github.com/repos/'+repo;
 async function api(path){
  requireProof(typeof path==='string'&&path.startsWith('/')&&!path.includes('#'),'api-path');
  const r=await request(prefix+path,true);
  requireProof(r.status===200,'api-status');
  requireProof(!/\brel\s*=\s*"?next"?/i.test(r.headers.get('link')||''),'pagination');
  return r;
 }
 return {
  async json(path){return JSON.parse(await readBounded(await api(path),2*1024*1024));},
  async log(job){
   requireProof(positive(job),'job-id');
   const r=await request(prefix+'/actions/jobs/'+job+'/logs',true);
   if(r.status===200)return readBounded(r,128*1024);
   requireProof(r.status===302,'log-status');
   const u=new URL(r.headers.get('location')||'');
   requireProof(u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&(/\.blob\.core\.windows\.net$/.test(u.hostname)||/\.actions\.githubusercontent\.com$/.test(u.hostname)),'log-redirect');
   // Signed download URLs never receive the API bearer token and never enter output.
   const download=await request(u.href,false);
   requireProof(download.status===200,'log-download');
   return readBounded(download,128*1024);
  },
  close(){clearTimeout(timer);controller.abort();}
 };
}
function mergedPR(rows,{repo,repoId,snapshot}){
 requireProof(Array.isArray(rows),'pull-list');
 const matching=rows.filter(p=>p&&p.merge_commit_sha===snapshot.merge);
 requireProof(matching.length===1,'merged-pr');
 const p=matching[0];
 requireProof(positive(p.number)&&typeof p.merged_at==='string'&&Number.isFinite(Date.parse(p.merged_at))&&p.state==='closed'&&p.base?.ref==='main'&&p.base?.repo?.id===repoId&&p.base?.repo?.full_name===repo&&p.head?.sha===snapshot.head&&p.head?.repo?.id===repoId&&p.head?.repo?.full_name===repo,'merged-pr');
 return p.number;
}
function latestRun(data,{repo,repoId,pr,head}){
 requireProof(data&&Array.isArray(data.workflow_runs)&&Number.isSafeInteger(data.total_count)&&data.total_count===data.workflow_runs.length,'run-list');
 const matching=data.workflow_runs.slice();
 requireProof(matching.length>0,'missing-run');
 requireProof(new Set(matching.map(r=>r.id)).size===matching.length&&new Set(matching.map(r=>r.run_number)).size===matching.length,'run-list');
 for(const r of matching)requireProof(positive(r.id)&&positive(r.run_number)&&positive(r.run_attempt)&&r.head_sha===head&&r.event==='pull_request'&&r.path===WORKFLOW,'run-identity');
 matching.sort((a,b)=>b.run_number-a.run_number||b.id-a.id);
 const r=matching[0];
 requireProof(Array.isArray(r.pull_requests)&&r.pull_requests.some(p=>p.number===pr&&p.head?.sha===head)&&r.repository?.id===repoId&&r.repository?.full_name===repo&&r.head_repository?.id===repoId&&positive(r.workflow_id),'run-source');
 requireProof(r.status==='completed'&&r.conclusion==='success','latest-run');
 return r;
}
function successfulJobs(data,run){
 requireProof(data&&Array.isArray(data.jobs)&&data.total_count===data.jobs.length&&data.jobs.length===JOBS.length,'job-list');
 const names=new Set();
 for(const j of data.jobs){
  requireProof(JOBS.includes(j.name)&&!names.has(j.name)&&positive(j.id)&&j.run_id===run.id&&j.run_attempt===run.run_attempt&&j.status==='completed'&&j.conclusion==='success','full-jobs');names.add(j.name);
 }
 requireProof(JOBS.every(n=>names.has(n)),'full-jobs');
 return data.jobs.find(j=>j.name==='scope').id;
}
function parseMarker(log){
 const found=[];
 for(const line of log.split(/\r?\n/)){
  const text=line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /,'');
  if(text.startsWith(MARKER))found.push(JSON.parse(text.slice(MARKER.length)));
 }
 requireProof(found.length===1,'proof-marker');
 return found[0];
}
function validateMarker(p,{repo,repoId,pr,snapshot,run}){
 requireProof(p&&p.schema===1&&p.event==='pull_request'&&p.mode==='full'&&p.repository===repo&&p.repositoryId===repoId&&p.pr===pr&&p.ref==='refs/pull/'+pr+'/merge'&&p.headSha===snapshot.head&&p.runId===run.id&&p.runAttempt===run.run_attempt&&SHA.test(p.testedCommit||'')&&p.testedTree===snapshot.tree,'tested-tree-proof');
}
function prMarker({eventName,ref,event,repo,repoId,runId,runAttempt,mode,root,git=args=>gitAt(root,args)}){
 try{
  requireProof(eventName==='pull_request'&&mode==='full'&&validRepo(repo)&&positive(repoId)&&positive(runId)&&positive(runAttempt)&&positive(event?.number)&&ref==='refs/pull/'+event.number+'/merge'&&SHA.test(event.pull_request?.head?.sha||'')&&event.repository?.id===repoId,'proof-context');
  const testedCommit=git(['rev-parse','HEAD']),testedTree=git(['rev-parse','HEAD^{tree}']);
  requireProof(SHA.test(testedCommit)&&SHA.test(testedTree),'proof-checkout');
  return {schema:1,event:'pull_request',mode:'full',repository:repo,repositoryId:repoId,pr:event.number,ref,headSha:event.pull_request.head.sha,testedCommit,testedTree,runId,runAttempt};
 }catch{return null;}
}
async function proveMainReuse(options){
 let reader;
 try{
  const {eventName,ref,sha,event,repo,repoId,token,root,git}=options;
  requireProof(eventName==='push'&&ref==='refs/heads/main','event');
  requireProof(validRepo(repo)&&positive(repoId)&&event?.repository?.id===repoId&&event.repository.full_name===repo,'repository');
  requireProof(typeof token==='string'&&token.length>0,'token');
  const snapshot=mergeSnapshot({root,sha,event,git});
  reader=createReader(options);
  const pr=mergedPR(await reader.json('/commits/'+snapshot.merge+'/pulls?per_page=100'),{repo,repoId,snapshot});
  const runPath='/actions/workflows/check.yml/runs?event=pull_request&head_sha='+snapshot.head+'&per_page=100';
  const context={repo,repoId,pr,head:snapshot.head};
  const run=latestRun(await reader.json(runPath),context);
  const scope=successfulJobs(await reader.json('/actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100'),run);
  validateMarker(parseMarker(await reader.log(scope)),{repo,repoId,pr,snapshot,run});
  const latest=latestRun(await reader.json(runPath),context);
  requireProof(latest.id===run.id&&latest.run_attempt===run.run_attempt&&latest.workflow_id===run.workflow_id&&latest.run_number===run.run_number,'attempt-changed');
  return {mode:'reused',reason:'The exact source and tested tree passed the latest full common PR run.',proof:{merge:snapshot.merge,head:snapshot.head,tree:snapshot.tree,runId:run.id,runAttempt:run.run_attempt,pr,runUrl:'https://github.com/'+repo+'/actions/runs/'+run.id}};
 }catch(e){return full(e instanceof ProofError?e.proofCode:'unavailable');}
 finally{reader?.close();}
}
module.exports={MARKER,JOBS,mergeSnapshot,createReader,mergedPR,latestRun,successfulJobs,parseMarker,validateMarker,prMarker,proveMainReuse};
