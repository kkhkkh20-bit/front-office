/* Proven UI changes and fully tested normal main merges may avoid duplicate checks. Unknown evidence retains full CI. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const {proveMainReuse,prMarker,MARKER}=require('./lib/main-ci-reuse.cjs');
const PRODUCTION=new Set(['src/ui/contracts/06_fa.js','src/ui/contracts/32_transfer.js','src/ui/market/14_trade_center.js','src/ui/players/36_roster_tab.js','src/ui/staff/34_staff.js','src/ui/staff/33_scouting_train.js','src/ui/shell/01_layout.js','src/ui/shell/02_work_tabs.js','src/ui/career/84_personal_network.js','src/ui/assets/77_assets_ui.js','src/css/contracts/10_fa_and_patches.css','src/css/players/04_squad.css','src/ui/components/51_table_pager.js','src/ui/media/75_patch_notes.js']);
const RELATED=['tools/check-remove-list-search-1122.cjs','tools/check-fa-grade-reason-1122.cjs','tools/check-fa-former-uniform-1122.cjs','tools/check-roster-dropdown-search-1123.cjs','tools/check-roster-count-ui-1120.cjs','tools/check-roster-ux-1123.cjs'];
const SUPPORT=new Set(['index.html',...RELATED,'tools/check-ui.js','tools/check-experience.cjs','tools/check-ui-ci-scope.cjs','tools/check-ui-release-1122.sh','tools/test/ui-ci-scope.test.cjs','docs/claude/STATUS.md','.github/workflows/check.yml','.github/workflows/remove-list-search-1122.yml','.github/workflows/fa-grade-reason-1122.yml','.github/workflows/fa-former-uniform-1122.yml']);
function safePath(p){return typeof p==='string'&&p!==''&&!/[\r\n\\\0]/.test(p)&&!path.posix.isAbsolute(p)&&path.posix.normalize(p)===p&&!p.startsWith('../');}
function allowed(p){return PRODUCTION.has(p)||SUPPORT.has(p)||/^docs\/updates\/2026-11-22-(?:remove-list-search|fa-grade-reason|fa-former-uniform|ui-release)\/[A-Za-z0-9_./-]+$/.test(p);}
function classify(changes,{event,requiredPresent}={}){
 if(event!=='pull_request')return {mode:'full',reason:'Only pull requests can use the narrow UI route; main pushes remain full.'};
 if(!requiredPresent)return {mode:'full',reason:'The complete related UI test bundle is not present.'};
 if(!changes.length||!changes.some(c=>PRODUCTION.has(c.path)))return {mode:'full',reason:'No recognized production UI change.'};
 for(const c of changes)if(!['A','M'].includes(c.status)||!safePath(c.path)||!allowed(c.path))return {mode:'full',reason:'Unknown, removed, moved, or non-UI file: '+c.path};
 return {mode:'ui',reason:'Only the explicitly reviewed roster/FA/list UI release paths changed.'};
}
function parseChanges(buffer){const parts=buffer.toString('utf8').split('\0');if(parts.pop()!=='')throw Error('Truncated git status output');const out=[];for(let i=0;i<parts.length;){const status=parts[i++],p=parts[i++];if(!status||p===undefined)throw Error('Malformed git status output');out.push({status,path:p});if(/^[RC]/.test(status)){if(parts[i++]===undefined)throw Error('Malformed moved path');}}return out;}
function terminalPass({scope,mode,rules,browser,event,ref,tree,commit,sha,reusedTree,reusedCommit,reusedRunId,reusedRunAttempt}){
 const validId=s=>/^[1-9][0-9]*$/.test(s||'')&&Number.isSafeInteger(Number(s));
 if(mode==='reused')return event==='push'&&ref==='refs/heads/main'&&scope==='success'&&rules==='skipped'&&browser==='skipped'&&/^[a-f0-9]{40}$/.test(tree||'')&&tree===reusedTree&&/^[a-f0-9]{40}$/.test(commit||'')&&commit===sha&&commit===reusedCommit&&validId(reusedRunId)&&validId(reusedRunAttempt);
 return scope==='success'&&browser==='success'&&(mode==='ui'?rules==='skipped':mode==='full'&&rules==='success');
}
function ensureBase(root,sha,git=args=>cp.execFileSync('git',args,{cwd:root,stdio:['ignore','pipe','pipe']})){
 if(!/^[a-f0-9]{40}$/i.test(sha))throw Error('Expected a complete PR base commit SHA');
 try{git(['cat-file','-e',sha+'^{commit}']);return;}catch{}
 git(['fetch','--no-tags','--depth=1','origin',sha]);
 git(['cat-file','-e',sha+'^{commit}']);
}
function engineAtRef(root,ref){
 if(!/^[a-f0-9]{40}$/i.test(ref))throw Error('Expected a complete commit SHA');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fronttime-engine-proof-'));
 try{const archive=cp.execFileSync('git',['archive',ref,'src/core','src/engine','src/modules.json'],{cwd:root,maxBuffer:32*1024*1024});const tar=cp.spawnSync('tar',['-x','-C',tmp],{input:archive});if(tar.status!==0)throw Error('Cannot unpack baseline engine sources');
  const manifest=JSON.parse(fs.readFileSync(path.join(tmp,'src/modules.json'),'utf8'));const files=[manifest.coreEntry,...manifest.bundles.core,...manifest.bundles.engine];for(const p of files)if(!safePath(p)||(!p.startsWith('src/core/')&&!p.startsWith('src/engine/'))||fs.lstatSync(path.join(tmp,p)).isSymbolicLink())throw Error('Invalid engine manifest path');
  const result=require('esbuild').buildSync({absWorkingDir:tmp,entryPoints:[manifest.coreEntry],bundle:true,write:false,format:'iife',globalName:manifest.coreGlobal,platform:'browser',target:'es2020',charset:'utf8',legalComments:'none',metafile:true});
  if(JSON.stringify(Object.keys(result.metafile.inputs).sort())!==JSON.stringify([...manifest.bundles.core].sort()))throw Error('Engine core inputs differ from the manifest');
  return "'use strict';\n"+result.outputFiles[0].text+manifest.bundles.engine.map(p=>fs.readFileSync(path.join(tmp,p),'utf8')).join('');
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
async function execute(root=path.resolve(__dirname,'..')){
 const event=process.env.GITHUB_EVENT_NAME||'',base=process.env.BASE_SHA||'',head=process.env.HEAD_SHA||cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 let payload=null;try{if(process.env.GITHUB_EVENT_PATH)payload=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));}catch{}
 let result={mode:'full',reason:'Unproven event keeps the full engine and browser suite.'};
 if(event==='push'&&process.env.GITHUB_REF==='refs/heads/main')result=await proveMainReuse({root,eventName:event,ref:process.env.GITHUB_REF,sha:process.env.GITHUB_SHA,event:payload,repo:process.env.GITHUB_REPOSITORY,repoId:Number(process.env.GITHUB_REPOSITORY_ID),token:process.env.CI_READ_TOKEN});
 if(event==='pull_request'){
  if(!/^[a-f0-9]{40}$/i.test(base)||!/^[a-f0-9]{40}$/i.test(head))throw Error('Missing validated PR base/head commit');
  ensureBase(root,base);
  const changes=parseChanges(cp.execFileSync('git',['diff','--name-status','-z',base,head],{cwd:root}));
  result=classify(changes,{event,requiredPresent:RELATED.every(p=>{try{const s=fs.lstatSync(path.join(root,p));return s.isFile()&&!s.isSymbolicLink();}catch{return false;}})});
  if(result.mode==='ui'){
   const protectedChanges=cp.execFileSync('git',['diff','--name-only',base,head,'--','src/engine','src/core','src/modules.json','build.sh','tools/build.cjs','tools/lib','tools/package.json','tools/package-lock.json'],{cwd:root,encoding:'utf8'}).trim();if(protectedChanges)throw Error('Protected engine/build inputs changed');
   const baseline=engineAtRef(root,base);cp.execFileSync('bash',['build.sh','--engine-out','dist/engine.js'],{cwd:root,stdio:'inherit'});const current=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');if(current!==baseline)throw Error('Rebuilt engine bytes differ from the PR base');
   result.engineSHA256=crypto.createHash('sha256').update(current).digest('hex');
  }
 }
 const proof=prMarker({root,eventName:event,ref:process.env.GITHUB_REF,event:payload,repo:process.env.GITHUB_REPOSITORY,repoId:Number(process.env.GITHUB_REPOSITORY_ID),runId:Number(process.env.GITHUB_RUN_ID),runAttempt:Number(process.env.GITHUB_RUN_ATTEMPT),mode:result.mode});
 if(proof)console.log(MARKER+JSON.stringify(proof));
 console.log(JSON.stringify(result));
 if(process.env.GITHUB_OUTPUT){
  const outputs=['mode='+result.mode];
  if(result.proof)outputs.push('reused_tree='+result.proof.tree,'reused_commit='+result.proof.merge,'reused_run_id='+result.proof.runId,'reused_run_attempt='+result.proof.runAttempt);
  fs.appendFileSync(process.env.GITHUB_OUTPUT,outputs.join('\n')+'\n');
 }
 if(process.env.GITHUB_STEP_SUMMARY){
  const detail=result.proof?'Verified full PR run: ['+result.proof.runId+']('+result.proof.runUrl+'). Source and actual tested tree both equal '+result.proof.tree+'.':result.engineSHA256?'Rebuilt engine equals base byte for byte: '+result.engineSHA256+'. All selected UI checks must pass.':'The complete existing rules and browser/simulation route remains required.';
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'CI route: **'+result.mode+'**\n\n'+result.reason+'\n\n'+detail+'\n');
 }
 return result;
}
module.exports={classify,parseChanges,terminalPass,engineAtRef,ensureBase,execute};
if(require.main===module)(async()=>{try{
 if(process.argv.includes('--final')){
  const mode=process.env.SCOPE_MODE,git=args=>cp.execFileSync('git',args,{encoding:'utf8'}).trim();
  if(!terminalPass({scope:process.env.SCOPE_RESULT,mode,rules:process.env.RULES_RESULT,browser:process.env.BROWSER_RESULT,event:process.env.GITHUB_EVENT_NAME,ref:process.env.GITHUB_REF,tree:mode==='reused'?git(['rev-parse','HEAD^{tree}']):null,commit:mode==='reused'?git(['rev-parse','HEAD']):null,sha:process.env.GITHUB_SHA,reusedTree:process.env.REUSED_TREE,reusedCommit:process.env.REUSED_COMMIT,reusedRunId:process.env.REUSED_RUN_ID,reusedRunAttempt:process.env.REUSED_RUN_ATTEMPT}))throw Error('Selected CI route did not pass');
 }else if(process.argv.includes('--ensure-base'))ensureBase(path.resolve(__dirname,'..'),process.env.BASE_SHA||'');
 else await execute();
}catch(e){console.error(e.stack);process.exitCode=1;}})();
