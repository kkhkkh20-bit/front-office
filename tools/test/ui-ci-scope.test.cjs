const {test}=require('node:test');
const assert=require('node:assert/strict');
const {classify,terminalPass,parseChanges,engineAtRef,ensureBase}=require('../check-ui-ci-scope.cjs');
const ui='src/ui/contracts/06_fa.js';
const options={event:'pull_request',requiredPresent:true};
const entry=(path,status='M')=>({path,status});
test('only the approved FA badge stylesheet can use the narrow UI route',()=>{
 assert.equal(classify([entry('src/css/contracts/10_fa_and_patches.css')],options).mode,'ui');
 assert.equal(classify([entry('src/css/contracts/unreviewed.css')],options).mode,'full');
});
test('explicit profiles select only their own checks and shared assets require both',()=>{
 const present={fa:true,settings:true},opt={event:'pull_request',requiredPresent:present};
 assert.equal(classify([entry(ui)],opt).profile,'fa');
 assert.equal(classify([entry('src/ui/media/75_patch_notes.js')],opt).profile,'fa');
 assert.equal(classify([entry('src/ui/media/unreviewed.js')],opt).mode,'full');
 assert.equal(classify([entry('src/ui/players/72_cosmetic.js')],opt).profile,'settings');
 assert.equal(classify([entry('src/ui/assets/77_assets_ui.js')],opt).profile,'fa-settings');
 assert.equal(classify([entry(ui),entry('src/ui/actions/40_actions.js')],opt).profile,'fa-settings');
 assert.equal(classify([entry('src/ui/players/72_cosmetic.js')],{...opt,requiredPresent:{fa:true,settings:false}}).mode,'full');
 assert.equal(classify([entry('src/ui/assets/77_assets_ui.js')],{...opt,requiredPresent:{fa:true,settings:false}}).mode,'full');
 assert.equal(classify([entry(ui)],{...opt,requiredPresent:{fa:true,settings:false}}).mode,'ui');
 assert.equal(classify([entry('src/ui/actions/unreviewed.js')],opt).mode,'full');
 assert.equal(classify([entry('src/ui/actions/40_actions.js'),entry('tools/check-touch.cjs'),entry('tools/check-review-1117e.cjs')],opt).profile,'settings');
 assert.equal(classify([entry('src/ui/actions/40_actions.js'),entry('tools/check-unreviewed.cjs')],opt).mode,'full');
});
test('settings profile independently requires successful season/save validation',()=>{
 const row={scope:'success',mode:'ui',profile:'settings',rules:'skipped',browser:'success',season:'success'};
 assert.equal(terminalPass(row),true);
 for(const season of ['failure','cancelled','skipped',undefined])assert.equal(terminalPass({...row,season}),false);
 assert.equal(terminalPass({...row,profile:'fa-settings'}),true);
 assert.equal(terminalPass({...row,profile:'unknown'}),false);
});
test('a shallow checkout fetches only an absent validated exact PR base, and errors remain fatal',()=>{
 const sha='1'.repeat(40),calls=[];
 ensureBase('/repo',sha,args=>{calls.push(args);});assert.deepEqual(calls,[['cat-file','-e',sha+'^{commit}']]);
 calls.length=0;let n=0;ensureBase('/repo',sha,args=>{calls.push(args);if(n++===0)throw Error('not local');});
 assert.deepEqual(calls,[['cat-file','-e',sha+'^{commit}'],['fetch','--no-tags','--depth=1','origin',sha],['cat-file','-e',sha+'^{commit}']]);
 assert.throws(()=>ensureBase('/repo','refs/heads/main',()=>assert.fail('invalid SHA must not run git')));
 assert.throws(()=>ensureBase('/repo',sha,()=>{throw Error('fetch failed');}),/fetch failed/);
});
test('only an explicitly recognized UI edit can choose the UI route',()=>{
 assert.equal(classify([entry(ui)],options).mode,'ui');
 for(const p of ['src/engine/contracts/09_stoveleague.js','src/core/math.mjs','src/modules.json','build.sh','tools/build.cjs','tools/package-lock.json','src/ui/unknown.js','src/css/unknown.css','server/index.js','.github/workflows/other.yml','../src/ui/contracts/06_fa.js','/src/ui/contracts/06_fa.js','src/ui/contracts/../contracts/06_fa.js','src\\ui\\contracts\\06_fa.js'])assert.equal(classify([entry(ui),entry(p)],options).mode,'full',p);
});
test('main push, unsupported event, missing scripts, docs-only and empty diffs keep the full route',()=>{
 for(const event of ['push','workflow_dispatch','',undefined])assert.equal(classify([entry(ui)],{...options,event}).mode,'full');
 assert.equal(classify([entry(ui)],{...options,requiredPresent:false}).mode,'full');
 assert.equal(classify([entry('docs/claude/STATUS.md')],options).mode,'full');
 assert.equal(classify([],options).mode,'full');
});
test('deletion, rename, copy, unexpected status and malformed path cannot accelerate',()=>{
 for(const status of ['D','R100','C100','T','U','??'])assert.equal(classify([entry(ui,status)],options).mode,'full',status);
 for(const path of ['',ui+'\n','src/ui/contracts/./06_fa.js'])assert.equal(classify([entry(ui),entry(path)],options).mode,'full',JSON.stringify(path));
});
test('name-status parser retains renames as forbidden changes and rejects malformed output',()=>{
 assert.deepEqual(parseChanges(Buffer.from('M\0'+ui+'\0')),[entry(ui)]);
 assert.equal(parseChanges(Buffer.from('R100\0src/ui/a.js\0'+ui+'\0'))[0].status,'R100');
 assert.throws(()=>parseChanges(Buffer.from('M\0')));
});
test('the final gate rejects failed/missing scope, checks, and wrong route results',()=>{
 const uiPass={scope:'success',mode:'ui',profile:'fa',rules:'skipped',browser:'success',season:'skipped'};
 assert.equal(terminalPass(uiPass),true);
 assert.equal(terminalPass({...uiPass,mode:'full',profile:'full',rules:'success',season:'success'}),true);
 for(const season of ['skipped','failure','cancelled',undefined])assert.equal(terminalPass({...uiPass,mode:'full',profile:'full',rules:'success',season}),false);
 for(const row of [{scope:'failure'},{browser:'failure'},{mode:'full',profile:'full'},{mode:'unknown',rules:'success'},{rules:'failure'},{profile:undefined},{season:'failure'}])assert.equal(terminalPass({...uiPass,...row}),false,JSON.stringify(row));
});
test('baseline proof reproduces actual build engine bytes',()=>{
 const path=require('node:path'),cp=require('node:child_process'),root=path.resolve(__dirname,'../..');
 const ref=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const actual=require('../build.cjs').build({root,write:false}).engine;
 assert.equal(engineAtRef(root,ref),actual);
});
test('workflow retains full checks and only accelerates a proven UI route',()=>{
 const fs=require('node:fs'),path=require('node:path'),s=fs.readFileSync(path.join(__dirname,'../../.github/workflows/check.yml'),'utf8');
 assert.match(s,/cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
 assert.match(s,/rules:\n\s+needs: scope\n\s+if: needs\.scope\.outputs\.mode == 'full'/);
 assert.match(s,/run: bash tools\/check\.sh/);
 assert.match(s,/run: bash tools\/check-ui-release-1122\.sh/);
 assert.match(s,/needs: \[scope, rules, browser-and-sim, settings-season\]/);
 assert.match(s,/run: node tools\/check-ui-ci-scope\.cjs --final/);
 const checks=fs.readFileSync(path.join(__dirname,'../check-ui-release-1122.sh'),'utf8');
 for(const command of ['check-remove-list-search-1122.cjs','check-fa-grade-reason-1122.cjs','check-fa-former-uniform-1122.cjs','check-experience.cjs','check-touch.cjs','check-face-cooldown.cjs','W=1366 node tools/check-ui.js','W=390 node tools/check-ui.js'])assert.ok(checks.includes(command),command);
 for(const command of ['check-cosmetic-protection-1121.cjs','check-settings-drafts-1121.cjs','check-team-card-png-1121.cjs','check-save-failure.cjs','check-save-import.cjs','check-save-orphan-1121.cjs'])assert.ok(checks.includes(command),command);
 assert.match(s,/STRICT=1 SEED=19 TEAM=6 node tools\/check-sim\.js 2029/);
 assert.match(s,/SEASON_RESULT: \$\{\{ needs\.settings-season\.result \}\}/);
 assert.match(s,/UI_CI_PROFILE: \$\{\{ needs\.scope\.outputs\.profile \}\}/);
 assert.match(checks,/set -euo pipefail/);assert.ok(!checks.includes('|| true'));assert.ok(!checks.includes('HIDDEN=0'),'UI regression retains hidden-error detection');
});
test('UI checkout is shallow while full browser history and exact-base verification remain available',()=>{
 const fs=require('node:fs'),path=require('node:path'),s=fs.readFileSync(path.join(__dirname,'../../.github/workflows/check.yml'),'utf8');
 assert.match(s,/scope:[\s\S]*?fetch-depth: 2/);
 assert.match(s,/fetch-depth: \$\{\{ needs\.scope\.outputs\.mode == 'ui' && 2 \|\| 0 \}\}/);
 for(const name of ['fa-grade-reason-1122.yml','remove-list-search-1122.yml']){const y=fs.readFileSync(path.join(__dirname,'../../.github/workflows',name),'utf8');assert.match(y,/fetch-depth: 2/);assert.match(y,/node tools\/check-ui-ci-scope\.cjs --ensure-base/);assert.match(y,/BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);}
});
