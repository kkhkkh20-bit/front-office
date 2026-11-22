/* Owner-authorized narrow UI release route. Unknown changes always retain the full CI. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const PROFILES={
 fa:new Set(['src/ui/contracts/06_fa.js','src/ui/contracts/32_transfer.js','src/ui/market/14_trade_center.js','src/ui/players/36_roster_tab.js','src/ui/staff/34_staff.js','src/ui/staff/33_scouting_train.js','src/ui/shell/02_work_tabs.js','src/ui/career/84_personal_network.js','src/ui/assets/77_assets_ui.js','src/ui/media/75_patch_notes.js','src/css/contracts/10_fa_and_patches.css']),
 settings:new Set(['src/ui/contracts/10_requests.js','src/ui/players/72_cosmetic.js','src/ui/shell/01_layout.js','src/ui/actions/40_actions.js','src/ui/assets/77_assets_ui.js','src/ui/career/66_team_card.js','src/ui/career/71_gm_me.js','src/ui/components/55_interface_help.js'])
};
const PROFILE_TESTS={
 fa:['tools/check-remove-list-search-1122.cjs','tools/check-fa-grade-reason-1122.cjs','tools/check-fa-former-uniform-1122.cjs','tools/check-face-cooldown.cjs'],
 settings:['tools/check-cosmetic-protection-1121.cjs','tools/check-settings-drafts-1121.cjs','tools/check-team-card-png-1121.cjs','tools/check-cosmetic.cjs','tools/check-cosmetic-ui.cjs','tools/check-review-1117e.cjs','tools/check-team-identity.cjs','tools/check-save-slots.cjs','tools/check-save-failure.cjs','tools/check-save-import.cjs','tools/check-save-orphan-1121.cjs','tools/check-sim.js']
};
const ADDED_TESTS=[...PROFILE_TESTS.fa.slice(0,3),...PROFILE_TESTS.settings.slice(0,3),'tools/check-review-1117e.cjs','tools/check-touch.cjs'];
const SUPPORT=new Set(['index.html',...ADDED_TESTS,'tools/check-ui.js','tools/check-experience.cjs','tools/check-ui-ci-scope.cjs','tools/check-ui-release-1122.sh','tools/test/ui-ci-scope.test.cjs','docs/claude/STATUS.md','.github/workflows/check.yml','.github/workflows/remove-list-search-1122.yml','.github/workflows/fa-grade-reason-1122.yml','.github/workflows/fa-former-uniform-1122.yml','.github/workflows/cosmetic-protection-ui.yml','.github/workflows/settings-export-ui.yml',
 'docs/updates/2026-11-21-cosmetic-protection/README.md','docs/updates/2026-11-21-settings-export/README.md','docs/updates/2026-11-21-settings-export/preview.html',...['before-1366.png','before-390.png','after-1366.png','after-390.png'].map(n=>'docs/updates/2026-11-21-settings-export/previews/'+n),'docs/updates/2026-11-22-settings-cosmetic-batch/README.md']);
function safePath(p){return typeof p==='string'&&p!==''&&!/[\r\n\\\0]/.test(p)&&!path.posix.isAbsolute(p)&&path.posix.normalize(p)===p&&!p.startsWith('../');}
function allowed(p){return Object.values(PROFILES).some(s=>s.has(p))||SUPPORT.has(p)||/^docs\/updates\/2026-11-22-(?:remove-list-search|fa-grade-reason|fa-former-uniform|ui-release)\/[A-Za-z0-9_./-]+$/.test(p);}
function classify(changes,{event,requiredPresent}={}){
 const full=reason=>({mode:'full',profile:'full',reason});
 if(event!=='pull_request')return full('Only pull requests can use the narrow UI route; main pushes remain full.');
 const selected=Object.keys(PROFILES).filter(k=>changes.some(c=>PROFILES[k].has(c.path)));
 if(!selected.length)return full('No recognized production UI change.');
 if(selected.some(k=>requiredPresent!==true&&requiredPresent?.[k]!==true))return full('A selected profile is missing required regression tests.');
 for(const c of changes)if(!['A','M'].includes(c.status)||!safePath(c.path)||!allowed(c.path))return full('Unknown, removed, moved, or non-UI file: '+c.path);
 return {mode:'ui',profile:selected.join('-'),reason:'Only the explicitly reviewed UI profile paths changed: '+selected.join(', ')};
}
function parseChanges(buffer){const parts=buffer.toString('utf8').split('\0');if(parts.pop()!=='')throw Error('Truncated git status output');const out=[];for(let i=0;i<parts.length;){const status=parts[i++],p=parts[i++];if(!status||p===undefined)throw Error('Malformed git status output');out.push({status,path:p});if(/^[RC]/.test(status)){if(parts[i++]===undefined)throw Error('Malformed moved path');}}return out;}
function terminalPass({scope,mode,profile,rules,browser,season}){return scope==='success'&&browser==='success'&&(mode==='ui'?rules==='skipped'&&(profile==='fa'?season==='skipped':['settings','fa-settings'].includes(profile)&&season==='success'):mode==='full'&&profile==='full'&&rules==='success'&&season==='success');}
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
function execute(root=path.resolve(__dirname,'..')){
 const event=process.env.GITHUB_EVENT_NAME||'',base=process.env.BASE_SHA||'',head=process.env.HEAD_SHA||cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 let result={mode:'full',profile:'full',reason:'Non-PR event keeps the full engine and browser suite.'};
 if(event==='pull_request'){
  if(!/^[a-f0-9]{40}$/i.test(base)||!/^[a-f0-9]{40}$/i.test(head))throw Error('Missing validated PR base/head commit');
  ensureBase(root,base);
  const changes=parseChanges(cp.execFileSync('git',['diff','--name-status','-z',base,head],{cwd:root}));
  const ordinary=p=>{try{const s=fs.lstatSync(path.join(root,p));return s.isFile()&&!s.isSymbolicLink();}catch{return false;}};
  result=classify(changes,{event,requiredPresent:Object.fromEntries(Object.entries(PROFILE_TESTS).map(([k,files])=>[k,files.every(ordinary)]))});
  if(result.mode==='ui'){
   const protectedChanges=cp.execFileSync('git',['diff','--name-only',base,head,'--','src/engine','src/core','src/modules.json','build.sh','tools/build.cjs','tools/lib','tools/package.json','tools/package-lock.json'],{cwd:root,encoding:'utf8'}).trim();if(protectedChanges)throw Error('Protected engine/build inputs changed');
   const baseline=engineAtRef(root,base);cp.execFileSync('bash',['build.sh','--engine-out','dist/engine.js'],{cwd:root,stdio:'inherit'});const current=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');if(current!==baseline)throw Error('Rebuilt engine bytes differ from the PR base');
   result.engineSHA256=crypto.createHash('sha256').update(current).digest('hex');
  }
 }
 console.log(JSON.stringify(result));if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'mode='+result.mode+'\nprofile='+result.profile+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,`CI route: **${result.mode}**\n\n${result.reason}\n\n${result.engineSHA256?'Rebuilt engine equals base byte for byte: `'+result.engineSHA256+'`. The unchanged-engine full rules/statistical suite is not rerun. All selected UI checks must pass; settings profiles additionally require the independent strict three-season job.':'The complete existing rules and browser/simulation route remains required.'}\n`);
 return result;
}
module.exports={classify,parseChanges,terminalPass,engineAtRef,ensureBase,execute};
if(require.main===module){try{if(process.argv.includes('--final')){if(!terminalPass({scope:process.env.SCOPE_RESULT,mode:process.env.SCOPE_MODE,profile:process.env.SCOPE_PROFILE,rules:process.env.RULES_RESULT,browser:process.env.BROWSER_RESULT,season:process.env.SEASON_RESULT}))throw Error('Selected CI route did not pass');}else if(process.argv.includes('--ensure-base'))ensureBase(path.resolve(__dirname,'..'),process.env.BASE_SHA||'');else execute();}catch(e){console.error(e.stack);process.exitCode=1;}}
