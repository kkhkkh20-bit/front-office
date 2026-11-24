/* Owner-authorized narrow UI release route. Unknown changes always retain the full CI. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const PRODUCTION=new Set(['src/ui/contracts/06_fa.js','src/ui/contracts/32_transfer.js','src/ui/market/14_trade_center.js','src/ui/players/36_roster_tab.js','src/ui/players/35_full_player_profile.js','src/ui/players/39_player_sheet.js','src/ui/staff/34_staff.js','src/ui/staff/33_scouting_train.js','src/ui/shell/01_layout.js','src/ui/shell/02_work_tabs.js','src/ui/career/84_personal_network.js','src/ui/assets/77_assets_ui.js','src/css/contracts/10_fa_and_patches.css','src/css/players/04_squad.css','src/css/players/76_roster_management.css','src/ui/components/51_table_pager.js','src/ui/media/75_patch_notes.js']);
const PHOTO_PRODUCTION=['src/ui/assets/00m_faces_v21_data.js'];
for(const p of PHOTO_PRODUCTION)PRODUCTION.add(p);
const PHOTO_SUPPORT=['tools/check.sh','tools/test/check-command-shard.test.cjs','tools/gen-faces-v21.py','tools/data/face21-neutral-photo-1124.json','tools/check-face21-photo-recolor-1124.cjs','tools/check-face21-photo-resolver-1124.cjs','tools/check-face21-photo-ui-1124.cjs','docs/design/expansion-uniform-asset-request-1124.md','docs/updates/2026-11-24-expansion-photo.md','docs/updates/2026-11-24-expansion-photo-pc.png','docs/updates/2026-11-24-expansion-photo-320.png'];
const RELATED=['tools/check-remove-list-search-1122.cjs','tools/check-fa-grade-reason-1122.cjs','tools/check-fa-former-uniform-1122.cjs','tools/check-roster-dropdown-search-1123.cjs','tools/check-roster-count-ui-1120.cjs','tools/check-roster-ux-1123.cjs'];
const SUPPORT=new Set(['index.html',...RELATED,...PHOTO_SUPPORT,'tools/check-public-rosters-1124.cjs','tools/check-player-status-assets-1123.cjs','tools/check-ui.js','tools/check-experience.cjs','tools/check-ui-ci-scope.cjs','tools/check-ui-release-1122.sh','tools/test/ui-ci-scope.test.cjs','docs/claude/STATUS.md','.github/workflows/check.yml','.github/workflows/remove-list-search-1122.yml','.github/workflows/fa-grade-reason-1122.yml','.github/workflows/fa-former-uniform-1122.yml']);
function safePath(p){return typeof p==='string'&&p!==''&&!/[\r\n\\\0]/.test(p)&&!path.posix.isAbsolute(p)&&path.posix.normalize(p)===p&&!p.startsWith('../');}
function allowed(p){return PRODUCTION.has(p)||SUPPORT.has(p)||/^docs\/updates\/2026-11-22-(?:remove-list-search|fa-grade-reason|fa-former-uniform|ui-release)\/[A-Za-z0-9_./-]+$/.test(p);}
const PLAYER_DEFAULT_FILE='src/ui/actions/40_actions.js';
const PLAYER_DEFAULT_OLD=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':(G.fa&&G.fa.open&&!G.fa.closed&&G.fa.pool.includes(+v)&&G.players[+v]&&G.players[+v].team==null)?'sum':G.players[+v]&&!G.players[+v].prospect&&!G.players[+v].fdPool?'abil':'sum';");
const PLAYER_DEFAULT_NEW=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':'abil';");
function exactPlayerDefaultChange(before,after){
 if(!Buffer.isBuffer(before)||!Buffer.isBuffer(after))return false;
 const at=before.indexOf(PLAYER_DEFAULT_OLD),next=after.indexOf(PLAYER_DEFAULT_NEW);
 if(at<0||before.indexOf(PLAYER_DEFAULT_OLD,at+PLAYER_DEFAULT_OLD.length)!==-1||before.includes(PLAYER_DEFAULT_NEW)||after.includes(PLAYER_DEFAULT_OLD)||next<0||after.indexOf(PLAYER_DEFAULT_NEW,next+PLAYER_DEFAULT_NEW.length)!==-1)return false;
 return Buffer.concat([before.subarray(0,at),PLAYER_DEFAULT_NEW,before.subarray(at+PLAYER_DEFAULT_OLD.length)]).equals(after);
}
function playerDefaultProofAtRefs(root,base,head,git=args=>cp.execFileSync('git',args,{cwd:root,stdio:['ignore','pipe','pipe'],maxBuffer:2*1024*1024})){
 if(!/^[a-f0-9]{40}$/i.test(base||'')||!/^[a-f0-9]{40}$/i.test(head||''))return false;
 try{return exactPlayerDefaultChange(git(['show',base+':'+PLAYER_DEFAULT_FILE]),git(['show',head+':'+PLAYER_DEFAULT_FILE]));}catch{return false;}
}
function classify(changes,{event,requiredPresent,playerDefaultExact=false}={}){
 const exactDefault=c=>playerDefaultExact===true&&c.path===PLAYER_DEFAULT_FILE&&c.status==='M';
 if(event!=='pull_request')return {mode:'full',reason:'Only pull requests can use the narrow UI route; main pushes remain full.'};
 if(!requiredPresent)return {mode:'full',reason:'The complete related UI test bundle is not present.'};
 if(!changes.length||!changes.some(c=>PRODUCTION.has(c.path)||exactDefault(c)))return {mode:'full',reason:'No recognized production UI change.'};
 for(const c of changes)if(!['A','M'].includes(c.status)||!safePath(c.path)||(!allowed(c.path)&&!exactDefault(c)))return {mode:'full',reason:'Unknown, removed, moved, or non-UI file: '+c.path};
 return {mode:'ui',reason:'Only the explicitly reviewed roster/FA/list UI release paths changed.'};
}
function parseChanges(buffer){const parts=buffer.toString('utf8').split('\0');if(parts.pop()!=='')throw Error('Truncated git status output');const out=[];for(let i=0;i<parts.length;){const status=parts[i++],p=parts[i++];if(!status||p===undefined)throw Error('Malformed git status output');out.push({status,path:p});if(/^[RC]/.test(status)){if(parts[i++]===undefined)throw Error('Malformed moved path');}}return out;}
function terminalPass({scope,mode,rules,browser}){return scope==='success'&&browser==='success'&&(mode==='ui'?rules==='skipped':mode==='full'&&rules==='success');}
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
 let result={mode:'full',reason:'Non-PR event keeps the full engine and browser suite.'};
 if(event==='pull_request'){
  if(!/^[a-f0-9]{40}$/i.test(base)||!/^[a-f0-9]{40}$/i.test(head))throw Error('Missing validated PR base/head commit');
  ensureBase(root,base);
  const changes=parseChanges(cp.execFileSync('git',['diff','--name-status','-z',base,head],{cwd:root}));
  const playerDefaultExact=changes.some(c=>c.path===PLAYER_DEFAULT_FILE&&c.status==='M')&&playerDefaultProofAtRefs(root,base,head);
  result=classify(changes,{event,playerDefaultExact,requiredPresent:[...RELATED,...PHOTO_SUPPORT].every(p=>{try{const s=fs.lstatSync(path.join(root,p));return s.isFile()&&!s.isSymbolicLink();}catch{return false;}})});
  if(result.mode==='ui'){
   const protectedChanges=cp.execFileSync('git',['diff','--name-only',base,head,'--','src/engine','src/core','src/modules.json','build.sh','tools/build.cjs','tools/lib','tools/package.json','tools/package-lock.json'],{cwd:root,encoding:'utf8'}).trim();if(protectedChanges)throw Error('Protected engine/build inputs changed');
   const baseline=engineAtRef(root,base);cp.execFileSync('bash',['build.sh','--engine-out','dist/engine.js'],{cwd:root,stdio:'inherit'});const current=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');if(current!==baseline)throw Error('Rebuilt engine bytes differ from the PR base');
   result.engineSHA256=crypto.createHash('sha256').update(current).digest('hex');
  }
 }
 console.log(JSON.stringify(result));if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'mode='+result.mode+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,`CI route: **${result.mode}**\n\n${result.reason}\n\n${result.engineSHA256?'Rebuilt engine equals base byte for byte: `'+result.engineSHA256+'`. The unchanged-engine rules/statistical/season tests are not rerun for this UI-only PR. All selected UI checks must pass.':'The complete existing rules and browser/simulation route remains required.'}\n`);
 return result;
}
module.exports={classify,parseChanges,terminalPass,engineAtRef,ensureBase,execute,exactPlayerDefaultChange,playerDefaultProofAtRefs};
if(require.main===module){try{if(process.argv.includes('--final')){if(!terminalPass({scope:process.env.SCOPE_RESULT,mode:process.env.SCOPE_MODE,rules:process.env.RULES_RESULT,browser:process.env.BROWSER_RESULT}))throw Error('Selected CI route did not pass');}else if(process.argv.includes('--ensure-base'))ensureBase(path.resolve(__dirname,'..'),process.env.BASE_SHA||'');else execute();}catch(e){console.error(e.stack);process.exitCode=1;}}
